import "server-only";
import { AuditResult, type CmsPublishStatus, type Prisma } from "@/generated/prisma/client";
import {
  CACHE_TAGS,
  createPublicCachedQuery,
  invalidatePublicCache,
} from "@/lib/cache/public-cache";
import { ConflictError, NotFoundError, ValidationError } from "@/lib/errors";
import { getPrismaClient } from "@/lib/prisma";
import { getR2ConfigStatus, uploadStoredFile } from "@/lib/storage";
import { recordAuditEvent } from "@/modules/audit";
import { type AuthPrincipal, assertPermission, PERMISSIONS } from "@/modules/rbac";
import {
  CMS_PAGE_KEYS,
  type CmsPageContent,
  type CmsPageKey,
  cmsNavigationSchema,
  cmsPageContentSchema,
  cmsSeoSchema,
  isCmsContentComplete,
  isSafeCmsUrl,
  isValidCmsTransition,
} from "../schemas/cms.schema";

async function recordCmsRevision(params: {
  targetType: string;
  targetId: string;
  editorUserId: string;
  previousSnapshot: unknown;
  nextSnapshot: unknown;
  publishStatus: CmsPublishStatus;
  note?: string;
}) {
  const prisma = getPrismaClient();
  const latest = await prisma.cmsRevision.findFirst({
    where: { targetType: params.targetType, targetId: params.targetId },
    orderBy: { revisionNumber: "desc" },
    select: { revisionNumber: true },
  });
  const nextNum = (latest?.revisionNumber ?? 0) + 1;

  return prisma.cmsRevision.create({
    data: {
      targetType: params.targetType,
      targetId: params.targetId,
      revisionNumber: nextNum,
      editorUserId: params.editorUserId,
      previousSnapshot: (params.previousSnapshot ?? null) as Prisma.InputJsonValue,
      nextSnapshot: params.nextSnapshot as Prisma.InputJsonValue,
      publishStatus: params.publishStatus,
      note: params.note ?? null,
    },
  });
}

export async function saveCmsPageDraft(
  actor: AuthPrincipal,
  input: {
    pageKey: CmsPageKey;
    draftContentEn: unknown;
    draftContentAr: unknown;
    seoConfig?: unknown;
    note?: string;
  },
  meta: { ipAddress?: string | null; userAgent?: string | null },
) {
  assertPermission(actor, PERMISSIONS.CMS_PAGES_EDIT);
  if (!CMS_PAGE_KEYS.includes(input.pageKey)) {
    throw new ValidationError("Unsupported CMS page key.");
  }

  const parsedEn = cmsPageContentSchema.safeParse(input.draftContentEn);
  const parsedAr = cmsPageContentSchema.safeParse(input.draftContentAr);
  if (!parsedEn.success || !parsedAr.success) {
    throw new ValidationError(
      parsedEn.error?.issues[0]?.message ??
        parsedAr.error?.issues[0]?.message ??
        "Invalid CMS block structure.",
    );
  }

  const parsedSeo = input.seoConfig ? cmsSeoSchema.safeParse(input.seoConfig) : null;
  if (parsedSeo && !parsedSeo.success) {
    throw new ValidationError(parsedSeo.error.issues[0]?.message ?? "Invalid SEO metadata.");
  }

  const prisma = getPrismaClient();
  const existing = await prisma.cmsPage.findUnique({ where: { pageKey: input.pageKey } });

  const completeEn = isCmsContentComplete(parsedEn.data);
  const completeAr = isCmsContentComplete(parsedAr.data);

  const saved = await prisma.cmsPage.upsert({
    where: { pageKey: input.pageKey },
    create: {
      pageKey: input.pageKey,
      status: "DRAFT",
      draftContentEn: parsedEn.data as Prisma.InputJsonValue,
      draftContentAr: parsedAr.data as Prisma.InputJsonValue,
      translationCompleteEn: completeEn,
      translationCompleteAr: completeAr,
      seoConfig: (parsedSeo?.data ?? {}) as Prisma.InputJsonValue,
      updatedById: actor.userId,
    },
    update: {
      draftContentEn: parsedEn.data as Prisma.InputJsonValue,
      draftContentAr: parsedAr.data as Prisma.InputJsonValue,
      translationCompleteEn: completeEn,
      translationCompleteAr: completeAr,
      ...(parsedSeo ? { seoConfig: parsedSeo.data as Prisma.InputJsonValue } : {}),
      updatedById: actor.userId,
    },
  });

  await recordCmsRevision({
    targetType: "CmsPage",
    targetId: saved.id,
    editorUserId: actor.userId,
    previousSnapshot: existing
      ? { draftContentEn: existing.draftContentEn, draftContentAr: existing.draftContentAr }
      : null,
    nextSnapshot: { draftContentEn: parsedEn.data, draftContentAr: parsedAr.data },
    publishStatus: saved.status,
    ...(input.note ? { note: input.note } : {}),
  });

  await recordAuditEvent({
    actorUserId: actor.userId,
    action: "CMS_PAGE_DRAFT_SAVED",
    targetType: "CmsPage",
    targetId: saved.id,
    result: AuditResult.SUCCESS,
    ipAddress: meta.ipAddress ?? null,
    userAgent: meta.userAgent ?? null,
    metadata: { pageKey: saved.pageKey, completeEn, completeAr },
  });

  return saved;
}

