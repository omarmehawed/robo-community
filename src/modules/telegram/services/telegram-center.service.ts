import "server-only";
import { randomUUID } from "node:crypto";
import { after } from "next/server";
import {
  AccountStatus,
  AuditResult,
  type DeliveryStatus,
  NotificationCategory,
  type Prisma,
  type TelegramTemplateCategory,
  type TelegramTemplateLanguage,
} from "@/generated/prisma/client";
import { ConflictError, NotFoundError, ValidationError } from "@/lib/errors";
import { buildPaginationMeta, type PaginationMeta } from "@/lib/pagination";
import { getPrismaClient } from "@/lib/prisma";
import { getBaseUrl } from "@/lib/seo/metadata";
import { parseUserAgentSummary } from "@/lib/user-agent";
import { recordAuditEvent } from "@/modules/audit";
import { assertPermission, isSuperAdmin, PERMISSIONS, type AuthPrincipal } from "@/modules/rbac";
import { enqueueTelegramDelivery, processTelegramOutboxBatch } from "./outbox.service";
import { getSafeTelegramBotConfigSummary } from "./telegram-config.service";
import { renderSingleLanguageTemplate } from "./telegram-template-renderer";

export interface TelegramCenterMeta {
  ipAddress?: string | null;
  userAgent?: string | null;
}

export interface TelegramCenterOverview {
  bot: {
    integrationEnabled: boolean;
    connectionStatus: string;
    botUsername: string | null;
    botDisplayName: string | null;
    botTelegramId: string | null;
    hasToken: boolean;
    lastHealthCheckAt: Date | null;
    lastWebhookUpdateAt: Date | null;
  };
  stats: {
    linkedAccountsCount: number;
    activeUsersCount: number;
    deliveriesCount: number;
    securityEventsCount: number;
    templatesCount: number;
    broadcastsCount: number;
  };
}

export async function getTelegramCenterOverview(
  actor: AuthPrincipal,
): Promise<TelegramCenterOverview> {
  if (
    !isSuperAdmin(actor) &&
    !actor.permissions.includes(PERMISSIONS.TELEGRAM_VIEW) &&
    !actor.permissions.includes(PERMISSIONS.TELEGRAM_CONFIG_VIEW) &&
    !actor.permissions.includes(PERMISSIONS.NOTIFICATION_MESSAGES_VIEW)
  ) {
    assertPermission(actor, PERMISSIONS.TELEGRAM_VIEW);
  }

  const prisma = getPrismaClient();
  const [
    botSummary,
    linkedAccountsCount,
    activeUsersCount,
    deliveriesCount,
    securityEventsCount,
    templatesCount,
    broadcastsCount,
  ] = await Promise.all([
    getSafeTelegramBotConfigSummary(),
    prisma.telegramMemberLink.count({ where: { unlinkedAt: null } }),
    prisma.user.count({ where: { status: AccountStatus.ACTIVE } }),
    prisma.telegramDelivery.count(),
    prisma.telegramSecurityEvent.count(),
    prisma.telegramMessageTemplate.count(),
    prisma.notificationBroadcast.count(),
  ]);

  return {
    bot: {
      integrationEnabled: botSummary.integrationEnabled,
      connectionStatus: botSummary.connectionStatus,
      botUsername: botSummary.botUsername,
      botDisplayName: botSummary.botDisplayName,
      botTelegramId: botSummary.botTelegramId,
      hasToken: botSummary.hasBotToken,
      lastHealthCheckAt: botSummary.lastHealthCheckAt,
      lastWebhookUpdateAt: botSummary.lastWebhookUpdateAt,
    },
    stats: {
      linkedAccountsCount,
      activeUsersCount,
      deliveriesCount,
      securityEventsCount,
      templatesCount,
      broadcastsCount,
    },
  };
}

