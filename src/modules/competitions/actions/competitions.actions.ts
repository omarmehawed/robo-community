"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { DEFAULT_LOCALE, isSupportedLocale, type Locale } from "@/i18n";
import { AppError } from "@/lib/errors";
import { getCurrentAuthContext } from "@/modules/auth-server";
import {
  approveCompetitionResult,
  createCompetition,
  createCompetitionStage,
  createCompetitionTeam,
  queueCompetitionPoints,
  recordCompetitionResult,
  registerIndividualParticipation,
  reviewCompetitionSubmission,
  reviewParticipation,
  submitCompetitionWork,
  updateCompetitionLifecycle,
  updateCompetitionStageStatus,
} from "../services/competitions.service";

async function getMeta() {
  const h = await headers();
  const forwarded = h.get("x-forwarded-for");
  return {
    ipAddress: forwarded ? (forwarded.split(",")[0]?.trim() ?? null) : h.get("x-real-ip"),
    userAgent: h.get("user-agent"),
  };
}

function normalizeLocale(raw: FormDataEntryValue | null): Locale {
  if (typeof raw === "string" && isSupportedLocale(raw)) return raw;
  return DEFAULT_LOCALE;
}

export interface CompetitionActionState {
  status: "idle" | "success" | "error";
  message?: string;
}

export async function createCompetitionAction(
  _prev: CompetitionActionState,
  formData: FormData,
): Promise<CompetitionActionState> {
  const locale = normalizeLocale(formData.get("locale"));
  const authCtx = await getCurrentAuthContext();
  if (!authCtx) redirect(`/${locale}/login`);

  const rawMin = String(formData.get("minTeamSize") ?? "").trim();
  const rawMax = String(formData.get("maxTeamSize") ?? "").trim();

  try {
    await createCompetition(
      authCtx,
      {
        slug: String(formData.get("slug") ?? ""),
        titleEn: String(formData.get("titleEn") ?? ""),
        titleAr: String(formData.get("titleAr") ?? ""),
        shortDescriptionEn: String(formData.get("shortDescriptionEn") ?? ""),
        shortDescriptionAr: String(formData.get("shortDescriptionAr") ?? ""),
        descriptionEn: String(formData.get("descriptionEn") ?? ""),
        descriptionAr: String(formData.get("descriptionAr") ?? ""),
        category: String(formData.get("category") ?? "ROBOTICS"),
        hostType: String(formData.get("hostType") ?? "ROBO_ORGANIZED") as
          "ROBO_ORGANIZED" | "EXTERNAL_PARTICIPATION" | "PARTNER_HOSTED",
        organizerNameEn: String(formData.get("organizerNameEn") ?? ""),
        organizerNameAr: String(formData.get("organizerNameAr") ?? ""),
        startsAt: String(formData.get("startsAt") ?? ""),
        endsAt: String(formData.get("endsAt") ?? ""),
        registrationOpensAt: String(formData.get("registrationOpensAt") ?? ""),
        registrationClosesAt: String(formData.get("registrationClosesAt") ?? ""),
        locationEn: String(formData.get("locationEn") ?? ""),
        locationAr: String(formData.get("locationAr") ?? ""),
        format: String(formData.get("format") ?? "PHYSICAL") as "PHYSICAL" | "ONLINE" | "HYBRID",
        participationMode: String(formData.get("participationMode") ?? "BOTH") as
          "INDIVIDUAL" | "TEAM" | "BOTH",
        eligibilityPolicy: String(formData.get("eligibilityPolicy") ?? "ACTIVE_MEMBERS_ONLY") as
          "ACTIVE_MEMBERS_ONLY" | "ACTIVE_WITH_APPROVED_EXCEPTIONS" | "OPEN_INTERNAL_SELECTION",
        minTeamSize: rawMin === "" ? null : Number(rawMin),
        maxTeamSize: rawMax === "" ? null : Number(rawMax),
        eligibilityEn: String(formData.get("eligibilityEn") ?? ""),
        eligibilityAr: String(formData.get("eligibilityAr") ?? ""),
        rulesEn: String(formData.get("rulesEn") ?? ""),
        rulesAr: String(formData.get("rulesAr") ?? ""),
        committeeId: String(formData.get("committeeId") ?? ""),
        internalNotes: String(formData.get("internalNotes") ?? ""),
      },
      await getMeta(),
    );
    revalidatePath(`/${locale}/admin/competitions`);
    revalidatePath(`/${locale}/competitions`);
    return { status: "success" };
  } catch (error) {
    return {
      status: "error",
      message: error instanceof AppError ? error.message : "Failed to create competition.",
    };
  }
}

