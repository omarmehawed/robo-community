import "server-only";
import { randomUUID } from "node:crypto";
import { after } from "next/server";
import {
  AccountStatus,
  AuditResult,
  BroadcastTelegramStatus,
  InAppDeliveryStatus,
  MembershipStatus,
  NotificationAudienceType,
  NotificationBroadcastStatus,
  NotificationCategory,
  type Prisma,
} from "@/generated/prisma/client";
import { AuthorizationError, NotFoundError, ValidationError } from "@/lib/errors";
import { buildPaginationMeta, type PaginationMeta } from "@/lib/pagination";
import { getPrismaClient } from "@/lib/prisma";
import { getBaseUrl } from "@/lib/seo/metadata";
import { recordAuditEvent } from "@/modules/audit";
import {
  assertPermission,
  getPermissionScope,
  isSuperAdmin,
  PERMISSIONS,
  type AuthPrincipal,
} from "@/modules/rbac";
import { enqueueTelegramDelivery, processTelegramOutboxBatch } from "@/modules/telegram-server";
import {
  buildSafeTelegramBroadcastHtml,
  resolveLocalizedNotificationText,
  validateNotificationActionUrl,
} from "./notification-validation";

export interface BroadcastRequestMeta {
  ipAddress?: string | null;
  userAgent?: string | null;
}

export interface AudienceSelectionInput {
  audienceType: NotificationAudienceType;
  committeeId?: string | null | undefined;
  selectedUserIds?: string[] | undefined;
}

export interface CreateBroadcastInput extends AudienceSelectionInput {
  idempotencyKey?: string | undefined;
  titleEn: string;
  titleAr: string;
  bodyEn: string;
  bodyAr: string;
  actionLabelEn?: string | null | undefined;
  actionLabelAr?: string | null | undefined;
  actionUrl?: string | null | undefined;
  inAppEnabled: boolean;
  telegramEnabled: boolean;
}

export interface AudiencePickerCommittee {
  id: string;
  code: string;
  nameEn: string;
  nameAr: string;
  activeMemberCount: number;
}

export interface AudiencePickerUser {
  id: string;
  displayName: string;
  username: string;
  email: string | null;
  avatarFileId: string | null;
  systemRole: string;
  functionalRole: string | null;
  committeeId: string | null;
  committeeNameEn: string | null;
  committeeNameAr: string | null;
  memberCode: string | null;
  status: AccountStatus;
  telegramLinked: boolean;
}

export interface ResolvedRecipientInternal {
  userId: string;
  displayName: string;
  username: string;
  email: string | null;
  avatarFileId: string | null;
  committeeId: string | null;
  committeeNameEn: string | null;
  committeeNameAr: string | null;
  preferredLocale: "en" | "ar";
  telegramChatId: bigint | null;
  telegramDisabledByPref: boolean;
}

export interface AudiencePreviewSummary {
  audienceType: NotificationAudienceType;
  committee: { id: string; code: string; nameEn: string; nameAr: string } | null;
  totalIntended: number;
  eligibleActiveCount: number;
  excludedCount: number;
  telegramLinkedEligibleCount: number;
  telegramNotLinkedCount: number;
  telegramDisabledCount: number;
  recipientsPreview: Array<{
    userId: string;
    displayName: string;
    username: string;
    committeeNameEn: string | null;
    committeeNameAr: string | null;
    telegramEligibility: "ELIGIBLE" | "NOT_LINKED" | "DISABLED_BY_PREFERENCE";
  }>;
}

export interface BroadcastHistoryItem {
  id: string;
  titleEn: string;
  titleAr: string;
  audienceType: NotificationAudienceType;
  status: NotificationBroadcastStatus;
  inAppEnabled: boolean;
  telegramEnabled: boolean;
  totalRecipients: number;
  inAppCreatedCount: number;
  telegramSentCount: number;
  telegramFailedCount: number;
  telegramSkippedCount: number;
  createdAt: Date;
  completedAt: Date | null;
  createdByName: string;
  createdByUsername: string;
}

export interface BroadcastDeliveryReport {
  broadcast: {
    id: string;
    titleEn: string;
    titleAr: string;
    bodyEn: string;
    bodyAr: string;
    actionLabelEn: string | null;
    actionLabelAr: string | null;
    actionUrl: string | null;
    audienceType: NotificationAudienceType;
    audienceCriteria: unknown;
    inAppEnabled: boolean;
    telegramEnabled: boolean;
    status: NotificationBroadcastStatus;
    totalRecipients: number;
    inAppCreatedCount: number;
    telegramQueuedCount: number;
    telegramSentCount: number;
    telegramFailedCount: number;
    telegramSkippedCount: number;
    createdAt: Date;
    queuedAt: Date;
    completedAt: Date | null;
    createdByName: string;
    createdByUsername: string;
  };
  recipients: Array<{
    id: string;
    userId: string;
    displayName: string;
    username: string;
    committeeNameSnapshot: string | null;
    inAppStatus: InAppDeliveryStatus;
    inAppReadAt: Date | null;
    telegramStatus: BroadcastTelegramStatus;
    telegramAttemptCount: number;
    telegramSentAt: Date | null;
    lastTelegramAttemptAt: Date | null;
    safeFailureCode: string | null;
  }>;
  retryableFailedCount: number;
}

