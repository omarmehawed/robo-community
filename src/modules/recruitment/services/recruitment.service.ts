import "server-only";
import { z } from "zod";
import {
  AccountStatus,
  type ApplicationStatus,
  AuditResult,
  FunctionalRoleKey,
  type RecruitmentCycleStatus,
  SystemRole,
} from "@/generated/prisma/client";
import { ConflictError, NotFoundError, ValidationError } from "@/lib/errors";
import { buildPaginationMeta, normalizePagination } from "@/lib/pagination";
import { getPrismaClient } from "@/lib/prisma";
import { recordAuditEvent } from "@/modules/audit";
import { generateOpaqueToken, hashOpaqueToken } from "@/modules/auth-server";
import {
  assertPermission,
  can,
  PERMISSIONS,
  resolveQueryScope,
  type AuthPrincipal,
} from "@/modules/rbac";
import { checkAndTriggerRecruitmentMilestone } from "@/modules/telegram-server";

const ACTIVATION_TOKEN_TTL_MS = 48 * 60 * 60 * 1000;

export const createCycleSchema = z.object({
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .min(3)
    .max(80)
    .regex(/^[a-z0-9-]+$/),
  titleEn: z.string().trim().min(3).max(160),
  titleAr: z.string().trim().min(3).max(160),
  descriptionEn: z.string().trim().min(10).max(2000),
  descriptionAr: z.string().trim().min(10).max(2000),
  opensAt: z.string().min(1),
  closesAt: z.string().min(1),
  status: z
    .enum(["DRAFT", "SCHEDULED", "OPEN", "CLOSED", "COMPLETED", "CANCELLED"])
    .default("DRAFT"),
});

export const publicApplicationSchema = z.object({
  cycleId: z.string().uuid(),
  applicantFullName: z.string().trim().min(3).max(120),
  applicantEmail: z.string().trim().email().max(254),
  applicantPhone: z.string().trim().min(7).max(32),
  universityName: z.string().trim().max(140).optional().or(z.literal("")),
  academicYear: z.string().trim().max(64).optional().or(z.literal("")),
  preferredCommitteeId: z.string().uuid(),
  experience: z.string().trim().max(2000).optional().or(z.literal("")),
  skills: z.string().trim().max(1000).optional().or(z.literal("")),
  motivation: z.string().trim().min(20).max(3000),
  consent: z.literal(true),
});

export function isCycleAcceptingApplications(
  cycle: { status: RecruitmentCycleStatus; opensAt: Date; closesAt: Date },
  now = new Date(),
): boolean {
  return cycle.status === "OPEN" && cycle.opensAt <= now && cycle.closesAt >= now;
}

export async function getActivePublicRecruitmentCycle() {
  try {
    const prisma = getPrismaClient();
    const now = new Date();
    const cycle = await prisma.recruitmentCycle.findFirst({
      where: {
        status: "OPEN",
        opensAt: { lte: now },
        closesAt: { gte: now },
      },
      orderBy: { opensAt: "desc" },
    });
    if (!cycle) return null;

    const committees = await prisma.committee.findMany({
      where: { isActive: true },
      orderBy: { code: "asc" },
      select: { id: true, slug: true, code: true, nameEn: true, nameAr: true },
    });
    return { cycle, committees };
  } catch {
    return null;
  }
}

export async function submitPublicApplication(
  rawInput: z.infer<typeof publicApplicationSchema>,
  meta: { ipAddress?: string | null; userAgent?: string | null },
) {
  const parsed = publicApplicationSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new ValidationError(parsed.error.issues[0]?.message ?? "Invalid application details.");
  }

  const data = parsed.data;
  const prisma = getPrismaClient();
  const cycle = await prisma.recruitmentCycle.findUnique({ where: { id: data.cycleId } });
  if (!cycle || !isCycleAcceptingApplications(cycle)) {
    throw new ConflictError("This recruitment cycle is not currently accepting applications.");
  }

  const now = new Date();
  const created = await prisma.$transaction(async (tx) => {
    const app = await tx.recruitmentApplication.create({
      data: {
        cycleId: cycle.id,
        applicantFullName: data.applicantFullName,
        applicantEmail: data.applicantEmail.toLowerCase(),
        applicantPhone: data.applicantPhone,
        universityName: data.universityName || null,
        academicYear: data.academicYear || null,
        preferredCommitteeId: data.preferredCommitteeId,
        experience: data.experience || null,
        skills: data.skills || null,
        motivation: data.motivation,
        consentAcceptedAt: now,
        status: "SUBMITTED",
      },
    });

    await tx.applicationStatusHistory.create({
      data: {
        applicationId: app.id,
        previousStatus: null,
        newStatus: "SUBMITTED",
        note: "Public application submitted",
      },
    });

    return app;
  });

  await recordAuditEvent({
    action: "RECRUITMENT_APPLICATION_SUBMITTED",
    targetType: "RecruitmentApplication",
    targetId: created.id,
    result: AuditResult.SUCCESS,
    ipAddress: meta.ipAddress ?? null,
    userAgent: meta.userAgent ?? null,
    metadata: { cycleId: cycle.id, preferredCommitteeId: data.preferredCommitteeId },
  });

  await checkAndTriggerRecruitmentMilestone(cycle.id, cycle.titleAr || cycle.titleEn);

  return created;
}