export async function listTelegramDeliveriesLog(
  actor: AuthPrincipal,
  query: {
    q?: string | undefined;
    status?: DeliveryStatus | undefined;
    category?: NotificationCategory | undefined;
    templateKey?: string | undefined;
    from?: string | undefined;
    to?: string | undefined;
    page?: number | undefined;
    pageSize?: number | undefined;
  } = {},
): Promise<{
  items: Array<{
    id: string;
    idempotencyKey: string;
    category: NotificationCategory;
    templateKey: string | null;
    eventKey: string | null;
    titleSnapshot: string | null;
    contentPreview: string;
    contentSnapshot: string;
    status: DeliveryStatus;
    attemptCount: number;
    maxAttempts: number;
    errorCategory: string;
    safeErrorMessage: string | null;
    createdAt: Date;
    lastAttemptAt: Date | null;
    completedAt: Date | null;
    recipientName: string | null;
    recipientUsername: string | null;
    telegramUsername: string | null;
  }>;
  pagination: PaginationMeta;
}> {
  if (!isSuperAdmin(actor)) {
    assertPermission(actor, PERMISSIONS.TELEGRAM_DELIVERIES_VIEW);
  }

  const prisma = getPrismaClient();
  const page = Math.max(1, Math.floor(query.page ?? 1));
  const pageSize = Math.min(50, Math.max(10, Math.floor(query.pageSize ?? 20)));
  const skip = (page - 1) * pageSize;

  const where: Prisma.TelegramDeliveryWhereInput = {};
  if (query.status) where.status = query.status;
  if (query.category) where.category = query.category;
  if (query.templateKey?.trim()) where.templateKey = query.templateKey.trim();

  if (query.from || query.to) {
    const createdAt: Prisma.DateTimeFilter = {};
    if (query.from) {
      const d = new Date(query.from);
      if (!Number.isNaN(d.getTime())) createdAt.gte = d;
    }
    if (query.to) {
      const d = new Date(query.to);
      if (!Number.isNaN(d.getTime())) {
        d.setHours(23, 59, 59, 999);
        createdAt.lte = d;
      }
    }
    if (createdAt.gte || createdAt.lte) where.createdAt = createdAt;
  }

  if (query.q?.trim()) {
    const q = query.q.trim();
    const matchingUsers = await prisma.user.findMany({
      where: {
        OR: [
          { displayName: { contains: q, mode: "insensitive" } },
          { username: { contains: q, mode: "insensitive" } },
        ],
      },
      select: { id: true },
      take: 50,
    });
    const matchedUserIds = matchingUsers.map((u) => u.id);
    where.OR = [
      { idempotencyKey: { contains: q, mode: "insensitive" } },
      { templateKey: { contains: q, mode: "insensitive" } },
      { eventKey: { contains: q, mode: "insensitive" } },
      { contentSnapshot: { contains: q, mode: "insensitive" } },
      ...(matchedUserIds.length > 0 ? [{ recipientUserId: { in: matchedUserIds } }] : []),
    ];
  }

  const [total, rows] = await Promise.all([
    prisma.telegramDelivery.count({ where }),
    prisma.telegramDelivery.findMany({
      where,
      orderBy: [{ createdAt: "desc" }, { id: "asc" }],
      skip,
      take: pageSize,
    }),
  ]);

  const userIds = Array.from(
    new Set(rows.map((r) => r.recipientUserId).filter((id): id is string => Boolean(id))),
  );
  const [users, links] =
    userIds.length > 0
      ? await Promise.all([
          prisma.user.findMany({
            where: { id: { in: userIds } },
            select: { id: true, displayName: true, username: true },
          }),
          prisma.telegramMemberLink.findMany({
            where: { userId: { in: userIds } },
            select: { userId: true, telegramUsernameSnapshot: true },
          }),
        ])
      : [[], []];

  const userById = new Map(users.map((u) => [u.id, u]));
  const tgUsernameByUser = new Map(links.map((l) => [l.userId, l.telegramUsernameSnapshot]));

  return {
    items: rows.map((r) => {
      const u = r.recipientUserId ? userById.get(r.recipientUserId) : null;
      const plainPreview = r.contentSnapshot
        .replace(/<[^>]+>/g, " ")
        .replace(/\s+/g, " ")
        .trim();
      return {
        id: r.id,
        idempotencyKey: r.idempotencyKey,
        category: r.category,
        templateKey: r.templateKey,
        eventKey: r.eventKey,
        titleSnapshot: r.titleSnapshot,
        contentPreview: plainPreview.slice(0, 140),
        contentSnapshot: r.contentSnapshot,
        status: r.status,
        attemptCount: r.attemptCount,
        maxAttempts: r.maxAttempts,
        errorCategory: r.errorCategory,
        safeErrorMessage: r.safeErrorMessage,
        createdAt: r.createdAt,
        lastAttemptAt: r.lastAttemptAt,
        completedAt: r.completedAt,
        recipientName: u?.displayName ?? null,
        recipientUsername: u?.username ?? null,
        telegramUsername: r.recipientUserId
          ? (tgUsernameByUser.get(r.recipientUserId) ?? null)
          : null,
      };
    }),
    pagination: buildPaginationMeta(total, page, pageSize),
  };
}

