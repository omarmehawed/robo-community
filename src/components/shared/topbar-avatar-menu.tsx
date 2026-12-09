"use client";

import { LogOut, User as UserIcon } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Avatar } from "@/components/ui";
import { type Locale } from "@/i18n";
import { logoutAction } from "@/modules/auth";

export function TopbarAvatarMenu({
  locale,
  displayName,
  username,
  avatarFileId,
}: {
  locale: Locale;
  displayName: string;
  username: string;
  avatarFileId?: string | null | undefined;
}) {
  const isAr = locale === "ar";
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    try {
      window.localStorage.setItem(
        "robo_last_account",
        JSON.stringify({
          displayName,
          username,
          avatarFileId: avatarFileId ?? null,
        }),
      );
    } catch {
      // Ignore storage quota or private-mode restrictions
    }
  }, [displayName, username, avatarFileId]);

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

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label={isAr ? "قائمة الحساب" : "Account menu"}
        aria-expanded={open}
        className="ring-brand-accent/40 hover:ring-brand-accent rounded-full transition-all hover:ring-2"
      >
        <Avatar
          {...(avatarFileId ? { src: `/api/files/${avatarFileId}` } : {})}
          alt={displayName}
          fallback={displayName.slice(0, 2).toUpperCase()}
          size="sm"
        />
      </button>

      {open ? (
        <div className="border-border bg-surface absolute end-0 z-50 mt-2 w-56 overflow-hidden rounded-lg border shadow-lg">
          <div className="border-border-subtle border-b px-3.5 py-2.5 text-start">
            <p className="text-text-primary truncate text-sm font-semibold">{displayName}</p>
            <p className="text-muted-foreground truncate font-mono text-xs">@{username}</p>
          </div>

          <div className="flex flex-col p-1.5 text-sm">
            <Link
              href={`/${locale}/profile`}
              onClick={() => setOpen(false)}
              className="text-text-primary hover:bg-surface-secondary flex items-center gap-2 rounded-md px-2.5 py-2 text-start transition-colors"
            >
              <UserIcon className="text-brand-accent h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{isAr ? "عرض الملف الشخصي" : "View Profile"}</span>
            </Link>

            <form action={logoutAction} className="w-full">
              <input type="hidden" name="locale" value={locale} />
              <button
                type="submit"
                className="text-danger hover:bg-danger-subtle flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-start transition-colors"
              >
                <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{isAr ? "تسجيل الخروج" : "Sign Out"}</span>
              </button>
            </form>
          </div>
        </div>
      ) : null}
    </div>
  );
}
