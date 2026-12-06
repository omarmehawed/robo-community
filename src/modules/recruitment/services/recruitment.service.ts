import "server-only";
import { z } from "zod";
import {
  type ApplicationStatus,
  AuditResult,
  type RecruitmentCycleStatus,
} from "@/generated/prisma/client";
import { ConflictError, NotFoundError, ValidationError } from "@/lib/errors";
import { getPrismaClient } from "@/lib/prisma";
import { recordAuditEvent } from "@/modules/audit";
import { assertPermission, PERMISSIONS, type AuthPrincipal } from "@/modules/rbac";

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

  return created;
}

export async function getRecruitmentDashboardData(actor: AuthPrincipal) {
  assertPermission(actor, PERMISSIONS.RECRUITMENT_CYCLES_VIEW);

  const prisma = getPrismaClient();
  const [cycles, applications, committees] = await Promise.all([
    prisma.recruitmentCycle.findMany({ orderBy: { createdAt: "desc" } }),
    prisma.recruitmentApplication.findMany({
      orderBy: { createdAt: "desc" },
      take: 50,
      include: { cycle: { select: { titleEn: true, titleAr: true } } },
    }),
    prisma.committee.findMany({
      orderBy: { code: "asc" },
      select: { id: true, slug: true, code: true, nameEn: true, nameAr: true },
    }),
  ]);

  const committeeMap = new Map(committees.map((c) => [c.id, c]));

  return {
    stats: {
      activeCycles: cycles.filter((c) => c.status === "OPEN").length,
      totalApplications: applications.length,
      underReview: applications.filter((a) => a.status === "UNDER_REVIEW").length,
      shortlisted: applications.filter((a) => a.status === "SHORTLISTED").length,
      accepted: applications.filter((a) => a.status === "ACCEPTED").length,
      rejected: applications.filter((a) => a.status === "REJECTED").length,
    },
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
  assertPermission(actor, PERMISSIONS.RECRUITMENT_APPS_VIEW_ALL);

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
  if (input.newStatus === "ACCEPTED" || input.newStatus === "REJECTED") {
    assertPermission(actor, PERMISSIONS.RECRUITMENT_APPS_DECIDE);
  } else {
    assertPermission(actor, PERMISSIONS.RECRUITMENT_APPS_REVIEW);
  }

  const prisma = getPrismaClient();
  const app = await prisma.recruitmentApplication.findUnique({
    where: { id: input.applicationId },
  });
  if (!app) throw new NotFoundError("Application not found.");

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
  assertPermission(actor, PERMISSIONS.RECRUITMENT_APPS_REVIEW);
  const prisma = getPrismaClient();

  const created = await prisma.applicationEvaluation.create({
    data: {
      applicationId: input.applicationId,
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
    targetId: input.applicationId,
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
  assertPermission(actor, PERMISSIONS.RECRUITMENT_APPS_REVIEW);
  const dt = new Date(input.scheduledAt);
  if (Number.isNaN(dt.getTime())) throw new ValidationError("Invalid interview date/time.");

  const prisma = getPrismaClient();
  const created = await prisma.applicationInterview.create({
    data: {
      applicationId: input.applicationId,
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
    targetId: input.applicationId,
    result: AuditResult.SUCCESS,
    ipAddress: meta.ipAddress ?? null,
    userAgent: meta.userAgent ?? null,
  });

  return created;
}

/**
 * Safely onboards an ACCEPTED applicant into the existing Members module.
 * Prevents duplicate member creation via `onboardedMemberId` unique link.
 */
export async function onboardAcceptedApplicant(
  actor: AuthPrincipal,
  input: { applicationId: string; memberCode: string },
  meta: { ipAddress?: string | null; userAgent?: string | null },
) {
  assertPermission(actor, PERMISSIONS.RECRUITMENT_APPS_DECIDE);
  assertPermission(actor, PERMISSIONS.MEMBERS_RECORD_CREATE);

  const prisma = getPrismaClient();
  const app = await prisma.recruitmentApplication.findUnique({
    where: { id: input.applicationId },
  });
  if (!app) throw new NotFoundError("Application not found.");
  if (app.status !== "ACCEPTED") {
    throw new ConflictError("Only ACCEPTED applications may be onboarded as members.");
  }
  if (app.onboardedMemberId) {
    throw new ConflictError("This applicant has already been onboarded to a member record.");
  }

  const normalizedCode = input.memberCode.trim().toUpperCase();
  const existingCode = await prisma.member.findUnique({ where: { memberCode: normalizedCode } });
  if (existingCode) throw new ConflictError(`Member ID ${normalizedCode} already exists.`);

  const member = await prisma.$transaction(async (tx) => {
    const m = await tx.member.create({
      data: {
        memberCode: normalizedCode,
        fullNameEn: app.applicantFullName,
        fullNameAr: app.applicantFullName,
        phone: app.applicantPhone,
        status: "ACTIVE",
      },
    });

    await tx.membershipStatusHistory.create({
      data: {
        memberId: m.id,
        previousStatus: null,
        newStatus: "ACTIVE",
        changedById: actor.userId,
        reason: `Onboarded from recruitment application ${app.id}`,
      },
    });

    await tx.committeeMembership.create({
      data: {
        memberId: m.id,
        committeeId: app.preferredCommitteeId,
        assignedById: actor.userId,
        reason: "Initial committee assignment upon recruitment acceptance",
      },
    });

    await tx.recruitmentApplication.update({
      where: { id: app.id },
      data: { onboardedMemberId: m.id },
    });

    return m;
  });

  await recordAuditEvent({
    actorUserId: actor.userId,
    action: "RECRUITMENT_APPLICANT_ONBOARDED",
    targetType: "Member",
    targetId: member.id,
    result: AuditResult.SUCCESS,
    ipAddress: meta.ipAddress ?? null,
    userAgent: meta.userAgent ?? null,
    metadata: { applicationId: app.id, memberCode: member.memberCode },
  });

  return member;
}