export async function retryTelegramDeliveryById(
  actor: AuthPrincipal,
  deliveryId: string,
  meta: TelegramCenterMeta,
): Promise<void> {
  if (!isSuperAdmin(actor)) {
    assertPermission(actor, PERMISSIONS.TELEGRAM_DELIVERIES_RETRY);
  }

  const prisma = getPrismaClient();
  const delivery = await prisma.telegramDelivery.findUnique({ where: { id: deliveryId } });
  if (!delivery) {
    throw new NotFoundError("Telegram delivery record not found.");
  }
  if (delivery.status !== "FAILED") {
    throw new ConflictError("Only FAILED deliveries can be retried.");
  }

  await prisma.telegramDelivery.update({
    where: { id: delivery.id },
    data: {
      status: "QUEUED",
      nextRetryAt: new Date(),
      maxAttempts: delivery.attemptCount + 3,
      processingLeaseAt: null,
      safeErrorMessage: null,
    },
  });

  await recordAuditEvent({
    actorUserId: actor.userId,
    action: "ADMIN_TELEGRAM_DELIVERY_RETRIED",
    targetType: "TelegramDelivery",
    targetId: delivery.id,
    result: AuditResult.SUCCESS,
    ipAddress: meta.ipAddress ?? null,
    userAgent: meta.userAgent ?? null,
  });

  try {
    after(async () => {
      await processTelegramOutboxBatch(10);
    });
  } catch {
    // Outbox remains durably queued.
  }
}

export async function listLinkedTelegramAccounts(
  actor: AuthPrincipal,
  query: { q?: string | undefined; status?: "LINKED" | "UNLINKED" | "ALL" | undefined } = {},
) {
  if (!isSuperAdmin(actor)) {
    assertPermission(actor, PERMISSIONS.TELEGRAM_LINKED_ACCOUNTS_VIEW);
  }

  const prisma = getPrismaClient();
  const statusFilter = query.status ?? "LINKED";
  const where: Prisma.TelegramMemberLinkWhereInput =
    statusFilter === "LINKED"
      ? { unlinkedAt: null }
      : statusFilter === "UNLINKED"
        ? { unlinkedAt: { not: null } }
        : {};

  const links = await prisma.telegramMemberLink.findMany({
    where,
    orderBy: { linkedAt: "desc" },
    take: 200,
  });

  const userIds = links.map((l) => l.userId);
  const users =
    userIds.length > 0
      ? await prisma.user.findMany({
          where: { id: { in: userIds } },
          select: {
            id: true,
            displayName: true,
            username: true,
            email: true,
            avatarFileId: true,
            systemRole: true,
            memberProfile: {
              select: {
                functionalRoleAssignments: {
                  where: { endedAt: null },
                  take: 1,
                  select: { roleKey: true },
                },
                committeeMemberships: {
                  where: { endedAt: null },
                  take: 1,
                  include: { committee: { select: { nameEn: true, nameAr: true } } },
                },
              },
            },
          },
        })
      : [];

  const userById = new Map(users.map((u) => [u.id, u]));
  const q = query.q?.trim().toLowerCase() ?? "";

  return links
    .map((link) => {
      const user = userById.get(link.userId);
      const rawTgId = link.telegramUserId.toString();
      const maskedTgId = isSuperAdmin(actor)
        ? rawTgId
        : `${rawTgId.slice(0, 3)}••••${rawTgId.slice(-2)}`;
      return {
        id: link.id,
        userId: link.userId,
        displayName: user?.displayName ?? "Unknown User",
        username: user?.username ?? "unknown",
        email: user?.email ?? null,
        avatarFileId: user?.avatarFileId ?? null,
        systemRole: user?.systemRole ?? "STUDENT",
        functionalRole: user?.memberProfile?.functionalRoleAssignments[0]?.roleKey ?? null,
        committeeNameEn: user?.memberProfile?.committeeMemberships[0]?.committee.nameEn ?? null,
        telegramUsername: link.telegramUsernameSnapshot,
        telegramUserIdDisplay: maskedTgId,
        isLinked: link.unlinkedAt === null,
        linkedAt: link.linkedAt,
        unlinkedAt: link.unlinkedAt,
      };
    })
    .filter((row) => {
      if (!q) return true;
      return (
        row.displayName.toLowerCase().includes(q) ||
        row.username.toLowerCase().includes(q) ||
        (row.telegramUsername ?? "").toLowerCase().includes(q)
      );
    });
}