export async function transitionCmsPageStatus(
  actor: AuthPrincipal,
  input: { pageKey: CmsPageKey; nextStatus: CmsPublishStatus; scheduledPublishAt?: string },
  meta: { ipAddress?: string | null; userAgent?: string | null },
) {
  if (input.nextStatus === "PUBLISHED" || input.nextStatus === "ARCHIVED") {
    assertPermission(actor, PERMISSIONS.CMS_PAGES_PUBLISH);
  } else if (input.nextStatus === "APPROVED") {
    assertPermission(actor, PERMISSIONS.CMS_PAGES_REVIEW);
  } else if (input.nextStatus === "SCHEDULED") {
    assertPermission(actor, PERMISSIONS.CMS_PAGES_PUBLISH);
  } else {
    assertPermission(actor, PERMISSIONS.CMS_PAGES_REVIEW);
  }

  const prisma = getPrismaClient();
  const page = await prisma.cmsPage.findUnique({ where: { pageKey: input.pageKey } });
  if (!page) throw new NotFoundError("CMS page draft not found. Save a draft first.");

  if (!isValidCmsTransition(page.status, input.nextStatus)) {
    throw new ConflictError(`Invalid CMS transition from ${page.status} to ${input.nextStatus}.`);
  }

  if (
    input.nextStatus === "PUBLISHED" &&
    (!page.translationCompleteEn || !page.translationCompleteAr)
  ) {
    throw new ValidationError(
      "Both English and Arabic translations must be complete before publishing.",
    );
  }

  const scheduledDate = input.scheduledPublishAt ? new Date(input.scheduledPublishAt) : null;
  const isPublishing = input.nextStatus === "PUBLISHED";

  const updated = await prisma.cmsPage.update({
    where: { id: page.id },
    data: {
      status: input.nextStatus,
      ...(scheduledDate && !Number.isNaN(scheduledDate.getTime())
        ? { scheduledPublishAt: scheduledDate }
        : {}),
      ...(isPublishing
        ? {
            publishedContentEn: page.draftContentEn as Prisma.InputJsonValue,
            publishedContentAr: page.draftContentAr as Prisma.InputJsonValue,
            publishedVersion: (page.publishedVersion ?? 0) + 1,
            publishedById: actor.userId,
          }
        : {}),
    },
  });

  await recordCmsRevision({
    targetType: "CmsPage",
    targetId: page.id,
    editorUserId: actor.userId,
    previousSnapshot: { status: page.status, publishedVersion: page.publishedVersion },
    nextSnapshot: {
      status: updated.status,
      publishedVersion: updated.publishedVersion,
      draftContentEn: updated.draftContentEn,
      draftContentAr: updated.draftContentAr,
    },
    publishStatus: updated.status,
    note: `Status transitioned to ${updated.status}`,
  });

  await recordAuditEvent({
    actorUserId: actor.userId,
    action: "CMS_PAGE_STATUS_UPDATED",
    targetType: "CmsPage",
    targetId: page.id,
    result: AuditResult.SUCCESS,
    ipAddress: meta.ipAddress ?? null,
    userAgent: meta.userAgent ?? null,
    metadata: { pageKey: page.pageKey, nextStatus: updated.status },
  });

  return updated;
}

