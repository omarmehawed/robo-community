"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { DEFAULT_LOCALE, isSupportedLocale, type Locale } from "@/i18n";
import { AppError } from "@/lib/errors";
import { getCurrentAuthContext } from "@/modules/auth-server";
import { type CmsPageKey } from "../schemas/cms.schema";
import {
  createCmsPartner,
  restoreCmsRevision,
  saveCmsPageDraft,
  saveSiteNavigation,
  transitionCmsPageStatus,
  updateCmsPartnerStatus,
  uploadCmsMediaAsset,
} from "../services/cms.service";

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

export interface CmsActionState {
  status: "idle" | "success" | "error";
  message?: string;
}

export async function saveCmsPageDraftAction(
  _prev: CmsActionState,
  formData: FormData,
): Promise<CmsActionState> {
  const locale = normalizeLocale(formData.get("locale"));
  const authCtx = await getCurrentAuthContext();
  if (!authCtx) redirect(`/${locale}/login`);

  const pageKey = String(formData.get("pageKey") ?? "home") as CmsPageKey;
  const headingEn = String(formData.get("headingEn") ?? "").trim();
  const bodyEn = String(formData.get("bodyEn") ?? "").trim();
  const headingAr = String(formData.get("headingAr") ?? "").trim();
  const bodyAr = String(formData.get("bodyAr") ?? "").trim();

  const draftContentEn = {
    blocks: headingEn && bodyEn ? [{ type: "HERO", heading: headingEn, body: bodyEn }] : [],
  };
  const draftContentAr = {
    blocks: headingAr && bodyAr ? [{ type: "HERO", heading: headingAr, body: bodyAr }] : [],
  };

  try {
    await saveCmsPageDraft(
      authCtx,
      {
        pageKey,
        draftContentEn,
        draftContentAr,
        seoConfig: {
          titleEn: String(formData.get("seoTitleEn") ?? ""),
          titleAr: String(formData.get("seoTitleAr") ?? ""),
          descriptionEn: String(formData.get("seoDescEn") ?? ""),
          descriptionAr: String(formData.get("seoDescAr") ?? ""),
        },
        note: String(formData.get("note") ?? ""),
      },
      await getMeta(),
    );
    revalidatePath(`/${locale}/admin/cms`);
    return { status: "success" };
  } catch (error) {
    return {
      status: "error",
      message: error instanceof AppError ? error.message : "Failed to save CMS draft.",
    };
  }
}

export async function transitionCmsPageStatusAction(
  _prev: CmsActionState,
  formData: FormData,
): Promise<CmsActionState> {
  const locale = normalizeLocale(formData.get("locale"));
  const authCtx = await getCurrentAuthContext();
  if (!authCtx) redirect(`/${locale}/login`);

  const pageKey = String(formData.get("pageKey") ?? "home") as CmsPageKey;
  try {
    await transitionCmsPageStatus(
      authCtx,
      {
        pageKey,
        nextStatus: String(formData.get("nextStatus") ?? "IN_REVIEW") as
          "DRAFT" | "IN_REVIEW" | "APPROVED" | "SCHEDULED" | "PUBLISHED" | "ARCHIVED",
      },
      await getMeta(),
    );
    revalidatePath(`/${locale}/admin/cms`);
    revalidatePath(`/${locale}`);
    return { status: "success" };
  } catch (error) {
    return {
      status: "error",
      message: error instanceof AppError ? error.message : "Failed to transition page status.",
    };
  }
}

export async function restoreCmsRevisionAction(
  _prev: CmsActionState,
  formData: FormData,
): Promise<CmsActionState> {
  const locale = normalizeLocale(formData.get("locale"));
  const authCtx = await getCurrentAuthContext();
  if (!authCtx) redirect(`/${locale}/login`);

  try {
    await restoreCmsRevision(authCtx, String(formData.get("revisionId") ?? ""), await getMeta());
    revalidatePath(`/${locale}/admin/cms`);
    return { status: "success" };
  } catch (error) {
    return {
      status: "error",
      message: error instanceof AppError ? error.message : "Failed to restore revision.",
    };
  }
}

