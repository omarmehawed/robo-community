"use client";

import {
  Activity,
  FileCode2,
  MessageSquarePlus,
  Send,
  Settings2,
  ShieldAlert,
  Users,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Badge } from "@/components/ui";
import { type Locale } from "@/i18n";
import { cn } from "@/lib/utilities";

export function TelegramCenterNav({
  locale,
  stats,
}: {
  locale: Locale;
  stats: {
    deliveriesCount: number;
    linkedAccountsCount: number;
    securityEventsCount: number;
    templatesCount: number;
    broadcastsCount: number;
  };
}) {
  const isAr = locale === "ar";
  const pathname = usePathname();

  const tabs = [
    {
      href: `/${locale}/admin/telegram/deliveries`,
      label: isAr ? "سجل التسليمات" : "Deliveries Log",
      count: stats.deliveriesCount,
      icon: Activity,
      exact: false,
    },
    {
      href: `/${locale}/admin/telegram/linked-accounts`,
      label: isAr ? "الحسابات المرتبطة" : "Linked Accounts",
      count: stats.linkedAccountsCount,
      icon: Users,
      exact: false,
    },
    {
      href: `/${locale}/admin/telegram/security`,
      label: isAr ? "الأمان" : "Security",
      count: stats.securityEventsCount,
      icon: ShieldAlert,
      exact: false,
    },
    {
      href: `/${locale}/admin/telegram/templates`,
      label: isAr ? "قوالب الرسائل" : "Message Templates",
      count: stats.templatesCount,
      icon: FileCode2,
      exact: false,
    },
    {
      href: `/${locale}/admin/telegram/notification-messages`,
      label: isAr ? "رسائل الإشعارات" : "Notification Messages",
      count: stats.broadcastsCount,
      icon: MessageSquarePlus,
      exact: false,
    },
    {
      href: `/${locale}/admin/telegram`,
      label: isAr ? "إعدادات البوت" : "Bot Setup",
      count: null,
      icon: Settings2,
      exact: true,
    },
  ];

  return (
    <nav
      aria-label={isAr ? "أقسام مركز إدارة تيليجرام" : "Telegram Management Center sections"}
      className="border-border bg-surface flex flex-wrap items-center gap-1.5 rounded-xl border p-2 shadow-sm"
    >
      {tabs.map((tab) => {
        const Icon = tab.icon;
        const active = tab.exact
          ? pathname === tab.href
          : pathname === tab.href || pathname.startsWith(`${tab.href}/`);
        return (
          <Link
            key={tab.href}
            href={tab.href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition-colors sm:text-sm",
              active
                ? "bg-brand-primary text-white"
                : "text-text-secondary hover:bg-surface-secondary hover:text-text-primary",
            )}
          >
            <Icon
              className={cn(
                "h-4 w-4 shrink-0",
                active ? "text-brand-accent" : "text-muted-foreground",
              )}
              aria-hidden="true"
            />
            <span>{tab.label}</span>
            {tab.count !== null ? (
              <Badge variant={active ? "accent" : "neutral"} className="ms-0.5 text-[10px]">
                {tab.count}
              </Badge>
            ) : null}
          </Link>
        );
      })}
      <span className="text-muted-foreground ms-auto hidden items-center gap-1 px-2 text-[11px] font-medium xl:inline-flex">
        <Send className="text-brand-accent h-3.5 w-3.5" aria-hidden="true" />
        ROBO Telegram Center
      </span>
    </nav>
  );
}
