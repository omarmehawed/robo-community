"use client";

import { ChevronDown, Menu } from "lucide-react";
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
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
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

  const activityItems = [
    { href: `/${locale}/events`, label: copy.nav.events },
    { href: `/${locale}/competitions`, label: copy.nav.competitions },
    { href: `/${locale}/achievements`, label: copy.nav.achievements },
  ];

  const flatBeforeActivities = [
    { href: `/${locale}`, label: copy.nav.home, exact: true },
    { href: `/${locale}/about`, label: copy.nav.about },
    { href: `/${locale}/committees`, label: copy.nav.committees },
  ];

  const leadershipItem = { href: `/${locale}/leadership`, label: copy.nav.leadership };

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

  const isActivitiesActive = activityItems.some((item) => isActive(item.href));

  return (
    <header className="border-border bg-surface/98 shadow-subtle sticky top-0 z-[var(--z-sticky)] border-b backdrop-blur-xs">
      <a
        href="#main-content"
        className="focus:bg-interactive-primary focus:text-brand-primary sr-only focus:not-sr-only focus:absolute focus:start-4 focus:top-3 focus:z-[var(--z-toast)] focus:rounded-md focus:px-3 focus:py-2 focus:text-xs focus:font-semibold"
      >
        {copy.nav.skipToContent}
      </a>

      <Container size="dashboard" className="flex h-18 items-center justify-between gap-3">
        {/* Brand — Transparent ROBO logo on white navbar */}
        <Link
          href={`/${locale}`}
          aria-label={copy.brand.homeAriaLabel}
          className="group inline-flex shrink-0 items-center rounded-md py-1"
        >
          <span className="relative flex h-11 w-28 items-center">
            <Image
              src="/images/brand/robo-logo.png"
              alt="ROBO"
              width={112}
              height={44}
              priority
              className="h-11 w-28 object-contain transition-transform duration-150 group-hover:scale-[1.03]"
            />
          </span>
        </Link>

        {/* Desktop Primary Navigation (5 top-level items, lg+) */}
        <nav aria-label="Primary navigation" className="hidden items-center gap-1 lg:flex">
          {flatBeforeActivities.map((item) => {
            const active = isActive(item.href, item.exact);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "relative rounded-md px-3 py-2 text-sm font-medium whitespace-nowrap transition-colors",
                  active
                    ? "bg-surface-accent text-brand-primary after:bg-brand-accent font-semibold after:absolute after:inset-x-3 after:bottom-0.5 after:h-0.5 after:rounded-full"
                    : "text-brand-secondary hover:bg-surface-secondary hover:text-brand-primary",
                )}
              >
                {item.label}
              </Link>
            );
          })}

          {/* Activities Dropdown (Events, Competitions, Achievements) */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                aria-current={isActivitiesActive ? "page" : undefined}
                className={cn(
                  "relative inline-flex items-center gap-1 rounded-md px-3 py-2 text-sm font-medium whitespace-nowrap transition-colors outline-none",
                  isActivitiesActive
                    ? "bg-surface-accent text-brand-primary after:bg-brand-accent font-semibold after:absolute after:inset-x-3 after:bottom-0.5 after:h-0.5 after:rounded-full"
                    : "text-brand-secondary hover:bg-surface-secondary hover:text-brand-primary",
                )}
              >
                <span>{copy.nav.activities}</span>
                <ChevronDown className="h-4 w-4 opacity-80" aria-hidden="true" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent
              align="start"
              className="bg-background border-border shadow-elevated min-w-[180px] rounded-lg border py-1"
            >
              {activityItems.map((item) => {
                const active = isActive(item.href);
                return (
                  <DropdownMenuItem key={item.href} asChild className="p-0">
                    <Link
                      href={item.href}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "block w-full px-4 py-2 text-sm font-medium transition-colors",
                        active
                          ? "bg-surface-accent text-brand-primary font-semibold"
                          : "text-brand-secondary hover:bg-surface-secondary hover:text-brand-primary",
                      )}
                    >
                      {item.label}
                    </Link>
                  </DropdownMenuItem>
                );
              })}
            </DropdownMenuContent>
          </DropdownMenu>

          {/* Leadership */}
          <Link
            href={leadershipItem.href}
            aria-current={isActive(leadershipItem.href) ? "page" : undefined}
            className={cn(
              "relative rounded-md px-3 py-2 text-sm font-medium whitespace-nowrap transition-colors",
              isActive(leadershipItem.href)
                ? "bg-surface-accent text-brand-primary after:bg-brand-accent font-semibold after:absolute after:inset-x-3 after:bottom-0.5 after:h-0.5 after:rounded-full"
                : "text-brand-secondary hover:bg-surface-secondary hover:text-brand-primary",
            )}
          >
            {leadershipItem.label}
          </Link>
        </nav>

        {/* Desktop Actions (lg+) */}
        <div className="hidden items-center gap-2 lg:flex">
          <LanguageSwitcher locale={locale} ariaLabel={copy.nav.languageLabel} />
          <Button asChild size="sm" variant="outline">
            <Link href={`/${locale}/login`}>{copy.nav.login}</Link>
          </Button>
          <Button asChild size="sm" variant="primary">
            <Link href={`/${locale}/join`}>{copy.nav.join}</Link>
          </Button>
        </div>

        {/* Mobile / Tablet Controls (< lg) */}
        <div className="flex items-center gap-2 lg:hidden">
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
                  <span className="relative flex h-10 w-24 items-center">
                    <Image
                      src="/images/brand/robo-logo.png"
                      alt="ROBO"
                      width={96}
                      height={40}
                      className="h-10 w-24 object-contain"
                    />
                  </span>
                </DrawerTitle>
                <DrawerDescription>{copy.brand.tagline}</DrawerDescription>
              </DrawerHeader>

              <nav aria-label="Mobile navigation" className="flex flex-col gap-1">
                {flatBeforeActivities.map((item) => {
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

                {/* Grouped Activities section */}
                <p className="type-overline text-brand-accent mt-2 px-3 py-1">
                  {copy.nav.activities}
                </p>
                <div className="flex flex-col gap-1 ps-3">
                  {activityItems.map((item) => {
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
                            : "text-brand-secondary hover:bg-surface-secondary hover:text-brand-primary",
                        )}
                      >
                        {item.label}
                      </Link>
                    );
                  })}
                </div>

                {/* Leadership */}
                <Link
                  href={leadershipItem.href}
                  aria-current={isActive(leadershipItem.href) ? "page" : undefined}
                  onClick={() => setMobileOpen(false)}
                  className={cn(
                    "mt-1 rounded-md px-3 py-2.5 text-sm font-medium transition-colors",
                    isActive(leadershipItem.href)
                      ? "border-brand-accent bg-surface-accent text-brand-primary border-s-2 font-semibold"
                      : "text-brand-secondary hover:bg-surface-secondary hover:text-brand-primary",
                  )}
                >
                  {leadershipItem.label}
                </Link>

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
