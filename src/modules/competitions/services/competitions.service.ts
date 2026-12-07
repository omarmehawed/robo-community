import { z } from "zod";
import {
  type ApprovalStatus,
  AuditResult,
  type CompetitionHostType,
  type CompetitionOutcomeType,
  type CompetitionParticipationStatus,
  type CompetitionStageStatus,
  type CompetitionStatus,
  type CompetitionSubmissionType,
  type EventFormat,
  type ParticipantEligibilityPolicy,
  type ParticipationMode,
  type PointSource,
  type SubmissionReviewStatus,
} from "@/generated/prisma/client";
import {
  CACHE_TAGS,
  createPublicCachedQuery,
  invalidatePublicCache,
} from "@/lib/cache/public-cache";
import { AuthorizationError, ConflictError, NotFoundError, ValidationError } from "@/lib/errors";
import { getPrismaClient } from "@/lib/prisma";
import { getR2ConfigStatus, uploadStoredFile } from "@/lib/storage";
import { recordAuditEvent } from "@/modules/audit";
import { type AuthPrincipal, assertPermission, hasPermission, PERMISSIONS } from "@/modules/rbac";
import {
  checkMemberCompetitionEligibility,
  isCompetitionRegistrationOpen,
  isValidCompetitionTransition,
} from "./rules";

export const createCompetitionSchema = z.object({
  slug: z
    .string()
    .trim()
    .min(3)
    .max(120)
    .regex(/^[a-z0-9-]+$/, "Slug must contain lowercase letters, numbers, and hyphens."),
  titleEn: z.string().trim().min(3).max(180),
  titleAr: z.string().trim().min(3).max(180),
  shortDescriptionEn: z.string().trim().min(5).max(600),
  shortDescriptionAr: z.string().trim().min(5).max(600),
  descriptionEn: z.string().trim().min(5).max(5000),
  descriptionAr: z.string().trim().min(5).max(5000),
  category: z.string().trim().min(2).max(64),
  hostType: z
    .enum(["ROBO_ORGANIZED", "EXTERNAL_PARTICIPATION", "PARTNER_HOSTED"])
    .default("ROBO_ORGANIZED"),
  organizerNameEn: z.string().trim().max(160).optional(),
  organizerNameAr: z.string().trim().max(160).optional(),
  startsAt: z.string().min(4),
  endsAt: z.string().optional().or(z.literal("")),
  registrationOpensAt: z.string().optional().or(z.literal("")),
  registrationClosesAt: z.string().optional().or(z.literal("")),
  locationEn: z.string().trim().min(2).max(180),
  locationAr: z.string().trim().min(2).max(180),
  format: z.enum(["PHYSICAL", "ONLINE", "HYBRID"]).default("PHYSICAL"),
  participationMode: z.enum(["INDIVIDUAL", "TEAM", "BOTH"]).default("BOTH"),
  eligibilityPolicy: z
    .enum(["ACTIVE_MEMBERS_ONLY", "ACTIVE_WITH_APPROVED_EXCEPTIONS", "OPEN_INTERNAL_SELECTION"])
    .default("ACTIVE_MEMBERS_ONLY"),
  minTeamSize: z.number().int().min(1).max(30).nullable().optional(),
  maxTeamSize: z.number().int().min(1).max(30).nullable().optional(),
  eligibilityEn: z.string().trim().max(2000).optional(),
  eligibilityAr: z.string().trim().max(2000).optional(),
  instructionsEn: z.string().trim().max(3000).optional(),
  instructionsAr: z.string().trim().max(3000).optional(),
  rulesEn: z.string().trim().max(4000).optional(),
  rulesAr: z.string().trim().max(4000).optional(),
  committeeId: z.string().uuid().optional().or(z.literal("")),
  internalNotes: z.string().trim().max(2000).optional(),
});

