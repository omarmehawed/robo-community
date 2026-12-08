"use client";

import { Eye, FileCode2, Pencil, RotateCcw, Search } from "lucide-react";
import { useActionState, useMemo, useState } from "react";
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
  Label,
  Textarea,
} from "@/components/ui";
import { type Locale } from "@/i18n";
import {
  updateTelegramMessageTemplateAction,
  type TelegramCenterActionState,
} from "@/modules/telegram";

export interface TelegramTemplateItem {
  id: string;
  templateKey: string;
  eventKey: string;
  category: string;
  language: "AR" | "EN";
  title: string;
  body: string;
  defaultTitle: string;
  defaultBody: string;
  supportedVariables: string[];
  triggerModule: string;
  isEnabled: boolean;
  isTriggerActive: boolean;
  updatedAt: string;
}

const INITIAL_STATE: TelegramCenterActionState = { status: "idle" };

const SAMPLE_VAR_VALUES: Record<string, string> = {
  userName: "Omar Mehawed",
  actorName: "ROBO Super Admin",
  committeeName: "Software & AI Committee",
  timestamp: "2026-12-08 03:30 UTC",
  ipAddress: "197.45.12.88",
  device: "Chrome on Linux",
  permissionName: "tasks.manage",
  scope: "COMMITTEE",
  previousRole: "COMMITTEE_MEMBER",
  newRole: "COMMITTEE_HEAD",
  previousStatus: "PENDING",
  newStatus: "ACTIVE",
  cycleName: "Fall 2026 Recruitment",
  milestoneCount: "20",
  totalApplications: "20",
  taskTitle: "Build Autonomous Line Follower PID",
  deadline: "2026-12-15 23:59",
  reviewNote: "Great PID tuning and clean wiring.",
  competitionName: "ROBO Sumo Championship",
  eventTitle: "ROS2 Hands-on Workshop",
  eventDate: "2026-12-12 16:00",
  pointsDelta: "+50",
  totalPoints: "420",
  rankName: "Senior Builder",
  actionUrl: "https://robo.example.com/workspace",
  broadcastTitle: "Important Robotics Lab Schedule",
  broadcastBody: "Lab access is extended until 8:00 PM this week.",
  errorSummary: "Webhook returned HTTP 502",
  attemptCount: "3",
};

function renderPreviewText(text: string, vars: string[]): string {
  return text.replace(/\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g, (_m, key: string) => {
    if (vars.includes(key)) {
      return SAMPLE_VAR_VALUES[key] ?? `[${key}]`;
    }
    return `{{${key}}}`;
  });
}