export async function getRecruitmentDashboardData(
  actor: AuthPrincipal,
  query?: { page?: number; pageSize?: number },
) {
  const canViewCycles = can(actor, PERMISSIONS.RECRUITMENT_CYCLES_VIEW);
  const canViewApps = can(actor, PERMISSIONS.RECRUITMENT_APPLICATIONS_VIEW);
  if (!canViewCycles && !canViewApps) {
    assertPermission(actor, PERMISSIONS.RECRUITMENT_CYCLES_VIEW);
  }

  const appScope = canViewApps
    ? resolveQueryScope(actor, PERMISSIONS.RECRUITMENT_APPLICATIONS_VIEW)
    : null;
  const { page, pageSize, skip, take } = normalizePagination({
    page: query?.page,
    pageSize: query?.pageSize,
  });

  const appWhere =
    appScope?.mode === "COMMITTEE" ? { preferredCommitteeId: appScope.committeeId } : {};

  const prisma = getPrismaClient();
  const [cycles, appStatusCounts, applications, committees] = await Promise.all([
    canViewCycles
      ? prisma.recruitmentCycle.findMany({ orderBy: { createdAt: "desc" } })
      : Promise.resolve([]),
    appScope
      ? prisma.recruitmentApplication.groupBy({
          by: ["status"],
          where: appWhere,
          _count: { _all: true },
        })
      : Promise.resolve([]),
    appScope
      ? prisma.recruitmentApplication.findMany({
          where: appWhere,
          orderBy: [{ createdAt: "desc" }, { id: "desc" }],
          skip,
          take,
          select: {
            id: true,
            cycleId: true,
            applicantFullName: true,
            applicantEmail: true,
            applicantPhone: true,
            preferredCommitteeId: true,
            status: true,
            onboardedMemberId: true,
            onboardedUserId: true,
            createdAt: true,
            cycle: { select: { titleEn: true, titleAr: true } },
          },
        })
      : Promise.resolve([]),
    prisma.committee.findMany({
      orderBy: { code: "asc" },
      select: { id: true, slug: true, code: true, nameEn: true, nameAr: true },
    }),
  ]);

  let totalApplications = 0;
  let underReview = 0;
  let shortlisted = 0;
  let accepted = 0;
  let rejected = 0;
  for (const row of appStatusCounts) {
    const c = row._count._all;
    totalApplications += c;
    if (row.status === "UNDER_REVIEW") underReview = c;
    else if (row.status === "SHORTLISTED") shortlisted = c;
    else if (row.status === "ACCEPTED") accepted = c;
    else if (row.status === "REJECTED") rejected = c;
  }

  const committeeMap = new Map(committees.map((c) => [c.id, c]));
  const pagination = buildPaginationMeta(totalApplications, page, pageSize);

  return {
    stats: {
      activeCycles: cycles.filter((c) => c.status === "OPEN").length,
      totalApplications,
      underReview,
      shortlisted,
      accepted,
      rejected,
    },
    pagination,
    cycles,
    applications: applications.map((a) => ({
      ...a,
      preferredCommittee: committeeMap.get(a.preferredCommitteeId) ?? null,
    })),
    committees,
  };
}

