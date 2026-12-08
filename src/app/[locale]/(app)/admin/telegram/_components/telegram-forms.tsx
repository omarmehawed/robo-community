"use client";

import { Eye, EyeOff, ImagePlus, Send, Trash2, Unplug } from "lucide-react";
import { useRouter } from "next/navigation";
import { useActionState, useRef, useState } from "react";
import { FormDialog, FormDialogFooter, useFormDialogSuccess } from "@/components/shared";
import {
  Alert,
  Avatar,
  Badge,
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  Input,
  Label,
} from "@/components/ui";
import { type Locale } from "@/i18n";
import {
  configureWebhookAction,
  disconnectTelegramBotAction,
  registerDestinationAction,
  retryDeliveryAction,
  rotateTelegramKeyAction,
  saveTelegramCredentialsAction,
  saveTemplateAction,
  sendTestMessageAction,
  type TelegramActionState,
  testTelegramConnectionAction,
} from "@/modules/telegram";

const INITIAL: TelegramActionState = { status: "idle" };
const SELECT_CLS =
  "border-input bg-background text-foreground focus:border-brand-accent h-10 w-full rounded-md border px-3 text-sm focus:outline-none";

export function BotCredentialsForm({
  locale,
  hasBotToken,
  maskedTokenHint,
  botUsername,
  botDisplayName,
  botLogoFileId,
  integrationEnabled,
}: {
  locale: Locale;
  hasBotToken: boolean;
  maskedTokenHint: string | null;
  botUsername: string | null;
  botDisplayName: string | null;
  botLogoFileId: string | null;
  integrationEnabled: boolean;
}) {
  const isAr = locale === "ar";
  const router = useRouter();
  const [state, action, pending] = useActionState(saveTelegramCredentialsAction, INITIAL);
  const [disconnectState, disconnectAction, disconnecting] = useActionState(
    disconnectTelegramBotAction,
    INITIAL,
  );
  const [showToken, setShowToken] = useState(false);
  const [disconnectOpen, setDisconnectOpen] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [logoUrl, setLogoUrl] = useState<string | null>(
    botLogoFileId ? `/api/files/${botLogoFileId}` : null,
  );
  const [logoUploading, setLogoUploading] = useState(false);
  const [logoError, setLogoError] = useState<string | null>(null);

  async function handleLogoUpload(file: File) {
    setLogoError(null);
    setLogoUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/admin/telegram/logo", { method: "POST", body: fd });
      const body = (await res.json()) as { url?: string; error?: string };
      if (!res.ok) {
        setLogoError(body.error ?? "Failed to upload bot logo.");
      } else if (body.url) {
        setLogoUrl(body.url);
        router.refresh();
      }
    } catch {
      setLogoError("Network error while uploading bot logo.");
    } finally {
      setLogoUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }

  async function handleLogoRemove() {
    setLogoError(null);
    setLogoUploading(true);
    try {
      const res = await fetch("/api/admin/telegram/logo", { method: "DELETE" });
      if (!res.ok) {
        setLogoError("Failed to remove bot logo.");
      } else {
        setLogoUrl(null);
        router.refresh();
      }
    } catch {
      setLogoError("Network error while removing bot logo.");
    } finally {
      setLogoUploading(false);
    }
  }

  return (
    <div className="space-y-5">
      {/* Bot Logo Branding Row */}
      <div className="border-border-subtle bg-surface-muted/40 flex flex-wrap items-center justify-between gap-4 rounded-xl border p-4">
        <div className="flex items-center gap-3.5">
          <Avatar
            alt={botDisplayName || "ROBO Telegram Bot"}
            fallback="RB"
            {...(logoUrl ? { src: logoUrl } : {})}
            size="lg"
          />
          <div>
            <p className="text-brand-primary text-sm font-semibold">
              {isAr ? "شعار البوت / المجتمع" : "Bot / Community Logo"}
            </p>
            <p className="text-text-muted text-xs">
              {isAr
                ? "JPG أو PNG أو WebP بحد أقصى 2 ميجابايت — محفوظ عبر تخزين الملفات الآمن."
                : "JPG, PNG, or WebP up to 2 MB — stored via ROBO secure file storage."}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) void handleLogoUpload(file);
            }}
          />
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={logoUploading}
            onClick={() => fileInputRef.current?.click()}
          >
            <ImagePlus className="me-1.5 h-3.5 w-3.5" aria-hidden="true" />
            {logoUploading
              ? isAr
                ? "جارٍ الرفع..."
                : "Uploading..."
              : isAr
                ? "رفع شعار"
                : "Upload Logo"}
          </Button>
          {logoUrl ? (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={logoUploading}
              onClick={() => void handleLogoRemove()}
            >
              <Trash2 className="me-1 h-3.5 w-3.5" aria-hidden="true" />
              {isAr ? "إزالة" : "Remove"}
            </Button>
          ) : null}
        </div>
      </div>

      {logoError ? <Alert variant="danger">{logoError}</Alert> : null}

      {disconnectState.status !== "idle" && disconnectState.message ? (
        <Alert variant={disconnectState.status === "success" ? "success" : "danger"}>
          {disconnectState.message}
        </Alert>
      ) : null}

      <form action={action} className="grid gap-4 md:grid-cols-2">
        <input type="hidden" name="locale" value={locale} />
        {state.status === "error" && state.message ? (
          <div className="md:col-span-2">
            <Alert variant="danger">{state.message}</Alert>
          </div>
        ) : null}
        {state.status === "success" ? (
          <div className="md:col-span-2">
            <Alert variant="success">
              {state.message ??
                (isAr
                  ? "تم حفظ الإعدادات المشفّرة بنجاح (AES-256-GCM)."
                  : "Encrypted Telegram configuration saved securely (AES-256-GCM).")}
            </Alert>
          </div>
        ) : null}

        {/* Bot Token with Show/Hide toggle */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor="telegram-bot-token"
              className="text-brand-primary block text-xs font-semibold"
            >
              {isAr ? "رمز بوت تيليجرام (Bot Token)" : "Telegram Bot Token"}
            </label>
            {hasBotToken ? (
              <Badge variant="success" className="font-mono text-[11px]">
                {isAr
                  ? `مضبوط: ${maskedTokenHint ?? "••••"}`
                  : `Configured: ${maskedTokenHint ?? "••••"}`}
              </Badge>
            ) : (
              <Badge variant="neutral">{isAr ? "غير مضبوط" : "Not configured"}</Badge>
            )}
          </div>
          <div className="relative">
            <Input
              id="telegram-bot-token"
              name="botToken"
              type={showToken ? "text" : "password"}
              autoComplete="new-password"
              className="pe-10"
              placeholder={
                hasBotToken
                  ? isAr
                    ? "اتركه فارغاً للإبقاء على الرمز المحفوظ، أو أدخل رمزاً جديداً"
                    : "Leave blank to keep saved token, or paste a new token"
                  : "123456789:AA..."
              }
            />
            <button
              type="button"
              onClick={() => setShowToken((v) => !v)}
              aria-label={
                showToken
                  ? isAr
                    ? "إخفاء الرمز"
                    : "Hide token"
                  : isAr
                    ? "إظهار الرمز"
                    : "Show token"
              }
              className="text-text-muted hover:text-brand-primary absolute end-2.5 top-1/2 -translate-y-1/2 p-1"
            >
              {showToken ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
          <p className="text-text-muted text-[11px]">
            {isAr
              ? "يُشفّر على الخادم (AES-256-GCM) ويُتحقق منه عبر getMe ولا يُعرض كاملاً بعد الحفظ."
              : "Encrypted at rest (AES-256-GCM), verified live via getMe, and never displayed again after saving."}
          </p>
        </div>

        {/* Bot Username — Read-only verified from Telegram getMe */}
        <div className="space-y-1.5">
          <label
            htmlFor="telegram-bot-username"
            className="text-brand-primary block text-xs font-semibold"
          >
            {isAr ? "اسم مستخدم البوت (موثّق من تيليجرام)" : "Bot Username (Verified via getMe)"}
          </label>
          <Input
            id="telegram-bot-username"
            type="text"
            readOnly
            disabled
            value={
              botUsername
                ? `@${botUsername}`
                : isAr
                  ? "يُجلب تلقائياً بعد حفظ الرمز"
                  : "Auto-fetched after saving valid token"
            }
            className="bg-surface-muted/60 font-mono"
          />
          <p className="text-text-muted text-[11px]">
            {isAr
              ? "يُجلب تلقائياً من Telegram Bot API ولا يمكن تعديله يدوياً."
              : "Retrieved authoritatively from Telegram's getMe API; frontend overrides are not accepted."}
          </p>
        </div>

        {/* Bot Display Name */}
        <div className="space-y-1.5">
          <label
            htmlFor="telegram-bot-display-name"
            className="text-brand-primary block text-xs font-semibold"
          >
            {isAr ? "اسم العرض للبوت" : "Bot Display Name"}
          </label>
          <Input
            id="telegram-bot-display-name"
            name="botDisplayName"
            type="text"
            defaultValue={botDisplayName ?? ""}
            placeholder={isAr ? "مثال: ROBO Community Bot" : "e.g., ROBO Community Bot"}
          />
        </div>

        {/* Optional Webhook Secret */}
        <div className="space-y-1.5">
          <label
            htmlFor="telegram-webhook-secret"
            className="text-brand-primary block text-xs font-semibold"
          >
            {isAr ? "سر Webhook (اختياري للاستبدال)" : "Webhook Secret (Optional Replacement)"}
          </label>
          <Input
            id="telegram-webhook-secret"
            name="webhookSecret"
            type="password"
            autoComplete="new-password"
            placeholder={
              isAr
                ? "اتركه فارغاً للاحتفاظ أو التوليد التلقائي"
                : "Leave blank to keep/auto-generate"
            }
          />
        </div>

        <label className="flex items-center gap-2 text-xs md:col-span-2">
          <input type="checkbox" name="integrationEnabled" defaultChecked={integrationEnabled} />
          {isAr ? "تفعيل تكامل إرسال تيليجرام" : "Enable Telegram integration dispatch"}
        </label>

        <div className="flex flex-wrap items-center justify-between gap-2 md:col-span-2">
          <Button type="submit" variant="primary" size="sm" disabled={pending}>
            {pending
              ? isAr
                ? "جارٍ التحقق والحفظ..."
                : "Validating & Saving..."
              : hasBotToken
                ? isAr
                  ? "حفظ الإعدادات / تحديث الرمز"
                  : "Save Configuration / Update Token"
                : isAr
                  ? "حفظ وتفعيل البوت"
                  : "Save Configuration"}
          </Button>

          {hasBotToken ? (
            <Button
              type="button"
              variant="destructive"
              size="sm"
              onClick={() => setDisconnectOpen(true)}
            >
              <Unplug className="me-1.5 h-3.5 w-3.5" aria-hidden="true" />
              {isAr ? "فصل البوت" : "Disconnect Bot"}
            </Button>
          ) : null}
        </div>
      </form>

      <Dialog open={disconnectOpen} onOpenChange={setDisconnectOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{isAr ? "تأكيد فصل بوت تيليجرام" : "Disconnect Telegram Bot"}</DialogTitle>
            <DialogDescription>
              {isAr
                ? "سيتم إزالة رمز البوت المشفّر وتعطيل الإرسال مؤقتاً، مع الاحتفاظ الكامل بجميع قوالب الرسائل والحسابات المرتبطة وسجلات التسليم."
                : "This removes the encrypted bot token and pauses Telegram dispatch. All message templates, linked accounts, and delivery logs are safely preserved."}
            </DialogDescription>
          </DialogHeader>
          <form
            action={async (fd) => {
              await disconnectAction(fd);
              setDisconnectOpen(false);
            }}
          >
            <input type="hidden" name="locale" value={locale} />
            <DialogFooter className="mt-4">
              <Button type="button" variant="outline" onClick={() => setDisconnectOpen(false)}>
                {isAr ? "إلغاء" : "Cancel"}
              </Button>
              <Button type="submit" variant="destructive" disabled={disconnecting}>
                {disconnecting
                  ? isAr
                    ? "جارٍ الفصل..."
                    : "Disconnecting..."
                  : isAr
                    ? "تأكيد فصل البوت"
                    : "Confirm Disconnect"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export function HealthAndWebhookControls({
  locale,
  canTest,
  canWebhook,
  canRotate,
}: {
  locale: Locale;
  canTest: boolean;
  canWebhook: boolean;
  canRotate: boolean;
}) {
  const isAr = locale === "ar";
  const [testState, testAction, testing] = useActionState(testTelegramConnectionAction, INITIAL);
  const [whState, whAction, whPending] = useActionState(configureWebhookAction, INITIAL);
  const [rotState, rotAction, rotating] = useActionState(rotateTelegramKeyAction, INITIAL);

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2">
        {canTest ? (
          <form action={testAction}>
            <input type="hidden" name="locale" value={locale} />
            <Button type="submit" size="sm" variant="primary" disabled={testing}>
              {testing
                ? isAr
                  ? "جارٍ الفحص..."
                  : "Testing..."
                : isAr
                  ? "فحص الاتصال الحي (getMe)"
                  : "Test Live Connection (getMe)"}
            </Button>
          </form>
        ) : null}

        {canWebhook ? (
          <form action={whAction} className="flex items-center gap-2">
            <input type="hidden" name="locale" value={locale} />
            <Button
              type="submit"
              name="actionType"
              value="REGISTER"
              size="sm"
              variant="outline"
              disabled={whPending}
            >
              {isAr ? "تسجيل Webhook" : "Register Webhook"}
            </Button>
            <Button
              type="submit"
              name="actionType"
              value="REMOVE"
              size="sm"
              variant="outline"
              disabled={whPending}
            >
              {isAr ? "إزالة Webhook" : "Remove Webhook"}
            </Button>
          </form>
        ) : null}

        {canRotate ? (
          <form action={rotAction}>
            <input type="hidden" name="locale" value={locale} />
            <Button type="submit" size="sm" variant="outline" disabled={rotating}>
              {isAr ? "تدوير مفتاح التشفير" : "Re-encrypt with Active Key"}
            </Button>
          </form>
        ) : null}
      </div>

      {testState.status === "error" && testState.message ? (
        <Alert variant="danger">{testState.message}</Alert>
      ) : null}
      {whState.status === "error" && whState.message ? (
        <Alert variant="danger">{whState.message}</Alert>
      ) : null}
      {rotState.status === "error" && rotState.message ? (
        <Alert variant="danger">{rotState.message}</Alert>
      ) : null}
      {rotState.status === "success" ? (
        <Alert variant="success">
          {isAr
            ? "تمت إعادة التشفير بالمفتاح النشط بنجاح."
            : "Credentials re-encrypted with active key version."}
        </Alert>
      ) : null}
    </div>
  );
}

export function RegisterDestinationForm({
  locale,
  onCancel,
  onSuccess,
}: {
  locale: Locale;
  onCancel?: () => void;
  onSuccess?: () => void;
}) {
  const isAr = locale === "ar";
  const [state, action, pending] = useActionState(registerDestinationAction, INITIAL);

  useFormDialogSuccess(state.status, onSuccess);

  return (
    <form action={action} className="flex flex-col gap-4">
      <input type="hidden" name="locale" value={locale} />
      {state.status === "error" && state.message ? (
        <Alert variant="danger">{state.message}</Alert>
      ) : null}

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5 text-start">
          <Label htmlFor="tg-chat-id" required>
            {isAr ? "معرف المحادثة (Chat ID)" : "Telegram Chat ID"}
          </Label>
          <Input id="tg-chat-id" name="telegramChatId" placeholder="-1001234567890" required />
        </div>

        <div className="flex flex-col gap-1.5 text-start">
          <Label htmlFor="tg-chat-title" required>
            {isAr ? "اسم المجموعة أو القناة" : "Chat / Channel Title"}
          </Label>
          <Input
            id="tg-chat-title"
            name="title"
            placeholder={isAr ? "اسم المجموعة أو القناة" : "Chat / Channel Title"}
            required
          />
        </div>

        <div className="flex flex-col gap-1.5 text-start">
          <Label htmlFor="tg-chat-type">{isAr ? "نوع الوجهة" : "Chat Type"}</Label>
          <select
            id="tg-chat-type"
            name="chatType"
            defaultValue="SUPERGROUP"
            className={SELECT_CLS}
          >
            <option value="PRIVATE">PRIVATE</option>
            <option value="GROUP">GROUP</option>
            <option value="SUPERGROUP">SUPERGROUP</option>
            <option value="CHANNEL">CHANNEL</option>
          </select>
        </div>

        <div className="flex flex-col gap-1.5 text-start">
          <Label htmlFor="tg-chat-handle">{isAr ? "المعرف (اختياري)" : "Handle (Optional)"}</Label>
          <Input id="tg-chat-handle" name="username" placeholder="@optional_handle" />
        </div>

        <label className="flex items-center gap-2 text-xs sm:col-span-2">
          <input type="checkbox" name="isVerified" defaultChecked />
          {isAr ? "وجهة موثّقة ومعتمدة للإرسال" : "Mark destination as verified"}
        </label>
      </div>

      <FormDialogFooter
        locale={locale}
        onCancel={onCancel}
        pending={pending}
        submitLabel={isAr ? "حفظ الوجهة" : "Register Destination"}
        pendingLabel={isAr ? "جارٍ الحفظ..." : "Registering..."}
      />
    </form>
  );
}

export function RegisterDestinationDialog({ locale }: { locale: Locale }) {
  const isAr = locale === "ar";
  return (
    <FormDialog
      locale={locale}
      size="lg"
      triggerLabel={isAr ? "تسجيل وجهة" : "Register Destination"}
      triggerVariant="outline"
      title={isAr ? "تسجيل وجهة تيليجرام جديدة" : "Register Telegram Destination"}
      description={
        isAr
          ? "أضف محادثة أو مجموعة أو قناة رسمية لتلقي إشعارات وإعلانات ROBO."
          : "Register a chat, group, supergroup, or channel for ROBO broadcasts."
      }
      successMessage={isAr ? "تم تسجيل الوجهة بنجاح." : "Telegram destination registered."}
    >
      {({ close, onSuccess }) => (
        <RegisterDestinationForm locale={locale} onCancel={close} onSuccess={() => onSuccess()} />
      )}
    </FormDialog>
  );
}

export function AdminTestMessageForm({
  locale,
  destinations,
  onCancel,
  onSuccess,
}: {
  locale: Locale;
  destinations: Array<{ id: string; title: string; chatType: string; isVerified: boolean }>;
  onCancel?: () => void;
  onSuccess?: () => void;
}) {
  const isAr = locale === "ar";
  const [state, action, pending] = useActionState(sendTestMessageAction, INITIAL);
  const verified = destinations.filter((d) => d.isVerified);

  useFormDialogSuccess(state.status, onSuccess);

  return (
    <form action={action} className="flex flex-col gap-4">
      <input type="hidden" name="locale" value={locale} />
      {state.status === "error" && state.message ? (
        <Alert variant="danger">{state.message}</Alert>
      ) : null}

      <div className="flex flex-col gap-3">
        <div className="flex flex-col gap-1.5 text-start">
          <Label htmlFor="tg-test-dest" required>
            {isAr ? "الوجهة الموثّقة" : "Verified Destination"}
          </Label>
          <select
            id="tg-test-dest"
            name="destinationId"
            required
            defaultValue=""
            className={SELECT_CLS}
          >
            <option value="" disabled>
              {isAr ? "اختر وجهة موثّقة..." : "Select verified destination..."}
            </option>
            {verified.map((d) => (
              <option key={d.id} value={d.id}>
                {d.title} ({d.chatType})
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-col gap-1.5 text-start">
          <Label htmlFor="tg-test-msg" required>
            {isAr ? "نص رسالة الاختبار" : "Test Message Body"}
          </Label>
          <Input
            id="tg-test-msg"
            name="message"
            placeholder={isAr ? "نص رسالة الاختبار" : "Test message body"}
            required
          />
        </div>
      </div>

      <FormDialogFooter
        locale={locale}
        onCancel={onCancel}
        pending={pending}
        submitDisabled={verified.length === 0}
        submitLabel={isAr ? "إرسال رسالة اختبار" : "Send Live Test Message"}
        pendingLabel={isAr ? "جارٍ الإرسال..." : "Sending..."}
      />
    </form>
  );
}

export function AdminTestMessageDialog({
  locale,
  destinations,
}: {
  locale: Locale;
  destinations: Array<{ id: string; title: string; chatType: string; isVerified: boolean }>;
}) {
  const isAr = locale === "ar";
  return (
    <FormDialog
      locale={locale}
      size="md"
      triggerLabel={isAr ? "إرسال رسالة اختبار" : "Send Test Message"}
      triggerVariant="primary"
      triggerIcon={<Send className="h-4 w-4" aria-hidden="true" />}
      title={isAr ? "إرسال رسالة اختبار إدارية" : "Send Admin Test Message"}
      description={
        isAr
          ? "اختبر الإرسال الحي إلى إحدى الوجهات الموثّقة عبر Telegram Bot API."
          : "Send a live test message to a verified Telegram destination."
      }
      successMessage={
        isAr
          ? "أكدت واجهة تيليجرام استلام رسالة الاختبار."
          : "Telegram API confirmed test message delivery."
      }
    >
      {({ close, onSuccess }) => (
        <AdminTestMessageForm
          locale={locale}
          destinations={destinations}
          onCancel={close}
          onSuccess={() => onSuccess()}
        />
      )}
    </FormDialog>
  );
}

export function MessageTemplateForm({
  locale,
  onCancel,
  onSuccess,
}: {
  locale: Locale;
  onCancel?: () => void;
  onSuccess?: () => void;
}) {
  const isAr = locale === "ar";
  const [state, action, pending] = useActionState(saveTemplateAction, INITIAL);

  useFormDialogSuccess(state.status, onSuccess);

  return (
    <form action={action} className="flex flex-col gap-4">
      <input type="hidden" name="locale" value={locale} />
      {state.status === "error" && state.message ? (
        <Alert variant="danger">{state.message}</Alert>
      ) : null}

      <div className="grid gap-3 md:grid-cols-2">
        <div className="flex flex-col gap-1.5 text-start">
          <Label htmlFor="tpl-slug" required>
            {isAr ? "المعرف (Slug)" : "Slug"}
          </Label>
          <Input id="tpl-slug" name="slug" placeholder="task-assigned" required />
        </div>

        <div className="flex flex-col gap-1.5 text-start">
          <Label htmlFor="tpl-name" required>
            {isAr ? "اسم القالب" : "Template Name"}
          </Label>
          <Input
            id="tpl-name"
            name="name"
            placeholder={isAr ? "اسم القالب" : "Template Name"}
            required
          />
        </div>

        <div className="flex flex-col gap-1.5 text-start md:col-span-2">
          <Label htmlFor="tpl-category">{isAr ? "الفئة" : "Category"}</Label>
          <select
            id="tpl-category"
            name="category"
            defaultValue="GENERAL_ANNOUNCEMENT"
            className={SELECT_CLS}
          >
            <option value="ACCOUNT_SECURITY">ACCOUNT_SECURITY</option>
            <option value="RECRUITMENT">RECRUITMENT</option>
            <option value="TASK_ASSIGNED">TASK_ASSIGNED</option>
            <option value="TASK_REVIEWED">TASK_REVIEWED</option>
            <option value="POINTS_UPDATED">POINTS_UPDATED</option>
            <option value="RANK_UPDATED">RANK_UPDATED</option>
            <option value="EVENT_ANNOUNCEMENT">EVENT_ANNOUNCEMENT</option>
            <option value="EVENT_REMINDER">EVENT_REMINDER</option>
            <option value="COMPETITION_UPDATE">COMPETITION_UPDATE</option>
            <option value="COMPETITION_RESULT">COMPETITION_RESULT</option>
            <option value="GENERAL_ANNOUNCEMENT">GENERAL_ANNOUNCEMENT</option>
          </select>
        </div>

        <div className="flex flex-col gap-1.5 text-start">
          <Label htmlFor="tpl-body-en" required>
            {isAr ? "نص القالب (إنجليزي)" : "Template Body (English)"}
          </Label>
          <Input
            id="tpl-body-en"
            name="bodyEn"
            placeholder="Hello {{memberName}}, new task: {{taskTitle}}"
            required
          />
        </div>

        <div className="flex flex-col gap-1.5 text-start">
          <Label htmlFor="tpl-body-ar" required>
            {isAr ? "نص القالب (عربي)" : "Template Body (Arabic)"}
          </Label>
          <Input
            id="tpl-body-ar"
            name="bodyAr"
            placeholder="مرحباً {{memberName}}، مهمة جديدة: {{taskTitle}}"
            required
          />
        </div>
      </div>

      <FormDialogFooter
        locale={locale}
        onCancel={onCancel}
        pending={pending}
        submitLabel={isAr ? "حفظ القالب" : "Save Bilingual Template"}
        pendingLabel={isAr ? "جارٍ الحفظ..." : "Saving..."}
      />
    </form>
  );
}

export function MessageTemplateDialog({ locale }: { locale: Locale }) {
  const isAr = locale === "ar";
  return (
    <FormDialog
      locale={locale}
      size="xl"
      triggerLabel={isAr ? "إضافة قالب" : "Add Template"}
      triggerVariant="outline"
      title={isAr ? "إضافة قالب رسالة ثنائي اللغة" : "Add Bilingual Message Template"}
      description={
        isAr
          ? "أنشئ أو حدّث قالب إشعار باللغتين العربية والإنجليزية مع دعم المتغيرات مثل {{memberName}}."
          : "Create or update a bilingual Telegram notification template with placeholders."
      }
      successMessage={isAr ? "تم حفظ القالب." : "Template saved."}
    >
      {({ close, onSuccess }) => (
        <MessageTemplateForm locale={locale} onCancel={close} onSuccess={() => onSuccess()} />
      )}
    </FormDialog>
  );
}

export function RetryDeliveryButton({
  locale,
  deliveryId,
}: {
  locale: Locale;
  deliveryId: string;
}) {
  const isAr = locale === "ar";
  const [, action, pending] = useActionState(retryDeliveryAction, INITIAL);
  return (
    <form action={action}>
      <input type="hidden" name="locale" value={locale} />
      <input type="hidden" name="deliveryId" value={deliveryId} />
      <Button type="submit" size="sm" variant="outline" disabled={pending}>
        {isAr ? "إعادة المحاولة" : "Retry"}
      </Button>
    </form>
  );
}