export async function updateCompetitionLifecycleAction(
  _prev: CompetitionActionState,
  formData: FormData,
): Promise<CompetitionActionState> {
  const locale = normalizeLocale(formData.get("locale"));
  const authCtx = await getCurrentAuthContext();
  if (!authCtx) redirect(`/${locale}/login`);

  const competitionId = String(formData.get("competitionId") ?? "");
  try {
    await updateCompetitionLifecycle(
      authCtx,
      {
        competitionId,
        status: String(formData.get("status") ?? "DRAFT") as
          | "DRAFT"
          | "SCHEDULED"
          | "REGISTRATION_OPEN"
          | "REGISTRATION_CLOSED"
          | "SELECTION_IN_PROGRESS"
          | "ONGOING"
          | "COMPLETED"
          | "CANCELLED",
        isPublic: formData.get("isPublic") === "on",
      },
      await getMeta(),
    );
    revalidatePath(`/${locale}/admin/competitions`);
    revalidatePath(`/${locale}/admin/competitions/${competitionId}`);
    revalidatePath(`/${locale}/competitions`);
    return { status: "success" };
  } catch (error) {
    return {
      status: "error",
      message: error instanceof AppError ? error.message : "Failed to update competition status.",
    };
  }
}

export async function createCompetitionStageAction(
  _prev: CompetitionActionState,
  formData: FormData,
): Promise<CompetitionActionState> {
  const locale = normalizeLocale(formData.get("locale"));
  const authCtx = await getCurrentAuthContext();
  if (!authCtx) redirect(`/${locale}/login`);

  const competitionId = String(formData.get("competitionId") ?? "");
  try {
    await createCompetitionStage(
      authCtx,
      {
        competitionId,
        sortOrder: Number(formData.get("sortOrder") ?? 1),
        titleEn: String(formData.get("titleEn") ?? ""),
        titleAr: String(formData.get("titleAr") ?? ""),
        descriptionEn: String(formData.get("descriptionEn") ?? ""),
        descriptionAr: String(formData.get("descriptionAr") ?? ""),
        startsAt: String(formData.get("startsAt") ?? ""),
        endsAt: String(formData.get("endsAt") ?? ""),
        isPublic: formData.get("isPublic") === "on",
      },
      await getMeta(),
    );
    revalidatePath(`/${locale}/admin/competitions/${competitionId}`);
    return { status: "success" };
  } catch (error) {
    return {
      status: "error",
      message: error instanceof AppError ? error.message : "Failed to add stage.",
    };
  }
}

export async function updateStageStatusAction(
  _prev: CompetitionActionState,
  formData: FormData,
): Promise<CompetitionActionState> {
  const locale = normalizeLocale(formData.get("locale"));
  const authCtx = await getCurrentAuthContext();
  if (!authCtx) redirect(`/${locale}/login`);

  const competitionId = String(formData.get("competitionId") ?? "");
  try {
    await updateCompetitionStageStatus(
      authCtx,
      String(formData.get("stageId") ?? ""),
      String(formData.get("status") ?? "UPCOMING") as
        "UPCOMING" | "OPEN" | "IN_REVIEW" | "COMPLETED" | "CANCELLED",
      await getMeta(),
    );
    revalidatePath(`/${locale}/admin/competitions/${competitionId}`);
    return { status: "success" };
  } catch (error) {
    return {
      status: "error",
      message: error instanceof AppError ? error.message : "Failed to update stage.",
    };
  }
}

export async function registerIndividualAction(
  _prev: CompetitionActionState,
  formData: FormData,
): Promise<CompetitionActionState> {
  const locale = normalizeLocale(formData.get("locale"));
  const authCtx = await getCurrentAuthContext();
  if (!authCtx) redirect(`/${locale}/login`);

  const competitionId = String(formData.get("competitionId") ?? "");
  const memberId = String(formData.get("memberId") ?? "").trim();

  try {
    await registerIndividualParticipation(
      authCtx,
      {
        competitionId,
        ...(memberId ? { memberId } : {}),
        registrationNotes: String(formData.get("registrationNotes") ?? ""),
        approveException: formData.get("approveException") === "on",
        exceptionReason: String(formData.get("exceptionReason") ?? ""),
      },
      await getMeta(),
    );
    revalidatePath(`/${locale}/admin/competitions/${competitionId}`);
    revalidatePath(`/${locale}/workspace/competitions`);
    return { status: "success" };
  } catch (error) {
    return {
      status: "error",
      message: error instanceof AppError ? error.message : "Failed to register participant.",
    };
  }
}