export async function adminUnlinkTelegramAccount(
  actor: AuthPrincipal,
  userId: string,
  meta: TelegramCenterMeta,
): Promise<void> {
  if (!isSuperAdmin(actor)) {
    assertPermission(actor, PERMISSIONS.TELEGRAM_LINKED_ACCOUNTS_UNLINK);
  }

  const prisma = getPrismaClient();
  const link = await prisma.telegramMemberLink.findUnique({ where: { userId } });
  if (!link || link.unlinkedAt !== null) {
    throw new NotFoundError("Active Telegram link not found for this user.");
  }

  await prisma.telegramMemberLink.update({
    where: { id: link.id },
    data: { unlinkedAt: new Date(), telegramOidcSub: null },
  });

  await recordAuditEvent({
    actorUserId: actor.userId,
    action: "ADMIN_TELEGRAM_ACCOUNT_UNLINKED",
    targetType: "User",
    targetId: userId,
    result: AuditResult.SUCCESS,
    ipAddress: meta.ipAddress ?? null,
    userAgent: meta.userAgent ?? null,
    metadata: { preservedDeliveryHistory: true },
  });
}

export async function listTelegramSecurityEvents(
  actor: AuthPrincipal,
  query: {
    q?: string | undefined;
    category?: TelegramTemplateCategory | undefined;
    eventKey?: string | undefined;
    page?: number | undefined;
    pageSize?: number | undefined;
  } = {},
) {
  if (!isSuperAdmin(actor)) {
    assertPermission(actor, PERMISSIONS.TELEGRAM_SECURITY_VIEW);
  }

  const prisma = getPrismaClient();
  const page = Math.max(1, Math.floor(query.page ?? 1));
  const pageSize = Math.min(50, Math.max(10, Math.floor(query.pageSize ?? 20)));
  const skip = (page - 1) * pageSize;

  const where: Prisma.TelegramSecurityEventWhereInput = {};
  if (query.category) where.category = query.category;
  if (query.eventKey?.trim()) where.eventKey = query.eventKey.trim();

  if (query.q?.trim()) {
    const q = query.q.trim();
    const matchingUsers = await prisma.user.findMany({
      where: {
        OR: [
          { displayName: { contains: q, mode: "insensitive" } },
          { username: { contains: q, mode: "insensitive" } },
          { email: { contains: q, mode: "insensitive" } },
        ],
      },
      select: { id: true },
      take: 50,
    });
    const ids = matchingUsers.map((u) => u.id);
    where.OR = [
      { eventKey: { contains: q, mode: "insensitive" } },
      { ipAddress: { contains: q, mode: "insensitive" } },
      ...(ids.length > 0 ? [{ affectedUserId: { in: ids } }, { actorUserId: { in: ids } }] : []),
    ];
  }

  const [total, rows] = await Promise.all([
    prisma.telegramSecurityEvent.count({ where }),
    prisma.telegramSecurityEvent.findMany({
      where,
      orderBy: [{ createdAt: "desc" }, { id: "asc" }],
      skip,
      take: pageSize,
    }),
  ]);

  const userIds = Array.from(
    new Set(
      rows
        .flatMap((r) => [r.affectedUserId, r.actorUserId])
        .filter((id): id is string => Boolean(id)),
    ),
  );
  const deliveryIds = Array.from(
    new Set(rows.map((r) => r.telegramDeliveryId).filter((id): id is string => Boolean(id))),
  );

  const [users, deliveries] = await Promise.all([
    userIds.length > 0
      ? prisma.user.findMany({
          where: { id: { in: userIds } },
          select: { id: true, displayName: true, username: true },
        })
      : [],
    deliveryIds.length > 0
      ? prisma.telegramDelivery.findMany({
          where: { id: { in: deliveryIds } },
          select: { id: true, status: true },
        })
      : [],
  ]);

  const userById = new Map(users.map((u) => [u.id, u]));
  const deliveryById = new Map(deliveries.map((d) => [d.id, d]));

  return {
    items: rows.map((r) => ({
      id: r.id,
      eventKey: r.eventKey,
      category: r.category,
      affectedUserName: r.affectedUserId
        ? (userById.get(r.affectedUserId)?.displayName ?? null)
        : null,
      affectedUsername: r.affectedUserId
        ? (userById.get(r.affectedUserId)?.username ?? null)
        : null,
      actorName: r.actorUserId ? (userById.get(r.actorUserId)?.displayName ?? null) : null,
      actorUsername: r.actorUserId ? (userById.get(r.actorUserId)?.username ?? null) : null,
      ipAddress: r.ipAddress,
      deviceSummary: r.deviceSummary,
      previousState: r.previousState,
      newState: r.newState,
      metadata: r.metadata,
      telegramDeliveryId: r.telegramDeliveryId,
      telegramDeliveryStatus: r.telegramDeliveryId
        ? (deliveryById.get(r.telegramDeliveryId)?.status ?? null)
        : null,
      createdAt: r.createdAt,
    })),
    pagination: buildPaginationMeta(total, page, pageSize),
  };
}