export async function restoreCmsRevision(
  actor: AuthPrincipal,
  revisionId: string,
  meta: { ipAddress?: string | null; userAgent?: string | null },
) {
  assertPermission(actor, PERMISSIONS.CMS_REVISIONS_RESTORE);
  const prisma = getPrismaClient();
  const rev = await prisma.cmsRevision.findUnique({ where: { id: revisionId } });
  if (!rev || rev.targetType !== "CmsPage") {
    throw new NotFoundError("CMS page revision not found.");
  }

  const snap = rev.nextSnapshot as { draftContentEn?: unknown; draftContentAr?: unknown };
  const page = await prisma.cmsPage.findUnique({ where: { id: rev.targetId } });
  if (!page) throw new NotFoundError("Target CMS page not found.");

  const restoredEn = snap.draftContentEn ?? page.draftContentEn;
  const restoredAr = snap.draftContentAr ?? page.draftContentAr;

  const updated = await prisma.cmsPage.update({
    where: { id: page.id },
    data: {
      draftContentEn: restoredEn as Prisma.InputJsonValue,
      draftContentAr: restoredAr as Prisma.InputJsonValue,
      status: "DRAFT",
      updatedById: actor.userId,
    },
  });

  await recordCmsRevision({
    targetType: "CmsPage",
    targetId: page.id,
    editorUserId: actor.userId,
    previousSnapshot: { draftContentEn: page.draftContentEn, draftContentAr: page.draftContentAr },
    nextSnapshot: { draftContentEn: restoredEn, draftContentAr: restoredAr },
    publishStatus: "DRAFT",
    note: `Restored revision #${rev.revisionNumber}`,
  });

  await recordAuditEvent({
    actorUserId: actor.userId,
    action: "CMS_REVISION_RESTORED",
    targetType: "CmsPage",
    targetId: page.id,
    result: AuditResult.SUCCESS,
    ipAddress: meta.ipAddress ?? null,
    userAgent: meta.userAgent ?? null,
    metadata: { restoredRevisionNumber: rev.revisionNumber },
  });

  return updated;
}

export async function createCmsPartner(
  actor: AuthPrincipal,
  input: {
    nameEn: string;
    nameAr: string;
    descriptionEn?: string;
    descriptionAr?: string;
    websiteUrl?: string;
    category?: string;
    sortOrder?: number;
  },
  meta: { ipAddress?: string | null; userAgent?: string | null },
) {
  assertPermission(actor, PERMISSIONS.CMS_PARTNERS_MANAGE);
  if (input.websiteUrl && !isSafeCmsUrl(input.websiteUrl)) {
    throw new ValidationError("Partner website URL must use https://.");
  }

  const prisma = getPrismaClient();
  const created = await prisma.cmsPartner.create({
    data: {
      nameEn: input.nameEn.trim(),
      nameAr: input.nameAr.trim(),
      descriptionEn: input.descriptionEn?.trim() || null,
      descriptionAr: input.descriptionAr?.trim() || null,
      websiteUrl: input.websiteUrl?.trim() || null,
      category: input.category?.trim() || null,
      sortOrder: Math.max(1, input.sortOrder ?? 1),
      status: "DRAFT",
    },
  });

  invalidatePublicCache(CACHE_TAGS.PUBLIC_PARTNERS);

  await recordAuditEvent({
    actorUserId: actor.userId,
    action: "CMS_PARTNER_CREATED",
    targetType: "CmsPartner",
    targetId: created.id,
    result: AuditResult.SUCCESS,
    ipAddress: meta.ipAddress ?? null,
    userAgent: meta.userAgent ?? null,
  });

  return created;
}