export async function createCompetition(
  actor: AuthPrincipal,
  rawInput: z.infer<typeof createCompetitionSchema>,
  meta: { ipAddress?: string | null; userAgent?: string | null },
) {
  assertPermission(actor, PERMISSIONS.COMPETITIONS_CREATE);

  const parsed = createCompetitionSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new ValidationError(parsed.error.issues[0]?.message ?? "Invalid competition details.");
  }
  const data = parsed.data;
  const startsAt = new Date(data.startsAt);
  const endsAt = data.endsAt ? new Date(data.endsAt) : null;
  const registrationOpensAt = data.registrationOpensAt ? new Date(data.registrationOpensAt) : null;
  const registrationClosesAt = data.registrationClosesAt
    ? new Date(data.registrationClosesAt)
    : null;

  if (Number.isNaN(startsAt.getTime())) throw new ValidationError("Invalid start date.");
  if (endsAt && (Number.isNaN(endsAt.getTime()) || endsAt <= startsAt)) {
    throw new ValidationError("End date must be after start date.");
  }
  if (registrationOpensAt && registrationClosesAt && registrationClosesAt <= registrationOpensAt) {
    throw new ValidationError("Registration closing date must be after opening date.");
  }
  if (data.minTeamSize && data.maxTeamSize && data.maxTeamSize < data.minTeamSize) {
    throw new ValidationError("Maximum team size cannot be smaller than minimum team size.");
  }

  const prisma = getPrismaClient();
  const existing = await prisma.competition.findUnique({ where: { slug: data.slug } });
  if (existing) throw new ConflictError("A competition with this slug already exists.");

  const created = await prisma.competition.create({
    data: {
      slug: data.slug,
      titleEn: data.titleEn,
      titleAr: data.titleAr,
      shortDescriptionEn: data.shortDescriptionEn,
      shortDescriptionAr: data.shortDescriptionAr,
      descriptionEn: data.descriptionEn,
      descriptionAr: data.descriptionAr,
      category: data.category,
      hostType: data.hostType as CompetitionHostType,
      organizerNameEn: data.organizerNameEn || null,
      organizerNameAr: data.organizerNameAr || null,
      startsAt,
      endsAt,
      registrationOpensAt,
      registrationClosesAt,
      locationEn: data.locationEn,
      locationAr: data.locationAr,
      format: data.format as EventFormat,
      participationMode: data.participationMode as ParticipationMode,
      eligibilityPolicy: data.eligibilityPolicy as ParticipantEligibilityPolicy,
      minTeamSize: data.minTeamSize ?? null,
      maxTeamSize: data.maxTeamSize ?? null,
      eligibilityEn: data.eligibilityEn || null,
      eligibilityAr: data.eligibilityAr || null,
      instructionsEn: data.instructionsEn || null,
      instructionsAr: data.instructionsAr || null,
      rulesEn: data.rulesEn || null,
      rulesAr: data.rulesAr || null,
      committeeId: data.committeeId || null,
      internalNotes: data.internalNotes || null,
      status: "DRAFT",
      isPublic: false,
      createdById: actor.userId,
    },
  });

  invalidatePublicCache(CACHE_TAGS.PUBLIC_COMPETITIONS);

  await recordAuditEvent({
    actorUserId: actor.userId,
    action: "COMPETITION_CREATED",
    targetType: "Competition",
    targetId: created.id,
    result: AuditResult.SUCCESS,
    ipAddress: meta.ipAddress ?? null,
    userAgent: meta.userAgent ?? null,
    metadata: { slug: created.slug, hostType: created.hostType },
  });

  return created;
}

export async function updateCompetitionLifecycle(
  actor: AuthPrincipal,
  input: { competitionId: string; status: CompetitionStatus; isPublic: boolean },
  meta: { ipAddress?: string | null; userAgent?: string | null },
) {
  assertPermission(actor, PERMISSIONS.COMPETITIONS_MANAGE);

  const prisma = getPrismaClient();
  const comp = await prisma.competition.findUnique({ where: { id: input.competitionId } });
  if (!comp) throw new NotFoundError("Competition not found.");

  if (input.isPublic !== comp.isPublic) {
    assertPermission(actor, PERMISSIONS.COMPETITIONS_PUBLISH);
  }
  if (!isValidCompetitionTransition(comp.status, input.status)) {
    throw new ConflictError(
      `Invalid competition status transition from ${comp.status} to ${input.status}.`,
    );
  }
  if (input.status === "DRAFT" && input.isPublic) {
    throw new ValidationError("Draft competitions cannot be marked publicly visible.");
  }

  const updated = await prisma.competition.update({
    where: { id: comp.id },
    data: { status: input.status, isPublic: input.status === "DRAFT" ? false : input.isPublic },
  });

  invalidatePublicCache(CACHE_TAGS.PUBLIC_COMPETITIONS);

  await recordAuditEvent({
    actorUserId: actor.userId,
    action: "COMPETITION_LIFECYCLE_UPDATED",
    targetType: "Competition",
    targetId: comp.id,
    result: AuditResult.SUCCESS,
    ipAddress: meta.ipAddress ?? null,
    userAgent: meta.userAgent ?? null,
    metadata: {
      previousStatus: comp.status,
      newStatus: updated.status,
      isPublic: updated.isPublic,
    },
  });

  return updated;
}

export async function createCompetitionStage(
  actor: AuthPrincipal,
  input: {
    competitionId: string;
    sortOrder: number;
    titleEn: string;
    titleAr: string;
    descriptionEn?: string;
    descriptionAr?: string;
    instructionsEn?: string;
    instructionsAr?: string;
    startsAt?: string;
    endsAt?: string;
    isPublic: boolean;
  },
  meta: { ipAddress?: string | null; userAgent?: string | null },
) {
  assertPermission(actor, PERMISSIONS.COMPETITIONS_STAGES_MANAGE);

  const prisma = getPrismaClient();
  const comp = await prisma.competition.findUnique({ where: { id: input.competitionId } });
  if (!comp) throw new NotFoundError("Competition not found.");

  const stage = await prisma.competitionStage.create({
    data: {
      competitionId: comp.id,
      sortOrder: Math.max(1, input.sortOrder),
      titleEn: input.titleEn.trim(),
      titleAr: input.titleAr.trim(),
      descriptionEn: input.descriptionEn?.trim() || null,
      descriptionAr: input.descriptionAr?.trim() || null,
      instructionsEn: input.instructionsEn?.trim() || null,
      instructionsAr: input.instructionsAr?.trim() || null,
      startsAt: input.startsAt ? new Date(input.startsAt) : null,
      endsAt: input.endsAt ? new Date(input.endsAt) : null,
      isPublic: input.isPublic,
      status: "UPCOMING",
    },
  });

  await recordAuditEvent({
    actorUserId: actor.userId,
    action: "COMPETITION_STAGE_CREATED",
    targetType: "CompetitionStage",
    targetId: stage.id,
    result: AuditResult.SUCCESS,
    ipAddress: meta.ipAddress ?? null,
    userAgent: meta.userAgent ?? null,
    metadata: { competitionId: comp.id, sortOrder: stage.sortOrder },
  });

  return stage;
}

