"use client";

import { Link2Off, Search, Send } from "lucide-react";
import { useRouter } from "next/navigation";
import { useActionState, useState } from "react";
import {
  Alert,
  Avatar,
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  Input,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui";
import { type Locale } from "@/i18n";
import {
  adminUnlinkTelegramAccountAction,
  type TelegramCenterActionState,
} from "@/modules/telegram";

export interface LinkedTelegramRow {
  id: string;
  userId: string;
  displayName: string;
  username: string;
  email: string | null;
  avatarFileId: string | null;
  systemRole: string;
  functionalRole: string | null;
  committeeNameEn: string | null;
  telegramUsername: string | null;
  telegramUserIdDisplay: string;
  isLinked: boolean;
  linkedAt: string;
  unlinkedAt: string | null;
}

const INITIAL_STATE: TelegramCenterActionState = { status: "idle" };

function formatRoleLabel(systemRole: string, functionalRole: string | null): string {
  if (systemRole === "SUPER_ADMIN") return "Super Admin";
  if (!functionalRole) return "Member";
  return functionalRole
    .split("_")
    .map((p) => p.charAt(0) + p.slice(1).toLowerCase())
    .join(" ");
}

export function LinkedAccountsClient({
  locale,
  rows,
  canUnlink,
  initialQ,
  initialStatus,
}: {
  locale: Locale;
  rows: LinkedTelegramRow[];
  canUnlink: boolean;
  initialQ: string;
  initialStatus: "LINKED" | "UNLINKED" | "ALL";
}) {
  const isAr = locale === "ar";
  const router = useRouter();
  const [q, setQ] = useState(initialQ);
  const [status, setStatus] = useState<"LINKED" | "UNLINKED" | "ALL">(initialStatus);
  const [target, setTarget] = useState<LinkedTelegramRow | null>(null);
  const [state, unlinkAction, pending] = useActionState(
    adminUnlinkTelegramAccountAction,
    INITIAL_STATE,
  );

  function applyFilters() {
    const params = new URLSearchParams();
    if (q.trim()) params.set("q", q.trim());
    if (status !== "LINKED") params.set("status", status);
    const qs = params.toString();
    router.push(`/${locale}/admin/telegram/linked-accounts${qs ? `?${qs}` : ""}`);
  }

  return (
    <div className="space-y-5">
      {state.status !== "idle" && state.message ? (
        <Alert variant={state.status === "success" ? "success" : "danger"}>{state.message}</Alert>
      ) : null}

      <Card>
        <CardContent className="p-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              applyFilters();
            }}
            className="flex flex-wrap items-center gap-3"
          >
            <div className="relative min-w-[240px] flex-1">
              <Search
                className="text-text-muted pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2"
                aria-hidden="true"
              />
              <Input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder={
                  isAr
                    ? "ابحث بالاسم أو اسم المستخدم أو حساب تيليجرام..."
                    : "Search by name, ROBO @username, or Telegram @username..."
                }
                className="ps-9"
              />
            </div>

            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as "LINKED" | "UNLINKED" | "ALL")}
              aria-label={isAr ? "حالة الربط" : "Link status"}
              className="border-border-default bg-surface-card text-text-primary focus:border-brand-accent h-10 rounded-lg border px-3 text-sm focus:outline-none"
            >
              <option value="LINKED">{isAr ? "المرتبطون حالياً" : "Currently Linked"}</option>
              <option value="UNLINKED">{isAr ? "المفصولون سابقاً" : "Unlinked History"}</option>
              <option value="ALL">{isAr ? "الكل" : "All Records"}</option>
            </select>

            <Button type="submit" size="sm">
              {isAr ? "بحث" : "Filter"}
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="border-border-subtle border-b pb-3">
          <CardTitle className="text-base">
            {isAr
              ? `الحسابات المرتبطة بتيليجرام (${rows.length})`
              : `Linked Telegram Accounts (${rows.length})`}
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {rows.length === 0 ? (
            <p className="text-text-muted p-8 text-center text-sm">
              {isAr
                ? "لا توجد حسابات تيليجرام مطابقة."
                : "No linked Telegram accounts found matching your filter."}
            </p>
          ) : (
            <div className="max-h-[560px] overflow-y-auto">
              <Table>
                <TableHeader className="bg-surface-muted sticky top-0 z-10">
                  <TableRow>
                    <TableHead>{isAr ? "المستخدم" : "User"}</TableHead>
                    <TableHead>{isAr ? "الدور واللجنة" : "Role & Committee"}</TableHead>
                    <TableHead>{isAr ? "حساب تيليجرام" : "Telegram Profile"}</TableHead>
                    <TableHead>{isAr ? "معرّف تيليجرام" : "Chat / User ID"}</TableHead>
                    <TableHead>{isAr ? "تاريخ الربط" : "Linked Date"}</TableHead>
                    <TableHead className="text-end">{isAr ? "إجراء" : "Action"}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {rows.map((row) => (
                    <TableRow key={row.id}>
                      <TableCell>
                        <div className="flex items-center gap-2.5">
                          <Avatar
                            alt={row.displayName}
                            fallback={row.displayName.slice(0, 2).toUpperCase()}
                            {...(row.avatarFileId ? { src: `/api/files/${row.avatarFileId}` } : {})}
                            size="sm"
                          />
                          <div>
                            <p className="text-text-primary text-sm font-medium">
                              {row.displayName}
                            </p>
                            <p className="text-text-muted text-xs">@{row.username}</p>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <Badge variant={row.systemRole === "SUPER_ADMIN" ? "info" : "neutral"}>
                            {formatRoleLabel(row.systemRole, row.functionalRole)}
                          </Badge>
                          {row.committeeNameEn ? (
                            <span className="text-text-muted text-xs">{row.committeeNameEn}</span>
                          ) : null}
                        </div>
                      </TableCell>
                      <TableCell>
                        {row.telegramUsername ? (
                          <span className="text-brand-primary inline-flex items-center gap-1 text-xs font-medium">
                            <Send className="text-brand-accent h-3 w-3" aria-hidden="true" />@
                            {row.telegramUsername}
                          </span>
                        ) : (
                          <span className="text-text-muted text-xs">—</span>
                        )}
                      </TableCell>
                      <TableCell className="text-text-secondary font-mono text-xs">
                        {row.telegramUserIdDisplay}
                      </TableCell>
                      <TableCell className="text-text-muted text-xs whitespace-nowrap">
                        <div>
                          {new Date(row.linkedAt).toLocaleString(
                            locale === "ar" ? "ar-EG" : "en-US",
                          )}
                        </div>
                        {!row.isLinked && row.unlinkedAt ? (
                          <Badge variant="neutral" className="mt-1">
                            {isAr ? "مفصول" : "Unlinked"}
                          </Badge>
                        ) : null}
                      </TableCell>
                      <TableCell className="text-end">
                        {canUnlink && row.isLinked ? (
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            className="text-danger-text hover:bg-danger-bg hover:text-danger-text"
                            onClick={() => setTarget(row)}
                          >
                            <Link2Off className="me-1 h-3.5 w-3.5" aria-hidden="true" />
                            {isAr ? "فصل الربط" : "Disconnect"}
                          </Button>
                        ) : (
                          <span className="text-text-muted text-xs">—</span>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={target !== null} onOpenChange={(open) => !open && setTarget(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {isAr ? "تأكيد فصل حساب تيليجرام" : "Disconnect Telegram Account"}
            </DialogTitle>
            <DialogDescription>
              {isAr
                ? `هل تريد فصل حساب تيليجرام عن ${target?.displayName ?? ""}؟ سيظل حساب ROBO وسجل التسليمات محفوظين دون حذف.`
                : `Disconnect Telegram from ${target?.displayName ?? ""}? Their ROBO account and historical delivery logs will be preserved safely.`}
            </DialogDescription>
          </DialogHeader>
          {target ? (
            <form
              action={async (fd) => {
                await unlinkAction(fd);
                setTarget(null);
              }}
            >
              <input type="hidden" name="locale" value={locale} />
              <input type="hidden" name="userId" value={target.userId} />
              <DialogFooter className="mt-4">
                <Button type="button" variant="outline" onClick={() => setTarget(null)}>
                  {isAr ? "إلغاء" : "Cancel"}
                </Button>
                <Button type="submit" variant="destructive" disabled={pending}>
                  {pending
                    ? isAr
                      ? "جارٍ الفصل..."
                      : "Disconnecting..."
                    : isAr
                      ? "تأكيد الفصل"
                      : "Confirm Disconnect"}
                </Button>
              </DialogFooter>
            </form>
          ) : null}
        </DialogContent>
      </Dialog>
    </div>
  );
}
