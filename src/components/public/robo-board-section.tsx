"use client";

import { Award, UserRound, X } from "lucide-react";
import { useState } from "react";
import { Avatar, Badge, Button, Card } from "@/components/ui";
import { type Locale } from "@/i18n";

export interface RoboBoardLeaderItem {
  id: string;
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
}

export function RoboBoardSection({
  leaders,
  locale,
  positionLabels,
  committeeNames,
  emptyText,
}: RoboBoardSectionProps) {
  const isAr = locale === "ar";
  const [selected, setSelected] = useState<RoboBoardLeaderItem | null>(null);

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

  return (
    <>
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {leaders.map((leader) => {
          const name = leader.displayName[locale];
          const initials = name
            .split(/\s+/)
            .slice(0, 2)
            .map((p) => p[0] ?? "")
            .join("")
            .toUpperCase();
          const committeeName = leader.committeeSlug
            ? committeeNames[leader.committeeSlug]
            : undefined;
          const isBoard = leader.position === "board_head" || leader.position === "board_vice_head";

          return (
            <button
              key={leader.id}
              type="button"
              onClick={() => setSelected(leader)}
              className="group text-start focus:outline-none"
            >
              <Card className="border-border group-hover:border-brand-accent/60 group-focus-visible:ring-brand-accent flex h-full flex-col gap-4 p-5 transition-all group-hover:-translate-y-0.5 group-hover:shadow-md group-focus-visible:ring-2">
                <div className="flex items-start gap-4">
                  <Avatar
                    size="lg"
                    alt={name}
                    fallback={initials || "RB"}
                    {...(leader.avatarUrl ? { src: leader.avatarUrl } : {})}
                  />
                  <div className="min-w-0 flex-1">
                    <h3 className="text-brand-primary group-hover:text-brand-secondary truncate text-base font-bold">
                      {name}
                    </h3>
                    <div className="mt-1 flex flex-wrap items-center gap-1.5">
                      <Badge variant={isBoard ? "primary" : "accent"}>
                        {positionLabels[leader.position]}
                      </Badge>
                      {committeeName && <Badge variant="neutral">{committeeName}</Badge>}
                    </div>
                  </div>
                </div>

                <p className="text-text-secondary line-clamp-3 flex-1 text-sm leading-relaxed">
                  {leader.bio
                    ? leader.bio
                    : isAr
                      ? "انقر لعرض الملف الشخصي الكامل والتفاصيل."
                      : "Click to view full profile and leadership details."}
                </p>

                <div className="border-border/60 text-accent-text flex items-center justify-between border-t pt-3 text-xs font-semibold">
                  <span>{isAr ? "عرض الملف الشخصي" : "View Profile"}</span>
                  <UserRound className="h-3.5 w-3.5" aria-hidden="true" />
                </div>
              </Card>
            </button>
          );
        })}
      </div>

      {selected && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="leader-modal-title"
          className="bg-brand-primary/70 fixed inset-0 z-50 flex items-center justify-center p-4 backdrop-blur-sm"
          onClick={() => setSelected(null)}
        >
          <div
            className="bg-bg-surface border-border w-full max-w-lg overflow-hidden rounded-2xl border shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="bg-brand-primary text-text-inverse relative px-6 py-6">
              <button
                type="button"
                onClick={() => setSelected(null)}
                aria-label={isAr ? "إغلاق" : "Close"}
                className="text-text-inverse/75 hover:text-text-inverse absolute end-4 top-4 rounded-lg p-1.5 transition-colors hover:bg-white/10"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>

              <div className="flex items-center gap-4">
                <Avatar
                  size="lg"
                  alt={selected.displayName[locale]}
                  fallback={
                    selected.displayName[locale]
                      .split(/\s+/)
                      .slice(0, 2)
                      .map((p) => p[0] ?? "")
                      .join("")
                      .toUpperCase() || "RB"
                  }
                  {...(selected.avatarUrl ? { src: selected.avatarUrl } : {})}
                />
                <div className="min-w-0">
                  <h3 id="leader-modal-title" className="text-xl font-bold">
                    {selected.displayName[locale]}
                  </h3>
                  <div className="mt-1.5 flex flex-wrap items-center gap-2">
                    <Badge variant="accent">{positionLabels[selected.position]}</Badge>
                    {selected.committeeSlug && committeeNames[selected.committeeSlug] && (
                      <Badge variant="neutral">{committeeNames[selected.committeeSlug]}</Badge>
                    )}
                  </div>
                </div>
              </div>
            </div>

            <div className="space-y-4 p-6">
              <div>
                <h4 className="text-brand-primary mb-2 flex items-center gap-2 text-sm font-semibold">
                  <Award className="text-brand-accent h-4 w-4" aria-hidden="true" />
                  {isAr ? "النبذة والخبرة" : "Bio & Background"}
                </h4>
                <p className="text-text-secondary text-sm leading-relaxed whitespace-pre-line">
                  {selected.bio
                    ? selected.bio
                    : isAr
                      ? "لم يقم هذا القائد بإضافة نبذة تعريفية في ملفه الشخصي بعد."
                      : "This leader has not added a personal bio to their profile yet."}
                </p>
              </div>

              <div className="flex justify-end pt-2">
                <Button type="button" variant="outline" size="sm" onClick={() => setSelected(null)}>
                  {isAr ? "إغلاق" : "Close"}
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