export async function updateCompetitionStageStatus(
  actor: AuthPrincipal,
  stageId: string,
  status: CompetitionStageStatus,
  meta: { ipAddress?: string | null; userAgent?: string | null },
) {
  assertPermission(actor, PERMISSIONS.COMPETITIONS_STAGES_MANAGE);
  const prisma = getPrismaClient();
  const updated = await prisma.competitionStage.update({
    where: { id: stageId },
    data: { status },
  });

  await recordAuditEvent({
    actorUserId: actor.userId,
    action: "COMPETITION_STAGE_STATUS_UPDATED",
    targetType: "CompetitionStage",
    targetId: stageId,
    result: AuditResult.SUCCESS,
    ipAddress: meta.ipAddress ?? null,
    userAgent: meta.userAgent ?? null,
    metadata: { status },
  });

  return updated;
}

export async function registerIndividualParticipation(
  actor: AuthPrincipal,
  input: {
    competitionId: string;
    memberId?: string;
    registrationNotes?: string;
    approveException?: boolean;
    exceptionReason?: string;
  },
  meta: { ipAddress?: string | null; userAgent?: string | null },
) {
  const prisma = getPrismaClient();
  const comp = await prisma.competition.findUnique({ where: { id: input.competitionId } });
  if (!comp) throw new NotFoundError("Competition not found.");
  if (comp.participationMode === "TEAM") {
    throw new ValidationError("This competition only accepts team participation.");
  }

  const isManager = hasPermission(actor, PERMISSIONS.COMPETITIONS_PARTICIPATION_MANAGE);
  let targetMemberId = input.memberId;

  if (!isManager) {
    assertPermission(actor, PERMISSIONS.COMPETITIONS_PARTICIPATE, { ownerUserId: actor.userId });
    if (!isCompetitionRegistrationOpen(comp)) {
      throw new ConflictError("Registration is not currently open for this competition.");
    }
    const ownMember = await prisma.member.findUnique({ where: { userId: actor.userId } });
    if (!ownMember) throw new AuthorizationError("No member record linked to your account.");
    targetMemberId = ownMember.id;
  }

  if (!targetMemberId) throw new ValidationError("Member selection is required.");
  const member = await prisma.member.findUnique({ where: { id: targetMemberId } });
  if (!member) throw new NotFoundError("Member not found.");

  const exceptionGranted = isManager && Boolean(input.approveException);
  const elig = checkMemberCompetitionEligibility(
    member.status,
    comp.eligibilityPolicy,
    exceptionGranted,
  );
  if (!elig.eligible) {
    throw new ValidationError(elig.reason ?? "Member is not eligible for this competition.");
  }

  const dup = await prisma.competitionParticipation.findFirst({
    where: { competitionId: comp.id, memberId: member.id },
  });
  if (dup) throw new ConflictError("This member is already registered for this competition.");

  const created = await prisma.competitionParticipation.create({
    data: {
      competitionId: comp.id,
      memberId: member.id,
      registrationNotes: input.registrationNotes?.trim() || null,
      participationStatus: isManager ? "ACCEPTED" : "SUBMITTED",
      eligibilityVerified: true,
      exceptionApprovedById: exceptionGranted ? actor.userId : null,
      exceptionReason: exceptionGranted ? input.exceptionReason?.trim() || null : null,
      approvalStatus: isManager ? "APPROVED" : "PENDING",
      reviewedById: isManager ? actor.userId : null,
      reviewedAt: isManager ? new Date() : null,
    },
  });

  await recordAuditEvent({
    actorUserId: actor.userId,
    action: "COMPETITION_PARTICIPATION_REGISTERED",
    targetType: "CompetitionParticipation",
    targetId: created.id,
    result: AuditResult.SUCCESS,
    ipAddress: meta.ipAddress ?? null,
    userAgent: meta.userAgent ?? null,
    metadata: { competitionId: comp.id, memberId: member.id, byManager: isManager },
  });

  return created;
}