function assertAudienceScope(
  actor: AuthPrincipal,
  permissionKey:
    typeof PERMISSIONS.NOTIFICATION_MESSAGES_CREATE | typeof PERMISSIONS.NOTIFICATION_MESSAGES_SEND,
  input: AudienceSelectionInput,
): void {
  assertPermission(actor, permissionKey);
  if (isSuperAdmin(actor)) return;

  const scope = getPermissionScope(actor, permissionKey);
  if (scope === "GLOBAL") return;

  if (scope === "COMMITTEE") {
    if (!actor.activeCommitteeId) {
      throw new AuthorizationError(
        "No active committee assignment for committee-scoped broadcasts.",
      );
    }
    if (
      input.audienceType !== NotificationAudienceType.ENTIRE_COMMITTEE &&
      input.audienceType !== NotificationAudienceType.SELECTED_COMMITTEE_MEMBERS
    ) {
      throw new AuthorizationError(
        "Your permission scope only allows targeting your own committee.",
      );
    }
    if (input.committeeId !== actor.activeCommitteeId) {
      throw new AuthorizationError(
        "You can only send notification messages to your own committee.",
      );
    }
    return;
  }

  throw new AuthorizationError("Insufficient permission scope for Notification Messages.");
}

export async function getAudiencePickerData(actor: AuthPrincipal): Promise<{
  committees: AudiencePickerCommittee[];
  activeUsers: AudiencePickerUser[];
  canTargetGlobal: boolean;
  restrictedCommitteeId: string | null;
}> {
  assertPermission(actor, PERMISSIONS.NOTIFICATION_MESSAGES_VIEW);

  const scope = isSuperAdmin(actor)
    ? "GLOBAL"
    : (getPermissionScope(actor, PERMISSIONS.NOTIFICATION_MESSAGES_SEND) ??
      getPermissionScope(actor, PERMISSIONS.NOTIFICATION_MESSAGES_CREATE) ??
      getPermissionScope(actor, PERMISSIONS.NOTIFICATION_MESSAGES_VIEW));

  const canTargetGlobal = scope === "GLOBAL";
  const restrictedCommitteeId = !canTargetGlobal ? actor.activeCommitteeId : null;

  const prisma = getPrismaClient();
  const [committees, users, linkedTelegramRows] = await Promise.all([
    prisma.committee.findMany({
      where: {
        isActive: true,
        ...(restrictedCommitteeId ? { id: restrictedCommitteeId } : {}),
      },
      orderBy: { nameEn: "asc" },
      select: {
        id: true,
        code: true,
        nameEn: true,
        nameAr: true,
        memberships: {
          where: {
            endedAt: null,
            member: {
              status: MembershipStatus.ACTIVE,
              user: { status: AccountStatus.ACTIVE },
            },
          },
          select: { memberId: true },
        },
      },
    }),
    prisma.user.findMany({
      where: {
        status: AccountStatus.ACTIVE,
        ...(restrictedCommitteeId
          ? {
              memberProfile: {
                status: MembershipStatus.ACTIVE,
                OR: [
                  {
                    committeeMemberships: {
                      some: { endedAt: null, committeeId: restrictedCommitteeId },
                    },
                  },
                  {
                    functionalRoleAssignments: {
                      some: { endedAt: null, committeeId: restrictedCommitteeId },
                    },
                  },
                ],
              },
            }
          : {}),
      },
      orderBy: { displayName: "asc" },
      take: 500,
      select: {
        id: true,
        displayName: true,
        username: true,
        email: true,
        avatarFileId: true,
        systemRole: true,
        status: true,
        memberProfile: {
          select: {
            memberCode: true,
            status: true,
            committeeMemberships: {
              where: { endedAt: null },
              take: 1,
              include: { committee: { select: { id: true, nameEn: true, nameAr: true } } },
            },
            functionalRoleAssignments: {
              where: { endedAt: null },
              take: 1,
              select: { roleKey: true, committeeId: true },
            },
          },
        },
      },
    }),
    prisma.telegramMemberLink.findMany({
      where: { unlinkedAt: null },
      select: { userId: true },
    }),
  ]);

  const linkedSet = new Set(linkedTelegramRows.map((r) => r.userId));

  return {
    committees: committees.map((c) => ({
      id: c.id,
      code: c.code,
      nameEn: c.nameEn,
      nameAr: c.nameAr,
      activeMemberCount: new Set(c.memberships.map((m) => m.memberId)).size,
    })),
    activeUsers: users.map((u) => {
      const activeMembership = u.memberProfile?.committeeMemberships[0] ?? null;
      const activeRole = u.memberProfile?.functionalRoleAssignments[0] ?? null;
      return {
        id: u.id,
        displayName: u.displayName,
        username: u.username,
        email: u.email,
        avatarFileId: u.avatarFileId,
        systemRole: u.systemRole,
        functionalRole: activeRole?.roleKey ?? null,
        committeeId: activeMembership?.committee.id ?? activeRole?.committeeId ?? null,
        committeeNameEn: activeMembership?.committee.nameEn ?? null,
        committeeNameAr: activeMembership?.committee.nameAr ?? null,
        memberCode: u.memberProfile?.memberCode ?? null,
        status: u.status,
        telegramLinked: linkedSet.has(u.id),
      };
    }),
    canTargetGlobal,
    restrictedCommitteeId,
  };
}

