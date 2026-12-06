"use client";

import { Languages } from "lucide-react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { buildLocalizedPath, type Locale } from "@/i18n";
import { cn } from "@/lib/utilities";

export interface LanguageSwitcherProps {
  locale: Locale;
  ariaLabel: string;
  compact?: boolean;
  inverse?: boolean;
  onSelect?: () => void;
  className?: string;
}

function LanguageSwitcherInner({
  locale,
  ariaLabel,
  compact = false,
  inverse = false,
  onSelect,
  className,
}: LanguageSwitcherProps) {
  const pathname = usePathname() ?? `/${locale}`;
  const searchParams = useSearchParams();
  const query = searchParams?.toString();

  const targetLocale: Locale = locale === "en" ? "ar" : "en";
  const targetHref = buildLocalizedPath(targetLocale, pathname, query);
  const label = targetLocale === "ar" ? "العربية" : "English";

  return (
    <Link
      href={targetHref}
      hrefLang={targetLocale}
      aria-label={`${ariaLabel}: ${label}`}
      {...(onSelect ? { onClick: onSelect } : {})}
      data-testid="language-switcher"
      className={cn(
        "inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-xs font-medium transition-colors",
        inverse
          ? "border-brand-accent/40 bg-brand-secondary text-text-inverse hover:border-brand-accent hover:text-brand-accent"
          : "border-border bg-surface text-brand-primary hover:border-brand-accent hover:bg-surface-secondary",
        compact && "px-2 py-1",
        className,
      )}
    >
      <Languages
        className={cn("h-3.5 w-3.5 shrink-0", inverse ? "text-brand-accent" : "text-accent-text")}
        aria-hidden="true"
      />
      <span>{label}</span>
    </Link>
  );
}

export function LanguageSwitcher(props: LanguageSwitcherProps) {
  const targetLocale: Locale = props.locale === "en" ? "ar" : "en";
  const fallbackHref = `/${targetLocale}`;
  const label = targetLocale === "ar" ? "العربية" : "English";

  return (
    <Suspense
      fallback={
        <Link
          href={fallbackHref}
          hrefLang={targetLocale}
          aria-label={`${props.ariaLabel}: ${label}`}
          className={cn(
            "inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-xs font-medium",
            props.inverse
              ? "border-brand-accent/40 bg-brand-secondary text-text-inverse"
              : "border-border bg-surface text-brand-primary",
            props.className,
          )}
        >
          <Languages
            className={cn(
              "h-3.5 w-3.5 shrink-0",
              props.inverse ? "text-brand-accent" : "text-accent-text",
            )}
            aria-hidden="true"
          />
          <span>{label}</span>
        </Link>
      }
    >
      <LanguageSwitcherInner {...props} />
    </Suspense>
  );
}
