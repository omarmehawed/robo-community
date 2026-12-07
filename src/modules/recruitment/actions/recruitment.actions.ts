"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { DEFAULT_LOCALE, isSupportedLocale, type Locale } from "@/i18n";
import { AppError } from "@/lib/errors";
import { getCurrentAuthContext } from "@/modules/auth-server";
import {
  createRecruitmentCycle,
  onboardAcceptedApplicant,
  recordApplicationEvaluation,
  scheduleApplicationInterview,
  submitPublicApplication,
  updateApplicationStatus,
  updateRecruitmentCycleStatus,
} from "../services/recruitment.service";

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

export interface RecruitmentActionState {
  status: "idle" | "success" | "error";
  message?: string;
}

export async function submitPublicApplicationAction(
  _prev: RecruitmentActionState,
  formData: FormData,
): Promise<RecruitmentActionState> {
  try {
    await submitPublicApplication(
      {
        cycleId: String(formData.get("cycleId") ?? ""),
        applicantFullName: String(formData.get("applicantFullName") ?? ""),
        applicantEmail: String(formData.get("applicantEmail") ?? ""),
        applicantPhone: String(formData.get("applicantPhone") ?? ""),
        universityName: String(formData.get("universityName") ?? ""),
        academicYear: String(formData.get("academicYear") ?? ""),
        preferredCommitteeId: String(formData.get("preferredCommitteeId") ?? ""),
        experience: String(formData.get("experience") ?? ""),
        skills: String(formData.get("skills") ?? ""),
        motivation: String(formData.get("motivation") ?? ""),
        consent: (formData.get("consent") === "on") as true,
      },
      await getMeta(),
    );
    return { status: "success" };
  } catch (error) {
    return {
      status: "error",
      message: error instanceof AppError ? error.message : "Failed to submit application.",
    };
  }
}

export async function createCycleAction(
  _prev: RecruitmentActionState,
  formData: FormData,
): Promise<RecruitmentActionState> {
  const locale = normalizeLocale(formData.get("locale"));
  const authCtx = await getCurrentAuthContext();
  if (!authCtx) redirect(`/${locale}/login`);

  try {
    await createRecruitmentCycle(
      authCtx,
      {
        slug: String(formData.get("slug") ?? ""),
        titleEn: String(formData.get("titleEn") ?? ""),
        titleAr: String(formData.get("titleAr") ?? ""),
        descriptionEn: String(formData.get("descriptionEn") ?? ""),
        descriptionAr: String(formData.get("descriptionAr") ?? ""),
        opensAt: String(formData.get("opensAt") ?? ""),
        closesAt: String(formData.get("closesAt") ?? ""),
        status: String(formData.get("status") ?? "DRAFT") as "DRAFT" | "OPEN" | "CLOSED",
      },
      await getMeta(),
    );
    revalidatePath(`/${locale}/admin/recruitment`);
    revalidatePath(`/${locale}/join`);
    return { status: "success" };
  } catch (error) {
    return {
      status: "error",
      message: error instanceof AppError ? error.message : "Failed to create recruitment cycle.",
    };
  }
}

export async function updateCycleStatusAction(
  _prev: RecruitmentActionState,
  formData: FormData,
): Promise<RecruitmentActionState> {
  const locale = normalizeLocale(formData.get("locale"));
  const authCtx = await getCurrentAuthContext();
  if (!authCtx) redirect(`/${locale}/login`);

  try {
    await updateRecruitmentCycleStatus(
      authCtx,
      String(formData.get("cycleId") ?? ""),
      String(formData.get("status") ?? "CLOSED") as
        "DRAFT" | "SCHEDULED" | "OPEN" | "CLOSED" | "COMPLETED" | "CANCELLED",
      await getMeta(),
    );
    revalidatePath(`/${locale}/admin/recruitment`);
    revalidatePath(`/${locale}/join`);
    return { status: "success" };
  } catch (error) {
    return {
      status: "error",
      message: error instanceof AppError ? error.message : "Failed to update cycle status.",
    };
  }
}