async function resolveEligibleAudienceServerSide(input: AudienceSelectionInput): Promise<{
  committee: { id: string; code: string; nameEn: string; nameAr: string } | null;
  totalIntended: number;
  excludedCount: number;
  recipients: ResolvedRecipientInternal[];
}> {
  const prisma = getPrismaClient();

  let committee: { id: string; code: string; nameEn: string; nameAr: string } | null = null;
  if (
    input.audienceType === NotificationAudienceType.ENTIRE_COMMITTEE ||
    input.audienceType === NotificationAudienceType.SELECTED_COMMITTEE_MEMBERS
  ) {
    if (!input.committeeId) {
      throw new ValidationError("Please select a committee.");
    }
    const found = await prisma.committee.findUnique({
      where: { id: input.committeeId },
      select: { id: true, code: true, nameEn: true, nameAr: true, isActive: true },
    });
    if (!found || !found.isActive) {
      throw new ValidationError("Selected committee is invalid or inactive.");
    }
    committee = { id: found.id, code: found.code, nameEn: found.nameEn, nameAr: found.nameAr };
  }

  let where: Prisma.UserWhereInput = { status: AccountStatus.ACTIVE };
  let totalIntended = 0;

  if (input.audienceType === NotificationAudienceType.ALL_ACTIVE_USERS) {
    where = { status: AccountStatus.ACTIVE };
    totalIntended = await prisma.user.count();
  } else if (input.audienceType === NotificationAudienceType.ENTIRE_COMMITTEE && committee) {
    where = {
      status: AccountStatus.ACTIVE,
      memberProfile: {
        status: MembershipStatus.ACTIVE,
        OR: [
          { committeeMemberships: { some: { endedAt: null, committeeId: committee.id } } },
          { functionalRoleAssignments: { some: { endedAt: null, committeeId: committee.id } } },
        ],
      },
    };
    totalIntended = await prisma.user.count({
      where: {
        memberProfile: {
          OR: [
            { committeeMemberships: { some: { endedAt: null, committeeId: committee.id } } },
            { functionalRoleAssignments: { some: { endedAt: null, committeeId: committee.id } } },
          ],
        },
      },
    });
  } else if (input.audienceType === NotificationAudienceType.SELECTED_USERS) {
    const uniqueIds = Array.from(
      new Set((input.selectedUserIds ?? []).map((id) => id.trim()).filter(Boolean)),
    );
    if (uniqueIds.length === 0) {
      throw new ValidationError("Select at least one active user.");
    }
    totalIntended = uniqueIds.length;
    where = {
      id: { in: uniqueIds },
      status: AccountStatus.ACTIVE,
    };
  } else if (
    input.audienceType === NotificationAudienceType.SELECTED_COMMITTEE_MEMBERS &&
    committee
  ) {
    const uniqueIds = Array.from(
      new Set((input.selectedUserIds ?? []).map((id) => id.trim()).filter(Boolean)),
    );
    if (uniqueIds.length === 0) {
      throw new ValidationError("Select at least one eligible committee member.");
    }
    totalIntended = uniqueIds.length;
    where = {
      id: { in: uniqueIds },
      status: AccountStatus.ACTIVE,
      memberProfile: {
        status: MembershipStatus.ACTIVE,
        OR: [
          { committeeMemberships: { some: { endedAt: null, committeeId: committee.id } } },
          { functionalRoleAssignments: { some: { endedAt: null, committeeId: committee.id } } },
        ],
      },
    };
  }

  const users = await prisma.user.findMany({
    where,
    orderBy: [{ displayName: "asc" }, { id: "asc" }],
    select: {
      id: true,
      displayName: true,
      username: true,
      email: true,
      avatarFileId: true,
      preference: { select: { locale: true } },
      memberProfile: {
        select: {
          committeeMemberships: {
            where: { endedAt: null },
            take: 1,
            include: { committee: { select: { id: true, nameEn: true, nameAr: true } } },
          },
        },
      },
    },
  });

  const userIds = users.map((u) => u.id);
  const [tgLinks, tgDisabledPrefs] =
    userIds.length > 0
      ? await Promise.all([
          prisma.telegramMemberLink.findMany({
            where: { userId: { in: userIds }, unlinkedAt: null },
            select: { userId: true, telegramChatId: true },
          }),
          prisma.memberNotificationPreference.findMany({
            where: {
              userId: { in: userIds },
              category: NotificationCategory.GENERAL_ANNOUNCEMENT,
              enabled: false,
            },
            select: { userId: true },
          }),
        ])
      : [[], []];

  const tgLinkByUser = new Map(tgLinks.map((l) => [l.userId, l.telegramChatId]));
  const tgDisabledSet = new Set(tgDisabledPrefs.map((p) => p.userId));

  // Strictly deduplicate by userId
  const seen = new Set<string>();
  const recipients: ResolvedRecipientInternal[] = [];
  for (const u of users) {
    if (seen.has(u.id)) continue;
    seen.add(u.id);
    const activeMembership = u.memberProfile?.committeeMemberships[0] ?? null;
    recipients.push({
      userId: u.id,
      displayName: u.displayName,
      username: u.username,
      email: u.email,
      avatarFileId: u.avatarFileId,
      committeeId: committee?.id ?? activeMembership?.committee.id ?? null,
      committeeNameEn: committee?.nameEn ?? activeMembership?.committee.nameEn ?? null,
      committeeNameAr: committee?.nameAr ?? activeMembership?.committee.nameAr ?? null,
      preferredLocale: u.preference?.locale === "ar" ? "ar" : "en",
      telegramChatId: tgLinkByUser.get(u.id) ?? null,
      telegramDisabledByPref: tgDisabledSet.has(u.id),
    });
  }

  const excludedCount = Math.max(0, totalIntended - recipients.length);
  return { committee, totalIntended, excludedCount, recipients };
}

