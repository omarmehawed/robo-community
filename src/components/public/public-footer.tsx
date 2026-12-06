import { ExternalLink } from "lucide-react";
import Link from "next/link";
import { Container } from "@/components/layouts";
import { BrandWordmark } from "@/components/shared";
import { Separator } from "@/components/ui";
import { getContactChannels, type PublicCopy } from "@/content/public";
import { type Locale } from "@/i18n";
import { LanguageSwitcher } from "./language-switcher";

export interface PublicFooterProps {
  locale: Locale;
  copy: PublicCopy;
  copyrightYear: number;
}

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
    <footer className="border-border-subtle bg-surface-secondary/60 text-foreground mt-16 border-t">
      <Container size="dashboard" className="py-12">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-2 lg:grid-cols-4">
          {/* Brand Column */}
          <div className="flex flex-col gap-3">
            <Link href={`/${locale}`} aria-label={copy.brand.homeAriaLabel} className="w-fit">
              <BrandWordmark showPlatformLabel />
            </Link>
            <p className="type-body-sm text-muted-foreground">{copy.brand.footerDescription}</p>
            <p className="type-caption text-foreground-secondary font-medium">
              {copy.brand.tagline}
            </p>
          </div>

          {/* Main Navigation */}
          <div className="flex flex-col gap-2.5">
            <h2 className="type-overline text-muted-foreground">{copy.nav.mainGroup}</h2>
            <ul className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
              {mainLinks.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className="text-foreground-secondary hover:text-foreground transition-colors"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Community Links */}
          <div className="flex flex-col gap-2.5">
            <h2 className="type-overline text-muted-foreground">{copy.nav.communityGroup}</h2>
            <ul className="flex flex-col gap-2 text-sm">
              {communityLinks.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className="text-foreground-secondary hover:text-foreground transition-colors"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Legal, Social & Language */}
          <div className="flex flex-col gap-3">
            <h2 className="type-overline text-muted-foreground">{copy.nav.legalGroup}</h2>
            <ul className="flex flex-col gap-2 text-sm">
              {legalLinks.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className="text-foreground-secondary hover:text-foreground transition-colors"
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
                      className="text-foreground-secondary hover:text-foreground inline-flex items-center gap-1"
                    >
                      <span>{social.label}</span>
                      <ExternalLink className="h-3 w-3" aria-hidden="true" />
                    </a>
                  </li>
                ))}
              </ul>
            ) : null}

            <div className="mt-2">
              <LanguageSwitcher locale={locale} ariaLabel={copy.nav.languageLabel} />
            </div>
          </div>
        </div>

        <Separator className="my-8" />

        <div className="text-muted-foreground flex flex-col items-start justify-between gap-2 text-xs sm:flex-row sm:items-center">
          <p>
            © {copyrightYear} {copy.brand.platform}.
          </p>
          <p>{copy.brand.tagline}</p>
        </div>
      </Container>
    </footer>
  );
}
