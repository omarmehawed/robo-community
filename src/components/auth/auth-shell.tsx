import { ArrowLeft, Bot } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { type ReactNode } from "react";
import { LanguageSwitcher } from "@/components/public";
import { Card, CardContent } from "@/components/ui";
import { type Locale } from "@/i18n";

export interface AuthShellProps {
  locale: Locale;
  overline: string;
  title: string;
  description: string;
  backLabel: string;
  children: ReactNode;
  footer?: ReactNode;
}

/**
 * Standalone split-screen ROBO Authentication Shell.
 * Features the official ROBO logo (`robo-logo.png`) and bespoke 3D ROBO autonomous
 * robot visual (`robo-hero-robot.jpg`) in an engineering-styled Deep Navy & Cyan layout.
 * Renders without the Public Website Header or Public Website Footer.
 */
export function AuthShell({
  locale,
  overline,
  title,
  description,
  backLabel,
  children,
  footer,
}: AuthShellProps) {
  const isAr = locale === "ar";
  const tagline = isAr ? "تعلّم. ابنِ. ابتكر. نافِس." : "Learn. Build. Innovate. Compete.";
  const brandStatement = isAr
    ? "مجتمع تقني وهندسي طلابي يجمع الروبوتات والعتاد والبرمجيات والابتكار العملي في منظومة واحدة."
    : "A student-led technology and engineering community uniting robotics, hardware, software, and practical innovation.";
  const visualAlt = isAr
    ? "رسم توضيحي للروبوت الذاتي لمنظومة روبو"
    : "ROBO autonomous robotics platform centerpiece illustration";

  return (
    <div className="bg-surface-secondary grid min-h-dvh w-full grid-cols-1 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)]">
      {/* Visual Side — Desktop Only (hidden on mobile so login stays clean inside the white area) */}
      <section className="border-brand-accent/35 bg-brand-primary bg-robo-grid-dark text-text-inverse relative hidden flex-col justify-between overflow-hidden border-e-2 px-6 py-8 sm:px-10 lg:flex lg:px-12 lg:py-10">
        <div
          aria-hidden="true"
          className="bg-robo-hero-glow pointer-events-none absolute inset-0"
        />

        {/* Top Bar inside Visual Panel: Official ROBO Logo + Tagline Pill */}
        <div className="relative flex flex-wrap items-center justify-between gap-4">
          <Link
            href={`/${locale}`}
            aria-label={isAr ? "منظومة روبو — الرئيسية" : "ROBO Ecosystem — Home"}
            className="inline-flex items-center gap-3 rounded-xl bg-white px-3.5 py-2 shadow-sm transition-transform hover:scale-[1.01]"
          >
            <Image
              src="/images/brand/robo-logo.png"
              alt="ROBO"
              width={112}
              height={44}
              priority
              className="h-9 w-auto object-contain"
            />
          </Link>

          <span className="border-brand-accent/40 bg-brand-secondary/85 text-brand-accent inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs font-semibold tracking-wide">
            <Bot className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{isAr ? "منظومة روبو" : "ROBO Ecosystem"}</span>
          </span>
        </div>

        {/* Prominent 3D Robotics Centerpiece (natural 4:3 aspect ratio preserved) */}
        <div className="relative my-6 flex flex-col items-center lg:my-8">
          <div className="border-brand-accent/40 bg-brand-secondary/65 shadow-elevated relative w-full max-w-md overflow-hidden rounded-2xl border p-2 sm:max-w-lg lg:max-w-xl">
            <div className="relative aspect-[4/3] w-full overflow-hidden rounded-xl bg-[#09264A]">
              <Image
                src="/images/visuals/robo-hero-robot.jpg"
                alt={visualAlt}
                fill
                priority
                sizes="(max-width: 1024px) 92vw, 46vw"
                className="object-contain object-center"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-[#09264A]/90 via-[#09264A]/30 to-transparent"
              />
              <div className="absolute inset-x-3 bottom-3 flex items-center justify-between gap-2">
                <span className="border-brand-accent/40 bg-brand-primary/85 text-brand-accent type-mono inline-flex items-center rounded-md border px-2.5 py-1 text-[11px] font-semibold backdrop-blur-sm">
                  {tagline}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Brand Statement */}
        <div className="relative flex flex-col gap-2 text-start">
          <p className="type-h3 text-text-inverse">{tagline}</p>
          <p className="type-body-sm text-text-inverse/80 max-w-xl">{brandStatement}</p>
        </div>
      </section>

      {/* Authentication Form Side */}
      <section className="bg-surface lg:bg-surface-secondary flex flex-col justify-between px-5 py-6 sm:px-10 sm:py-8 lg:px-14 lg:py-10">
        {/* Compact Mobile Brand Bar (ROBO Logo + ROBO Ecosystem) */}
        <div className="border-border-subtle mb-4 flex items-center justify-between gap-3 border-b pb-4 lg:hidden">
          <Link
            href={`/${locale}`}
            aria-label={isAr ? "منظومة روبو — الرئيسية" : "ROBO Ecosystem — Home"}
            className="inline-flex items-center gap-2.5"
          >
            <Image
              src="/images/brand/robo-logo.png"
              alt="ROBO"
              width={96}
              height={38}
              priority
              className="h-8 w-auto object-contain"
            />
          </Link>
          <span className="border-brand-accent/40 bg-brand-accent-soft/40 text-brand-primary inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold">
            <Bot className="text-brand-accent h-3.5 w-3.5" aria-hidden="true" />
            <span>{isAr ? "منظومة روبو" : "ROBO Ecosystem"}</span>
          </span>
        </div>

        {/* Minimal Standalone Top Controls: Back to Website + Language Switcher */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            href={`/${locale}`}
            className="text-brand-secondary hover:text-accent-text inline-flex items-center gap-2 text-sm font-medium transition-colors"
          >
            <ArrowLeft className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
            <span>{backLabel}</span>
          </Link>

          <LanguageSwitcher locale={locale} ariaLabel={isAr ? "تغيير اللغة" : "Switch language"} />
        </div>

        {/* Centered Auth Card */}
        <div className="mx-auto my-8 w-full max-w-md">
          <Card className="border-border shadow-elevated overflow-hidden bg-white">
            <div aria-hidden="true" className="bg-brand-accent h-1 w-full" />
            <CardContent className="p-6 sm:p-8">
              <div className="mb-6 flex flex-col items-start gap-2 text-start">
                <span className="border-brand-accent/35 bg-surface-accent text-accent-text inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-semibold tracking-wide">
                  <span aria-hidden="true" className="bg-brand-accent h-1.5 w-1.5 rounded-full" />
                  {overline}
                </span>
                <h1 className="type-h2 text-brand-primary">{title}</h1>
                <p className="type-body-sm text-muted-foreground">{description}</p>
              </div>

              {children}
            </CardContent>

            {footer ? (
              <div className="border-border bg-surface-secondary/70 border-t px-6 py-4 sm:px-8">
                {footer}
              </div>
            ) : null}
          </Card>
        </div>

        {/* Subtle Copyright Footnote */}
        <p className="type-caption text-muted-foreground text-center">
          © {new Date().getUTCFullYear()} ROBO Ecosystem
        </p>
      </section>
    </div>
  );
}