export async function updateCmsPartnerStatus(
  actor: AuthPrincipal,
  partnerId: string,
  status: CmsPublishStatus,
  meta: { ipAddress?: string | null; userAgent?: string | null },
) {
  assertPermission(actor, PERMISSIONS.CMS_PARTNERS_MANAGE);
  const prisma = getPrismaClient();
  const updated = await prisma.cmsPartner.update({
    where: { id: partnerId },
    data: { status, ...(status === "PUBLISHED" ? { approvedById: actor.userId } : {}) },
  });

  invalidatePublicCache(CACHE_TAGS.PUBLIC_PARTNERS);

  await recordAuditEvent({
    actorUserId: actor.userId,
    action: "CMS_PARTNER_STATUS_UPDATED",
    targetType: "CmsPartner",
    targetId: updated.id,
    result: AuditResult.SUCCESS,
    ipAddress: meta.ipAddress ?? null,
    userAgent: meta.userAgent ?? null,
    metadata: { status },
  });

  return updated;
}

export async function uploadCmsMediaAsset(
  actor: AuthPrincipal,
  input: {
    buffer: Buffer;
    originalName: string;
    mimeType: string;
    altTextEn: string;
    altTextAr: string;
    captionEn?: string;
    captionAr?: string;
  },
  meta: { ipAddress?: string | null; userAgent?: string | null },
) {
  assertPermission(actor, PERMISSIONS.CMS_MEDIA_MANAGE);

  const stored = await uploadStoredFile({
    buffer: input.buffer,
    originalName: input.originalName,
    mimeType: input.mimeType,
    visibility: "PUBLIC",
    module: "CMS_MEDIA",
    uploadedById: actor.userId,
  });

  const prisma = getPrismaClient();
  const asset = await prisma.cmsMediaAsset.create({
    data: {
      fileId: stored.id,
      altTextEn: input.altTextEn.trim(),
      altTextAr: input.altTextAr.trim(),
      captionEn: input.captionEn?.trim() || null,
      captionAr: input.captionAr?.trim() || null,
    },
  });

  await recordAuditEvent({
    actorUserId: actor.userId,
    action: "CMS_MEDIA_UPLOADED",
    targetType: "CmsMediaAsset",
    targetId: asset.id,
    result: AuditResult.SUCCESS,
    ipAddress: meta.ipAddress ?? null,
    userAgent: meta.userAgent ?? null,
  });

  return asset;
}

export async function saveSiteNavigation(
  actor: AuthPrincipal,
  rawNav: unknown,
  publish: boolean,
  meta: { ipAddress?: string | null; userAgent?: string | null },
) {
  assertPermission(actor, PERMISSIONS.CMS_NAVIGATION_MANAGE);
  if (publish) assertPermission(actor, PERMISSIONS.CMS_PAGES_PUBLISH);

  const parsed = cmsNavigationSchema.safeParse(rawNav);
  if (!parsed.success) {
    throw new ValidationError(parsed.error.issues[0]?.message ?? "Invalid navigation data.");
  }

  const prisma = getPrismaClient();
  const saved = await prisma.cmsSiteNavigation.upsert({
    where: { singletonKey: "DEFAULT" },
    create: {
      singletonKey: "DEFAULT",
      status: publish ? "PUBLISHED" : "DRAFT",
      draftData: parsed.data as Prisma.InputJsonValue,
      ...(publish ? { publishedData: parsed.data as Prisma.InputJsonValue } : {}),
      updatedById: actor.userId,
    },
    update: {
      status: publish ? "PUBLISHED" : "DRAFT",
      draftData: parsed.data as Prisma.InputJsonValue,
      ...(publish ? { publishedData: parsed.data as Prisma.InputJsonValue } : {}),
      updatedById: actor.userId,
    },
  });

  await recordAuditEvent({
    actorUserId: actor.userId,
    action: "CMS_NAVIGATION_SAVED",
    targetType: "CmsSiteNavigation",
    targetId: saved.id,
    result: AuditResult.SUCCESS,
    ipAddress: meta.ipAddress ?? null,
    userAgent: meta.userAgent ?? null,
    metadata: { publish },
  });

  return saved;
}

