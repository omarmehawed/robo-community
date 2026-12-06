import { ExternalLink } from "lucide-react";
import Link from "next/link";
import { Container } from "@/components/layouts";
import { BrandWordmark } from "@/components/shared";
import { getContactChannels, type PublicCopy } from "@/content/public";
import { type Locale } from "@/i18n";
import { LanguageSwitcher } from "./language-switcher";

export interface PublicFooterProps {
  locale: Locale;
  copy: PublicCopy;
  copyrightYear: number;
}

/**
 * Official ROBO Footer:
 * - Deep Navy (#09264A) primary background
 * - White (#FFFFFF) primary text
 * - ROBO Cyan (#08BFE5) section labels, links, and interactive accents (6.91:1 on Deep Navy)
 * - Secondary Navy (#173B5D) structural subdivisions
 */
export function PublicFooter({ locale, copy, copyrightYear }: PublicFooterProps) {
  const channels = getContactChannels();

  const mainLinks = [
    { href: `/${locale}`, label: copy.nav.home },
    { href: `/${locale}/about`, label: copy.nav.about },
    { href: `/${locale}/committees`, label: copy.nav.committees },
    { href: `/${locale}/activities`, label: copy.nav.activities },
    { href: `/${locale}/events`, label: copy.nav.events },
    { href: `/${locale}/competitions`, label: copy.nav.competitions },
    { href: `/${locale}/achievements`, label: copy.nav.achievements },
    { href: `/${locale}/leadership`, label: copy.nav.leadership },
  ];

  const communityLinks = [
    { href: `/${locale}/join`, label: copy.nav.join },
    { href: `/${locale}/partners`, label: copy.nav.partners },
    { href: `/${locale}/projects`, label: copy.nav.projects },
    { href: `/${locale}/learning`, label: copy.nav.learning },
    { href: `/${locale}/contact`, label: copy.nav.contact },
  ];

  const legalLinks = [
    { href: `/${locale}/privacy`, label: copy.nav.privacy },
    { href: `/${locale}/terms`, label: copy.nav.terms },
  ];

  return (
    <footer className="border-brand-accent bg-brand-primary text-text-inverse mt-16 border-t-2">
      <Container size="dashboard" className="py-12">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-2 lg:grid-cols-4">
          {/* Brand Column */}
          <div className="flex flex-col gap-3">
            <Link href={`/${locale}`} aria-label={copy.brand.homeAriaLabel} className="w-fit">
              <BrandWordmark showPlatformLabel inverse />
            </Link>
            <p className="type-body-sm text-text-inverse/80">{copy.brand.footerDescription}</p>
            <p className="type-caption text-brand-accent font-semibold">{copy.brand.tagline}</p>
          </div>

          {/* Main Navigation */}
          <div className="flex flex-col gap-3">
            <h2 className="type-overline text-brand-accent">{copy.nav.mainGroup}</h2>
            <ul className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
              {mainLinks.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className="text-text-inverse/85 hover:text-brand-accent transition-colors"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Community Links */}
          <div className="flex flex-col gap-3">
            <h2 className="type-overline text-brand-accent">{copy.nav.communityGroup}</h2>
            <ul className="flex flex-col gap-2 text-sm">
              {communityLinks.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className="text-text-inverse/85 hover:text-brand-accent transition-colors"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Legal, Social & Language */}
          <div className="flex flex-col gap-3">
            <h2 className="type-overline text-brand-accent">{copy.nav.legalGroup}</h2>
            <ul className="flex flex-col gap-2 text-sm">
              {legalLinks.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className="text-text-inverse/85 hover:text-brand-accent transition-colors"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>

            {channels.socialLinks.length > 0 ? (
              <ul className="mt-2 flex flex-wrap gap-3 text-xs">
                {channels.socialLinks.map((social) => (
                  <li key={social.id}>
                    <a
                      href={social.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-brand-accent inline-flex items-center gap-1 hover:underline"
                    >
                      <span>{social.label}</span>
                      <ExternalLink className="h-3 w-3" aria-hidden="true" />
                    </a>
                  </li>
                ))}
              </ul>
            ) : null}

            <div className="mt-2">
              <LanguageSwitcher locale={locale} ariaLabel={copy.nav.languageLabel} inverse />
            </div>
          </div>
        </div>

        <div className="bg-brand-secondary my-8 h-px w-full" />

        <div className="text-text-inverse/75 flex flex-col items-start justify-between gap-2 text-xs sm:flex-row sm:items-center">
          <p>
            © {copyrightYear} {copy.brand.platform}.
          </p>
          <p className="text-brand-accent">{copy.brand.tagline}</p>
        </div>
      </Container>
    </footer>
  );
}