export async function updateApplicationStatusAction(
  _prev: RecruitmentActionState,
  formData: FormData,
): Promise<RecruitmentActionState> {
  const locale = normalizeLocale(formData.get("locale"));
  const authCtx = await getCurrentAuthContext();
  if (!authCtx) redirect(`/${locale}/login`);

  const applicationId = String(formData.get("applicationId") ?? "");
  try {
    await updateApplicationStatus(
      authCtx,
      {
        applicationId,
        newStatus: String(formData.get("newStatus") ?? "UNDER_REVIEW") as
          | "SUBMITTED"
          | "UNDER_REVIEW"
          | "SHORTLISTED"
          | "INTERVIEW_SCHEDULED"
          | "INTERVIEW_COMPLETED"
          | "ACCEPTED"
          | "REJECTED"
          | "WITHDRAWN",
        note: String(formData.get("note") ?? ""),
      },
      await getMeta(),
    );
    revalidatePath(`/${locale}/admin/recruitment`);
    revalidatePath(`/${locale}/admin/recruitment/applications/${applicationId}`);
    return { status: "success" };
  } catch (error) {
    return {
      status: "error",
      message: error instanceof AppError ? error.message : "Failed to update application status.",
    };
  }
}

export async function recordEvaluationAction(
  _prev: RecruitmentActionState,
  formData: FormData,
): Promise<RecruitmentActionState> {
  const locale = normalizeLocale(formData.get("locale"));
  const authCtx = await getCurrentAuthContext();
  if (!authCtx) redirect(`/${locale}/login`);

  const applicationId = String(formData.get("applicationId") ?? "");
  try {
    await recordApplicationEvaluation(
      authCtx,
      {
        applicationId,
        overallAssessment: String(formData.get("overallAssessment") ?? ""),
        privateNotes: String(formData.get("privateNotes") ?? ""),
      },
      await getMeta(),
    );
    revalidatePath(`/${locale}/admin/recruitment/applications/${applicationId}`);
    return { status: "success" };
  } catch (error) {
    return {
      status: "error",
      message: error instanceof AppError ? error.message : "Failed to save evaluation.",
    };
  }
}

export async function scheduleInterviewAction(
  _prev: RecruitmentActionState,
  formData: FormData,
): Promise<RecruitmentActionState> {
  const locale = normalizeLocale(formData.get("locale"));
  const authCtx = await getCurrentAuthContext();
  if (!authCtx) redirect(`/${locale}/login`);

  const applicationId = String(formData.get("applicationId") ?? "");
  try {
    await scheduleApplicationInterview(
      authCtx,
      {
        applicationId,
        scheduledAt: String(formData.get("scheduledAt") ?? ""),
        locationOrMeeting: String(formData.get("locationOrMeeting") ?? ""),
        privateNotes: String(formData.get("privateNotes") ?? ""),
      },
      await getMeta(),
    );
    revalidatePath(`/${locale}/admin/recruitment/applications/${applicationId}`);
    return { status: "success" };
  } catch (error) {
    return {
      status: "error",
      message: error instanceof AppError ? error.message : "Failed to schedule interview.",
    };
  }
}

export async function onboardApplicantAction(
  _prev: RecruitmentActionState,
  formData: FormData,
): Promise<RecruitmentActionState> {
  const locale = normalizeLocale(formData.get("locale"));
  const authCtx = await getCurrentAuthContext();
  if (!authCtx) redirect(`/${locale}/login`);

  const applicationId = String(formData.get("applicationId") ?? "");
  try {
    const username = String(formData.get("username") ?? "").trim();
    const committeeId = String(formData.get("committeeId") ?? "").trim();
    await onboardAcceptedApplicant(
      authCtx,
      {
        applicationId,
        memberCode: String(formData.get("memberCode") ?? ""),
        ...(username ? { username } : {}),
        ...(committeeId ? { committeeId } : {}),
      },
      await getMeta(),
    );
    revalidatePath(`/${locale}/admin/recruitment`);
    revalidatePath(`/${locale}/admin/recruitment/applications/${applicationId}`);
    revalidatePath(`/${locale}/admin/members`);
    revalidatePath(`/${locale}/admin/users`);
    return { status: "success" };
  } catch (error) {
    return {
      status: "error",
      message: error instanceof AppError ? error.message : "Failed to onboard applicant.",
    };
  }
}