export async function previewBroadcastAudience(
  actor: AuthPrincipal,
  input: AudienceSelectionInput,
): Promise<AudiencePreviewSummary> {
  assertAudienceScope(actor, PERMISSIONS.NOTIFICATION_MESSAGES_CREATE, input);

  const resolved = await resolveEligibleAudienceServerSide(input);
  let telegramLinkedEligibleCount = 0;
  let telegramNotLinkedCount = 0;
  let telegramDisabledCount = 0;

  const recipientsPreview = resolved.recipients.map((r) => {
    let telegramEligibility: "ELIGIBLE" | "NOT_LINKED" | "DISABLED_BY_PREFERENCE";
    if (!r.telegramChatId) {
      telegramEligibility = "NOT_LINKED";
      telegramNotLinkedCount += 1;
    } else if (r.telegramDisabledByPref) {
      telegramEligibility = "DISABLED_BY_PREFERENCE";
      telegramDisabledCount += 1;
    } else {
      telegramEligibility = "ELIGIBLE";
      telegramLinkedEligibleCount += 1;
    }
    return {
      userId: r.userId,
      displayName: r.displayName,
      username: r.username,
      committeeNameEn: r.committeeNameEn,
      committeeNameAr: r.committeeNameAr,
      telegramEligibility,
    };
  });

  return {
    audienceType: input.audienceType,
    committee: resolved.committee,
    totalIntended: resolved.totalIntended,
    eligibleActiveCount: resolved.recipients.length,
    excludedCount: resolved.excludedCount,
    telegramLinkedEligibleCount,
    telegramNotLinkedCount,
    telegramDisabledCount,
    recipientsPreview: recipientsPreview.slice(0, 100),
  };
}