export async function createCompetitionTeam(
  actor: AuthPrincipal,
  input: {
    competitionId: string;
    name: string;
    description?: string;
    coordinatorMemberId?: string;
    memberIds: string[];
  },
  meta: { ipAddress?: string | null; userAgent?: string | null },
) {
  assertPermission(actor, PERMISSIONS.COMPETITIONS_TEAMS_MANAGE);

  const prisma = getPrismaClient();
  const comp = await prisma.competition.findUnique({ where: { id: input.competitionId } });
  if (!comp) throw new NotFoundError("Competition not found.");
  if (comp.participationMode === "INDIVIDUAL") {
    throw new ValidationError("This competition only accepts individual participation.");
  }

  const uniqueMemberIds = Array.from(
    new Set([
      ...input.memberIds,
      ...(input.coordinatorMemberId ? [input.coordinatorMemberId] : []),
    ]),
  ).filter(Boolean);

  if (uniqueMemberIds.length === 0) {
    throw new ValidationError("Select at least one eligible member for the competition team.");
  }
  if (comp.minTeamSize && uniqueMemberIds.length < comp.minTeamSize) {
    throw new ValidationError(`Team must have at least ${comp.minTeamSize} members.`);
  }
  if (comp.maxTeamSize && uniqueMemberIds.length > comp.maxTeamSize) {
    throw new ValidationError(`Team cannot exceed ${comp.maxTeamSize} members.`);
  }

  const members = await prisma.member.findMany({ where: { id: { in: uniqueMemberIds } } });
  if (members.length !== uniqueMemberIds.length) {
    throw new NotFoundError("One or more selected members could not be found.");
  }

  for (const m of members) {
    const elig = checkMemberCompetitionEligibility(m.status, comp.eligibilityPolicy, false);
    if (!elig.eligible) {
      throw new ValidationError(`${m.fullNameEn}: ${elig.reason ?? "Not eligible."}`);
    }
  }

  const existingActiveMembership = await prisma.competitionTeamMember.findFirst({
    where: { competitionId: comp.id, memberId: { in: uniqueMemberIds }, leftAt: null },
  });
  if (existingActiveMembership) {
    throw new ConflictError(
      "One of the selected members already belongs to an active team in this competition.",
    );
  }

  const created = await prisma.$transaction(async (tx) => {
    const team = await tx.competitionTeam.create({
      data: {
        competitionId: comp.id,
        name: input.name.trim(),
        description: input.description?.trim() || null,
        coordinatorMemberId: input.coordinatorMemberId || null,
        status: "ACCEPTED",
        createdById: actor.userId,
      },
    });

    await tx.competitionTeamMember.createMany({
      data: uniqueMemberIds.map((memberId) => ({
        teamId: team.id,
        competitionId: comp.id,
        memberId,
        roleNote: memberId === input.coordinatorMemberId ? "Team Coordinator" : "Member",
      })),
    });

    await tx.competitionParticipation.create({
      data: {
        competitionId: comp.id,
        teamId: team.id,
        participationStatus: "ACCEPTED",
        eligibilityVerified: true,
        approvalStatus: "APPROVED",
        reviewedById: actor.userId,
        reviewedAt: new Date(),
      },
    });

    return team;
  });

  await recordAuditEvent({
    actorUserId: actor.userId,
    action: "COMPETITION_TEAM_CREATED",
    targetType: "CompetitionTeam",
    targetId: created.id,
    result: AuditResult.SUCCESS,
    ipAddress: meta.ipAddress ?? null,
    userAgent: meta.userAgent ?? null,
    metadata: { competitionId: comp.id, memberCount: uniqueMemberIds.length },
  });

  return created;
}

export async function reviewParticipation(
  actor: AuthPrincipal,
  input: {
    participationId: string;
    participationStatus: CompetitionParticipationStatus;
    approvalStatus: ApprovalStatus;
  },
  meta: { ipAddress?: string | null; userAgent?: string | null },
) {
  assertPermission(actor, PERMISSIONS.COMPETITIONS_PARTICIPATION_MANAGE);

  const prisma = getPrismaClient();
  const updated = await prisma.competitionParticipation.update({
    where: { id: input.participationId },
    data: {
      participationStatus: input.participationStatus,
      approvalStatus: input.approvalStatus,
      reviewedById: actor.userId,
      reviewedAt: new Date(),
    },
  });

  await recordAuditEvent({
    actorUserId: actor.userId,
    action: "COMPETITION_PARTICIPATION_REVIEWED",
    targetType: "CompetitionParticipation",
    targetId: updated.id,
    result: AuditResult.SUCCESS,
    ipAddress: meta.ipAddress ?? null,
    userAgent: meta.userAgent ?? null,
    metadata: {
      participationStatus: updated.participationStatus,
      approvalStatus: updated.approvalStatus,
    },
  });

  return updated;
}