export async function listTelegramMessageTemplates(
  actor: AuthPrincipal,
  query: { q?: string | undefined; category?: TelegramTemplateCategory | undefined } = {},
) {
  if (!isSuperAdmin(actor)) {
    assertPermission(actor, PERMISSIONS.TELEGRAM_TEMPLATES_VIEW);
  }

  const prisma = getPrismaClient();
  const where: Prisma.TelegramMessageTemplateWhereInput = {};
  if (query.category) where.category = query.category;
  if (query.q?.trim()) {
    const q = query.q.trim();
    where.OR = [
      { templateKey: { contains: q, mode: "insensitive" } },
      { eventKey: { contains: q, mode: "insensitive" } },
      { title: { contains: q, mode: "insensitive" } },
      { body: { contains: q, mode: "insensitive" } },
    ];
  }

  const rows = await prisma.telegramMessageTemplate.findMany({
    where,
    orderBy: [{ category: "asc" }, { templateKey: "asc" }],
  });

  return rows.map((r) => ({
    id: r.id,
    templateKey: r.templateKey,
    eventKey: r.eventKey,
    category: r.category,
    language: r.language,
    title: r.title,
    body: r.body,
    defaultTitle: r.defaultTitle,
    defaultBody: r.defaultBody,
    supportedVariables: Array.isArray(r.supportedVariables)
      ? r.supportedVariables.filter((v): v is string => typeof v === "string")
      : [],
    triggerModule: r.triggerModule,
    isEnabled: r.isEnabled,
    isTriggerActive: r.isTriggerActive,
    updatedAt: r.updatedAt,
  }));
}