export async function createAndQueueBroadcast(
  actor: AuthPrincipal,
  input: CreateBroadcastInput,
  meta: BroadcastRequestMeta,
): Promise<{
  broadcastId: string;
  totalRecipients: number;
  inAppCreatedCount: number;
  telegramQueuedCount: number;
  telegramSkippedCount: number;
}> {
  assertAudienceScope(actor, PERMISSIONS.NOTIFICATION_MESSAGES_SEND, input);

  const titleEn = input.titleEn.trim();
  const titleAr = input.titleAr.trim();
  const bodyEn = input.bodyEn.trim();
  const bodyAr = input.bodyAr.trim();

  if (!titleEn && !titleAr) {
    throw new ValidationError("Provide a message title in English and/or Arabic.");
  }
  if (!bodyEn && !bodyAr) {
    throw new ValidationError("Provide a message body in English and/or Arabic.");
  }
  if (titleEn.length > 160 || titleAr.length > 160) {
    throw new ValidationError("Message title must be at most 160 characters.");
  }
  if (!input.inAppEnabled && !input.telegramEnabled) {
    throw new ValidationError("At least one delivery channel must be enabled.");
  }

  const finalTitleEn = titleEn || titleAr;
  const finalTitleAr = titleAr || titleEn;
  const finalBodyEn = bodyEn || bodyAr;
  const finalBodyAr = bodyAr || bodyEn;

  const actionUrl = validateNotificationActionUrl(input.actionUrl);
  const actionLabelEn = input.actionLabelEn?.trim()
    ? input.actionLabelEn.trim().slice(0, 64)
    : null;
  const actionLabelAr = input.actionLabelAr?.trim()
    ? input.actionLabelAr.trim().slice(0, 64)
    : null;

  if (actionUrl && !actionLabelEn && !actionLabelAr) {
    throw new ValidationError("Provide an action button label when an action URL is specified.");
  }

  // Validate Telegram message length strictly before queueing (never silently truncate)
  if (input.telegramEnabled) {
    buildSafeTelegramBroadcastHtml(finalTitleEn, finalBodyEn);
    buildSafeTelegramBroadcastHtml(finalTitleAr, finalBodyAr);
  }

  const prisma = getPrismaClient();
  const idempotencyKey = (input.idempotencyKey?.trim() || randomUUID()).slice(0, 120);

  const existing = await prisma.notificationBroadcast.findUnique({
    where: { idempotencyKey },
    select: {
      id: true,
      totalRecipients: true,
      inAppCreatedCount: true,
      telegramQueuedCount: true,
      telegramSkippedCount: true,
    },
  });
  if (existing) {
    return {
      broadcastId: existing.id,
      totalRecipients: existing.totalRecipients,
      inAppCreatedCount: existing.inAppCreatedCount,
      telegramQueuedCount: existing.telegramQueuedCount,
      telegramSkippedCount: existing.telegramSkippedCount,
    };
  }

  const resolved = await resolveEligibleAudienceServerSide(input);
  if (resolved.recipients.length === 0) {
    throw new ValidationError("No eligible active recipients matched the selected audience.");
  }

  const baseUrl = getBaseUrl().replace(/\/$/, "");
  const resolvedTelegramActionUrl =
    actionUrl && actionUrl.startsWith("/") ? `${baseUrl}${actionUrl}` : actionUrl;

  let telegramQueuedCount = 0;
  let telegramSkippedCount = 0;

  const telegramQueuePayload: Array<{
    recipientId: string;
    userId: string;
    chatId: bigint;
    html: string;
    actionLabel: string | null;
    actionUrl: string | null;
  }> = [];

  const createdBroadcast = await prisma.$transaction(
    async (tx) => {
      const broadcast = await tx.notificationBroadcast.create({
        data: {
          idempotencyKey,
          titleEn: finalTitleEn,
          titleAr: finalTitleAr,
          bodyEn: finalBodyEn,
          bodyAr: finalBodyAr,
          actionLabelEn,
          actionLabelAr,
          actionUrl,
          audienceType: input.audienceType,
          audienceCriteria: {
            committeeId: resolved.committee?.id ?? null,
            committeeNameEn: resolved.committee?.nameEn ?? null,
            selectedUserCount: input.selectedUserIds?.length ?? null,
          },
          inAppEnabled: input.inAppEnabled,
          telegramEnabled: input.telegramEnabled,
          status: input.telegramEnabled
            ? NotificationBroadcastStatus.QUEUED
            : NotificationBroadcastStatus.COMPLETED,
          totalRecipients: resolved.recipients.length,
          inAppCreatedCount: input.inAppEnabled ? resolved.recipients.length : 0,
          createdById: actor.userId,
          ...(!input.telegramEnabled ? { completedAt: new Date() } : {}),
        },
        select: { id: true },
      });

      for (const r of resolved.recipients) {
        let tgStatus: BroadcastTelegramStatus = BroadcastTelegramStatus.SKIPPED_DISABLED;
        if (input.telegramEnabled) {
          if (!r.telegramChatId) {
            tgStatus = BroadcastTelegramStatus.SKIPPED_NOT_LINKED;
            telegramSkippedCount += 1;
          } else if (r.telegramDisabledByPref) {
            tgStatus = BroadcastTelegramStatus.SKIPPED_DISABLED;
            telegramSkippedCount += 1;
          } else {
            tgStatus = BroadcastTelegramStatus.QUEUED;
            telegramQueuedCount += 1;
          }
        } else {
          telegramSkippedCount += 1;
        }

        const recipientRow = await tx.notificationBroadcastRecipient.create({
          data: {
            broadcastId: broadcast.id,
            userId: r.userId,
            committeeId: r.committeeId,
            committeeNameSnapshot: r.committeeNameEn,
            preferredLocale: r.preferredLocale,
            inAppStatus: InAppDeliveryStatus.CREATED,
            telegramStatus: tgStatus,
          },
          select: { id: true },
        });

        if (input.inAppEnabled) {
          await tx.inAppNotification.create({
            data: {
              userId: r.userId,
              broadcastId: broadcast.id,
              broadcastRecipientId: recipientRow.id,
              category: "committeeAnnouncements",
              titleEn: finalTitleEn,
              titleAr: finalTitleAr,
              bodyEn: finalBodyEn,
              bodyAr: finalBodyAr,
              actionLabelEn,
              actionLabelAr,
              actionUrl,
            },
          });
        }

        if (tgStatus === BroadcastTelegramStatus.QUEUED && r.telegramChatId) {
          const localized = resolveLocalizedNotificationText(
            {
              titleEn: finalTitleEn,
              titleAr: finalTitleAr,
              bodyEn: finalBodyEn,
              bodyAr: finalBodyAr,
              actionLabelEn,
              actionLabelAr,
            },
            r.preferredLocale,
          );
          const html = buildSafeTelegramBroadcastHtml(localized.title, localized.body);
          telegramQueuePayload.push({
            recipientId: recipientRow.id,
            userId: r.userId,
            chatId: r.telegramChatId,
            html,
            actionLabel: localized.actionLabel,
            actionUrl: resolvedTelegramActionUrl,
          });
        }
      }

      const finalStatus =
        telegramQueuedCount > 0
          ? NotificationBroadcastStatus.QUEUED
          : NotificationBroadcastStatus.COMPLETED;

      await tx.notificationBroadcast.update({
        where: { id: broadcast.id },
        data: {
          telegramQueuedCount,
          telegramSkippedCount,
          status: finalStatus,
          ...(telegramQueuedCount === 0 ? { completedAt: new Date() } : {}),
        },
      });

      return broadcast;
    },
    { maxWait: 5000, timeout: 15000 },
  );

  // Enqueue durable PostgreSQL Telegram Outbox entries (strict idempotency keys)
  for (const job of telegramQueuePayload) {
    await enqueueTelegramDelivery({
      idempotencyKey: `broadcast:${createdBroadcast.id}:recipient:${job.recipientId}:g0`,
      category: NotificationCategory.GENERAL_ANNOUNCEMENT,
      recipientUserId: job.userId,
      destinationChatId: job.chatId,
      broadcastRecipientId: job.recipientId,
      contentSnapshot: job.html,
      actionLabel: job.actionLabel,
      actionUrl: job.actionUrl,
      maxAttempts: 5,
    });
  }

  await recordAuditEvent({
    actorUserId: actor.userId,
    action: "NOTIFICATION_BROADCAST_QUEUED",
    targetType: "NotificationBroadcast",
    targetId: createdBroadcast.id,
    result: AuditResult.SUCCESS,
    ipAddress: meta.ipAddress ?? null,
    userAgent: meta.userAgent ?? null,
    metadata: {
      audienceType: input.audienceType,
      committeeId: resolved.committee?.id ?? null,
      totalRecipients: resolved.recipients.length,
      inAppEnabled: input.inAppEnabled,
      telegramEnabled: input.telegramEnabled,
      telegramQueuedCount,
      telegramSkippedCount,
    },
  });

  // Process first batch asynchronously via Next.js `after()` (Vercel-compatible);
  // any remaining queued deliveries are swept reliably by `/api/internal/telegram/dispatch`.
  if (telegramQueuePayload.length > 0) {
    try {
      after(async () => {
        await processTelegramOutboxBatch(20);
      });
    } catch {
      // Outside Next.js request lifecycle (e.g. unit tests / scripts) — outbox remains durably queued.
    }
  }

  return {
    broadcastId: createdBroadcast.id,
    totalRecipients: resolved.recipients.length,
    inAppCreatedCount: input.inAppEnabled ? resolved.recipients.length : 0,
    telegramQueuedCount,
    telegramSkippedCount,
  };
}

