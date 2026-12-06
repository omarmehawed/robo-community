import { type Locale } from "@/i18n";
import { publicCopyAr } from "./copy.ar";
import { publicCopyEn, type PublicCopy } from "./copy.en";

const COPY_BY_LOCALE: Record<Locale, PublicCopy> = {
  en: publicCopyEn,
  ar: publicCopyAr,
};

export function getPublicCopy(locale: Locale): PublicCopy {
  return COPY_BY_LOCALE[locale];
}

export type { PublicCopy };
