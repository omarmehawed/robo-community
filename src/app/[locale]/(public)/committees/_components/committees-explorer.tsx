"use client";

import { useState } from "react";
import { Grid } from "@/components/layouts";
import { CommitteeCard } from "@/components/public";
import { Button } from "@/components/ui";
import { type CommitteeCategory, type CommitteeRecord, type PublicCopy } from "@/content/public";
import { type Locale } from "@/i18n";

export interface CommitteesExplorerProps {
  committees: readonly CommitteeRecord[];
  locale: Locale;
  copy: PublicCopy["committees"];
}

export function CommitteesExplorer({ committees, locale, copy }: CommitteesExplorerProps) {
  const [selected, setSelected] = useState<"all" | CommitteeCategory>("all");

  const filtered =
    selected === "all"
      ? committees
      : committees.filter((committee) => committee.category === selected);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center gap-2" role="group" aria-label={copy.title}>
        <Button
          size="sm"
          variant={selected === "all" ? "primary" : "outline"}
          aria-pressed={selected === "all"}
          onClick={() => setSelected("all")}
        >
          {copy.filterAll}
        </Button>
        <Button
          size="sm"
          variant={selected === "technical" ? "primary" : "outline"}
          aria-pressed={selected === "technical"}
          onClick={() => setSelected("technical")}
        >
          {copy.filterTechnical}
        </Button>
        <Button
          size="sm"
          variant={selected === "operations" ? "primary" : "outline"}
          aria-pressed={selected === "operations"}
          onClick={() => setSelected("operations")}
        >
          {copy.filterOperations}
        </Button>
        {selected !== "all" ? (
          <Button size="sm" variant="ghost" onClick={() => setSelected("all")}>
            {copy.clearFilter}
          </Button>
        ) : null}
      </div>

      <Grid cols={3} gap="medium">
        {filtered.map((committee) => (
          <CommitteeCard
            key={committee.slug}
            committee={committee}
            locale={locale}
            ctaLabel={copy.exploreCta}
          />
        ))}
      </Grid>
    </div>
  );
}