export async function listBroadcastHistory(
  actor: AuthPrincipal,
  query: {
    q?: string | undefined;
    status?: NotificationBroadcastStatus | undefined;
    audienceType?: NotificationAudienceType | undefined;
    page?: number | undefined;
    pageSize?: number | undefined;
  } = {},
): Promise<{ items: BroadcastHistoryItem[]; pagination: PaginationMeta }> {
  assertPermission(actor, PERMISSIONS.NOTIFICATION_MESSAGES_VIEW_HISTORY);

  const prisma = getPrismaClient();
  const page = Math.max(1, Math.floor(query.page ?? 1));
  const pageSize = Math.min(50, Math.max(5, Math.floor(query.pageSize ?? 15)));
  const skip = (page - 1) * pageSize;

  const where: Prisma.NotificationBroadcastWhereInput = {};
  if (query.q?.trim()) {
    const q = query.q.trim();
    where.OR = [
      { titleEn: { contains: q, mode: "insensitive" } },
      { titleAr: { contains: q, mode: "insensitive" } },
      { bodyEn: { contains: q, mode: "insensitive" } },
    ];
  }
  if (query.status) where.status = query.status;
  if (query.audienceType) where.audienceType = query.audienceType;

  const [total, rows] = await Promise.all([
    prisma.notificationBroadcast.count({ where }),
    prisma.notificationBroadcast.findMany({
      where,
      orderBy: [{ createdAt: "desc" }, { id: "asc" }],
      skip,
      take: pageSize,
      include: {
        createdBy: { select: { displayName: true, username: true } },
      },
    }),
  ]);

  return {
    items: rows.map((r) => ({
      id: r.id,
      titleEn: r.titleEn,
      titleAr: r.titleAr,
      audienceType: r.audienceType,
      status: r.status,
      inAppEnabled: r.inAppEnabled,
      telegramEnabled: r.telegramEnabled,
      totalRecipients: r.totalRecipients,
      inAppCreatedCount: r.inAppCreatedCount,
      telegramSentCount: r.telegramSentCount,
      telegramFailedCount: r.telegramFailedCount,
      telegramSkippedCount: r.telegramSkippedCount,
      createdAt: r.createdAt,
      completedAt: r.completedAt,
      createdByName: r.createdBy.displayName,
      createdByUsername: r.createdBy.username,
    })),
    pagination: buildPaginationMeta(total, page, pageSize),
  };
}

