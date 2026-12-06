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

  return (
    <Card variant="interactive" className="flex h-full flex-col">
      <CardHeader>
        <div className="flex items-center justify-between gap-2">
          <span className="border-border-subtle bg-surface-secondary text-foreground flex h-9 w-9 items-center justify-center rounded-md border">
            <IconComponent className="h-4.5 w-4.5" aria-hidden="true" />
          </span>
          <Badge variant="neutral">{committee.abbreviation}</Badge>
        </div>
        <CardTitle className="mt-2">{committee.name[locale]}</CardTitle>
      </CardHeader>
      <CardContent className="flex-1">
        <p className="type-body-sm text-muted-foreground">{committee.shortDescription[locale]}</p>
      </CardContent>
      <CardFooter className="justify-start">
        <Button
          asChild
          variant="link"
          size="sm"
          trailingIcon={<ArrowRight className="h-3.5 w-3.5 rtl:rotate-180" />}
        >
          <Link href={`/${locale}/committees/${committee.slug}`}>{ctaLabel}</Link>
        </Button>
      </CardFooter>
    </Card>
  );
}
