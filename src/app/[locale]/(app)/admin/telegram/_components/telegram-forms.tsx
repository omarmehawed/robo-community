"use client";

import { useActionState } from "react";
import { Alert, Button, Input } from "@/components/ui";
import { type Locale } from "@/i18n";
import {
  configureWebhookAction,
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
  integrationEnabled,
}: {
  locale: Locale;
  hasBotToken: boolean;
  maskedTokenHint: string | null;
  integrationEnabled: boolean;
}) {
  const isAr = locale === "ar";
  const [state, action, pending] = useActionState(saveTelegramCredentialsAction, INITIAL);

  return (
    <form action={action} className="grid gap-3 md:grid-cols-2">
      <input type="hidden" name="locale" value={locale} />
      {state.status === "error" && state.message ? (
        <div className="md:col-span-2">
          <Alert variant="danger">{state.message}</Alert>
        </div>
      ) : null}
      {state.status === "success" ? (
        <div className="md:col-span-2">
          <Alert variant="success">
            {isAr
              ? "تم حفظ الإعدادات المشفّرة بنجاح (AES-256-GCM)."
              : "Encrypted Telegram configuration saved securely (AES-256-GCM)."}
          </Alert>
        </div>
      ) : null}

      <div>
        <label className="text-brand-primary mb-1 block text-xs font-semibold">
          {hasBotToken
            ? isAr
              ? `استبدال رمز البوت (الحالي: ${maskedTokenHint ?? "••••"})`
              : `Replace Bot Token (Configured: ${maskedTokenHint ?? "••••"})`
            : isAr
              ? "رمز بوت تيليجرام (يُشفّر على الخادم فقط)"
              : "Telegram Bot Token (Encrypted Server-Side)"}
        </label>
        <Input
          name="botToken"
          type="password"
          autoComplete="new-password"
          placeholder={hasBotToken ? "Leave blank to keep existing token" : "123456789:AA..."}
        />
      </div>

      <div>
        <label className="text-brand-primary mb-1 block text-xs font-semibold">
          {isAr ? "سر Webhook (اختياري للاستبدال)" : "Webhook Secret (Optional Replacement)"}
        </label>
        <Input
          name="webhookSecret"
          type="password"
          autoComplete="new-password"
          placeholder="Leave blank to keep/auto-generate"
        />
      </div>

      <label className="flex items-center gap-2 text-xs md:col-span-2">
        <input type="checkbox" name="integrationEnabled" defaultChecked={integrationEnabled} />
        {isAr ? "تفعيل تكامل إرسال تيليجرام" : "Enable Telegram integration dispatch"}
      </label>

      <div className="md:col-span-2">
        <Button type="submit" variant="primary" size="sm" disabled={pending}>
          {isAr ? "حفظ الإعدادات المشفّرة" : "Save Encrypted Configuration"}
        </Button>
      </div>
    </form>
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

export function RegisterDestinationForm({ locale }: { locale: Locale }) {
  const isAr = locale === "ar";
  const [state, action, pending] = useActionState(registerDestinationAction, INITIAL);

  return (
    <form action={action} className="grid gap-3 md:grid-cols-4">
      <input type="hidden" name="locale" value={locale} />
      {state.status === "error" && state.message ? (
        <div className="md:col-span-4">
          <Alert variant="danger">{state.message}</Alert>
        </div>
      ) : null}
      <Input name="telegramChatId" placeholder="-1001234567890" required />
      <Input
        name="title"
        placeholder={isAr ? "اسم المجموعة أو القناة" : "Chat / Channel Title"}
        required
      />
      <select name="chatType" defaultValue="SUPERGROUP" className={SELECT_CLS}>
        <option value="PRIVATE">PRIVATE</option>
        <option value="GROUP">GROUP</option>
        <option value="SUPERGROUP">SUPERGROUP</option>
        <option value="CHANNEL">CHANNEL</option>
      </select>
      <Input name="username" placeholder="@optional_handle" />
      <label className="flex items-center gap-2 text-xs md:col-span-2">
        <input type="checkbox" name="isVerified" defaultChecked />
        {isAr ? "وجهة موثّقة ومعتمدة للإرسال" : "Mark destination as verified"}
      </label>
      <div className="md:col-span-2">
        <Button type="submit" size="sm" variant="outline" disabled={pending}>
          {isAr ? "حفظ الوجهة" : "Register Destination"}
        </Button>
      </div>
    </form>
  );
}

export function AdminTestMessageForm({
  locale,
  destinations,
}: {
  locale: Locale;
  destinations: Array<{ id: string; title: string; chatType: string; isVerified: boolean }>;
}) {
  const isAr = locale === "ar";
  const [state, action, pending] = useActionState(sendTestMessageAction, INITIAL);
  const verified = destinations.filter((d) => d.isVerified);

  return (
    <form action={action} className="grid gap-3 md:grid-cols-3">
      <input type="hidden" name="locale" value={locale} />
      {state.status === "error" && state.message ? (
        <div className="md:col-span-3">
          <Alert variant="danger">{state.message}</Alert>
        </div>
      ) : null}
      {state.status === "success" ? (
        <div className="md:col-span-3">
          <Alert variant="success">
            {isAr
              ? "أكدت واجهة تيليجرام استلام رسالة الاختبار."
              : "Telegram API confirmed test message delivery."}
          </Alert>
        </div>
      ) : null}
      <select name="destinationId" required defaultValue="" className={SELECT_CLS}>
        <option value="" disabled>
          {isAr ? "اختر وجهة موثّقة..." : "Select verified destination..."}
        </option>
        {verified.map((d) => (
          <option key={d.id} value={d.id}>
            {d.title} ({d.chatType})
          </option>
        ))}
      </select>
      <Input
        name="message"
        placeholder={isAr ? "نص رسالة الاختبار" : "Test message body"}
        required
      />
      <Button type="submit" size="sm" variant="primary" disabled={pending || verified.length === 0}>
        {isAr ? "إرسال رسالة اختبار" : "Send Live Test Message"}
      </Button>
    </form>
  );
}

export function MessageTemplateForm({ locale }: { locale: Locale }) {
  const isAr = locale === "ar";
  const [state, action, pending] = useActionState(saveTemplateAction, INITIAL);

  return (
    <form action={action} className="grid gap-3 md:grid-cols-2">
      <input type="hidden" name="locale" value={locale} />
      {state.status === "error" && state.message ? (
        <div className="md:col-span-2">
          <Alert variant="danger">{state.message}</Alert>
        </div>
      ) : null}
      {state.status === "success" ? (
        <div className="md:col-span-2">
          <Alert variant="success">{isAr ? "تم حفظ القالب." : "Template saved."}</Alert>
        </div>
      ) : null}
      <Input name="slug" placeholder="task-assigned" required />
      <Input name="name" placeholder={isAr ? "اسم القالب" : "Template Name"} required />
      <select
        name="category"
        defaultValue="GENERAL_ANNOUNCEMENT"
        className={`${SELECT_CLS} md:col-span-2`}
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
      <Input name="bodyEn" placeholder="Hello {{memberName}}, new task: {{taskTitle}}" required />
      <Input name="bodyAr" placeholder="مرحباً {{memberName}}، مهمة جديدة: {{taskTitle}}" required />
      <div className="md:col-span-2">
        <Button type="submit" size="sm" variant="outline" disabled={pending}>
          {isAr ? "حفظ القالب" : "Save Bilingual Template"}
        </Button>
      </div>
    </form>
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
