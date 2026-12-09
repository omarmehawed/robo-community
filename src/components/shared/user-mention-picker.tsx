"use client";

import { AtSign, Search, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Avatar, Badge } from "@/components/ui";
import { type Locale } from "@/i18n";

export interface PickerUserOption {
  id: string;
  username: string;
  displayName: string;
  avatarFileId: string | null;
  systemRole: string;
  memberId: string | null;
  memberCode: string | null;
  activeCommitteeCode: string | null;
}

export function UserMentionPicker({
  locale,
  inputName = "userId",
  required = true,
  placeholder,
}: {
  locale: Locale;
  inputName?: string;
  required?: boolean;
  placeholder?: string;
}) {
  const isAr = locale === "ar";
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [options, setOptions] = useState<PickerUserOption[]>([]);
  const [selected, setSelected] = useState<PickerUserOption | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const wrapperRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    function onOutside(e: MouseEvent) {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", onOutside);
    return () => document.removeEventListener("mousedown", onOutside);
  }, []);

  useEffect(() => {
    if (!open) return;
    let active = true;
    const timer = window.setTimeout(async () => {
      setLoading(true);
      try {
        const res = await fetch(`/api/admin/users/picker?q=${encodeURIComponent(query)}`, {
          cache: "no-store",
        });
        if (!res.ok) return;
        const body = (await res.json()) as { items?: PickerUserOption[] };
        if (active) setOptions(body.items ?? []);
      } finally {
        if (active) setLoading(false);
      }
    }, 180);

    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [query, open]);

  function handleAtClick() {
    setOpen(true);
    if (!query.startsWith("@")) {
      setQuery("@");
    }
    inputRef.current?.focus();
  }

  return (
    <div ref={wrapperRef} className="relative flex flex-col gap-2">
      <input type="hidden" name={inputName} value={selected?.id ?? ""} required={required} />

      {selected ? (
        <div className="border-brand-accent/40 bg-brand-accent-soft/25 flex items-center justify-between gap-3 rounded-lg border px-3 py-2">
          <div className="flex min-w-0 items-center gap-2.5">
            <Avatar
              size="sm"
              alt={selected.displayName}
              fallback={selected.displayName.slice(0, 2).toUpperCase()}
              {...(selected.avatarFileId ? { src: `/api/files/${selected.avatarFileId}` } : {})}
            />
            <div className="min-w-0 text-start">
              <p className="text-brand-primary truncate text-sm font-semibold">
                {selected.displayName}
              </p>
              <p className="text-text-muted truncate font-mono text-xs">
                @{selected.username}
                {selected.activeCommitteeCode ? ` · ${selected.activeCommitteeCode}` : ""}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              setSelected(null);
              setQuery("@");
              setOpen(true);
            }}
            aria-label={isAr ? "تغيير المستخدم" : "Change user"}
            className="text-text-muted hover:text-brand-primary rounded-full p-1"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      ) : (
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleAtClick}
            title={isAr ? "انقر للبحث عبر @" : "Click @ to mention and search users"}
            className="border-border bg-surface-secondary text-brand-primary hover:border-brand-accent hover:bg-surface-accent inline-flex h-10 shrink-0 items-center justify-center rounded-md border px-3 text-sm font-semibold transition-colors"
          >
            <AtSign className="text-brand-accent h-4 w-4" aria-hidden="true" />
          </button>
          <div className="relative flex-1">
            <Search
              className="text-text-muted pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2"
              aria-hidden="true"
            />
            <input
              ref={inputRef}
              type="text"
              value={query}
              onFocus={() => setOpen(true)}
              onChange={(e) => {
                setQuery(e.target.value);
                setOpen(true);
              }}
              placeholder={
                placeholder ??
                (isAr
                  ? "اضغط @ أو اكتب الاسم أو اسم المستخدم..."
                  : "Click @ or type name / @username...")
              }
              className="border-border bg-bg-surface text-text-primary placeholder:text-text-muted focus:border-brand-accent focus:ring-brand-accent/20 flex h-10 w-full rounded-md border py-2 ps-9 pe-3 text-sm focus:ring-2 focus:outline-none"
            />
          </div>
        </div>
      )}

      {open && !selected ? (
        <div className="border-border bg-surface absolute top-11 z-50 max-h-64 w-full overflow-y-auto rounded-lg border shadow-lg">
          {loading ? (
            <p className="text-text-muted p-3 text-xs">
              {isAr ? "جارٍ البحث عن المستخدمين..." : "Searching users..."}
            </p>
          ) : options.length === 0 ? (
            <p className="text-text-muted p-3 text-xs">
              {isAr ? "لا يوجد مستخدمون مطابقون." : "No matching active users found."}
            </p>
          ) : (
            <ul className="divide-border-subtle divide-y">
              {options.map((u) => (
                <li key={u.id}>
                  <button
                    type="button"
                    onClick={() => {
                      setSelected(u);
                      setOpen(false);
                    }}
                    className="hover:bg-surface-secondary flex w-full items-center justify-between gap-3 px-3 py-2.5 text-start transition-colors"
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <Avatar
                        size="sm"
                        alt={u.displayName}
                        fallback={u.displayName.slice(0, 2).toUpperCase()}
                        {...(u.avatarFileId ? { src: `/api/files/${u.avatarFileId}` } : {})}
                      />
                      <div className="min-w-0">
                        <p className="text-text-primary truncate text-sm font-medium">
                          {u.displayName}
                        </p>
                        <p className="text-text-muted truncate font-mono text-xs">@{u.username}</p>
                      </div>
                    </div>
                    <div className="flex shrink-0 items-center gap-1.5">
                      {u.activeCommitteeCode ? (
                        <Badge variant="accent">{u.activeCommitteeCode}</Badge>
                      ) : null}
                      {u.memberCode ? <Badge variant="neutral">{u.memberCode}</Badge> : null}
                    </div>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      ) : null}
    </div>
  );
}