export async function createTeamAction(
  _prev: CompetitionActionState,
  formData: FormData,
): Promise<CompetitionActionState> {
  const locale = normalizeLocale(formData.get("locale"));
  const authCtx = await getCurrentAuthContext();
  if (!authCtx) redirect(`/${locale}/login`);

  const competitionId = String(formData.get("competitionId") ?? "");
  const coordinatorMemberId = String(formData.get("coordinatorMemberId") ?? "").trim();
  const memberIds = formData
    .getAll("memberIds")
    .map((v) => String(v))
    .filter(Boolean);

  try {
    await createCompetitionTeam(
      authCtx,
      {
        competitionId,
        name: String(formData.get("name") ?? ""),
        description: String(formData.get("description") ?? ""),
        ...(coordinatorMemberId ? { coordinatorMemberId } : {}),
        memberIds,
      },
      await getMeta(),
    );
    revalidatePath(`/${locale}/admin/competitions/${competitionId}`);
    return { status: "success" };
  } catch (error) {
    return {
      status: "error",
      message: error instanceof AppError ? error.message : "Failed to create team.",
    };
  }
}

export async function reviewParticipationAction(
  _prev: CompetitionActionState,
  formData: FormData,
): Promise<CompetitionActionState> {
  const locale = normalizeLocale(formData.get("locale"));
  const authCtx = await getCurrentAuthContext();
  if (!authCtx) redirect(`/${locale}/login`);

  const competitionId = String(formData.get("competitionId") ?? "");
  const decision = String(formData.get("decision") ?? "ACCEPTED");
  try {
    await reviewParticipation(
      authCtx,
      {
        participationId: String(formData.get("participationId") ?? ""),
        participationStatus: decision as "ACCEPTED" | "REJECTED" | "COMPLETED" | "UNDER_REVIEW",
        approvalStatus: decision === "REJECTED" ? "REJECTED" : "APPROVED",
      },
      await getMeta(),
    );
    revalidatePath(`/${locale}/admin/competitions/${competitionId}`);
    return { status: "success" };
  } catch (error) {
    return {
      status: "error",
      message: error instanceof AppError ? error.message : "Failed to review participation.",
    };
  }
}

export async function submitCompetitionWorkAction(
  _prev: CompetitionActionState,
  formData: FormData,
): Promise<CompetitionActionState> {
  const locale = normalizeLocale(formData.get("locale"));
  const authCtx = await getCurrentAuthContext();
  if (!authCtx) redirect(`/${locale}/login`);

  const competitionId = String(formData.get("competitionId") ?? "");
  const uploadedEntry = formData.get("file");
  let filePayload: { buffer: Buffer; originalName: string; mimeType: string } | undefined;

  if (uploadedEntry instanceof File && uploadedEntry.size > 0) {
    const arrayBuffer = await uploadedEntry.arrayBuffer();
    filePayload = {
      buffer: Buffer.from(arrayBuffer),
      originalName: uploadedEntry.name,
      mimeType: uploadedEntry.type || "application/octet-stream",
    };
  }

  try {
    await submitCompetitionWork(
      authCtx,
      {
        competitionId,
        participationId: String(formData.get("participationId") ?? ""),
        stageId: String(formData.get("stageId") ?? ""),
        title: String(formData.get("title") ?? ""),
        submissionType: String(formData.get("submissionType") ?? "DOCUMENT") as
          | "DOCUMENT"
          | "PRESENTATION"
          | "VIDEO_LINK"
          | "TECHNICAL_REPORT"
          | "PROTOTYPE"
          | "EXTERNAL_REFERENCE",
        description: String(formData.get("description") ?? ""),
        externalUrl: String(formData.get("externalUrl") ?? ""),
        ...(filePayload ? { file: filePayload } : {}),
      },
      await getMeta(),
    );
    revalidatePath(`/${locale}/admin/competitions/${competitionId}`);
    revalidatePath(`/${locale}/workspace/competitions`);
    return { status: "success" };
  } catch (error) {
    return {
      status: "error",
      message: error instanceof AppError ? error.message : "Failed to submit deliverable.",
    };
  }
}