export function TemplatesManagerClient({
  locale,
  templates,
  canManage,
}: {
  locale: Locale;
  templates: TelegramTemplateItem[];
  canManage: boolean;
}) {
  const isAr = locale === "ar";
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [editing, setEditing] = useState<TelegramTemplateItem | null>(null);
  const [editLanguage, setEditLanguage] = useState<"AR" | "EN">("AR");
  const [editTitle, setEditTitle] = useState("");
  const [editBody, setEditBody] = useState("");
  const [editEnabled, setEditEnabled] = useState(true);
  const [showPreview, setShowPreview] = useState(false);

  const [state, saveAction, pending] = useActionState(
    updateTelegramMessageTemplateAction,
    INITIAL_STATE,
  );

  const categories = useMemo(
    () => Array.from(new Set(templates.map((t) => t.category))).sort(),
    [templates],
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return templates.filter((t) => {
      if (categoryFilter && t.category !== categoryFilter) return false;
      if (!q) return true;
      return (
        t.templateKey.toLowerCase().includes(q) ||
        t.eventKey.toLowerCase().includes(q) ||
        t.title.toLowerCase().includes(q) ||
        t.body.toLowerCase().includes(q)
      );
    });
  }, [templates, search, categoryFilter]);

  function openEditor(tpl: TelegramTemplateItem) {
    setEditing(tpl);
    setEditLanguage(tpl.language);
    setEditTitle(tpl.title);
    setEditBody(tpl.body);
    setEditEnabled(tpl.isEnabled);
    setShowPreview(false);
  }

  return (
    <div className="space-y-5">
      <Alert variant="info">
        {isAr
          ? "قاعدة اللغة الواحدة: كل قالب يمتلك لغة واحدة فقط (العربية افتراضياً أو الإنجليزية)، وعنواناً واحداً ونصاً واحداً. يتم إرسال الرسالة باللغة المضبوطة في القالب حصراً دون ترجمة تلقائية."
          : "Single-Language Rule: Every template stores ONE language (seeded in Arabic AR, switchable to EN), ONE title, and ONE body. Outgoing Telegram messages always use the template's configured language, never the UI locale."}
      </Alert>

      {state.status !== "idle" && state.message ? (
        <Alert variant={state.status === "success" ? "success" : "danger"}>{state.message}</Alert>
      ) : null}

      <Card>
        <CardContent className="flex flex-wrap items-center gap-3 p-4">
          <div className="relative min-w-[240px] flex-1">
            <Search
              className="text-text-muted pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2"
              aria-hidden="true"
            />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={
                isAr
                  ? "ابحث بمفتاح القالب أو الحدث أو النص..."
                  : "Search template key, event key, or message text..."
              }
              className="ps-9"
            />
          </div>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            aria-label={isAr ? "تصنيف القالب" : "Template category"}
            className="border-border-default bg-surface-card text-text-primary focus:border-brand-accent h-10 rounded-lg border px-3 text-sm focus:outline-none"
          >
            <option value="">
              {isAr ? `كل التصنيفات (${templates.length})` : `All Categories (${templates.length})`}
            </option>
            {categories.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="border-border-subtle border-b pb-3">
          <CardTitle className="flex items-center gap-2 text-base">
            <FileCode2 className="text-brand-primary h-4 w-4" aria-hidden="true" />
            {isAr
              ? `قوالب رسائل تيليجرام (${filtered.length} من ${templates.length})`
              : `Telegram Message Templates (${filtered.length} of ${templates.length})`}
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <div className="divide-border-subtle max-h-[600px] divide-y overflow-y-auto">
            {filtered.map((tpl) => (
              <div
                key={tpl.id}
                className="hover:bg-surface-muted/30 flex flex-col gap-3 p-4 transition-colors sm:flex-row sm:items-start sm:justify-between"
              >
                <div className="min-w-0 flex-1 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <code className="bg-surface-muted text-brand-primary rounded px-2 py-0.5 text-xs font-semibold">
                      {tpl.templateKey}
                    </code>
                    <Badge variant="info">{tpl.language}</Badge>
                    <Badge variant="neutral">{tpl.category}</Badge>
                    <Badge variant={tpl.isEnabled ? "success" : "danger"}>
                      {tpl.isEnabled ? (isAr ? "مفعّل" : "Enabled") : isAr ? "معطّل" : "Disabled"}
                    </Badge>
                    <Badge variant={tpl.isTriggerActive ? "success" : "warning"}>
                      {tpl.isTriggerActive
                        ? isAr
                          ? "مربوط بحدث"
                          : "Active Trigger"
                        : isAr
                          ? "جاهز للربط"
                          : "Reserved"}
                    </Badge>
                  </div>

                  <p
                    dir={tpl.language === "AR" ? "rtl" : "ltr"}
                    className="text-text-primary text-sm font-semibold"
                  >
                    {tpl.title}
                  </p>
                  <p
                    dir={tpl.language === "AR" ? "rtl" : "ltr"}
                    className="text-text-secondary line-clamp-2 text-xs whitespace-pre-line"
                  >
                    {tpl.body}
                  </p>

                  {tpl.supportedVariables.length > 0 ? (
                    <div className="flex flex-wrap items-center gap-1 pt-1">
                      <span className="text-text-muted text-[11px]">
                        {isAr ? "المتغيرات:" : "Variables:"}
                      </span>
                      {tpl.supportedVariables.map((v) => (
                        <code
                          key={v}
                          className="border-border-subtle bg-surface-card text-text-secondary rounded border px-1.5 py-0.5 text-[11px]"
                        >
                          {`{{${v}}}`}
                        </code>
                      ))}
                    </div>
                  ) : null}
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  <Button type="button" variant="outline" size="sm" onClick={() => openEditor(tpl)}>
                    {canManage ? (
                      <>
                        <Pencil className="me-1.5 h-3.5 w-3.5" aria-hidden="true" />
                        {isAr ? "تعديل" : "Edit"}
                      </>
                    ) : (
                      <>
                        <Eye className="me-1.5 h-3.5 w-3.5" aria-hidden="true" />
                        {isAr ? "معاينة" : "Inspect"}
                      </>
                    )}
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      <Dialog open={editing !== null} onOpenChange={(open) => !open && setEditing(null)}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <span>{isAr ? "تعديل قالب رسالة تيليجرام" : "Edit Telegram Message Template"}</span>
            </DialogTitle>
            <DialogDescription>
              {editing ? `${editing.templateKey} · ${editing.eventKey}` : ""}
            </DialogDescription>
          </DialogHeader>

          {editing ? (
            <div className="space-y-4">
              <div className="border-border-subtle bg-surface-muted/40 flex flex-wrap items-center justify-between gap-2 rounded-lg border p-3">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-text-muted text-xs font-medium">
                    {isAr ? "المتغيرات المسموحة:" : "Allowed Variables:"}
                  </span>
                  {editing.supportedVariables.length === 0 ? (
                    <span className="text-text-muted text-xs">{isAr ? "لا يوجد" : "None"}</span>
                  ) : (
                    editing.supportedVariables.map((v) => (
                      <code
                        key={v}
                        className="border-border-subtle bg-surface-card text-brand-primary rounded border px-1.5 py-0.5 text-[11px]"
                      >
                        {`{{${v}}}`}
                      </code>
                    ))
                  )}
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setShowPreview((p) => !p)}
                >
                  <Eye className="me-1 h-3.5 w-3.5" aria-hidden="true" />
                  {showPreview
                    ? isAr
                      ? "إخفاء المعاينة"
                      : "Hide Preview"
                    : isAr
                      ? "معاينة الرسالة"
                      : "Preview"}
                </Button>
              </div>

              {showPreview ? (
                <div
                  dir={editLanguage === "AR" ? "rtl" : "ltr"}
                  className="border-brand-accent/40 bg-brand-accent-soft/30 rounded-xl border p-4 text-sm"
                >
                  <p className="text-brand-primary font-bold">
                    {renderPreviewText(editTitle, editing.supportedVariables)}
                  </p>
                  <p className="text-text-primary mt-2 text-xs leading-relaxed whitespace-pre-line">
                    {renderPreviewText(editBody, editing.supportedVariables)}
                  </p>
                </div>
              ) : null}

              <form
                action={async (fd) => {
                  await saveAction(fd);
                  setEditing(null);
                }}
                className="space-y-4"
              >
                <input type="hidden" name="locale" value={locale} />
                <input type="hidden" name="templateId" value={editing.id} />
                <input type="hidden" name="isEnabled" value={editEnabled ? "true" : "false"} />

                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="tpl-lang">
                      {isAr ? "لغة القالب (لغة واحدة)" : "Template Language (Single Language)"}
                    </Label>
                    <select
                      id="tpl-lang"
                      name="language"
                      value={editLanguage}
                      disabled={!canManage}
                      onChange={(e) => setEditLanguage(e.target.value === "EN" ? "EN" : "AR")}
                      className="border-border-default bg-surface-card text-text-primary focus:border-brand-accent h-10 w-full rounded-lg border px-3 text-sm focus:outline-none"
                    >
                      <option value="AR">AR — العربية (Default)</option>
                      <option value="EN">EN — English</option>
                    </select>
                  </div>

                  <div className="flex items-end pb-2">
                    <label className="text-text-primary flex cursor-pointer items-center gap-2 text-sm">
                      <input
                        type="checkbox"
                        checked={editEnabled}
                        disabled={!canManage}
                        onChange={(e) => setEditEnabled(e.target.checked)}
                        className="border-border-default accent-brand-primary h-4 w-4 rounded"
                      />
                      <span>{isAr ? "تفعيل هذا القالب" : "Enable this template"}</span>
                    </label>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="tpl-title">{isAr ? "عنوان الرسالة" : "Message Title"}</Label>
                  <Input
                    id="tpl-title"
                    name="title"
                    dir={editLanguage === "AR" ? "rtl" : "ltr"}
                    value={editTitle}
                    disabled={!canManage}
                    onChange={(e) => setEditTitle(e.target.value)}
                    required
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="tpl-body">{isAr ? "نص الرسالة" : "Message Body"}</Label>
                  <Textarea
                    id="tpl-body"
                    name="body"
                    rows={6}
                    dir={editLanguage === "AR" ? "rtl" : "ltr"}
                    value={editBody}
                    disabled={!canManage}
                    onChange={(e) => setEditBody(e.target.value)}
                    required
                  />
                </div>

                <DialogFooter className="flex-wrap justify-between gap-2">
                  {canManage ? (
                    <Button
                      type="submit"
                      name="restoreDefault"
                      value="true"
                      variant="ghost"
                      size="sm"
                      disabled={pending}
                    >
                      <RotateCcw className="me-1.5 h-3.5 w-3.5" aria-hidden="true" />
                      {isAr ? "استعادة الافتراضي العربي" : "Restore Arabic Default"}
                    </Button>
                  ) : (
                    <span />
                  )}

                  <div className="flex items-center gap-2">
                    <Button type="button" variant="outline" onClick={() => setEditing(null)}>
                      {isAr ? "إغلاق" : "Cancel"}
                    </Button>
                    {canManage ? (
                      <Button type="submit" disabled={pending}>
                        {pending
                          ? isAr
                            ? "جارٍ الحفظ..."
                            : "Saving..."
                          : isAr
                            ? "حفظ التعديلات"
                            : "Save Template"}
                      </Button>
                    ) : null}
                  </div>
                </DialogFooter>
              </form>
            </div>
          ) : null}
        </DialogContent>
      </Dialog>
    </div>
  );
}
