"use client";

import {
  Bell,
  Building2,
  CheckCircle2,
  Eye,
  Globe,
  Link2,
  Search,
  Send,
  UserCheck,
  Users,
} from "lucide-react";
import Link from "next/link";
import { useActionState, useMemo, useState } from "react";
import {
  Alert,
  Avatar,
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  Input,
  Label,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  Textarea,
} from "@/components/ui";
import { type Locale } from "@/i18n";
import {
  sendNotificationBroadcastAction,
  TELEGRAM_MAX_MESSAGE_LENGTH,
  type BroadcastActionState,
} from "@/modules/notifications";
import {
  type AudiencePickerCommittee,
  type AudiencePickerUser,
  type AudiencePreviewSummary,
} from "@/modules/notifications-server";

const INITIAL_STATE: BroadcastActionState = { status: "idle" };

type AudienceTypeValue =
  "ALL_ACTIVE_USERS" | "ENTIRE_COMMITTEE" | "SELECTED_USERS" | "SELECTED_COMMITTEE_MEMBERS";

export function NotificationComposerClient({
  locale,
  committees,
  activeUsers,
  canTargetGlobal,
  restrictedCommitteeId,
  canSend,
}: {
  locale: Locale;
  committees: AudiencePickerCommittee[];
  activeUsers: AudiencePickerUser[];
  canTargetGlobal: boolean;
  restrictedCommitteeId: string | null;
  canSend: boolean;
}) {
  const isAr = locale === "ar";
  const [audienceType, setAudienceType] = useState<AudienceTypeValue>(
    canTargetGlobal ? "ALL_ACTIVE_USERS" : "ENTIRE_COMMITTEE",
  );
  const [committeeId, setCommitteeId] = useState<string>(
    restrictedCommitteeId ?? committees[0]?.id ?? "",
  );
  const [selectedUserIds, setSelectedUserIds] = useState<string[]>([]);
  const [userSearch, setUserSearch] = useState("");

  const [titleEn, setTitleEn] = useState("");
  const [titleAr, setTitleAr] = useState("");
  const [bodyEn, setBodyEn] = useState("");
  const [bodyAr, setBodyAr] = useState("");
  const [actionLabelEn, setActionLabelEn] = useState("");
  const [actionLabelAr, setActionLabelAr] = useState("");
  const [actionUrl, setActionUrl] = useState("");

  const [inAppEnabled, setInAppEnabled] = useState(true);
  const [telegramEnabled, setTelegramEnabled] = useState(true);

  const [previewOpen, setPreviewOpen] = useState(false);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [previewError, setPreviewError] = useState<string | null>(null);
  const [previewData, setPreviewData] = useState<AudiencePreviewSummary | null>(null);
  const [idempotencyKey, setIdempotencyKey] = useState<string>(() =>
    typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : `${Date.now()}`,
  );

  const [sendState, sendAction, sendPending] = useActionState(
    sendNotificationBroadcastAction,
    INITIAL_STATE,
  );

  const selectableUsers = useMemo(() => {
    const base =
      audienceType === "SELECTED_COMMITTEE_MEMBERS" && committeeId
        ? activeUsers.filter((u) => u.committeeId === committeeId)
        : activeUsers;
    const q = userSearch.trim().toLowerCase();
    if (!q) return base;
    return base.filter(
      (u) =>
        u.displayName.toLowerCase().includes(q) ||
        u.username.toLowerCase().includes(q) ||
        (u.email ?? "").toLowerCase().includes(q) ||
        (u.memberCode ?? "").toLowerCase().includes(q),
    );
  }, [activeUsers, audienceType, committeeId, userSearch]);

  function toggleUserSelection(id: string) {
    setSelectedUserIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  }

  async function handleOpenPreview() {
    setPreviewError(null);
    setPreviewLoading(true);
    setPreviewData(null);
    setIdempotencyKey(
      typeof crypto !== "undefined" && "randomUUID" in crypto
        ? crypto.randomUUID()
        : `${Date.now()}-${Math.random()}`,
    );
    try {
      const res = await fetch("/api/admin/notification-messages/preview", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          audienceType,
          committeeId:
            audienceType === "ENTIRE_COMMITTEE" || audienceType === "SELECTED_COMMITTEE_MEMBERS"
              ? committeeId
              : null,
          selectedUserIds:
            audienceType === "SELECTED_USERS" || audienceType === "SELECTED_COMMITTEE_MEMBERS"
              ? selectedUserIds
              : [],
        }),
      });
      const json = (await res.json()) as AudiencePreviewSummary & { error?: string };
      if (!res.ok) {
        setPreviewError(json.error ?? "Failed to resolve audience preview.");
        return;
      }
      setPreviewData(json);
      setPreviewOpen(true);
    } catch {
      setPreviewError("Could not reach audience preview endpoint.");
    } finally {
      setPreviewLoading(false);
    }
  }

  const enCharLen = titleEn.length + bodyEn.length + 10;
  const arCharLen = titleAr.length + bodyAr.length + 10;
  const canOpenPreview =
    (titleEn.trim().length > 0 || titleAr.trim().length > 0) &&
    (bodyEn.trim().length > 0 || bodyAr.trim().length > 0) &&
    (inAppEnabled || telegramEnabled);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <Send className="text-brand-accent h-4 w-4" aria-hidden="true" />
          {isAr ? "إنشاء رسالة إشعار وبث مستهدف" : "Create Notification Message & Broadcast"}
        </CardTitle>
        <CardDescription>
          {isAr
            ? "اختر الجمهور المستهدف، اكتب الرسالة بالعربية والإنجليزية، حدد قنوات الإرسال، ثم عاين وأكد قبل الإرسال."
            : "Select your target audience, compose bilingual content, choose delivery channels, and preview recipients before confirming."}
        </CardDescription>
      </CardHeader>

      <CardContent className="flex flex-col gap-6">
        {previewError ? <Alert variant="danger">{previewError}</Alert> : null}

        {sendState.status === "error" && sendState.message ? (
          <Alert variant="danger">{sendState.message}</Alert>
        ) : null}

        {sendState.status === "success" && sendState.message ? (
          <Alert variant="success">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="font-medium">{sendState.message}</p>
                {sendState.summary ? (
                  <p className="mt-0.5 text-xs">
                    In-App: {sendState.summary.inAppCreatedCount} · Telegram Queued:{" "}
                    {sendState.summary.telegramQueuedCount} · Telegram Skipped:{" "}
                    {sendState.summary.telegramSkippedCount}
                  </p>
                ) : null}
              </div>
              {sendState.broadcastId ? (
                <Button asChild size="sm" variant="outline">
                  <Link
                    href={`/${locale}/admin/telegram/notification-messages/${sendState.broadcastId}`}
                  >
                    {isAr ? "عرض تقرير التسليم" : "View Delivery Report"}
                  </Link>
                </Button>
              ) : null}
            </div>
          </Alert>
        ) : null}

        {/* STEP 1: AUDIENCE SELECTION */}
        <div className="flex flex-col gap-3">
          <h3 className="text-text-primary text-sm font-semibold">
            {isAr ? "1. اختيار الجمهور المستهدف" : "1. Select Audience"}
          </h3>

          <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
            {(
              [
                {
                  key: "ALL_ACTIVE_USERS",
                  labelEn: "All Active Users",
                  labelAr: "جميع المستخدمين النشطين",
                  icon: Globe,
                  disabled: !canTargetGlobal,
                },
                {
                  key: "ENTIRE_COMMITTEE",
                  labelEn: "Entire Committee",
                  labelAr: "لجنة كاملة",
                  icon: Building2,
                  disabled: false,
                },
                {
                  key: "SELECTED_USERS",
                  labelEn: "Selected Users",
                  labelAr: "مستخدمون محددون",
                  icon: Users,
                  disabled: !canTargetGlobal,
                },
                {
                  key: "SELECTED_COMMITTEE_MEMBERS",
                  labelEn: "Selected Committee Members",
                  labelAr: "أعضاء محددون في لجنة",
                  icon: UserCheck,
                  disabled: false,
                },
              ] as const
            ).map((opt) => {
              const Icon = opt.icon;
              const active = audienceType === opt.key;
              return (
                <button
                  key={opt.key}
                  type="button"
                  disabled={opt.disabled}
                  onClick={() => {
                    setAudienceType(opt.key);
                    setSelectedUserIds([]);
                  }}
                  className={`flex items-center gap-2 rounded-lg border px-3 py-2.5 text-start text-xs font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-45 ${
                    active
                      ? "border-brand-accent bg-surface-accent text-text-primary"
                      : "border-border bg-surface text-text-secondary hover:bg-surface-secondary"
                  }`}
                >
                  <Icon className="text-brand-accent h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{isAr ? opt.labelAr : opt.labelEn}</span>
                </button>
              );
            })}
          </div>

          {audienceType === "ENTIRE_COMMITTEE" || audienceType === "SELECTED_COMMITTEE_MEMBERS" ? (
            <div className="max-w-md">
              <Label htmlFor="nm-committee">{isAr ? "اختر اللجنة *" : "Select Committee *"}</Label>
              <select
                id="nm-committee"
                value={committeeId}
                onChange={(e) => {
                  setCommitteeId(e.target.value);
                  setSelectedUserIds([]);
                }}
                className="border-border bg-surface text-text-primary mt-1 flex h-10 w-full rounded-md border px-3 text-sm"
              >
                {committees.map((c) => (
                  <option key={c.id} value={c.id}>
                    {isAr ? c.nameAr : c.nameEn} ({c.activeMemberCount}{" "}
                    {isAr ? "عضو نشط" : "active"})
                  </option>
                ))}
              </select>
            </div>
          ) : null}

          {audienceType === "SELECTED_USERS" || audienceType === "SELECTED_COMMITTEE_MEMBERS" ? (
            <div className="border-border rounded-lg border p-3">
              <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
                <div className="relative min-w-[220px] flex-1">
                  <Search
                    className="text-muted-foreground pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2"
                    aria-hidden="true"
                  />
                  <Input
                    type="search"
                    value={userSearch}
                    onChange={(e) => setUserSearch(e.target.value)}
                    placeholder={
                      isAr
                        ? "بحث بالاسم، اسم المستخدم، البريد، أو كود العضو..."
                        : "Search by name, username, email, or member code..."
                    }
                    className="ps-9"
                  />
                </div>
                <Badge variant="info">
                  {selectedUserIds.length} {isAr ? "محدد" : "selected"}
                </Badge>
              </div>

              <div className="divide-border-subtle border-border-subtle max-h-56 divide-y overflow-y-auto rounded-md border">
                {selectableUsers.length === 0 ? (
                  <p className="text-muted-foreground p-4 text-center text-xs">
                    {isAr ? "لا يوجد مستخدمون نشطون مطابقون." : "No matching active users found."}
                  </p>
                ) : (
                  selectableUsers.map((u) => {
                    const checked = selectedUserIds.includes(u.id);
                    return (
                      <label
                        key={u.id}
                        className="hover:bg-surface-secondary flex cursor-pointer items-center justify-between gap-3 px-3 py-2 text-xs"
                      >
                        <div className="flex min-w-0 items-center gap-2.5">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleUserSelection(u.id)}
                            className="border-border h-4 w-4 shrink-0 rounded"
                          />
                          <Avatar
                            {...(u.avatarFileId ? { src: `/api/files/${u.avatarFileId}` } : {})}
                            alt={u.displayName}
                            fallback={u.displayName.slice(0, 2).toUpperCase()}
                            size="sm"
                          />
                          <div className="min-w-0">
                            <p className="text-text-primary truncate font-medium">
                              {u.displayName}{" "}
                              <span className="text-muted-foreground font-mono">@{u.username}</span>
                            </p>
                            <p className="text-muted-foreground truncate text-[11px]">
                              {u.email ?? "—"}
                              {u.committeeNameEn
                                ? ` · ${isAr ? u.committeeNameAr : u.committeeNameEn}`
                                : ""}
                            </p>
                          </div>
                        </div>
                        <div className="flex shrink-0 items-center gap-1">
                          <Badge variant={u.systemRole === "SUPER_ADMIN" ? "accent" : "neutral"}>
                            {u.systemRole === "SUPER_ADMIN"
                              ? "SUPER_ADMIN"
                              : (u.functionalRole ?? "STUDENT")}
                          </Badge>
                          {u.telegramLinked ? (
                            <Badge variant="success">TG</Badge>
                          ) : (
                            <Badge variant="neutral">No TG</Badge>
                          )}
                        </div>
                      </label>
                    );
                  })
                )}
              </div>
            </div>
          ) : null}
        </div>

        {/* STEP 2: MESSAGE COMPOSER (EN / AR TABS) */}
        <div className="border-border-subtle flex flex-col gap-3 border-t pt-4">
          <h3 className="text-text-primary text-sm font-semibold">
            {isAr ? "2. كتابة الرسالة (عربي / إنجليزي)" : "2. Compose Message (EN / AR)"}
          </h3>

          <Tabs defaultValue={isAr ? "ar" : "en"}>
            <TabsList>
              <TabsTrigger value="en">
                English ({enCharLen}/{TELEGRAM_MAX_MESSAGE_LENGTH})
              </TabsTrigger>
              <TabsTrigger value="ar">
                العربية ({arCharLen}/{TELEGRAM_MAX_MESSAGE_LENGTH})
              </TabsTrigger>
            </TabsList>

            <TabsContent value="en" className="mt-3 grid gap-3">
              <div>
                <Label htmlFor="nm-titleEn">English Title *</Label>
                <Input
                  id="nm-titleEn"
                  value={titleEn}
                  onChange={(e) => setTitleEn(e.target.value)}
                  maxLength={160}
                  placeholder="e.g. Robotics Competition Registration Opens Tonight"
                  className="mt-1"
                />
              </div>
              <div>
                <Label htmlFor="nm-bodyEn">English Message Body *</Label>
                <Textarea
                  id="nm-bodyEn"
                  value={bodyEn}
                  onChange={(e) => setBodyEn(e.target.value)}
                  rows={4}
                  placeholder="Write plain text message paragraphs..."
                  className="mt-1"
                />
              </div>
            </TabsContent>

            <TabsContent value="ar" className="mt-3 grid gap-3">
              <div>
                <Label htmlFor="nm-titleAr">العنوان بالعربية *</Label>
                <Input
                  id="nm-titleAr"
                  dir="rtl"
                  value={titleAr}
                  onChange={(e) => setTitleAr(e.target.value)}
                  maxLength={160}
                  placeholder="مثال: فتح التسجيل في مسابقة الروبوتات الليلة"
                  className="mt-1"
                />
              </div>
              <div>
                <Label htmlFor="nm-bodyAr">نص الرسالة بالعربية *</Label>
                <Textarea
                  id="nm-bodyAr"
                  dir="rtl"
                  value={bodyAr}
                  onChange={(e) => setBodyAr(e.target.value)}
                  rows={4}
                  placeholder="اكتب فقرات الرسالة هنا..."
                  className="mt-1"
                />
              </div>
            </TabsContent>
          </Tabs>

          {/* Optional Action Button */}
          <div className="bg-surface-secondary rounded-lg p-3.5">
            <p className="text-text-primary mb-2 flex items-center gap-1.5 text-xs font-semibold">
              <Link2 className="text-brand-accent h-3.5 w-3.5" aria-hidden="true" />
              {isAr ? "زر إجراء اختياري (CTA)" : "Optional Action Button (CTA)"}
            </p>
            <div className="grid gap-3 sm:grid-cols-3">
              <div>
                <Label htmlFor="nm-ctaEn" className="text-xs">
                  Button Label (EN)
                </Label>
                <Input
                  id="nm-ctaEn"
                  value={actionLabelEn}
                  onChange={(e) => setActionLabelEn(e.target.value)}
                  maxLength={64}
                  placeholder="View Competition"
                  className="mt-1"
                />
              </div>
              <div>
                <Label htmlFor="nm-ctaAr" className="text-xs">
                  نص الزر (AR)
                </Label>
                <Input
                  id="nm-ctaAr"
                  dir="rtl"
                  value={actionLabelAr}
                  onChange={(e) => setActionLabelAr(e.target.value)}
                  maxLength={64}
                  placeholder="عرض المسابقة"
                  className="mt-1"
                />
              </div>
              <div>
                <Label htmlFor="nm-ctaUrl" className="text-xs">
                  Destination URL (/... or https://...)
                </Label>
                <Input
                  id="nm-ctaUrl"
                  value={actionUrl}
                  onChange={(e) => setActionUrl(e.target.value)}
                  placeholder="/en/workspace/competitions"
                  className="mt-1 font-mono text-xs"
                />
              </div>
            </div>
          </div>
        </div>

        {/* STEP 3: DELIVERY CHANNELS */}
        <div className="border-border-subtle flex flex-col gap-3 border-t pt-4">
          <h3 className="text-text-primary text-sm font-semibold">
            {isAr ? "3. قنوات التوصيل" : "3. Delivery Channels"}
          </h3>

          <div className="grid gap-3 sm:grid-cols-2">
            <label className="border-border bg-surface flex cursor-pointer items-start justify-between gap-3 rounded-lg border p-3.5">
              <div>
                <p className="text-text-primary flex items-center gap-1.5 text-sm font-medium">
                  <Bell className="text-brand-accent h-4 w-4" aria-hidden="true" />
                  {isAr ? "إشعار داخل منصة ROBO" : "ROBO In-App Notification"}
                </p>
                <p className="text-muted-foreground mt-0.5 text-xs">
                  {isAr
                    ? "يُنشئ إشعاراً مستقلاً لكل مستلم في جرس الإشعارات وسجل الإشعارات."
                    : "Creates an individual persistent notification with unread state for every eligible recipient."}
                </p>
              </div>
              <input
                type="checkbox"
                checked={inAppEnabled}
                onChange={(e) => setInAppEnabled(e.target.checked)}
                className="mt-1 h-4 w-4"
              />
            </label>

            <label className="border-border bg-surface flex cursor-pointer items-start justify-between gap-3 rounded-lg border p-3.5">
              <div>
                <p className="text-text-primary flex items-center gap-1.5 text-sm font-medium">
                  <Send className="text-brand-accent h-4 w-4" aria-hidden="true" />
                  {isAr ? "رسالة مباشرة عبر تيليجرام" : "Telegram Direct Message"}
                </p>
                <p className="text-muted-foreground mt-0.5 text-xs">
                  {isAr
                    ? "يُرسل عبر بوت ROBO الرسمي للمستخدمين الذين ربطوا حسابهم فقط (عبر طابور التسليم)."
                    : "Queued via the existing ROBO Telegram outbox to eligible linked accounts only."}
                </p>
              </div>
              <input
                type="checkbox"
                checked={telegramEnabled}
                onChange={(e) => setTelegramEnabled(e.target.checked)}
                className="mt-1 h-4 w-4"
              />
            </label>
          </div>
        </div>

        {/* STEP 4 TRIGGER: PREVIEW & CONFIRM */}
        <div className="border-border-subtle flex justify-end border-t pt-4">
          <Button
            type="button"
            disabled={!canSend || !canOpenPreview || previewLoading}
            onClick={handleOpenPreview}
          >
            <Eye className="me-1.5 h-4 w-4" aria-hidden="true" />
            {previewLoading
              ? isAr
                ? "جارٍ حساب المستلمين..."
                : "Resolving Audience..."
              : isAr
                ? "معاينة وتأكيد الإرسال"
                : "Preview & Confirm Broadcast"}
          </Button>
        </div>
      </CardContent>

      {/* PREVIEW & CONFIRMATION DIALOG */}
      <Dialog open={previewOpen} onOpenChange={setPreviewOpen}>
        <DialogContent size="lg" className="max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {isAr ? "معاينة وتأكيد إرسال البث" : "Preview & Confirm Notification Broadcast"}
            </DialogTitle>
            <DialogDescription>
              {previewData
                ? isAr
                  ? `أنت على وشك إرسال هذا الإشعار إلى ${previewData.eligibleActiveCount} مستخدم. ${previewData.telegramLinkedEligibleCount} لديهم حساب تيليجرام مرتبط ومؤهل، و${previewData.telegramNotLinkedCount + previewData.telegramDisabledCount} سيتلقون إشعاراً داخل المنصة فقط.`
                  : `You're about to send this notification to ${previewData.eligibleActiveCount} user(s). ${previewData.telegramLinkedEligibleCount} have an eligible linked Telegram account. ${previewData.telegramNotLinkedCount + previewData.telegramDisabledCount} will receive only the In-App notification.`
                : ""}
            </DialogDescription>
          </DialogHeader>

          {previewData ? (
            <div className="flex flex-col gap-4">
              {/* Audience Metrics */}
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                <div className="bg-surface-secondary rounded-lg p-3 text-center">
                  <p className="text-text-primary text-lg font-bold">
                    {previewData.eligibleActiveCount}
                  </p>
                  <p className="text-muted-foreground text-[11px]">
                    {isAr ? "مستلم مؤهل" : "Eligible Active"}
                  </p>
                </div>
                <div className="bg-surface-secondary rounded-lg p-3 text-center">
                  <p className="text-muted-foreground text-lg font-bold">
                    {previewData.excludedCount}
                  </p>
                  <p className="text-muted-foreground text-[11px]">
                    {isAr ? "مستبعد" : "Excluded"}
                  </p>
                </div>
                <div className="bg-surface-secondary rounded-lg p-3 text-center">
                  <p className="text-success text-lg font-bold">
                    {telegramEnabled ? previewData.telegramLinkedEligibleCount : 0}
                  </p>
                  <p className="text-muted-foreground text-[11px]">
                    {isAr ? "تيليجرام مؤهل" : "Telegram Eligible"}
                  </p>
                </div>
                <div className="bg-surface-secondary rounded-lg p-3 text-center">
                  <p className="text-warning text-lg font-bold">
                    {previewData.telegramNotLinkedCount + previewData.telegramDisabledCount}
                  </p>
                  <p className="text-muted-foreground text-[11px]">
                    {isAr ? "سيتم تخطي تيليجرام" : "Telegram Skipped"}
                  </p>
                </div>
              </div>

              {/* Message Previews */}
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="border-border rounded-lg border p-3">
                  <p className="text-brand-accent mb-1 text-[11px] font-semibold uppercase">
                    In-App Preview (EN)
                  </p>
                  <p className="text-text-primary text-sm font-semibold">{titleEn || titleAr}</p>
                  <p className="text-text-secondary mt-1 text-xs whitespace-pre-wrap">
                    {bodyEn || bodyAr}
                  </p>
                  {actionUrl ? (
                    <span className="bg-brand-primary mt-2 inline-block rounded px-2.5 py-1 text-[11px] font-medium text-white">
                      {actionLabelEn || actionLabelAr || "Open Link"}
                    </span>
                  ) : null}
                </div>

                <div className="border-border rounded-lg border p-3" dir="rtl">
                  <p className="text-brand-accent mb-1 text-[11px] font-semibold">
                    معاينة تيليجرام / داخل المنصة (AR)
                  </p>
                  <p className="text-text-primary text-sm font-semibold">{titleAr || titleEn}</p>
                  <p className="text-text-secondary mt-1 text-xs whitespace-pre-wrap">
                    {bodyAr || bodyEn}
                  </p>
                  {actionUrl ? (
                    <span className="bg-brand-primary mt-2 inline-block rounded px-2.5 py-1 text-[11px] font-medium text-white">
                      {actionLabelAr || actionLabelEn || "فتح الرابط"}
                    </span>
                  ) : null}
                </div>
              </div>

              {/* Delivery Channels Summary */}
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <Badge variant={inAppEnabled ? "success" : "neutral"}>
                  In-App: {inAppEnabled ? "Enabled" : "Disabled"}
                </Badge>
                <Badge variant={telegramEnabled ? "info" : "neutral"}>
                  Telegram: {telegramEnabled ? "Enabled" : "Disabled"}
                </Badge>
                {previewData.committee ? (
                  <Badge variant="accent">{previewData.committee.nameEn}</Badge>
                ) : null}
              </div>

              {/* Recipient Inspection List */}
              {previewData.recipientsPreview.length > 0 ? (
                <div className="border-border-subtle max-h-40 overflow-y-auto rounded-md border">
                  <table className="w-full text-xs">
                    <thead className="bg-surface-secondary sticky top-0">
                      <tr className="text-text-secondary text-start">
                        <th className="px-3 py-1.5 text-start">{isAr ? "المستلم" : "Recipient"}</th>
                        <th className="px-3 py-1.5 text-start">{isAr ? "اللجنة" : "Committee"}</th>
                        <th className="px-3 py-1.5 text-end">Telegram</th>
                      </tr>
                    </thead>
                    <tbody className="divide-border-subtle divide-y">
                      {previewData.recipientsPreview.map((r) => (
                        <tr key={r.userId}>
                          <td className="px-3 py-1.5">
                            {r.displayName}{" "}
                            <span className="text-muted-foreground font-mono">@{r.username}</span>
                          </td>
                          <td className="text-muted-foreground px-3 py-1.5">
                            {r.committeeNameEn ?? "—"}
                          </td>
                          <td className="px-3 py-1.5 text-end">
                            <Badge
                              variant={r.telegramEligibility === "ELIGIBLE" ? "success" : "neutral"}
                            >
                              {r.telegramEligibility}
                            </Badge>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : null}
            </div>
          ) : null}

          <DialogFooter className="mt-2">
            <Button type="button" variant="outline" onClick={() => setPreviewOpen(false)}>
              {isAr ? "تعديل" : "Back to Edit"}
            </Button>

            <form
              action={(fd) => {
                setPreviewOpen(false);
                sendAction(fd);
              }}
            >
              <input type="hidden" name="locale" value={locale} />
              <input type="hidden" name="idempotencyKey" value={idempotencyKey} />
              <input type="hidden" name="audienceType" value={audienceType} />
              <input type="hidden" name="committeeId" value={committeeId} />
              <input type="hidden" name="selectedUserIds" value={selectedUserIds.join(",")} />
              <input type="hidden" name="titleEn" value={titleEn} />
              <input type="hidden" name="titleAr" value={titleAr} />
              <input type="hidden" name="bodyEn" value={bodyEn} />
              <input type="hidden" name="bodyAr" value={bodyAr} />
              <input type="hidden" name="actionLabelEn" value={actionLabelEn} />
              <input type="hidden" name="actionLabelAr" value={actionLabelAr} />
              <input type="hidden" name="actionUrl" value={actionUrl} />
              <input type="hidden" name="inAppEnabled" value={inAppEnabled ? "true" : "false"} />
              <input
                type="hidden"
                name="telegramEnabled"
                value={telegramEnabled ? "true" : "false"}
              />
              <Button
                type="submit"
                disabled={sendPending || !previewData || previewData.eligibleActiveCount === 0}
              >
                <CheckCircle2 className="me-1.5 h-4 w-4" aria-hidden="true" />
                {sendPending
                  ? isAr
                    ? "جارٍ الإرسال..."
                    : "Queueing..."
                  : isAr
                    ? "تأكيد وإرسال الآن"
                    : "Confirm & Send Broadcast"}
              </Button>
            </form>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  );
}