export async function updateTelegramMessageTemplate(
  actor: AuthPrincipal,
  templateId: string,
  input: {
    language?: TelegramTemplateLanguage | undefined;
    title?: string | undefined;
    body?: string | undefined;
    isEnabled?: boolean | undefined;
    restoreDefault?: boolean | undefined;
  },
  meta: TelegramCenterMeta,
): Promise<{ templateKey: string }> {
  if (!isSuperAdmin(actor)) {
    assertPermission(actor, PERMISSIONS.TELEGRAM_TEMPLATES_MANAGE);
  }

  const prisma = getPrismaClient();
  const existing = await prisma.telegramMessageTemplate.findUnique({ where: { id: templateId } });
  if (!existing) {
    throw new NotFoundError("Telegram message template not found.");
  }

  const supportedVars = Array.isArray(existing.supportedVariables)
    ? existing.supportedVariables.filter((v): v is string => typeof v === "string")
    : [];

  let nextLanguage = existing.language;
  let nextTitle = existing.title;
  let nextBody = existing.body;
  const nextEnabled = input.isEnabled ?? existing.isEnabled;

  if (input.restoreDefault) {
    nextLanguage = "AR";
    nextTitle = existing.defaultTitle;
    nextBody = existing.defaultBody;
  } else {
    if (input.language === "AR" || input.language === "EN") {
      nextLanguage = input.language;
    }
    if (input.title !== undefined) nextTitle = input.title.trim();
    if (input.body !== undefined) nextBody = input.body.trim();
  }

  if (nextTitle.length < 2 || nextTitle.length > 200) {
    throw new ValidationError("Template title must be between 2 and 200 characters.");
  }
  if (nextBody.length < 4) {
    throw new ValidationError("Template body must be at least 4 characters.");
  }

  // Validate that edited template only references declared variables!
  const sampleVars: Record<string, string> = {};
  for (const v of supportedVars) {
    sampleVars[v] = v.endsWith("_url") ? "https://robo.community/preview" : "sample";
  }
  renderSingleLanguageTemplate(
    {
      templateKey: existing.templateKey,
      language: nextLanguage,
      title: nextTitle,
      body: nextBody,
      supportedVariables: supportedVars,
      isEnabled: true,
    },
    sampleVars,
  );

  await prisma.telegramMessageTemplate.update({
    where: { id: existing.id },
    data: {
      language: nextLanguage,
      title: nextTitle,
      body: nextBody,
      isEnabled: nextEnabled,
    },
  });

  await recordAuditEvent({
    actorUserId: actor.userId,
    action: input.restoreDefault
      ? "TELEGRAM_TEMPLATE_RESTORED_DEFAULT"
      : "TELEGRAM_TEMPLATE_UPDATED",
    targetType: "TelegramMessageTemplate",
    targetId: existing.templateKey,
    result: AuditResult.SUCCESS,
    ipAddress: meta.ipAddress ?? null,
    userAgent: meta.userAgent ?? null,
    metadata: {
      templateKey: existing.templateKey,
      language: nextLanguage,
      isEnabled: nextEnabled,
    },
  });

  return { templateKey: existing.templateKey };
}

/**
 * Centralized server-side system event dispatcher:
 * 1. Independently records TelegramSecurityEvent (if security/auth/permission event).
 * 2. Loads the single-language DB template by templateKey.
 * 3. Renders strictly in the template's configured language (AR or EN).
 * 4. Enqueues durable TelegramDelivery for each linked eligible recipient.
 * Never throws into or rolls back the calling business transaction.
 */