export async function reviewSubmissionAction(
  _prev: CompetitionActionState,
  formData: FormData,
): Promise<CompetitionActionState> {
  const locale = normalizeLocale(formData.get("locale"));
  const authCtx = await getCurrentAuthContext();
  if (!authCtx) redirect(`/${locale}/login`);

  const competitionId = String(formData.get("competitionId") ?? "");
  try {
    await reviewCompetitionSubmission(
      authCtx,
      {
        submissionId: String(formData.get("submissionId") ?? ""),
        reviewStatus: String(formData.get("reviewStatus") ?? "APPROVED") as
          "APPROVED" | "CHANGES_REQUESTED" | "REJECTED",
        feedback: String(formData.get("feedback") ?? ""),
      },
      await getMeta(),
    );
    revalidatePath(`/${locale}/admin/competitions/${competitionId}`);
    return { status: "success" };
  } catch (error) {
    return {
      status: "error",
      message: error instanceof AppError ? error.message : "Failed to review submission.",
    };
  }
}

export async function recordResultAction(
  _prev: CompetitionActionState,
  formData: FormData,
): Promise<CompetitionActionState> {
  const locale = normalizeLocale(formData.get("locale"));
  const authCtx = await getCurrentAuthContext();
  if (!authCtx) redirect(`/${locale}/login`);

  const competitionId = String(formData.get("competitionId") ?? "");
  const rawRank = String(formData.get("placementRank") ?? "").trim();

  try {
    await recordCompetitionResult(
      authCtx,
      {
        competitionId,
        participationId: String(formData.get("participationId") ?? ""),
        outcomeType: String(formData.get("outcomeType") ?? "AWARD") as
          "PLACEMENT" | "AWARD" | "QUALIFICATION" | "PARTICIPATION_VERIFIED",
        placementRank: rawRank === "" ? null : Number(rawRank),
        resultTitleEn: String(formData.get("resultTitleEn") ?? ""),
        resultTitleAr: String(formData.get("resultTitleAr") ?? ""),
        awardNameEn: String(formData.get("awardNameEn") ?? ""),
        awardNameAr: String(formData.get("awardNameAr") ?? ""),
        descriptionEn: String(formData.get("descriptionEn") ?? ""),
        descriptionAr: String(formData.get("descriptionAr") ?? ""),
        evidenceUrl: String(formData.get("evidenceUrl") ?? ""),
      },
      await getMeta(),
    );
    revalidatePath(`/${locale}/admin/competitions/${competitionId}`);
    return { status: "success" };
  } catch (error) {
    return {
      status: "error",
      message: error instanceof AppError ? error.message : "Failed to record result.",
    };
  }
}

export async function approveResultAction(
  _prev: CompetitionActionState,
  formData: FormData,
): Promise<CompetitionActionState> {
  const locale = normalizeLocale(formData.get("locale"));
  const authCtx = await getCurrentAuthContext();
  if (!authCtx) redirect(`/${locale}/login`);

  const competitionId = String(formData.get("competitionId") ?? "");
  try {
    await approveCompetitionResult(
      authCtx,
      {
        resultId: String(formData.get("resultId") ?? ""),
        approvalStatus: String(formData.get("approvalStatus") ?? "APPROVED") as
          "APPROVED" | "REJECTED",
        isPublic: formData.get("isPublic") === "on",
        syncToAchievement: formData.get("syncToAchievement") === "on",
      },
      await getMeta(),
    );
    revalidatePath(`/${locale}/admin/competitions/${competitionId}`);
    revalidatePath(`/${locale}/competitions`);
    revalidatePath(`/${locale}/achievements`);
    revalidatePath(`/${locale}/admin/points`);
    return { status: "success" };
  } catch (error) {
    return {
      status: "error",
      message: error instanceof AppError ? error.message : "Failed to approve result.",
    };
  }
}

export async function queueCompetitionPointsAction(
  _prev: CompetitionActionState,
  formData: FormData,
): Promise<CompetitionActionState> {
  const locale = normalizeLocale(formData.get("locale"));
  const authCtx = await getCurrentAuthContext();
  if (!authCtx) redirect(`/${locale}/login`);

  const competitionId = String(formData.get("competitionId") ?? "");
  try {
    await queueCompetitionPoints(
      authCtx,
      {
        competitionId,
        memberId: String(formData.get("memberId") ?? ""),
        activityKey: String(formData.get("activityKey") ?? ""),
        amount: Number(formData.get("amount") ?? 0),
        isWinOrAward: formData.get("isWinOrAward") === "on",
        reason: String(formData.get("reason") ?? ""),
      },
      await getMeta(),
    );
    revalidatePath(`/${locale}/admin/competitions/${competitionId}`);
    revalidatePath(`/${locale}/admin/points`);
    return { status: "success" };
  } catch (error) {
    return {
      status: "error",
      message: error instanceof AppError ? error.message : "Failed to queue points.",
    };
  }
}
