import {
  DEFAULT_LOCALE,
  getTextDirection,
  isSupportedLocale,
  SUPPORTED_LOCALES,
  type Locale,
  type TextDirection,
} from "./config";
import { formatDate, formatNumber } from "./format";
import arMessages from "./messages/ar.json";
import enMessages from "./messages/en.json";
import { buildLocalizedPath, extractLocaleFromPathname, stripLocalePrefix } from "./routing";

export type Messages = typeof enMessages;

const MESSAGE_CATALOGS: Record<Locale, Messages> = {
  en: enMessages,
  ar: arMessages,
};

export function getMessages(locale: Locale = DEFAULT_LOCALE): Messages {
  return MESSAGE_CATALOGS[locale];
}

export {
  buildLocalizedPath,
  DEFAULT_LOCALE,
  extractLocaleFromPathname,
  formatDate,
  formatNumber,
  getTextDirection,
  isSupportedLocale,
  stripLocalePrefix,
  SUPPORTED_LOCALES,
  type Locale,
  type TextDirection,
};