export async function createRecruitmentCycle(
  actor: AuthPrincipal,
  rawInput: z.infer<typeof createCycleSchema>,
  meta: { ipAddress?: string | null; userAgent?: string | null },
) {
  assertPermission(actor, PERMISSIONS.RECRUITMENT_CYCLES_MANAGE);

  const parsed = createCycleSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new ValidationError(parsed.error.issues[0]?.message ?? "Invalid cycle configuration.");
  }

  const opensAt = new Date(parsed.data.opensAt);
  const closesAt = new Date(parsed.data.closesAt);
  if (Number.isNaN(opensAt.getTime()) || Number.isNaN(closesAt.getTime()) || closesAt <= opensAt) {
    throw new ValidationError("Closing date must be after opening date.");
  }

  const prisma = getPrismaClient();
  const existing = await prisma.recruitmentCycle.findUnique({ where: { slug: parsed.data.slug } });
  if (existing) throw new ConflictError("A recruitment cycle with this slug already exists.");

  const created = await prisma.recruitmentCycle.create({
    data: {
      slug: parsed.data.slug,
      titleEn: parsed.data.titleEn,
      titleAr: parsed.data.titleAr,
      descriptionEn: parsed.data.descriptionEn,
      descriptionAr: parsed.data.descriptionAr,
      opensAt,
      closesAt,
      status: parsed.data.status,
      availableCommitteeSlugs: ["hr", "pr", "sm", "core-tech", "pi", "it", "oc"],
      createdById: actor.userId,
    },
  });

  await recordAuditEvent({
    actorUserId: actor.userId,
    action: "RECRUITMENT_CYCLE_CREATED",
    targetType: "RecruitmentCycle",
    targetId: created.id,
    result: AuditResult.SUCCESS,
    ipAddress: meta.ipAddress ?? null,
    userAgent: meta.userAgent ?? null,
    metadata: { slug: created.slug, status: created.status },
  });

  return created;
}

export async function updateRecruitmentCycleStatus(
  actor: AuthPrincipal,
  cycleId: string,
  status: RecruitmentCycleStatus,
  meta: { ipAddress?: string | null; userAgent?: string | null },
) {
  assertPermission(actor, PERMISSIONS.RECRUITMENT_CYCLES_MANAGE);

  const prisma = getPrismaClient();
  const updated = await prisma.recruitmentCycle.update({
    where: { id: cycleId },
    data: { status },
  });

  await recordAuditEvent({
    actorUserId: actor.userId,
    action: "RECRUITMENT_CYCLE_STATUS_UPDATED",
    targetType: "RecruitmentCycle",
    targetId: cycleId,
    result: AuditResult.SUCCESS,
    ipAddress: meta.ipAddress ?? null,
    userAgent: meta.userAgent ?? null,
    metadata: { status },
  });

  return updated;
}

export async function getApplicationDetail(actor: AuthPrincipal, applicationId: string) {
  const prisma = getPrismaClient();
  const app = await prisma.recruitmentApplication.findUnique({
    where: { id: applicationId },
    include: {
      cycle: true,
      evaluations: { orderBy: { createdAt: "desc" } },
      interviews: { orderBy: { scheduledAt: "desc" } },
      statusHistory: { orderBy: { createdAt: "desc" } },
    },
  });

  if (!app) throw new NotFoundError("Recruitment application not found.");

  assertPermission(actor, PERMISSIONS.RECRUITMENT_APPLICATIONS_VIEW, {
    committeeId: app.preferredCommitteeId,
  });

  const preferredCommittee = await prisma.committee.findUnique({
    where: { id: app.preferredCommitteeId },
  });

  return { app, preferredCommittee };
}

export async function updateApplicationStatus(
  actor: AuthPrincipal,
  input: { applicationId: string; newStatus: ApplicationStatus; note?: string },
  meta: { ipAddress?: string | null; userAgent?: string | null },
) {
  const prisma = getPrismaClient();
  const app = await prisma.recruitmentApplication.findUnique({
    where: { id: input.applicationId },
  });
  if (!app) throw new NotFoundError("Application not found.");

  if (input.newStatus === "ACCEPTED" || input.newStatus === "REJECTED") {
    assertPermission(actor, PERMISSIONS.RECRUITMENT_APPLICATIONS_DECIDE, {
      committeeId: app.preferredCommitteeId,
    });
  } else {
    assertPermission(actor, PERMISSIONS.RECRUITMENT_APPLICATIONS_EVALUATE, {
      committeeId: app.preferredCommitteeId,
    });
  }

  const now = new Date();
  await prisma.$transaction(async (tx) => {
    await tx.recruitmentApplication.update({
      where: { id: app.id },
      data: {
        status: input.newStatus,
        ...(input.newStatus === "ACCEPTED" || input.newStatus === "REJECTED"
          ? { decisionById: actor.userId, decisionAt: now, decisionNotes: input.note || null }
          : {}),
      },
    });

    await tx.applicationStatusHistory.create({
      data: {
        applicationId: app.id,
        previousStatus: app.status,
        newStatus: input.newStatus,
        changedById: actor.userId,
        note: input.note || null,
      },
    });
  });

  await recordAuditEvent({
    actorUserId: actor.userId,
    action: "RECRUITMENT_APPLICATION_STATUS_UPDATED",
    targetType: "RecruitmentApplication",
    targetId: app.id,
    result: AuditResult.SUCCESS,
    ipAddress: meta.ipAddress ?? null,
    userAgent: meta.userAgent ?? null,
    metadata: { previousStatus: app.status, newStatus: input.newStatus },
  });
}

