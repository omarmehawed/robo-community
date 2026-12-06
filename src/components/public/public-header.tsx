"use client";

import { Menu } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Container } from "@/components/layouts";
import {
  Button,
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
  Separator,
} from "@/components/ui";
import { type PublicCopy } from "@/content/public";
import { type Locale } from "@/i18n";
import { cn } from "@/lib/utilities";
import { LanguageSwitcher } from "./language-switcher";

export interface PublicHeaderProps {
  locale: Locale;
  copy: PublicCopy;
}

export function PublicHeader({ locale, copy }: PublicHeaderProps) {
  const pathname = usePathname() ?? `/${locale}`;
  const [mobileOpen, setMobileOpen] = useState(false);

  const primaryItems = [
    { href: `/${locale}`, label: copy.nav.home, exact: true },
    { href: `/${locale}/about`, label: copy.nav.about },
    { href: `/${locale}/committees`, label: copy.nav.committees },
    { href: `/${locale}/activities`, label: copy.nav.activities },
    { href: `/${locale}/events`, label: copy.nav.events },
    { href: `/${locale}/competitions`, label: copy.nav.competitions },
    { href: `/${locale}/achievements`, label: copy.nav.achievements },
    { href: `/${locale}/leadership`, label: copy.nav.leadership },
  ];

  const secondaryItems = [
    { href: `/${locale}/partners`, label: copy.nav.partners },
    { href: `/${locale}/projects`, label: copy.nav.projects },
    { href: `/${locale}/learning`, label: copy.nav.learning },
    { href: `/${locale}/contact`, label: copy.nav.contact },
  ];

  const isActive = (href: string, exact?: boolean) => {
    if (exact) return pathname === href;
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  return (
    <header className="border-border bg-surface/98 shadow-subtle sticky top-0 z-[var(--z-sticky)] border-b backdrop-blur-xs">
      <a
        href="#main-content"
        className="focus:bg-interactive-primary focus:text-brand-primary sr-only focus:not-sr-only focus:absolute focus:start-4 focus:top-3 focus:z-[var(--z-toast)] focus:rounded-md focus:px-3 focus:py-2 focus:text-xs focus:font-semibold"
      >
        {copy.nav.skipToContent}
      </a>

      <Container size="dashboard" className="flex h-18 items-center justify-between gap-3">
        {/* Brand — Actual ROBO logo seamlessly presented on the white header surface */}
        <Link
          href={`/${locale}`}
          aria-label={copy.brand.homeAriaLabel}
          className="group inline-flex shrink-0 items-center gap-2.5 rounded-md py-1"
        >
          <span className="relative flex h-11 w-28 items-center overflow-hidden">
            <Image
              src="/images/brand/robo-logo.jpg"
              alt="ROBO"
              width={112}
              height={44}
              priority
              className="h-24 w-28 object-cover object-center transition-transform duration-150 group-hover:scale-[1.03]"
            />
          </span>
          <span className="border-border text-brand-secondary hidden border-s ps-2.5 text-xs font-semibold tracking-wide sm:inline">
            Ecosystem
          </span>
        </Link>

        {/* Desktop Primary Navigation */}
        <nav aria-label="Primary navigation" className="hidden items-center gap-0.5 xl:flex">
          {primaryItems.map((item) => {
            const active = isActive(item.href, item.exact);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "relative rounded-md px-2.5 py-2 text-sm font-medium whitespace-nowrap transition-colors",
                  active
                    ? "bg-surface-accent text-brand-primary after:bg-brand-accent font-semibold after:absolute after:inset-x-2.5 after:bottom-0.5 after:h-0.5 after:rounded-full"
                    : "text-brand-secondary hover:bg-surface-secondary hover:text-brand-primary",
                )}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        {/* Desktop Actions */}
        <div className="hidden items-center gap-2 xl:flex">
          <LanguageSwitcher locale={locale} ariaLabel={copy.nav.languageLabel} />
          <Button asChild size="sm" variant="outline">
            <Link href={`/${locale}/login`}>{copy.nav.login}</Link>
          </Button>
          <Button asChild size="sm" variant="primary">
            <Link href={`/${locale}/join`}>{copy.nav.join}</Link>
          </Button>
        </div>

        {/* Mobile / Tablet Controls */}
        <div className="flex items-center gap-2 xl:hidden">
          <LanguageSwitcher locale={locale} ariaLabel={copy.nav.languageLabel} compact />
          <Drawer open={mobileOpen} onOpenChange={setMobileOpen}>
            <DrawerTrigger asChild>
              <Button
                variant="outline"
                size="icon"
                aria-label={copy.nav.openMenu}
                data-testid="mobile-menu-toggle"
              >
                <Menu className="h-5 w-5" aria-hidden="true" />
              </Button>
            </DrawerTrigger>
            <DrawerContent side="end" closeLabel={copy.nav.closeMenu}>
              <DrawerHeader>
                <DrawerTitle>
                  <span className="inline-flex items-center gap-2">
                    <span className="relative flex h-10 w-24 items-center overflow-hidden">
                      <Image
                        src="/images/brand/robo-logo.jpg"
                        alt="ROBO"
                        width={96}
                        height={40}
                        className="h-20 w-24 object-cover object-center"
                      />
                    </span>
                    <span className="type-caption text-brand-secondary font-semibold">
                      Ecosystem
                    </span>
                  </span>
                </DrawerTitle>
                <DrawerDescription>{copy.brand.tagline}</DrawerDescription>
              </DrawerHeader>

              <nav aria-label="Mobile navigation" className="flex flex-col gap-1">
                {primaryItems.map((item) => {
                  const active = isActive(item.href, item.exact);
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      aria-current={active ? "page" : undefined}
                      onClick={() => setMobileOpen(false)}
                      className={cn(
                        "rounded-md px-3 py-2.5 text-sm font-medium transition-colors",
                        active
                          ? "border-brand-accent bg-surface-accent text-brand-primary border-s-2 font-semibold"
                          : "text-brand-secondary hover:bg-surface-secondary hover:text-brand-primary",
                      )}
                    >
                      {item.label}
                    </Link>
                  );
                })}

                <Separator className="my-3" />

                {secondaryItems.map((item) => {
                  const active = isActive(item.href);
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      aria-current={active ? "page" : undefined}
                      onClick={() => setMobileOpen(false)}
                      className={cn(
                        "rounded-md px-3 py-2 text-sm font-medium transition-colors",
                        active
                          ? "border-brand-accent bg-surface-accent text-brand-primary border-s-2 font-semibold"
                          : "text-muted-foreground hover:bg-surface-secondary hover:text-brand-primary",
                      )}
                    >
                      {item.label}
                    </Link>
                  );
                })}

                <div className="mt-4 flex flex-col gap-2">
                  <Button asChild variant="outline" fullWidth>
                    <Link href={`/${locale}/login`} onClick={() => setMobileOpen(false)}>
                      {copy.nav.login}
                    </Link>
                  </Button>
                  <Button asChild variant="primary" fullWidth>
                    <Link href={`/${locale}/join`} onClick={() => setMobileOpen(false)}>
                      {copy.nav.join}
                    </Link>
                  </Button>
                </div>
              </nav>
            </DrawerContent>
          </Drawer>
        </div>
      </Container>
    </header>
  );
}
