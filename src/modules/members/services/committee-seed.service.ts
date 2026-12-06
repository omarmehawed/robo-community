import { COMMITTEES } from "@/content/public/committees";
import { type PrismaClient } from "@/generated/prisma/client";

/**
 * Idempotently seeds the 7 official ROBO committees (HR, PR, SM, Core Tech, PI, IT, OC).
 * Preserves stable slugs and codes and prevents accidental duplication.
 */
export async function syncOfficialCommittees(client: PrismaClient): Promise<void> {
  for (const c of COMMITTEES) {
    await client.committee.upsert({
      where: { slug: c.slug },
      update: {
        code: c.abbreviation,
        nameEn: c.name.en,
        nameAr: c.name.ar,
        descriptionEn: c.shortDescription.en,
        descriptionAr: c.shortDescription.ar,
        category: c.category,
        isActive: true,
      },
      create: {
        code: c.abbreviation,
        slug: c.slug,
        nameEn: c.name.en,
        nameAr: c.name.ar,
        descriptionEn: c.shortDescription.en,
        descriptionAr: c.shortDescription.ar,
        category: c.category,
        isActive: true,
      },
    });
  }
}