export async function recordApplicationEvaluation(
  actor: AuthPrincipal,
  input: { applicationId: string; overallAssessment: string; privateNotes?: string },
  meta: { ipAddress?: string | null; userAgent?: string | null },
) {
  const prisma = getPrismaClient();
  const app = await prisma.recruitmentApplication.findUnique({
    where: { id: input.applicationId },
    select: { id: true, preferredCommitteeId: true },
  });
  if (!app) throw new NotFoundError("Application not found.");

  assertPermission(actor, PERMISSIONS.RECRUITMENT_APPLICATIONS_EVALUATE, {
    committeeId: app.preferredCommitteeId,
  });

  const created = await prisma.applicationEvaluation.create({
    data: {
      applicationId: app.id,
      reviewerUserId: actor.userId,
      criteriaRatings: { assessment: input.overallAssessment },
      overallAssessment: input.overallAssessment,
      privateNotes: input.privateNotes || null,
    },
  });

  await recordAuditEvent({
    actorUserId: actor.userId,
    action: "RECRUITMENT_EVALUATION_RECORDED",
    targetType: "RecruitmentApplication",
    targetId: app.id,
    result: AuditResult.SUCCESS,
    ipAddress: meta.ipAddress ?? null,
    userAgent: meta.userAgent ?? null,
  });

  return created;
}

export async function scheduleApplicationInterview(
  actor: AuthPrincipal,
  input: {
    applicationId: string;
    scheduledAt: string;
    locationOrMeeting: string;
    privateNotes?: string;
  },
  meta: { ipAddress?: string | null; userAgent?: string | null },
) {
  const prisma = getPrismaClient();
  const app = await prisma.recruitmentApplication.findUnique({
    where: { id: input.applicationId },
    select: { id: true, preferredCommitteeId: true },
  });
  if (!app) throw new NotFoundError("Application not found.");

  assertPermission(actor, PERMISSIONS.RECRUITMENT_INTERVIEWS_MANAGE, {
    committeeId: app.preferredCommitteeId,
  });

  const dt = new Date(input.scheduledAt);
  if (Number.isNaN(dt.getTime())) throw new ValidationError("Invalid interview date/time.");

  const created = await prisma.applicationInterview.create({
    data: {
      applicationId: app.id,
      scheduledAt: dt,
      locationOrMeeting: input.locationOrMeeting,
      interviewerUserId: actor.userId,
      privateNotes: input.privateNotes || null,
    },
  });

  await recordAuditEvent({
    actorUserId: actor.userId,
    action: "RECRUITMENT_INTERVIEW_SCHEDULED",
    targetType: "RecruitmentApplication",
    targetId: app.id,
    result: AuditResult.SUCCESS,
    ipAddress: meta.ipAddress ?? null,
    userAgent: meta.userAgent ?? null,
  });

  return created;
}

function buildDefaultUsername(memberCode: string): string {
  return memberCode
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9._-]/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

/**
 * Transactionally onboards an ACCEPTED applicant into the platform:
 * - Creates a User account (SystemRole.STUDENT, AccountStatus.PENDING_ACTIVATION) + single-use activation token
 * - Creates the linked Member record (MembershipStatus.ACTIVE)
 * - Creates initial MembershipStatusHistory, CommitteeMembership, and COMMITTEE_MEMBER FunctionalRoleAssignment
 * - Links onboardedMemberId & onboardedUserId on RecruitmentApplication to prevent duplicate onboarding.
 */