export async function getAdminCmsDashboardData(actor: AuthPrincipal) {
  assertPermission(actor, PERMISSIONS.CMS_VIEW);

  const prisma = getPrismaClient();
  const [pages, partners, mediaAssets, recentRevisions, navigation] = await Promise.all([
    prisma.cmsPage.findMany({ orderBy: { pageKey: "asc" } }),
    prisma.cmsPartner.findMany({ orderBy: { sortOrder: "asc" } }),
    prisma.cmsMediaAsset.findMany({ orderBy: { createdAt: "desc" }, take: 30 }),
    prisma.cmsRevision.findMany({ orderBy: { createdAt: "desc" }, take: 20 }),
    prisma.cmsSiteNavigation.findUnique({ where: { singletonKey: "DEFAULT" } }),
  ]);

  return {
    stats: {
      totalPages: pages.length,
      publishedPages: pages.filter((p) => p.status === "PUBLISHED").length,
      draftPages: pages.filter((p) => p.status === "DRAFT").length,
      awaitingReview: pages.filter((p) => p.status === "IN_REVIEW").length,
      scheduledPages: pages.filter((p) => p.status === "SCHEDULED").length,
      missingTranslations: pages.filter((p) => !p.translationCompleteEn || !p.translationCompleteAr)
        .length,
      mediaCount: mediaAssets.length,
    },
    pages,
    partners,
    mediaAssets,
    recentRevisions,
    navigation,
    storageStatus: getR2ConfigStatus(),
  };
}

export async function getAdminCmsPageDetail(actor: AuthPrincipal, pageKey: string) {
  assertPermission(actor, PERMISSIONS.CMS_VIEW);
  const prisma = getPrismaClient();
  const page = await prisma.cmsPage.findUnique({ where: { pageKey } });
  const revisions = page
    ? await prisma.cmsRevision.findMany({
        where: { targetType: "CmsPage", targetId: page.id },
        orderBy: { revisionNumber: "desc" },
        take: 15,
      })
    : [];
  return { page, revisions };
}

export async function getPublicPublishedCmsPage(pageKey: CmsPageKey, locale: "en" | "ar") {
  try {
    const prisma = getPrismaClient();
    const page = await prisma.cmsPage.findFirst({
      where: { pageKey, status: "PUBLISHED" },
      select: { publishedContentEn: true, publishedContentAr: true, seoConfig: true },
    });
    if (!page) return null;
    const raw = locale === "ar" ? page.publishedContentAr : page.publishedContentEn;
    const parsed = cmsPageContentSchema.safeParse(raw);
    if (!parsed.success) return null;
    return { content: parsed.data as CmsPageContent, seo: page.seoConfig };
  } catch {
    return null;
  }
}

const fetchPublicPublishedPartnersCached = createPublicCachedQuery(
  async () => {
    const prisma = getPrismaClient();
    return prisma.cmsPartner.findMany({
      where: { status: "PUBLISHED" },
      orderBy: [{ sortOrder: "asc" }, { id: "asc" }],
      select: {
        id: true,
        nameEn: true,
        nameAr: true,
        descriptionEn: true,
        descriptionAr: true,
        logoUrl: true,
        websiteUrl: true,
        category: true,
      },
    });
  },
  ["public-published-partners"],
  { tags: [CACHE_TAGS.PUBLIC_PARTNERS], revalidate: 3600 },
);

export async function getPublicPublishedPartnersFromDb() {
  try {
    return await fetchPublicPublishedPartnersCached();
  } catch {
    return [];
  }
}
