import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { Badge, Button, Card } from "@/components/ui";
import { type Locale } from "@/i18n";
import { cn } from "@/lib/utilities";

export interface RoboBoardLeaderItem {
  id: string;
  profileKey: string;
  position: "board_head" | "board_vice_head" | "committee_head" | "committee_vice_head";
  displayName: { en: string; ar: string };
  bio?: string;
  committeeSlug?: string;
  avatarUrl?: string;
}

interface RoboBoardSectionProps {
  leaders: readonly RoboBoardLeaderItem[];
  locale: Locale;
  positionLabels: Record<RoboBoardLeaderItem["position"], string>;
  committeeNames: Record<string, string>;
  emptyText?: string;
  grouped?: boolean;
  columns?: 2 | 3;
}

function getInitials(name: string): string {
  return (
    name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => p[0] ?? "")
      .join("")
      .toUpperCase() || "RB"
  );
}

function getSummary(
  leader: RoboBoardLeaderItem,
  locale: Locale,
  positionLabel: string,
  committeeName?: string,
): string {
  const trimmedBio = leader.bio?.trim();
  if (trimmedBio) {
    return trimmedBio;
  }
  if (locale === "ar") {
    return committeeName
      ? `${positionLabel} في لجنة ${committeeName} بمجتمع ROBO.`
      : `${positionLabel} في مجلس إدارة مجتمع ROBO.`;
  }
  return committeeName
    ? `${positionLabel} for the ${committeeName} committee at ROBO.`
    : `${positionLabel} on the ROBO Executive Board.`;
}

function LeaderProfileCard({
  leader,
  locale,
  positionLabel,
  committeeName,
}: {
  leader: RoboBoardLeaderItem;
  locale: Locale;
  positionLabel: string;
  committeeName?: string | undefined;
}) {
  const isAr = locale === "ar";
  const name = leader.displayName[locale];
  const initials = getInitials(name);
  const isBoard = leader.position === "board_head" || leader.position === "board_vice_head";
  const summary = getSummary(leader, locale, positionLabel, committeeName);
  const profileHref = `/${locale}/leadership/${encodeURIComponent(leader.profileKey)}`;

  return (
    <Card className="border-border hover:border-brand-accent/60 group flex h-full flex-col overflow-hidden bg-white transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg">
      {/* Photo / Visual Header */}
      <Link
        href={profileHref}
        className="bg-brand-primary relative block aspect-[4/3] w-full overflow-hidden"
        tabIndex={-1}
        aria-hidden="true"
      >
        {leader.avatarUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={leader.avatarUrl}
            alt={name}
            className="h-full w-full object-cover object-top transition-transform duration-300 group-hover:scale-105"
          />
        ) : (
          <div className="bg-brand-primary bg-robo-grid-dark relative flex h-full w-full items-center justify-center">
            <div className="bg-brand-accent/15 border-brand-accent/40 text-brand-accent flex h-24 w-24 items-center justify-center rounded-full border-2 text-2xl font-bold tracking-wider shadow-inner transition-transform duration-300 group-hover:scale-105">
              {initials}
            </div>
          </div>
        )}

        {/* Top accent strip */}
        <span
          aria-hidden="true"
          className={cn(
            "absolute inset-x-0 top-0 h-1",
            isBoard ? "bg-brand-accent" : "bg-brand-secondary",
          )}
        />

        {/* Position badge overlay */}
        <div className="absolute start-3 bottom-3 flex flex-wrap items-center gap-1.5">
          <Badge variant={isBoard ? "primary" : "accent"} className="shadow-sm">
            {positionLabel}
          </Badge>
        </div>
      </Link>

      {/* Card Body */}
      <div className="flex flex-1 flex-col gap-3 p-5 text-start">
        <div className="space-y-1">
          <h3 className="text-brand-primary group-hover:text-brand-secondary truncate text-lg font-bold transition-colors">
            <Link href={profileHref} className="hover:underline">
              {name}
            </Link>
          </h3>
          {committeeName ? (
            <p className="text-accent-text text-xs font-semibold tracking-wide">{committeeName}</p>
          ) : null}
        </div>

        <p className="text-text-secondary line-clamp-2 flex-1 text-sm leading-relaxed">{summary}</p>

        <div className="border-border/70 mt-1 border-t pt-3">
          <Button asChild variant="outline" size="sm" className="w-full justify-between">
            <Link href={profileHref}>
              <span>{isAr ? "عرض التفاصيل" : "View Details"}</span>
              <ArrowRight className="h-3.5 w-3.5 rtl:rotate-180" aria-hidden="true" />
            </Link>
          </Button>
        </div>
      </div>
    </Card>
  );
}

export function RoboBoardSection({
  leaders,
  locale,
  positionLabels,
  committeeNames,
  emptyText,
  grouped = false,
  columns = 3,
}: RoboBoardSectionProps) {
  const isAr = locale === "ar";

  if (leaders.length === 0) {
    return (
      <div className="border-border bg-bg-subtle/50 text-text-secondary rounded-xl border p-8 text-center text-sm">
        {emptyText ??
          (isAr
            ? "لم يتم تعيين قيادات لهذه الفئة بعد."
            : "No leadership assignments have been published yet.")}
      </div>
    );
  }

  const gridClass =
    columns === 2 ? "grid gap-6 sm:grid-cols-2" : "grid gap-6 sm:grid-cols-2 lg:grid-cols-3";

  if (!grouped) {
    return (
      <div className={gridClass}>
        {leaders.map((leader) => (
          <LeaderProfileCard
            key={leader.id}
            leader={leader}
            locale={locale}
            positionLabel={positionLabels[leader.position]}
            committeeName={leader.committeeSlug ? committeeNames[leader.committeeSlug] : undefined}
          />
        ))}
      </div>
    );
  }

  const boardLeaders = leaders.filter(
    (l) => l.position === "board_head" || l.position === "board_vice_head",
  );
  const committeeHeads = leaders.filter((l) => l.position === "committee_head");
  const committeeViceHeads = leaders.filter((l) => l.position === "committee_vice_head");

  const groups: Array<{ key: string; title: string; items: readonly RoboBoardLeaderItem[] }> = [
    {
      key: "board",
      title: isAr ? "مجلس الإدارة" : "Executive Board",
      items: boardLeaders,
    },
    {
      key: "heads",
      title: isAr ? "رؤساء اللجان" : "Committee Heads",
      items: committeeHeads,
    },
    {
      key: "vice-heads",
      title: isAr ? "نواب رؤساء اللجان" : "Committee Vice Heads",
      items: committeeViceHeads,
    },
  ].filter((g) => g.items.length > 0);

  return (
    <div className="flex flex-col gap-10">
      {groups.map((group) => (
        <div key={group.key} className="flex flex-col gap-4">
          <div className="flex items-center gap-3">
            <span aria-hidden="true" className="bg-brand-accent h-5 w-1 rounded-full" />
            <h3 className="type-h4 text-brand-primary">{group.title}</h3>
          </div>
          <div className={group.key === "board" ? "grid gap-6 sm:grid-cols-2" : gridClass}>
            {group.items.map((leader) => (
              <LeaderProfileCard
                key={leader.id}
                leader={leader}
                locale={locale}
                positionLabel={positionLabels[leader.position]}
                committeeName={
                  leader.committeeSlug ? committeeNames[leader.committeeSlug] : undefined
                }
              />
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