export async function onboardAcceptedApplicant(
  actor: AuthPrincipal,
  input: {
    applicationId: string;
    memberCode: string;
    username?: string;
    committeeId?: string;
    fullNameEn?: string;
    fullNameAr?: string;
  },
  meta: { ipAddress?: string | null; userAgent?: string | null },
) {
  const prisma = getPrismaClient();
  const app = await prisma.recruitmentApplication.findUnique({
    where: { id: input.applicationId },
  });
  if (!app) throw new NotFoundError("Application not found.");

  const targetCommitteeId = input.committeeId?.trim() || app.preferredCommitteeId;

  assertPermission(actor, PERMISSIONS.RECRUITMENT_APPLICATIONS_ONBOARD, {
    committeeId: targetCommitteeId,
  });

  if (app.status !== "ACCEPTED") {
    throw new ConflictError("Only ACCEPTED applications may be onboarded as members.");
  }
  if (app.onboardedMemberId || app.onboardedUserId) {
    throw new ConflictError("This applicant has already been onboarded.");
  }

  const normalizedCode = input.memberCode.trim().toUpperCase();
  if (normalizedCode.length < 3) {
    throw new ValidationError("Member code must be at least 3 characters.");
  }

  const normalizedUsername = (input.username?.trim() || buildDefaultUsername(normalizedCode))
    .toLowerCase()
    .replace(/[^a-z0-9._-]/g, "");
  if (normalizedUsername.length < 3) {
    throw new ValidationError("Username must be at least 3 characters.");
  }

  const [existingCode, existingUser, committeeMemberRole] = await Promise.all([
    prisma.member.findUnique({ where: { memberCode: normalizedCode } }),
    prisma.user.findUnique({ where: { username: normalizedUsername } }),
    prisma.functionalRole.findUnique({ where: { key: FunctionalRoleKey.COMMITTEE_MEMBER } }),
  ]);

  if (existingCode) throw new ConflictError(`Member ID ${normalizedCode} already exists.`);
  if (existingUser) throw new ConflictError(`Username @${normalizedUsername} is already taken.`);

  const now = new Date();
  const rawToken = generateOpaqueToken(32);
  const tokenHash = hashOpaqueToken(rawToken);
  const expiresAt = new Date(now.getTime() + ACTIVATION_TOKEN_TTL_MS);

  const result = await prisma.$transaction(async (tx) => {
    const user = await tx.user.create({
      data: {
        username: normalizedUsername,
        displayName: input.fullNameEn?.trim() || app.applicantFullName,
        systemRole: SystemRole.STUDENT,
        status: AccountStatus.PENDING_ACTIVATION,
      },
    });

    await tx.accountActivationToken.create({
      data: {
        userId: user.id,
        tokenHash,
        expiresAt,
        createdById: actor.userId,
      },
    });

    const member = await tx.member.create({
      data: {
        userId: user.id,
        memberCode: normalizedCode,
        fullNameEn: input.fullNameEn?.trim() || app.applicantFullName,
        fullNameAr: input.fullNameAr?.trim() || app.applicantFullName,
        phone: app.applicantPhone,
        status: "ACTIVE",
      },
    });

    await tx.membershipStatusHistory.create({
      data: {
        memberId: member.id,
        previousStatus: null,
        newStatus: "ACTIVE",
        changedById: actor.userId,
        reason: `Onboarded from recruitment application ${app.id}`,
      },
    });

    await tx.committeeMembership.create({
      data: {
        memberId: member.id,
        committeeId: targetCommitteeId,
        startedAt: now,
        assignedById: actor.userId,
        reason: "Initial committee assignment upon recruitment acceptance",
      },
    });

    if (committeeMemberRole) {
      await tx.functionalRoleAssignment.create({
        data: {
          memberId: member.id,
          userId: user.id,
          functionalRoleId: committeeMemberRole.id,
          roleKey: FunctionalRoleKey.COMMITTEE_MEMBER,
          committeeId: targetCommitteeId,
          startedAt: now,
          assignedById: actor.userId,
          notes: "Initial Committee Member role upon recruitment onboarding",
        },
      });
    }

    await tx.recruitmentApplication.update({
      where: { id: app.id },
      data: {
        onboardedMemberId: member.id,
        onboardedUserId: user.id,
      },
    });

    return { member, user, activationToken: rawToken };
  });

  await recordAuditEvent({
    actorUserId: actor.userId,
    action: "RECRUITMENT_APPLICANT_ONBOARDED",
    targetType: "Member",
    targetId: result.member.id,
    result: AuditResult.SUCCESS,
    ipAddress: meta.ipAddress ?? null,
    userAgent: meta.userAgent ?? null,
    metadata: {
      applicationId: app.id,
      memberCode: result.member.memberCode,
      userId: result.user.id,
      username: result.user.username,
      committeeId: targetCommitteeId,
      systemRole: SystemRole.STUDENT,
      functionalRole: FunctionalRoleKey.COMMITTEE_MEMBER,
    },
  });

  return result;
}
