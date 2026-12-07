import { z } from "zod";
import { type CmsPublishStatus } from "@/generated/prisma/client";

export const CMS_PAGE_KEYS = [
  "home",
  "about",
  "activities",
  "committees",
  "join",
  "partners",
  "contact",
  "privacy",
  "terms",
  "projects_coming_soon",
  "learning_coming_soon",
] as const;

export type CmsPageKey = (typeof CMS_PAGE_KEYS)[number];

export function isSafeCmsUrl(url: string): boolean {
  const trimmed = url.trim();
  if (trimmed === "") return true;
  if (trimmed.startsWith("/")) {
    // Reject protocol-relative URLs and protected internal routes in public CMS links
    if (trimmed.startsWith("//")) return false;
    if (/^\/(en|ar)?\/?(admin|workspace|api)(\/|$)/i.test(trimmed)) return false;
    return true;
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === "https:" || parsed.protocol === "mailto:";
  } catch {
    return false;
  }
}

const safeUrlSchema = z
  .string()
  .trim()
  .max(500)
  .refine(isSafeCmsUrl, "URL must be a safe https://, mailto:, or public internal path.");

export const cmsBlockSchema = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("HERO"),
    heading: z.string().trim().min(1).max(200),
    body: z.string().trim().min(1).max(1200),
    ctaLabel: z.string().trim().max(80).optional(),
    ctaHref: safeUrlSchema.optional(),
  }),
  z.object({
    type: z.literal("HEADING"),
    text: z.string().trim().min(1).max(200),
  }),
  z.object({
    type: z.literal("PARAGRAPH"),
    text: z.string().trim().min(1).max(4000),
  }),
  z.object({
    type: z.literal("CTA"),
    heading: z.string().trim().min(1).max(200),
    buttonLabel: z.string().trim().min(1).max(80),
    href: safeUrlSchema,
  }),
  z.object({
    type: z.literal("QUOTE"),
    text: z.string().trim().min(1).max(1000),
    author: z.string().trim().max(120).optional(),
  }),
  z.object({
    type: z.literal("FEATURE_LIST"),
    title: z.string().trim().min(1).max(160),
    items: z.array(z.string().trim().min(1).max(300)).min(1).max(12),
  }),
]);

export type CmsBlock = z.infer<typeof cmsBlockSchema>;

export const cmsPageContentSchema = z.object({
  blocks: z.array(cmsBlockSchema).max(30),
});

export type CmsPageContent = z.infer<typeof cmsPageContentSchema>;

export const cmsSeoSchema = z.object({
  titleEn: z.string().trim().max(120).optional(),
  titleAr: z.string().trim().max(120).optional(),
  descriptionEn: z.string().trim().max(320).optional(),
  descriptionAr: z.string().trim().max(320).optional(),
  ogImageUrl: safeUrlSchema.optional(),
});

export const cmsNavigationSchema = z.object({
  footerSummaryEn: z.string().trim().max(500).optional(),
  footerSummaryAr: z.string().trim().max(500).optional(),
  socialLinks: z
    .array(
      z.object({
        label: z.string().trim().min(1).max(40),
        url: safeUrlSchema,
      }),
    )
    .max(8)
    .default([]),
});

export function isCmsContentComplete(content: CmsPageContent): boolean {
  return content.blocks.length > 0;
}

const ALLOWED_CMS_TRANSITIONS: Record<CmsPublishStatus, readonly CmsPublishStatus[]> = {
  DRAFT: ["IN_REVIEW", "APPROVED", "PUBLISHED", "SCHEDULED", "ARCHIVED"],
  IN_REVIEW: ["DRAFT", "APPROVED", "PUBLISHED"],
  APPROVED: ["DRAFT", "SCHEDULED", "PUBLISHED"],
  SCHEDULED: ["DRAFT", "PUBLISHED", "ARCHIVED"],
  PUBLISHED: ["DRAFT", "ARCHIVED"],
  ARCHIVED: ["DRAFT"],
};

export function isValidCmsTransition(from: CmsPublishStatus, to: CmsPublishStatus): boolean {
  if (from === to) return true;
  return ALLOWED_CMS_TRANSITIONS[from].includes(to);
}