export async function submitCompetitionWork(
  actor: AuthPrincipal,
  input: {
    competitionId: string;
    participationId: string;
    stageId?: string;
    title: string;
    submissionType: CompetitionSubmissionType;
    description: string;
    externalUrl?: string;
    file?: { buffer: Buffer; originalName: string; mimeType: string };
  },
  meta: { ipAddress?: string | null; userAgent?: string | null },
) {
  const prisma = getPrismaClient();
  const participation = await prisma.competitionParticipation.findUnique({
    where: { id: input.participationId },
    include: {
      team: { include: { members: { where: { leftAt: null }, select: { memberId: true } } } },
    },
  });
  if (!participation || participation.competitionId !== input.competitionId) {
    throw new NotFoundError("Competition participation not found.");
  }

  const isManager = hasPermission(actor, PERMISSIONS.COMPETITIONS_PARTICIPATION_MANAGE);
  if (!isManager) {
    assertPermission(actor, PERMISSIONS.COMPETITIONS_PARTICIPATE, { ownerUserId: actor.userId });
    const ownMember = await prisma.member.findUnique({ where: { userId: actor.userId } });
    const isOwner =
      ownMember &&
      (participation.memberId === ownMember.id ||
        Boolean(participation.team?.members.some((m) => m.memberId === ownMember.id)));
    if (!isOwner) {
      throw new AuthorizationError("You can only submit deliverables for your own participation.");
    }
  }

  let storedFileId: string | null = null;
  if (input.file) {
    const uploaded = await uploadStoredFile({
      buffer: input.file.buffer,
      originalName: input.file.originalName,
      mimeType: input.file.mimeType,
      visibility: "PRIVATE",
      module: "COMPETITION_SUBMISSION",
      uploadedById: actor.userId,
    });
    storedFileId = uploaded.id;
  }

  const created = await prisma.competitionSubmission.create({
    data: {
      competitionId: input.competitionId,
      participationId: participation.id,
      stageId: input.stageId || null,
      submittedById: actor.userId,
      title: input.title.trim(),
      submissionType: input.submissionType,
      description: input.description.trim(),
      externalUrl: input.externalUrl?.trim() || null,
      fileId: storedFileId,
      reviewStatus: "PENDING",
    },
  });

  await recordAuditEvent({
    actorUserId: actor.userId,
    action: "COMPETITION_SUBMISSION_CREATED",
    targetType: "CompetitionSubmission",
    targetId: created.id,
    result: AuditResult.SUCCESS,
    ipAddress: meta.ipAddress ?? null,
    userAgent: meta.userAgent ?? null,
    metadata: { competitionId: input.competitionId, hasPrivateFile: Boolean(storedFileId) },
  });

  return created;
}

export async function reviewCompetitionSubmission(
  actor: AuthPrincipal,
  input: {
    submissionId: string;
    reviewStatus: Exclude<SubmissionReviewStatus, "PENDING">;
    feedback?: string;
  },
  meta: { ipAddress?: string | null; userAgent?: string | null },
) {
  assertPermission(actor, PERMISSIONS.COMPETITIONS_SUBMISSIONS_REVIEW);

  const prisma = getPrismaClient();
  const updated = await prisma.competitionSubmission.update({
    where: { id: input.submissionId },
    data: {
      reviewStatus: input.reviewStatus,
      reviewerUserId: actor.userId,
      feedback: input.feedback?.trim() || null,
      reviewedAt: new Date(),
    },
  });

  await recordAuditEvent({
    actorUserId: actor.userId,
    action: "COMPETITION_SUBMISSION_REVIEWED",
    targetType: "CompetitionSubmission",
    targetId: updated.id,
    result: AuditResult.SUCCESS,
    ipAddress: meta.ipAddress ?? null,
    userAgent: meta.userAgent ?? null,
    metadata: { reviewStatus: updated.reviewStatus },
  });

  return updated;
}

export async function recordCompetitionResult(
  actor: AuthPrincipal,
  input: {
    competitionId: string;
    stageId?: string;
    participationId?: string;
    outcomeType: CompetitionOutcomeType;
    placementRank?: number | null;
    resultTitleEn: string;
    resultTitleAr: string;
    awardNameEn?: string;
    awardNameAr?: string;
    descriptionEn?: string;
    descriptionAr?: string;
    evidenceUrl?: string;
  },
  meta: { ipAddress?: string | null; userAgent?: string | null },
) {
  assertPermission(actor, PERMISSIONS.COMPETITIONS_RESULTS_MANAGE);

  const prisma = getPrismaClient();
  const comp = await prisma.competition.findUnique({ where: { id: input.competitionId } });
  if (!comp) throw new NotFoundError("Competition not found.");

  const created = await prisma.competitionResult.create({
    data: {
      competitionId: comp.id,
      stageId: input.stageId || null,
      participationId: input.participationId || null,
      outcomeType: input.outcomeType,
      placementRank: input.placementRank ?? null,
      resultTitleEn: input.resultTitleEn.trim(),
      resultTitleAr: input.resultTitleAr.trim(),
      awardNameEn: input.awardNameEn?.trim() || null,
      awardNameAr: input.awardNameAr?.trim() || null,
      descriptionEn: input.descriptionEn?.trim() || null,
      descriptionAr: input.descriptionAr?.trim() || null,
      evidenceUrl: input.evidenceUrl?.trim() || null,
      approvalStatus: "PENDING",
      isPublic: false,
    },
  });

  await recordAuditEvent({
    actorUserId: actor.userId,
    action: "COMPETITION_RESULT_RECORDED",
    targetType: "CompetitionResult",
    targetId: created.id,
    result: AuditResult.SUCCESS,
    ipAddress: meta.ipAddress ?? null,
    userAgent: meta.userAgent ?? null,
    metadata: { competitionId: comp.id, outcomeType: created.outcomeType },
  });

  return created;
}

