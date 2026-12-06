import {
  ArrowRight,
  CalendarCheck,
  Code2,
  Cpu,
  Lightbulb,
  Megaphone,
  Share2,
  Users,
} from "lucide-react";
import Link from "next/link";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui";
import { type CommitteeRecord } from "@/content/public";
import { type Locale } from "@/i18n";

const COMMITTEE_ICONS = {
  hr: Users,
  pr: Megaphone,
  sm: Share2,
  "core-tech": Cpu,
  pi: Lightbulb,
  it: Code2,
  oc: CalendarCheck,
} as const;

export interface CommitteeCardProps {
  committee: CommitteeRecord;
  locale: Locale;
  ctaLabel: string;
}

export function CommitteeCard({ committee, locale, ctaLabel }: CommitteeCardProps) {
  const IconComponent = COMMITTEE_ICONS[committee.slug];
  const isTechnical = committee.category === "technical";

  return (
    <Card
      variant="interactive"
      className="group hover:border-brand-accent/60 relative flex h-full flex-col overflow-hidden transition-all duration-200 hover:-translate-y-0.5"
    >
      <div
        aria-hidden="true"
        className={isTechnical ? "bg-brand-accent h-1 w-full" : "bg-brand-primary h-1 w-full"}
      />
      <CardHeader>
        <div className="flex items-center justify-between gap-2">
          <span className="border-brand-accent/35 bg-surface-accent text-brand-primary group-hover:bg-brand-primary group-hover:text-brand-accent flex h-11 w-11 items-center justify-center rounded-lg border transition-colors">
            <IconComponent className="h-5 w-5" aria-hidden="true" />
          </span>
          <Badge variant={isTechnical ? "accent" : "primary"}>{committee.abbreviation}</Badge>
        </div>
        <CardTitle className="mt-3">{committee.name[locale]}</CardTitle>
      </CardHeader>
      <CardContent className="flex-1">
        <p className="type-body-sm text-muted-foreground">{committee.shortDescription[locale]}</p>
      </CardContent>
      <CardFooter className="border-border/60 mt-2 justify-start border-t pt-4">
        <Button
          asChild
          variant="link"
          size="sm"
          trailingIcon={
            <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5 rtl:rotate-180 rtl:group-hover:-translate-x-0.5" />
          }
        >
          <Link href={`/${locale}/committees/${committee.slug}`}>{ctaLabel}</Link>
        </Button>
      </CardFooter>
    </Card>
  );
}