export async function createPartnerAction(
  _prev: CmsActionState,
  formData: FormData,
): Promise<CmsActionState> {
  const locale = normalizeLocale(formData.get("locale"));
  const authCtx = await getCurrentAuthContext();
  if (!authCtx) redirect(`/${locale}/login`);

  try {
    await createCmsPartner(
      authCtx,
      {
        nameEn: String(formData.get("nameEn") ?? ""),
        nameAr: String(formData.get("nameAr") ?? ""),
        descriptionEn: String(formData.get("descriptionEn") ?? ""),
        descriptionAr: String(formData.get("descriptionAr") ?? ""),
        websiteUrl: String(formData.get("websiteUrl") ?? ""),
        category: String(formData.get("category") ?? ""),
        sortOrder: Number(formData.get("sortOrder") ?? 1),
      },
      await getMeta(),
    );
    revalidatePath(`/${locale}/admin/cms`);
    revalidatePath(`/${locale}/partners`);
    return { status: "success" };
  } catch (error) {
    return {
      status: "error",
      message: error instanceof AppError ? error.message : "Failed to create partner.",
    };
  }
}

export async function updatePartnerStatusAction(
  _prev: CmsActionState,
  formData: FormData,
): Promise<CmsActionState> {
  const locale = normalizeLocale(formData.get("locale"));
  const authCtx = await getCurrentAuthContext();
  if (!authCtx) redirect(`/${locale}/login`);

  try {
    await updateCmsPartnerStatus(
      authCtx,
      String(formData.get("partnerId") ?? ""),
      String(formData.get("status") ?? "PUBLISHED") as
        "DRAFT" | "IN_REVIEW" | "APPROVED" | "SCHEDULED" | "PUBLISHED" | "ARCHIVED",
      await getMeta(),
    );
    revalidatePath(`/${locale}/admin/cms`);
    revalidatePath(`/${locale}/partners`);
    return { status: "success" };
  } catch (error) {
    return {
      status: "error",
      message: error instanceof AppError ? error.message : "Failed to update partner.",
    };
  }
}

export async function uploadCmsMediaAction(
  _prev: CmsActionState,
  formData: FormData,
): Promise<CmsActionState> {
  const locale = normalizeLocale(formData.get("locale"));
  const authCtx = await getCurrentAuthContext();
  if (!authCtx) redirect(`/${locale}/login`);

  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) {
    return { status: "error", message: "Please select an image file to upload." };
  }

  try {
    const ab = await file.arrayBuffer();
    await uploadCmsMediaAsset(
      authCtx,
      {
        buffer: Buffer.from(ab),
        originalName: file.name,
        mimeType: file.type || "application/octet-stream",
        altTextEn: String(formData.get("altTextEn") ?? ""),
        altTextAr: String(formData.get("altTextAr") ?? ""),
      },
      await getMeta(),
    );
    revalidatePath(`/${locale}/admin/cms`);
    return { status: "success" };
  } catch (error) {
    return {
      status: "error",
      message: error instanceof AppError ? error.message : "Media upload failed.",
    };
  }
}

export async function saveNavigationAction(
  _prev: CmsActionState,
  formData: FormData,
): Promise<CmsActionState> {
  const locale = normalizeLocale(formData.get("locale"));
  const authCtx = await getCurrentAuthContext();
  if (!authCtx) redirect(`/${locale}/login`);

  try {
    await saveSiteNavigation(
      authCtx,
      {
        footerSummaryEn: String(formData.get("footerSummaryEn") ?? ""),
        footerSummaryAr: String(formData.get("footerSummaryAr") ?? ""),
        socialLinks: [],
      },
      formData.get("publish") === "on",
      await getMeta(),
    );
    revalidatePath(`/${locale}/admin/cms`);
    return { status: "success" };
  } catch (error) {
    return {
      status: "error",
      message: error instanceof AppError ? error.message : "Failed to save navigation config.",
    };
  }
}