export async function approveCompetitionResult(
  actor: AuthPrincipal,
  input: {
    resultId: string;
    approvalStatus: "APPROVED" | "REJECTED";
    isPublic: boolean;
    syncToAchievement: boolean;
  },
  meta: { ipAddress?: string | null; userAgent?: string | null },
) {
  assertPermission(actor, PERMISSIONS.COMPETITIONS_RESULTS_APPROVE);

  const prisma = getPrismaClient();
  const existing = await prisma.competitionResult.findUnique({
    where: { id: input.resultId },
    include: { competition: true, participation: true },
  });
  if (!existing) throw new NotFoundError("Competition result not found.");

  const now = new Date();
  const updated = await prisma.$transaction(async (tx) => {
    let achievementId = existing.achievementId;

    if (input.approvalStatus === "APPROVED" && input.syncToAchievement && !achievementId) {
      const ach = await tx.achievement.create({
        data: {
          titleEn: `${existing.competition.titleEn} — ${existing.resultTitleEn}`,
          titleAr: `${existing.competition.titleAr} — ${existing.resultTitleAr}`,
          descriptionEn:
            existing.descriptionEn ??
            existing.awardNameEn ??
            existing.competition.shortDescriptionEn,
          descriptionAr:
            existing.descriptionAr ??
            existing.awardNameAr ??
            existing.competition.shortDescriptionAr,
          category: "COMPETITION",
          memberId: existing.participation?.memberId ?? null,
          committeeId: existing.competition.committeeId ?? null,
          achievedAt: existing.achievedAt,
          evidenceUrl: existing.evidenceUrl ?? null,
          approvalStatus: "APPROVED",
          isPublic: input.isPublic,
          approvedById: actor.userId,
          approvedAt: now,
        },
      });
      achievementId = ach.id;
    }

    return tx.competitionResult.update({
      where: { id: existing.id },
      data: {
        approvalStatus: input.approvalStatus,
        isPublic: input.approvalStatus === "APPROVED" ? input.isPublic : false,
        approvedById: actor.userId,
        approvedAt: now,
        ...(achievementId ? { achievementId } : {}),
      },
    });
  });

  await recordAuditEvent({
    actorUserId: actor.userId,
    action: "COMPETITION_RESULT_REVIEWED",
    targetType: "CompetitionResult",
    targetId: updated.id,
    result: AuditResult.SUCCESS,
    ipAddress: meta.ipAddress ?? null,
    userAgent: meta.userAgent ?? null,
    metadata: {
      approvalStatus: updated.approvalStatus,
      isPublic: updated.isPublic,
      achievementId: updated.achievementId,
    },
  });

  return updated;
}

/**
 * Queues a strictly PENDING Points transaction for a verified competition activity.
 * Enforces zero direct balance edits and prevents duplicate awards via CompetitionPointLink.
 */
export async function queueCompetitionPoints(
  actor: AuthPrincipal,
  input: {
    competitionId: string;
    memberId: string;
    activityKey: string;
    amount: number;
    isWinOrAward: boolean;
    reason: string;
  },
  meta: { ipAddress?: string | null; userAgent?: string | null },
) {
  assertPermission(actor, PERMISSIONS.COMPETITIONS_RESULTS_MANAGE);
  assertPermission(actor, PERMISSIONS.POINTS_SUBMIT);

  if (!Number.isInteger(input.amount) || input.amount <= 0) {
    throw new ValidationError("Competition points amount must be a positive integer.");
  }

  const prisma = getPrismaClient();
  const [comp, member] = await Promise.all([
    prisma.competition.findUnique({ where: { id: input.competitionId } }),
    prisma.member.findUnique({ where: { id: input.memberId } }),
  ]);
  if (!comp) throw new NotFoundError("Competition not found.");
  if (!member) throw new NotFoundError("Member not found.");

  const normalizedKey = input.activityKey.trim().toLowerCase().slice(0, 120);
  if (!normalizedKey) throw new ValidationError("Activity key is required.");

  const existingLink = await prisma.competitionPointLink.findFirst({
    where: { competitionId: comp.id, memberId: member.id, activityKey: normalizedKey },
  });
  if (existingLink) {
    throw new ConflictError(
      "A points transaction has already been queued for this member and competition activity.",
    );
  }

  const source: PointSource = input.isWinOrAward ? "COMPETITION_WIN" : "COMPETITION";
  const sourceRefKey = `competition:${comp.id}:${normalizedKey}`;

  const created = await prisma.$transaction(async (tx) => {
    const pt = await tx.pointTransaction.create({
      data: {
        memberId: member.id,
        amount: input.amount,
        type: "AWARD",
        source,
        sourceRefKey,
        reason: input.reason.trim(),
        status: "PENDING",
        createdById: actor.userId,
      },
    });

    const link = await tx.competitionPointLink.create({
      data: {
        competitionId: comp.id,
        memberId: member.id,
        activityKey: normalizedKey,
        pointTransactionId: pt.id,
      },
    });

    return { pt, link };
  });

  await recordAuditEvent({
    actorUserId: actor.userId,
    action: "COMPETITION_POINTS_QUEUED",
    targetType: "CompetitionPointLink",
    targetId: created.link.id,
    result: AuditResult.SUCCESS,
    ipAddress: meta.ipAddress ?? null,
    userAgent: meta.userAgent ?? null,
    metadata: {
      competitionId: comp.id,
      memberId: member.id,
      amount: input.amount,
      pointTransactionId: created.pt.id,
      status: "PENDING",
    },
  });

  return created;
}

