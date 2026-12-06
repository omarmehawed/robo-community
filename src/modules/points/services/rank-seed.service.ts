import { type PrismaClient, RankKey } from "@/generated/prisma/client";

/**
 * Idempotently seeds ROBO's three official ranks (Rookie, Engineer, Innovator).
 * Thresholds (`minApprovedPoints`, `requiredAchievementCount`) are intentionally NULL
 * until explicitly configured by authorized administrators — zero invented thresholds!
 */
export async function syncRankDefinitions(client: PrismaClient): Promise<void> {
  const ranks = [
    {
      key: RankKey.ROOKIE,
      sortOrder: 1,
      nameEn: "Rookie",
      nameAr: "مبتدئ (Rookie)",
      descriptionEn:
        "Entry rank for new ROBO members building foundational robotics, electronics, and software habits.",
      descriptionAr:
        "الرتبة التأسيسية لأعضاء روبو الجدد في بناء أساسيات الروبوتات والإلكترونيات والبرمجيات.",
    },
    {
      key: RankKey.ENGINEER,
      sortOrder: 2,
      nameEn: "Engineer",
      nameAr: "مهندس (Engineer)",
      descriptionEn:
        "Intermediate rank recognizing consistent lifetime points combined with verified technical achievements.",
      descriptionAr:
        "رتبة متقدمة تُمنح عند الجمع بين النقاط التراكمية المعتمدة والإنجازات التقنية الموثّقة.",
    },
    {
      key: RankKey.INNOVATOR,
      sortOrder: 3,
      nameEn: "Innovator",
      nameAr: "مبتكر (Innovator)",
      descriptionEn:
        "Highest member rank recognizing sustained technical leadership, innovation, and verified engineering achievements.",
      descriptionAr:
        "أعلى رتبة للأعضاء تقديراً للريادة التقنية المستمرة والابتكار والإنجازات الهندسية الموثّقة.",
    },
  ] as const;

  for (const r of ranks) {
    await client.rankDefinition.upsert({
      where: { key: r.key },
      update: {
        sortOrder: r.sortOrder,
        nameEn: r.nameEn,
        nameAr: r.nameAr,
        descriptionEn: r.descriptionEn,
        descriptionAr: r.descriptionAr,
      },
      create: {
        key: r.key,
        sortOrder: r.sortOrder,
        nameEn: r.nameEn,
        nameAr: r.nameAr,
        descriptionEn: r.descriptionEn,
        descriptionAr: r.descriptionAr,
        minApprovedPoints: null,
        requiredAchievementCount: null,
        autoPromotionEnabled: false,
      },
    });
  }
}
