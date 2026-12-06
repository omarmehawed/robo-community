"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { DEFAULT_LOCALE, isSupportedLocale, type Locale } from "@/i18n";
import { AppError } from "@/lib/errors";
import { getCurrentAuthContext } from "@/modules/auth-server";
import {
  createAchievement,
  createCompensatingCorrection,
  reviewAchievement,
  reviewPointTransaction,
  submitPointTransaction,
  updateRankDefinition,
} from "../services/points.service";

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

export interface PointsActionState {
  status: "idle" | "success" | "error";
  message?: string;
}

export async function submitPointsAction(
  _prev: PointsActionState,
  formData: FormData,
): Promise<PointsActionState> {
  const locale = normalizeLocale(formData.get("locale"));
  const authCtx = await getCurrentAuthContext();
  if (!authCtx) redirect(`/${locale}/login`);

  try {
    await submitPointTransaction(
      authCtx,
      {
        memberId: String(formData.get("memberId") ?? ""),
        amount: Number(formData.get("amount") ?? 0),
        source: String(formData.get("source") ?? "ACTIVITY") as
          "TASK" | "TRAINING" | "COMPETITION" | "COMPETITION_WIN" | "ACTIVITY" | "CORRECTION",
        reason: String(formData.get("reason") ?? ""),
      },
      await getMeta(),
    );
    revalidatePath(`/${locale}/admin/points`);
    return { status: "success" };
  } catch (error) {
    return {
      status: "error",
      message: error instanceof AppError ? error.message : "Failed to submit points.",
    };
  }
}

export async function reviewPointsAction(
  _prev: PointsActionState,
  formData: FormData,
): Promise<PointsActionState> {
  const locale = normalizeLocale(formData.get("locale"));
  const authCtx = await getCurrentAuthContext();
  if (!authCtx) redirect(`/${locale}/login`);

  try {
    await reviewPointTransaction(
      authCtx,
      {
        transactionId: String(formData.get("transactionId") ?? ""),
        decision: String(formData.get("decision") ?? "REJECTED") as "APPROVED" | "REJECTED",
        reviewNote: String(formData.get("reviewNote") ?? ""),
      },
      await getMeta(),
    );
    revalidatePath(`/${locale}/admin/points`);
    revalidatePath(`/${locale}/workspace/points`);
    return { status: "success" };
  } catch (error) {
    return {
      status: "error",
      message: error instanceof AppError ? error.message : "Failed to review transaction.",
    };
  }
}

export async function createCorrectionAction(
  _prev: PointsActionState,
  formData: FormData,
): Promise<PointsActionState> {
  const locale = normalizeLocale(formData.get("locale"));
  const authCtx = await getCurrentAuthContext();
  if (!authCtx) redirect(`/${locale}/login`);

  try {
    await createCompensatingCorrection(
      authCtx,
      {
        relatedTransactionId: String(formData.get("relatedTransactionId") ?? ""),
        deltaAmount: Number(formData.get("deltaAmount") ?? 0),
        reason: String(formData.get("reason") ?? ""),
      },
      await getMeta(),
    );
    revalidatePath(`/${locale}/admin/points`);
    revalidatePath(`/${locale}/workspace/points`);
    return { status: "success" };
  } catch (error) {
    return {
      status: "error",
      message: error instanceof AppError ? error.message : "Failed to record correction.",
    };
  }
}

export async function updateRankDefinitionAction(
  _prev: PointsActionState,
  formData: FormData,
): Promise<PointsActionState> {
  const locale = normalizeLocale(formData.get("locale"));
  const authCtx = await getCurrentAuthContext();
  if (!authCtx) redirect(`/${locale}/login`);

  const rawPoints = String(formData.get("minApprovedPoints") ?? "").trim();
  const rawAch = String(formData.get("requiredAchievementCount") ?? "").trim();

  try {
    await updateRankDefinition(
      authCtx,
      {
        key: String(formData.get("key") ?? "ROOKIE") as "ROOKIE" | "ENGINEER" | "INNOVATOR",
        minApprovedPoints: rawPoints === "" ? null : Number(rawPoints),
        requiredAchievementCount: rawAch === "" ? null : Number(rawAch),
        autoPromotionEnabled: formData.get("autoPromotionEnabled") === "on",
      },
      await getMeta(),
    );
    revalidatePath(`/${locale}/admin/points`);
    return { status: "success" };
  } catch (error) {
    return {
      status: "error",
      message: error instanceof AppError ? error.message : "Failed to update rank threshold.",
    };
  }
}

export async function createAchievementAction(
  _prev: PointsActionState,
  formData: FormData,
): Promise<PointsActionState> {
  const locale = normalizeLocale(formData.get("locale"));
  const authCtx = await getCurrentAuthContext();
  if (!authCtx) redirect(`/${locale}/login`);

  try {
    await createAchievement(
      authCtx,
      {
        titleEn: String(formData.get("titleEn") ?? ""),
        titleAr: String(formData.get("titleAr") ?? ""),
        descriptionEn: String(formData.get("descriptionEn") ?? ""),
        descriptionAr: String(formData.get("descriptionAr") ?? ""),
        category: String(formData.get("category") ?? "TECHNICAL") as
          "TECHNICAL" | "COMPETITION" | "TRAINING" | "COMMUNITY" | "ORGANIZATIONAL",
        memberId: String(formData.get("memberId") ?? ""),
        achievedAt: String(formData.get("achievedAt") ?? ""),
        evidenceUrl: String(formData.get("evidenceUrl") ?? ""),
        isPublic: formData.get("isPublic") === "on",
      },
      await getMeta(),
    );
    revalidatePath(`/${locale}/admin/points`);
    return { status: "success" };
  } catch (error) {
    return {
      status: "error",
      message: error instanceof AppError ? error.message : "Failed to create achievement.",
    };
  }
}

export async function reviewAchievementAction(
  _prev: PointsActionState,
  formData: FormData,
): Promise<PointsActionState> {
  const locale = normalizeLocale(formData.get("locale"));
  const authCtx = await getCurrentAuthContext();
  if (!authCtx) redirect(`/${locale}/login`);

  try {
    await reviewAchievement(
      authCtx,
      {
        achievementId: String(formData.get("achievementId") ?? ""),
        approvalStatus: String(formData.get("approvalStatus") ?? "APPROVED") as
          "APPROVED" | "REJECTED",
        isPublic: formData.get("isPublic") === "on",
      },
      await getMeta(),
    );
    revalidatePath(`/${locale}/admin/points`);
    revalidatePath(`/${locale}/achievements`);
    return { status: "success" };
  } catch (error) {
    return {
      status: "error",
      message: error instanceof AppError ? error.message : "Failed to review achievement.",
    };
  }
}