export interface AdminCompetitionsQuery {
  status?: string;
  category?: string;
  year?: number;
  participationMode?: string;
  page?: number;
  pageSize?: number;
}

export async function getAdminCompetitionsDashboardData(
  actor: AuthPrincipal,
  query: AdminCompetitionsQuery = {},
) {
  assertPermission(actor, PERMISSIONS.COMPETITIONS_VIEW);

  const prisma = getPrismaClient();
  const page = Math.max(1, query.page ?? 1);
  const pageSize = Math.min(50, Math.max(5, query.pageSize ?? 15));

  const where: Record<string, unknown> = {};
  if (query.status && query.status !== "ALL") where.status = query.status;
  if (query.category && query.category !== "ALL") where.category = query.category;
  if (query.participationMode && query.participationMode !== "ALL") {
    where.participationMode = query.participationMode;
  }
  if (query.year && Number.isInteger(query.year)) {
    where.startsAt = {
      gte: new Date(Date.UTC(query.year, 0, 1)),
      lt: new Date(Date.UTC(query.year + 1, 0, 1)),
    };
  }

  const [
    groupedStats,
    totalFiltered,
    competitions,
    committees,
    participantCount,
    teamCount,
    approvedResultsCount,
  ] = await Promise.all([
    prisma.competition.groupBy({
      by: ["status", "category"],
      _count: { _all: true },
    }),
    prisma.competition.count({ where }),
    prisma.competition.findMany({
      where,
      orderBy: [{ startsAt: "desc" }, { id: "desc" }],
      skip: (page - 1) * pageSize,
      take: pageSize,
      include: {
        _count: {
          select: { participations: true, teams: true, stages: true, results: true },
        },
      },
    }),
    prisma.committee.findMany({
      where: { isActive: true },
      orderBy: { code: "asc" },
      select: { id: true, code: true, nameEn: true, nameAr: true },
    }),
    prisma.competitionParticipation.count(),
    prisma.competitionTeam.count(),
    prisma.competitionResult.count({ where: { approvalStatus: "APPROVED" } }),
  ]);

  const byCategory: Record<string, number> = {};
  let totalCompetitions = 0;
  let activeCompetitions = 0;
  let upcomingCompetitions = 0;
  let completedCompetitions = 0;
  let cancelledCompetitions = 0;
  for (const row of groupedStats) {
    const c = row._count._all;
    totalCompetitions += c;
    byCategory[row.category] = (byCategory[row.category] ?? 0) + c;
    if (
      row.status === "REGISTRATION_OPEN" ||
      row.status === "SELECTION_IN_PROGRESS" ||
      row.status === "ONGOING"
    ) {
      activeCompetitions += c;
    } else if (row.status === "SCHEDULED") {
      upcomingCompetitions += c;
    } else if (row.status === "COMPLETED") {
      completedCompetitions += c;
    } else if (row.status === "CANCELLED") {
      cancelledCompetitions += c;
    }
  }

  return {
    stats: {
      totalCompetitions,
      activeCompetitions,
      upcomingCompetitions,
      completedCompetitions,
      cancelledCompetitions,
      totalParticipants: participantCount,
      totalTeams: teamCount,
      approvedResults: approvedResultsCount,
      byCategory,
    },
    pagination: {
      page,
      pageSize,
      total: totalFiltered,
      totalPages: Math.max(1, Math.ceil(totalFiltered / pageSize)),
    },
    competitions,
    committees,
    storageStatus: getR2ConfigStatus(),
  };
}

export async function getAdminCompetitionDetail(actor: AuthPrincipal, competitionId: string) {
  assertPermission(actor, PERMISSIONS.COMPETITIONS_VIEW);

  const prisma = getPrismaClient();
  const [competition, members] = await Promise.all([
    prisma.competition.findUnique({
      where: { id: competitionId },
      include: {
        stages: { orderBy: { sortOrder: "asc" } },
        teams: {
          orderBy: { createdAt: "desc" },
          include: { members: { where: { leftAt: null } } },
        },
        participations: { orderBy: { submittedAt: "desc" } },
        submissions: { orderBy: { createdAt: "desc" } },
        results: { orderBy: { achievedAt: "desc" } },
        pointLinks: { orderBy: { createdAt: "desc" } },
      },
    }),
    prisma.member.findMany({
      orderBy: { fullNameEn: "asc" },
      select: { id: true, memberCode: true, fullNameEn: true, fullNameAr: true, status: true },
    }),
  ]);

  if (!competition) throw new NotFoundError("Competition not found.");
  const memberMap = new Map(members.map((m) => [m.id, m]));
  const teamMap = new Map(competition.teams.map((t) => [t.id, t]));

  return {
    competition,
    members,
    memberMap,
    teamMap,
    storageStatus: getR2ConfigStatus(),
  };
}

