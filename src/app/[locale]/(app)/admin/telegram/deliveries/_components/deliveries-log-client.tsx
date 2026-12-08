"use client";

import { Eye, RefreshCw, RotateCcw, Search } from "lucide-react";
import { useRouter } from "next/navigation";
import { useActionState, useState } from "react";
import {
  Alert,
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
import { retryTelegramDeliveryAction, type TelegramCenterActionState } from "@/modules/telegram";

export interface DeliveryLogRow {
  id: string;
  idempotencyKey: string;
  category: string;
  templateKey: string | null;
  eventKey: string | null;
  titleSnapshot: string | null;
  contentPreview: string;
  contentSnapshot: string;
  status: string;
  attemptCount: number;
  maxAttempts: number;
  errorCategory: string;
  safeErrorMessage: string | null;
  createdAt: string;
  lastAttemptAt: string | null;
  completedAt: string | null;
  recipientName: string | null;
  recipientUsername: string | null;
  telegramUsername: string | null;
}

const INITIAL_STATE: TelegramCenterActionState = { status: "idle" };

function statusBadgeVariant(status: string): "success" | "danger" | "warning" | "info" | "neutral" {
  switch (status) {
    case "SENT":
      return "success";
    case "FAILED":
      return "danger";
    case "QUEUED":
    case "RETRYING":
      return "warning";
    case "SENDING":
      return "info";
    default:
      return "neutral";
  }
}

export function DeliveriesLogClient({
  locale,
  items,
  total,
  page,
  totalPages,
  canRetry,
  initialFilters,
}: {
  locale: Locale;
  items: DeliveryLogRow[];
  total: number;
  page: number;
  totalPages: number;
  canRetry: boolean;
  initialFilters: {
    q: string;
    status: string;
    category: string;
    from: string;
    to: string;
  };
}) {
  const isAr = locale === "ar";
  const router = useRouter();
  const [q, setQ] = useState(initialFilters.q);
  const [status, setStatus] = useState(initialFilters.status);
  const [category, setCategory] = useState(initialFilters.category);
  const [from, setFrom] = useState(initialFilters.from);
  const [to, setTo] = useState(initialFilters.to);
  const [selected, setSelected] = useState<DeliveryLogRow | null>(null);
  const [retryState, retryAction, retryPending] = useActionState(
    retryTelegramDeliveryAction,
    INITIAL_STATE,
  );

  function applyFilters(nextPage = 1) {
    const params = new URLSearchParams();
    if (q.trim()) params.set("q", q.trim());
    if (status) params.set("status", status);
    if (category) params.set("category", category);
    if (from) params.set("from", from);
    if (to) params.set("to", to);
    if (nextPage > 1) params.set("page", String(nextPage));
    const qs = params.toString();
    router.push(`/${locale}/admin/telegram/deliveries${qs ? `?${qs}` : ""}`);
  }

  function resetFilters() {
    setQ("");
    setStatus("");
    setCategory("");
    setFrom("");
    setTo("");
    router.push(`/${locale}/admin/telegram/deliveries`);
  }

  return (
    <div className="space-y-5">
      {retryState.status !== "idle" && retryState.message ? (
        <Alert variant={retryState.status === "success" ? "success" : "danger"}>
          {retryState.message}
        </Alert>
      ) : null}

      <Card>
        <CardContent className="p-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              applyFilters(1);
            }}
            className="space-y-3"
          >
            <div className="grid gap-3 md:grid-cols-12">
              <div className="relative md:col-span-5">
                <Search
                  className="text-text-muted pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2"
                  aria-hidden="true"
                />
                <Input
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  placeholder={
                    isAr
                      ? "ابحث بالرسالة أو القالب أو الحدث..."
                      : "Search message, template key, or event..."
                  }
                  className="ps-9"
                />
              </div>

              <div className="md:col-span-3">
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value)}
                  aria-label={isAr ? "الحالة" : "Delivery status"}
                  className="border-border-default bg-surface-card text-text-primary focus:border-brand-accent h-10 w-full rounded-lg border px-3 text-sm focus:outline-none"
                >
                  <option value="">{isAr ? "كل الحالات" : "All Statuses"}</option>
                  <option value="SENT">SENT</option>
                  <option value="QUEUED">QUEUED</option>
                  <option value="SENDING">SENDING</option>
                  <option value="RETRYING">RETRYING</option>
                  <option value="FAILED">FAILED</option>
                  <option value="SKIPPED_DISABLED">SKIPPED_DISABLED</option>
                  <option value="SKIPPED_UNLINKED">SKIPPED_UNLINKED</option>
                </select>
              </div>

              <div className="md:col-span-4">
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  aria-label={isAr ? "التصنيف" : "Category"}
                  className="border-border-default bg-surface-card text-text-primary focus:border-brand-accent h-10 w-full rounded-lg border px-3 text-sm focus:outline-none"
                >
                  <option value="">{isAr ? "كل التصنيفات" : "All Categories"}</option>
                  <option value="SECURITY">SECURITY</option>
                  <option value="ADMIN_ALERT">ADMIN_ALERT</option>
                  <option value="ANNOUNCEMENT">ANNOUNCEMENT</option>
                  <option value="TASK">TASK</option>
                  <option value="EVENT">EVENT</option>
                  <option value="COMPETITION">COMPETITION</option>
                  <option value="RECRUITMENT">RECRUITMENT</option>
                  <option value="POINTS">POINTS</option>
                  <option value="SYSTEM">SYSTEM</option>
                </select>
              </div>
            </div>

            <div className="flex flex-wrap items-end justify-between gap-3">
              <div className="grid grid-cols-2 gap-2.5 sm:flex sm:items-center">
                <div className="flex items-center gap-1.5">
                  <span className="text-text-muted text-xs font-medium">
                    {isAr ? "من" : "From"}
                  </span>
                  <Input
                    type="date"
                    value={from}
                    onChange={(e) => setFrom(e.target.value)}
                    className="h-9 w-40 text-xs"
                  />
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="text-text-muted text-xs font-medium">{isAr ? "إلى" : "To"}</span>
                  <Input
                    type="date"
                    value={to}
                    onChange={(e) => setTo(e.target.value)}
                    className="h-9 w-40 text-xs"
                  />
                </div>
              </div>

              <div className="flex items-center gap-2">
                <Button type="button" variant="ghost" size="sm" onClick={resetFilters}>
                  <RotateCcw className="me-1.5 h-3.5 w-3.5" aria-hidden="true" />
                  {isAr ? "إعادة تعيين" : "Reset"}
                </Button>
                <Button type="submit" size="sm">
                  {isAr ? "تطبيق الفلاتر" : "Apply Filters"}
                </Button>
              </div>
            </div>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="border-border-subtle flex flex-row items-center justify-between gap-3 border-b pb-3">
          <CardTitle className="text-base">
            {isAr ? `سجل رسائل تيليجرام (${total})` : `Telegram Deliveries (${total})`}
          </CardTitle>
          <span className="text-text-muted text-xs">
            {isAr ? `صفحة ${page} من ${totalPages}` : `Page ${page} of ${totalPages}`}
          </span>
        </CardHeader>
        <CardContent className="p-0">
          {items.length === 0 ? (
            <p className="text-text-muted p-8 text-center text-sm">
              {isAr
                ? "لا توجد رسائل تيليجرام مطابقة للفلاتر الحالية."
                : "No Telegram delivery records match the current filters."}
            </p>
          ) : (
            <div className="max-h-[560px] overflow-y-auto">
              <Table>
                <TableHeader className="bg-surface-muted sticky top-0 z-10">
                  <TableRow>
                    <TableHead>{isAr ? "الحالة" : "Status"}</TableHead>
                    <TableHead>{isAr ? "التصنيف / القالب" : "Type / Template"}</TableHead>
                    <TableHead>{isAr ? "المستلم" : "Recipient"}</TableHead>
                    <TableHead>{isAr ? "معاينة الرسالة" : "Message Preview"}</TableHead>
                    <TableHead>{isAr ? "التاريخ" : "Date & Time"}</TableHead>
                    <TableHead className="text-end">{isAr ? "إجراء" : "Action"}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {items.map((row) => (
                    <TableRow key={row.id}>
                      <TableCell>
                        <div className="flex flex-col gap-1">
                          <Badge variant={statusBadgeVariant(row.status)}>{row.status}</Badge>
                          <span className="text-text-muted text-[11px]">
                            {row.attemptCount}/{row.maxAttempts} {isAr ? "محاولة" : "attempts"}
                          </span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-col gap-1">
                          <Badge variant="neutral">{row.category}</Badge>
                          {row.templateKey ? (
                            <code className="text-text-secondary text-[11px]">
                              {row.templateKey}
                            </code>
                          ) : null}
                        </div>
                      </TableCell>
                      <TableCell>
                        {row.recipientName ? (
                          <div className="text-xs">
                            <p className="text-text-primary font-medium">{row.recipientName}</p>
                            <p className="text-text-muted">
                              @{row.recipientUsername}
                              {row.telegramUsername ? ` · @${row.telegramUsername}` : ""}
                            </p>
                          </div>
                        ) : (
                          <span className="text-text-muted text-xs">
                            {isAr ? "وجهة عامة / قناة" : "Group / Channel"}
                          </span>
                        )}
                      </TableCell>
                      <TableCell className="max-w-xs">
                        <p className="text-text-secondary line-clamp-2 text-xs">
                          {row.titleSnapshot ? `${row.titleSnapshot} — ` : ""}
                          {row.contentPreview}
                        </p>
                        {row.safeErrorMessage ? (
                          <p className="text-danger-text mt-0.5 text-[11px]">
                            {row.safeErrorMessage}
                          </p>
                        ) : null}
                      </TableCell>
                      <TableCell className="text-text-muted text-xs whitespace-nowrap">
                        {new Date(row.createdAt).toLocaleString(
                          locale === "ar" ? "ar-EG" : "en-US",
                        )}
                      </TableCell>
                      <TableCell className="text-end">
                        <div className="flex items-center justify-end gap-1.5">
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => setSelected(row)}
                          >
                            <Eye className="me-1 h-3.5 w-3.5" aria-hidden="true" />
                            {isAr ? "تفاصيل" : "Inspect"}
                          </Button>
                          {canRetry && row.status === "FAILED" ? (
                            <form action={retryAction}>
                              <input type="hidden" name="locale" value={locale} />
                              <input type="hidden" name="deliveryId" value={row.id} />
                              <Button
                                type="submit"
                                variant="secondary"
                                size="sm"
                                disabled={retryPending}
                              >
                                <RefreshCw className="me-1 h-3.5 w-3.5" aria-hidden="true" />
                                {isAr ? "إعادة" : "Retry"}
                              </Button>
                            </form>
                          ) : null}
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}

          {totalPages > 1 ? (
            <div className="border-border-subtle flex items-center justify-between border-t px-4 py-3">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={page <= 1}
                onClick={() => applyFilters(page - 1)}
              >
                {isAr ? "السابق" : "Previous"}
              </Button>
              <span className="text-text-muted text-xs">
                {page} / {totalPages}
              </span>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={page >= totalPages}
                onClick={() => applyFilters(page + 1)}
              >
                {isAr ? "التالي" : "Next"}
              </Button>
            </div>
          ) : null}
        </CardContent>
      </Card>

      <Dialog open={selected !== null} onOpenChange={(open) => !open && setSelected(null)}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>
              {isAr ? "تفاصيل رسالة تيليجرام" : "Telegram Delivery Details"}
            </DialogTitle>
            <DialogDescription>
              {selected?.templateKey ?? selected?.category ?? ""}
            </DialogDescription>
          </DialogHeader>
          {selected ? (
            <div className="space-y-4 text-sm">
              <div className="border-border-subtle bg-surface-muted/40 grid gap-3 rounded-lg border p-3 sm:grid-cols-2">
                <div>
                  <span className="text-text-muted text-xs">{isAr ? "الحالة" : "Status"}</span>
                  <div className="mt-1">
                    <Badge variant={statusBadgeVariant(selected.status)}>{selected.status}</Badge>
                  </div>
                </div>
                <div>
                  <span className="text-text-muted text-xs">
                    {isAr ? "مفتاح الحدث" : "Event Key"}
                  </span>
                  <p className="text-text-primary mt-1 font-mono text-xs">
                    {selected.eventKey ?? "—"}
                  </p>
                </div>
                <div>
                  <span className="text-text-muted text-xs">{isAr ? "المستلم" : "Recipient"}</span>
                  <p className="text-text-primary mt-1 text-xs font-medium">
                    {selected.recipientName
                      ? `${selected.recipientName} (@${selected.recipientUsername})`
                      : isAr
                        ? "وجهة عامة"
                        : "Destination Chat"}
                  </p>
                </div>
                <div>
                  <span className="text-text-muted text-xs">{isAr ? "المحاولات" : "Attempts"}</span>
                  <p className="text-text-primary mt-1 text-xs">
                    {selected.attemptCount} / {selected.maxAttempts}
                  </p>
                </div>
              </div>

              {selected.safeErrorMessage ? (
                <Alert variant="danger" title={selected.errorCategory}>
                  {selected.safeErrorMessage}
                </Alert>
              ) : null}

              <div>
                <p className="text-text-muted mb-1.5 text-xs font-semibold tracking-wide uppercase">
                  {isAr ? "نص الرسالة المُرسلة" : "Rendered Message Payload"}
                </p>
                <pre
                  dir="auto"
                  className="border-border-subtle bg-surface-muted text-text-primary max-h-72 overflow-y-auto rounded-lg border p-3 font-sans text-xs leading-relaxed whitespace-pre-wrap"
                >
                  {selected.contentSnapshot}
                </pre>
              </div>
            </div>
          ) : null}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setSelected(null)}>
              {isAr ? "إغلاق" : "Close"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
