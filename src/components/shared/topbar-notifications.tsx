"use client";

import { Bell, CheckCheck, ExternalLink } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { type Locale } from "@/i18n";

interface NotificationItem {
  id: string;
  category: string;
  titleEn: string;
  titleAr: string;
  bodyEn: string;
  bodyAr: string;
  actionLabelEn: string | null;
  actionLabelAr: string | null;
  actionUrl: string | null;
  readAt: string | null;
  createdAt: string;
}

export function TopbarNotificationsMenu({
  locale,
  username,
}: {
  locale: Locale;
  username: string;
}) {
  const isAr = locale === "ar";
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loaded, setLoaded] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/account/notifications", { method: "GET" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { items?: NotificationItem[]; unreadCount?: number } | null) => {
        if (!cancelled && data) {
          setItems((data.items ?? []).slice(0, 10));
          setUnreadCount(data.unreadCount ?? 0);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setLoaded(true);
      });
    return () => {
      cancelled = true;
    };
  }, [username]);

  useEffect(() => {
    if (!open) return;
    function handleOutside(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, [open]);

  async function handleNotificationClick(item: NotificationItem) {
    if (!item.readAt) {
      const nowIso = new Date().toISOString();
      setItems((prev) => prev.map((x) => (x.id === item.id ? { ...x, readAt: nowIso } : x)));
      setUnreadCount((c) => Math.max(0, c - 1));
      await fetch("/api/account/notifications", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ notificationId: item.id }),
      }).catch(() => {});
    }

    if (item.actionUrl) {
      setOpen(false);
      if (item.actionUrl.startsWith("/")) {
        router.push(item.actionUrl);
      } else if (/^https:\/\//i.test(item.actionUrl)) {
        window.open(item.actionUrl, "_blank", "noopener,noreferrer");
      }
    }
  }

  async function handleMarkAllRead() {
    const nowIso = new Date().toISOString();
    setItems((prev) => prev.map((x) => (x.readAt ? x : { ...x, readAt: nowIso })));
    setUnreadCount(0);
    await fetch("/api/account/notifications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ markAllRead: true }),
    }).catch(() => {});
  }

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label={isAr ? "الإشعارات" : "Notifications"}
        aria-expanded={open}
        className="border-border bg-surface text-text-primary hover:bg-surface-secondary relative inline-flex h-9 w-9 items-center justify-center rounded-md border transition-colors"
      >
        <Bell className="h-4 w-4" aria-hidden="true" />
        {unreadCount > 0 ? (
          <span className="bg-brand-accent text-brand-primary absolute -end-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[10px] font-bold">
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        ) : null}
      </button>

      {open ? (
        <div className="border-border bg-surface absolute end-0 z-50 mt-2 w-80 overflow-hidden rounded-lg border shadow-lg sm:w-96">
          <div className="border-border-subtle flex items-center justify-between border-b px-3.5 py-2.5">
            <span className="text-text-primary text-sm font-semibold">
              {isAr ? "الإشعارات الأخيرة" : "Recent Notifications"}
            </span>
            {unreadCount > 0 ? (
              <button
                type="button"
                onClick={handleMarkAllRead}
                className="text-brand-accent inline-flex items-center gap-1 text-xs font-medium hover:underline"
              >
                <CheckCheck className="h-3.5 w-3.5" aria-hidden="true" />
                {isAr ? "تحديد الكل كمقروء" : "Mark all read"}
              </button>
            ) : null}
          </div>

          <div className="divide-border-subtle max-h-80 divide-y overflow-y-auto">
            {!loaded ? (
              <p className="text-muted-foreground px-4 py-6 text-center text-xs">
                {isAr ? "جارٍ التحميل..." : "Loading notifications..."}
              </p>
            ) : items.length === 0 ? (
              <p className="text-muted-foreground px-4 py-6 text-center text-xs">
                {isAr ? "لا توجد إشعارات حالياً." : "No recent notifications."}
              </p>
            ) : (
              items.map((item) => {
                const isRead = Boolean(item.readAt);
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => void handleNotificationClick(item)}
                    className={`hover:bg-surface-secondary flex w-full items-start gap-2.5 px-3.5 py-2.5 text-start transition-colors ${
                      isRead ? "opacity-75" : "bg-surface-accent/35"
                    }`}
                  >
                    <span
                      className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${
                        isRead ? "bg-border" : "bg-brand-accent"
                      }`}
                      aria-hidden="true"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-text-primary truncate text-xs font-semibold">
                        {isAr ? item.titleAr : item.titleEn}
                      </p>
                      <p className="text-text-secondary mt-0.5 line-clamp-2 text-[11px]">
                        {isAr ? item.bodyAr : item.bodyEn}
                      </p>
                      <div className="text-muted-foreground mt-1 flex items-center justify-between gap-2 text-[10px]">
                        <span>
                          {new Date(item.createdAt).toLocaleString(isAr ? "ar-EG" : "en-US")}
                        </span>
                        <span className="inline-flex items-center gap-1 font-medium">
                          {item.actionUrl ? <ExternalLink className="h-2.5 w-2.5" /> : null}
                          {isRead ? (isAr ? "مقروء" : "Read") : isAr ? "غير مقروء" : "Unread"}
                        </span>
                      </div>
                    </div>
                  </button>
                );
              })
            )}
          </div>

          <div className="border-border-subtle bg-surface-secondary border-t px-3.5 py-2 text-center">
            <Link
              href={`/${locale}/workspace/notifications`}
              onClick={() => setOpen(false)}
              className="text-brand-accent text-xs font-medium hover:underline"
            >
              {isAr ? "عرض كل الإشعارات" : "View all notifications"}
            </Link>
          </div>
        </div>
      ) : null}
    </div>
  );
}