export async function getMemberCompetitionsWorkspaceData(actor: AuthPrincipal) {
  assertPermission(actor, PERMISSIONS.COMPETITIONS_VIEW, { ownerUserId: actor.userId });

  const prisma = getPrismaClient();
  const member = await prisma.member.findUnique({ where: { userId: actor.userId } });
  if (!member) {
    return {
      member: null,
      openCompetitions: [],
      myParticipations: [],
      storageStatus: getR2ConfigStatus(),
    };
  }

  const [openCompetitions, teamMemberships, individualParticipations] = await Promise.all([
    prisma.competition.findMany({
      where: { status: { in: ["REGISTRATION_OPEN", "ONGOING", "SCHEDULED"] } },
      orderBy: { startsAt: "asc" },
    }),
    prisma.competitionTeamMember.findMany({
      where: { memberId: member.id, leftAt: null },
      select: { teamId: true },
    }),
    prisma.competitionParticipation.findMany({
      where: { memberId: member.id },
      include: { competition: true, submissions: { orderBy: { createdAt: "desc" } } },
      orderBy: { createdAt: "desc" },
    }),
  ]);

  const teamIds = teamMemberships.map((tm) => tm.teamId);
  const teamParticipations =
    teamIds.length > 0
      ? await prisma.competitionParticipation.findMany({
          where: { teamId: { in: teamIds } },
          include: {
            competition: true,
            team: true,
            submissions: { orderBy: { createdAt: "desc" } },
          },
          orderBy: { createdAt: "desc" },
        })
      : [];

  return {
    member,
    openCompetitions,
    myParticipations: [...individualParticipations, ...teamParticipations],
    storageStatus: getR2ConfigStatus(),
  };
}

const fetchPublicPublishedCompetitionsCached = createPublicCachedQuery(
  async () => {
    const prisma = getPrismaClient();
    return prisma.competition.findMany({
      where: { isPublic: true, status: { not: "DRAFT" } },
      orderBy: [{ startsAt: "desc" }, { id: "desc" }],
      select: {
        id: true,
        slug: true,
        titleEn: true,
        titleAr: true,
        shortDescriptionEn: true,
        shortDescriptionAr: true,
        category: true,
        hostType: true,
        startsAt: true,
        endsAt: true,
        locationEn: true,
        locationAr: true,
        format: true,
        status: true,
      },
      take: 60,
    });
  },
  ["public-published-competitions"],
  { tags: [CACHE_TAGS.PUBLIC_COMPETITIONS], revalidate: 120 },
);

export async function getPublicPublishedCompetitionsFromDb() {
  try {
    return await fetchPublicPublishedCompetitionsCached();
  } catch {
    return [];
  }
}

export async function getPublicPublishedCompetitionBySlugFromDb(slug: string) {
  try {
    const prisma = getPrismaClient();
    return await prisma.competition.findFirst({
      where: { slug, isPublic: true, status: { not: "DRAFT" } },
      select: {
        id: true,
        slug: true,
        titleEn: true,
        titleAr: true,
        shortDescriptionEn: true,
        shortDescriptionAr: true,
        descriptionEn: true,
        descriptionAr: true,
        category: true,
        hostType: true,
        organizerNameEn: true,
        organizerNameAr: true,
        startsAt: true,
        endsAt: true,
        registrationOpensAt: true,
        registrationClosesAt: true,
        locationEn: true,
        locationAr: true,
        format: true,
        participationMode: true,
        eligibilityEn: true,
        eligibilityAr: true,
        instructionsEn: true,
        instructionsAr: true,
        rulesEn: true,
        rulesAr: true,
        status: true,
        stages: {
          where: { isPublic: true },
          orderBy: { sortOrder: "asc" },
          select: {
            id: true,
            sortOrder: true,
            titleEn: true,
            titleAr: true,
            descriptionEn: true,
            descriptionAr: true,
            startsAt: true,
            endsAt: true,
            status: true,
          },
        },
        results: {
          where: { approvalStatus: "APPROVED", isPublic: true },
          orderBy: { achievedAt: "desc" },
          select: {
            id: true,
            outcomeType: true,
            placementRank: true,
            resultTitleEn: true,
            resultTitleAr: true,
            awardNameEn: true,
            awardNameAr: true,
            descriptionEn: true,
            descriptionAr: true,
            achievedAt: true,
          },
        },
      },
    });
  } catch {
    return null;
  }
}
