"use client";

import { useActionState } from "react";
import { Alert, Button, Input } from "@/components/ui";
import { type Locale } from "@/i18n";
import {
  createAnnouncementAction,
  publishAnnouncementAction,
  type TelegramActionState,
} from "@/modules/telegram";

const INITIAL: TelegramActionState = { status: "idle" };
const SELECT_CLS =
  "border-input bg-background text-foreground focus:border-brand-accent h-10 w-full rounded-md border px-3 text-sm focus:outline-none";

export function CreateAnnouncementForm({
  locale,
  destinations,
}: {
  locale: Locale;
  destinations: Array<{ id: string; title: string; chatType: string }>;
}) {
  const isAr = locale === "ar";
  const [state, action, pending] = useActionState(createAnnouncementAction, INITIAL);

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
            {isAr ? "تم إنشاء مسودة الإعلان بنجاح." : "Announcement draft created."}
          </Alert>
        </div>
      ) : null}

      <Input name="slug" placeholder="season-2026-kickoff" required />
      <select name="audience" defaultValue="ALL_MEMBERS" className={SELECT_CLS}>
        <option value="PUBLIC">PUBLIC</option>
        <option value="ALL_MEMBERS">ALL_MEMBERS</option>
        <option value="COMMITTEE">COMMITTEE</option>
        <option value="INTERNAL_ADMINS">INTERNAL_ADMINS</option>
      </select>
      <Input name="titleEn" placeholder="Announcement Title (EN)" required />
      <Input name="titleAr" placeholder="عنوان الإعلان (AR)" required />
      <Input name="bodyEn" placeholder="Announcement Body (EN)" required />
      <Input name="bodyAr" placeholder="محتوى الإعلان (AR)" required />
      <select name="telegramDestinationId" defaultValue="" className={SELECT_CLS}>
        <option value="">{isAr ? "بدون إرسال لتيليجرام" : "No Telegram broadcast"}</option>
        {destinations.map((d) => (
          <option key={d.id} value={d.id}>
            {d.title} ({d.chatType})
          </option>
        ))}
      </select>
      <label className="flex items-center gap-2 text-xs">
        <input type="checkbox" name="isPublic" />
        {isAr ? "عرض في الموقع العام عند النشر" : "Show on public website when published"}
      </label>
      <div className="md:col-span-2">
        <Button type="submit" size="sm" variant="primary" disabled={pending}>
          {isAr ? "إنشاء إعلان (مسودة)" : "Create Announcement Draft"}
        </Button>
      </div>
    </form>
  );
}

export function PublishAnnouncementForm({
  locale,
  announcementId,
  alreadyDispatched,
}: {
  locale: Locale;
  announcementId: string;
  alreadyDispatched: boolean;
}) {
  const isAr = locale === "ar";
  const [, action, pending] = useActionState(publishAnnouncementAction, INITIAL);

  return (
    <form action={action} className="flex flex-wrap items-center gap-2">
      <input type="hidden" name="locale" value={locale} />
      <input type="hidden" name="announcementId" value={announcementId} />
      {!alreadyDispatched ? (
        <label className="flex items-center gap-1 text-xs">
          <input type="checkbox" name="dispatchToTelegram" defaultChecked />
          {isAr ? "إرسال لتيليجرام" : "Send to Telegram"}
        </label>
      ) : null}
      <Button
        type="submit"
        name="status"
        value="PUBLISHED"
        size="sm"
        variant="primary"
        disabled={pending}
      >
        {isAr ? "نشر" : "Publish"}
      </Button>
      <Button
        type="submit"
        name="status"
        value="ARCHIVED"
        size="sm"
        variant="outline"
        disabled={pending}
      >
        {isAr ? "أرشفة" : "Archive"}
      </Button>
    </form>
  );
}
