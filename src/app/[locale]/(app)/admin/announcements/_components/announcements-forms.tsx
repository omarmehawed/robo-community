"use client";

import { useActionState } from "react";
import { FormDialog, FormDialogFooter, useFormDialogSuccess } from "@/components/shared";
import { Alert, Button, Input, Label } from "@/components/ui";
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
  onCancel,
  onSuccess,
}: {
  locale: Locale;
  destinations: Array<{ id: string; title: string; chatType: string }>;
  onCancel?: () => void;
  onSuccess?: () => void;
}) {
  const isAr = locale === "ar";
  const [state, action, pending] = useActionState(createAnnouncementAction, INITIAL);

  useFormDialogSuccess(state.status, onSuccess);

  return (
    <form action={action} className="flex flex-col gap-4">
      <input type="hidden" name="locale" value={locale} />
      {state.status === "error" && state.message ? (
        <Alert variant="danger">{state.message}</Alert>
      ) : null}

      <div className="grid gap-3 md:grid-cols-2">
        <div className="flex flex-col gap-1.5 text-start">
          <Label htmlFor="ann-slug" required>
            {isAr ? "المعرف (Slug)" : "Slug"}
          </Label>
          <Input id="ann-slug" name="slug" placeholder="season-2026-kickoff" required />
        </div>

        <div className="flex flex-col gap-1.5 text-start">
          <Label htmlFor="ann-audience">{isAr ? "الجمهور المستهدف" : "Target Audience"}</Label>
          <select
            id="ann-audience"
            name="audience"
            defaultValue="ALL_MEMBERS"
            className={SELECT_CLS}
          >
            <option value="PUBLIC">PUBLIC</option>
            <option value="ALL_MEMBERS">ALL_MEMBERS</option>
            <option value="COMMITTEE">COMMITTEE</option>
            <option value="INTERNAL_ADMINS">INTERNAL_ADMINS</option>
          </select>
        </div>

        <div className="flex flex-col gap-1.5 text-start">
          <Label htmlFor="ann-title-en" required>
            {isAr ? "عنوان الإعلان (إنجليزي)" : "Announcement Title (EN)"}
          </Label>
          <Input id="ann-title-en" name="titleEn" placeholder="Announcement Title (EN)" required />
        </div>

        <div className="flex flex-col gap-1.5 text-start">
          <Label htmlFor="ann-title-ar" required>
            {isAr ? "عنوان الإعلان (عربي)" : "Announcement Title (AR)"}
          </Label>
          <Input id="ann-title-ar" name="titleAr" placeholder="عنوان الإعلان (AR)" required />
        </div>

        <div className="flex flex-col gap-1.5 text-start">
          <Label htmlFor="ann-body-en" required>
            {isAr ? "محتوى الإعلان (إنجليزي)" : "Announcement Body (EN)"}
          </Label>
          <Input id="ann-body-en" name="bodyEn" placeholder="Announcement Body (EN)" required />
        </div>

        <div className="flex flex-col gap-1.5 text-start">
          <Label htmlFor="ann-body-ar" required>
            {isAr ? "محتوى الإعلان (عربي)" : "Announcement Body (AR)"}
          </Label>
          <Input id="ann-body-ar" name="bodyAr" placeholder="محتوى الإعلان (AR)" required />
        </div>

        <div className="flex flex-col gap-1.5 text-start">
          <Label htmlFor="ann-dest">
            {isAr ? "وجهة تيليجرام (اختياري)" : "Telegram Destination"}
          </Label>
          <select id="ann-dest" name="telegramDestinationId" defaultValue="" className={SELECT_CLS}>
            <option value="">{isAr ? "بدون إرسال لتيليجرام" : "No Telegram broadcast"}</option>
            {destinations.map((d) => (
              <option key={d.id} value={d.id}>
                {d.title} ({d.chatType})
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-end pb-2">
          <label className="flex items-center gap-2 text-xs">
            <input type="checkbox" name="isPublic" />
            {isAr ? "عرض في الموقع العام عند النشر" : "Show on public website when published"}
          </label>
        </div>
      </div>

      <FormDialogFooter
        locale={locale}
        onCancel={onCancel}
        pending={pending}
        submitLabel={isAr ? "إنشاء إعلان (مسودة)" : "Create Announcement Draft"}
        pendingLabel={isAr ? "جارٍ الإنشاء..." : "Creating..."}
      />
    </form>
  );
}

export function CreateAnnouncementDialog({
  locale,
  destinations,
}: {
  locale: Locale;
  destinations: Array<{ id: string; title: string; chatType: string }>;
}) {
  const isAr = locale === "ar";
  return (
    <FormDialog
      locale={locale}
      size="xl"
      triggerLabel={isAr ? "إعلان جديد" : "New Announcement"}
      title={isAr ? "إنشاء إعلان جديد" : "Create New Announcement"}
      description={
        isAr
          ? "أدخل محتوى الإعلان باللغتين العربية والإنجليزية واختر الجمهور ووجهة تيليجرام."
          : "Draft a bilingual announcement and choose its audience and optional Telegram channel."
      }
      successMessage={isAr ? "تم إنشاء مسودة الإعلان بنجاح." : "Announcement draft created."}
    >
      {({ close, onSuccess }) => (
        <CreateAnnouncementForm
          locale={locale}
          destinations={destinations}
          onCancel={close}
          onSuccess={() => onSuccess()}
        />
      )}
    </FormDialog>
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