export async function dispatchSystemTelegramEvent(input: {
  templateKey: string;
  eventKey: string;
  category: TelegramTemplateCategory;
  notificationCategory: NotificationCategory;
  recipientUserIds: string[];
  affectedUserId?: string | null;
  actorUserId?: string | null;
  variables: Record<string, string | number | null | undefined>;
  ipAddress?: string | null;
  userAgent?: string | null;
  previousState?: Prisma.InputJsonValue | null;
  newState?: Prisma.InputJsonValue | null;
  metadata?: Prisma.InputJsonValue | null;
  recordSecurityEvent?: boolean;
  idempotencySeed?: string;
}): Promise<void> {
  try {
    const prisma = getPrismaClient();
    const deviceSummary = parseUserAgentSummary(input.userAgent).summary;

    let securityEventId: string | null = null;
    if (input.recordSecurityEvent) {
      const secEvent = await prisma.telegramSecurityEvent.create({
        data: {
          eventKey: input.eventKey,
          category: input.category,
          affectedUserId: input.affectedUserId ?? null,
          actorUserId: input.actorUserId ?? null,
          ipAddress: input.ipAddress ?? null,
          userAgent: input.userAgent ? input.userAgent.slice(0, 512) : null,
          deviceSummary,
          ...(input.previousState ? { previousState: input.previousState } : {}),
          ...(input.newState ? { newState: input.newState } : {}),
          ...(input.metadata ? { metadata: input.metadata } : {}),
        },
        select: { id: true },
      });
      securityEventId = secEvent.id;
    }

    const template = await prisma.telegramMessageTemplate.findUnique({
      where: { templateKey: input.templateKey },
    });
    if (!template || !template.isEnabled) {
      return;
    }

    const supportedVars = Array.isArray(template.supportedVariables)
      ? template.supportedVariables.filter((v): v is string => typeof v === "string")
      : [];

    const rendered = renderSingleLanguageTemplate(
      {
        templateKey: template.templateKey,
        language: template.language,
        title: template.title,
        body: template.body,
        supportedVariables: supportedVars,
        isEnabled: template.isEnabled,
      },
      input.variables,
    );

    const uniqueRecipientIds = Array.from(new Set(input.recipientUserIds.filter(Boolean)));
    if (uniqueRecipientIds.length === 0) return;

    const [links, disabledPrefs] = await Promise.all([
      prisma.telegramMemberLink.findMany({
        where: { userId: { in: uniqueRecipientIds }, unlinkedAt: null },
        select: { userId: true, telegramChatId: true },
      }),
      prisma.memberNotificationPreference.findMany({
        where: {
          userId: { in: uniqueRecipientIds },
          category: input.notificationCategory,
          enabled: false,
        },
        select: { userId: true },
      }),
    ]);

    const disabledSet = new Set(disabledPrefs.map((p) => p.userId));
    const seed = input.idempotencySeed ?? randomUUID();
    let firstDeliveryId: string | null = null;

    for (const link of links) {
      if (disabledSet.has(link.userId)) continue;
      const delivery = await enqueueTelegramDelivery({
        idempotencyKey: `sys:${input.templateKey}:${link.userId}:${seed}`,
        category: input.notificationCategory,
        recipientUserId: link.userId,
        destinationChatId: link.telegramChatId,
        templateKey: template.templateKey,
        eventKey: input.eventKey,
        titleSnapshot: rendered.title,
        contentSnapshot: rendered.html,
        maxAttempts: 5,
      });
      if (!firstDeliveryId) firstDeliveryId = delivery.id;
    }

    if (securityEventId && firstDeliveryId) {
      await prisma.telegramSecurityEvent.update({
        where: { id: securityEventId },
        data: { telegramDeliveryId: firstDeliveryId },
      });
    }

    if (firstDeliveryId) {
      try {
        after(async () => {
          await processTelegramOutboxBatch(10);
        });
      } catch {
        // Outbox remains durably queued.
      }
    }
  } catch {
    // Delivery/template errors must NEVER break or roll back committed business transactions.
  }
}

/**
 * Atomic, concurrent-safe 10/20/30 recruitment application milestone trigger.
 */
export async function checkAndTriggerRecruitmentMilestone(
  cycleId: string,
  campaignName: string,
  threshold = 10,
): Promise<void> {
  try {
    const prisma = getPrismaClient();
    const totalApplications = await prisma.recruitmentApplication.count({
      where: { cycleId },
    });
    if (totalApplications === 0 || totalApplications % threshold !== 0) {
      return;
    }
    const milestoneNumber = Math.floor(totalApplications / threshold);

    // Atomic uniqueness guard prevents duplicate milestone notifications under concurrency
    try {
      await prisma.recruitmentMilestoneLog.create({
        data: { cycleId, milestoneNumber, totalApplications },
      });
    } catch {
      return; // Already triggered by a concurrent request
    }

    const admins = await prisma.user.findMany({
      where: { status: AccountStatus.ACTIVE, systemRole: "SUPER_ADMIN" },
      select: { id: true },
    });

    const baseUrl = getBaseUrl().replace(/\/$/, "");
    await dispatchSystemTelegramEvent({
      templateKey: "RECRUITMENT_APPLICATION_MILESTONE",
      eventKey: "recruitment.application.milestone",
      category: "RECRUITMENT",
      notificationCategory: NotificationCategory.RECRUITMENT,
      recipientUserIds: admins.map((a) => a.id),
      variables: {
        total_applications: totalApplications,
        new_applications_count: threshold,
        milestone_number: milestoneNumber,
        campaign_name: campaignName,
        recruitment_dashboard_url: `${baseUrl}/en/admin/recruitment`,
        timestamp: new Date().toISOString(),
      },
      idempotencySeed: `cycle:${cycleId}:m:${milestoneNumber}`,
    });
  } catch {
    // Non-fatal
  }
}