export async function getBroadcastDeliveryReport(
  actor: AuthPrincipal,
  broadcastId: string,
): Promise<BroadcastDeliveryReport> {
  assertPermission(actor, PERMISSIONS.NOTIFICATION_MESSAGES_VIEW_DELIVERY_REPORTS);

  const prisma = getPrismaClient();
  const broadcast = await prisma.notificationBroadcast.findUnique({
    where: { id: broadcastId },
    include: {
      createdBy: { select: { displayName: true, username: true } },
      recipients: {
        orderBy: [{ telegramStatus: "asc" }, { createdAt: "asc" }],
        include: {
          user: { select: { displayName: true, username: true } },
          inAppNotification: { select: { readAt: true } },
        },
      },
    },
  });

  if (!broadcast) {
    throw new NotFoundError("Notification broadcast not found.");
  }

  const retryableFailedCount = broadcast.recipients.filter(
    (r) => r.telegramStatus === BroadcastTelegramStatus.FAILED,
  ).length;

  return {
    broadcast: {
      id: broadcast.id,
      titleEn: broadcast.titleEn,
      titleAr: broadcast.titleAr,
      bodyEn: broadcast.bodyEn,
      bodyAr: broadcast.bodyAr,
      actionLabelEn: broadcast.actionLabelEn,
      actionLabelAr: broadcast.actionLabelAr,
      actionUrl: broadcast.actionUrl,
      audienceType: broadcast.audienceType,
      audienceCriteria: broadcast.audienceCriteria,
      inAppEnabled: broadcast.inAppEnabled,
      telegramEnabled: broadcast.telegramEnabled,
      status: broadcast.status,
      totalRecipients: broadcast.totalRecipients,
      inAppCreatedCount: broadcast.inAppCreatedCount,
      telegramQueuedCount: broadcast.telegramQueuedCount,
      telegramSentCount: broadcast.telegramSentCount,
      telegramFailedCount: broadcast.telegramFailedCount,
      telegramSkippedCount: broadcast.telegramSkippedCount,
      createdAt: broadcast.createdAt,
      queuedAt: broadcast.queuedAt,
      completedAt: broadcast.completedAt,
      createdByName: broadcast.createdBy.displayName,
      createdByUsername: broadcast.createdBy.username,
    },
    recipients: broadcast.recipients.map((r) => ({
      id: r.id,
      userId: r.userId,
      displayName: r.user.displayName,
      username: r.user.username,
      committeeNameSnapshot: r.committeeNameSnapshot,
      inAppStatus: r.inAppStatus,
      inAppReadAt: r.inAppNotification?.readAt ?? r.inAppReadAt,
      telegramStatus: r.telegramStatus,
      telegramAttemptCount: r.telegramAttemptCount,
      telegramSentAt: r.telegramSentAt,
      lastTelegramAttemptAt: r.lastTelegramAttemptAt,
      safeFailureCode: r.safeFailureCode,
    })),
    retryableFailedCount,
  };
}

/**
 * Retries ONLY eligible FAILED Telegram deliveries for a broadcast.
 * Never resends SENT deliveries, never creates duplicate In-App notifications.
 */
export async function retryFailedTelegramDeliveries(
  actor: AuthPrincipal,
  broadcastId: string,
  meta: BroadcastRequestMeta,
): Promise<{ requeuedCount: number }> {
  assertPermission(actor, PERMISSIONS.NOTIFICATION_MESSAGES_RETRY_FAILED);

  const prisma = getPrismaClient();
  const broadcast = await prisma.notificationBroadcast.findUnique({
    where: { id: broadcastId },
    include: {
      recipients: {
        where: { telegramStatus: BroadcastTelegramStatus.FAILED },
      },
    },
  });

  if (!broadcast) {
    throw new NotFoundError("Notification broadcast not found.");
  }
  if (!broadcast.telegramEnabled || broadcast.recipients.length === 0) {
    return { requeuedCount: 0 };
  }

  const userIds = broadcast.recipients.map((r) => r.userId);
  const links = await prisma.telegramMemberLink.findMany({
    where: { userId: { in: userIds }, unlinkedAt: null },
    select: { userId: true, telegramChatId: true },
  });
  const chatByUser = new Map(links.map((l) => [l.userId, l.telegramChatId]));

  const baseUrl = getBaseUrl().replace(/\/$/, "");
  const resolvedTelegramActionUrl =
    broadcast.actionUrl && broadcast.actionUrl.startsWith("/")
      ? `${baseUrl}${broadcast.actionUrl}`
      : broadcast.actionUrl;

  let requeuedCount = 0;
  const retryStamp = Date.now();

  for (const r of broadcast.recipients) {
    const chatId = chatByUser.get(r.userId);
    if (!chatId) {
      await prisma.notificationBroadcastRecipient.update({
        where: { id: r.id },
        data: { telegramStatus: BroadcastTelegramStatus.SKIPPED_NOT_LINKED },
      });
      continue;
    }

    const localized = resolveLocalizedNotificationText(
      {
        titleEn: broadcast.titleEn,
        titleAr: broadcast.titleAr,
        bodyEn: broadcast.bodyEn,
        bodyAr: broadcast.bodyAr,
        actionLabelEn: broadcast.actionLabelEn,
        actionLabelAr: broadcast.actionLabelAr,
      },
      r.preferredLocale,
    );
    const html = buildSafeTelegramBroadcastHtml(localized.title, localized.body);

    await enqueueTelegramDelivery({
      idempotencyKey: `broadcast:${broadcast.id}:recipient:${r.id}:retry:${retryStamp}`,
      category: NotificationCategory.GENERAL_ANNOUNCEMENT,
      recipientUserId: r.userId,
      destinationChatId: chatId,
      broadcastRecipientId: r.id,
      contentSnapshot: html,
      actionLabel: localized.actionLabel,
      actionUrl: resolvedTelegramActionUrl,
      maxAttempts: 3,
    });

    await prisma.notificationBroadcastRecipient.update({
      where: { id: r.id },
      data: {
        telegramStatus: BroadcastTelegramStatus.QUEUED,
        safeFailureCode: null,
      },
    });
    requeuedCount += 1;
  }

  if (requeuedCount > 0) {
    await prisma.notificationBroadcast.update({
      where: { id: broadcast.id },
      data: { status: NotificationBroadcastStatus.SENDING },
    });

    try {
      after(async () => {
        await processTelegramOutboxBatch(20);
      });
    } catch {
      // Outbox remains durably queued.
    }
  }

  await recordAuditEvent({
    actorUserId: actor.userId,
    action: "NOTIFICATION_BROADCAST_FAILED_RETRIED",
    targetType: "NotificationBroadcast",
    targetId: broadcast.id,
    result: AuditResult.SUCCESS,
    ipAddress: meta.ipAddress ?? null,
    userAgent: meta.userAgent ?? null,
    metadata: { requeuedCount },
  });

  return { requeuedCount };
}

export async function listOwnPersistentInAppNotifications(
  userId: string,
  limit = 20,
): Promise<{
  items: Array<{
    id: string;
    category: string;
    titleEn: string;
    titleAr: string;
    bodyEn: string;
    bodyAr: string;
    actionLabelEn: string | null;
    actionLabelAr: string | null;
    actionUrl: string | null;
    readAt: Date | null;
    createdAt: Date;
  }>;
  unreadCount: number;
}> {
  const prisma = getPrismaClient();
  const [items, unreadCount] = await Promise.all([
    prisma.inAppNotification.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      take: Math.min(50, Math.max(1, limit)),
      select: {
        id: true,
        category: true,
        titleEn: true,
        titleAr: true,
        bodyEn: true,
        bodyAr: true,
        actionLabelEn: true,
        actionLabelAr: true,
        actionUrl: true,
        readAt: true,
        createdAt: true,
      },
    }),
    prisma.inAppNotification.count({
      where: { userId, readAt: null },
    }),
  ]);

  return { items, unreadCount };
}

export async function markOwnInAppNotificationRead(
  userId: string,
  notificationId: string,
): Promise<void> {
  const prisma = getPrismaClient();
  const now = new Date();
  const updated = await prisma.inAppNotification.updateMany({
    where: { id: notificationId, userId, readAt: null },
    data: { readAt: now },
  });
  if (updated.count > 0) {
    const row = await prisma.inAppNotification.findUnique({
      where: { id: notificationId },
      select: { broadcastRecipientId: true },
    });
    if (row?.broadcastRecipientId) {
      await prisma.notificationBroadcastRecipient.updateMany({
        where: { id: row.broadcastRecipientId, inAppReadAt: null },
        data: { inAppReadAt: now },
      });
    }
  }
}

export async function markAllOwnInAppNotificationsRead(userId: string): Promise<void> {
  const prisma = getPrismaClient();
  const now = new Date();
  await prisma.$transaction([
    prisma.inAppNotification.updateMany({
      where: { userId, readAt: null },
      data: { readAt: now },
    }),
    prisma.notificationBroadcastRecipient.updateMany({
      where: { userId, inAppReadAt: null },
      data: { inAppReadAt: now },
    }),
  ]);
}
