"use client";

import { useActionState } from "react";
import { Alert, Button, Input } from "@/components/ui";
import { type Locale } from "@/i18n";
import {
  createCycleAction,
  type RecruitmentActionState,
  updateCycleStatusAction,
} from "@/modules/recruitment";

const INITIAL: RecruitmentActionState = { status: "idle" };

export function CreateCycleForm({ locale }: { locale: Locale }) {
  const isAr = locale === "ar";
  const [state, action, pending] = useActionState(createCycleAction, INITIAL);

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
            {isAr ? "تم إنشاء دورة التقديم بنجاح." : "Recruitment cycle created successfully."}
          </Alert>
        </div>
      ) : null}

      <div>
        <label className="text-brand-primary mb-1 block text-xs font-semibold">
          {isAr ? "المعرف (Slug)" : "Slug"}
        </label>
        <Input name="slug" placeholder="fall-2026" required />
      </div>

      <div>
        <label className="text-brand-primary mb-1 block text-xs font-semibold">
          {isAr ? "الحالة الأولية" : "Initial Status"}
        </label>
        <select
          name="status"
          defaultValue="DRAFT"
          className="border-input bg-background text-foreground focus:border-brand-accent h-10 w-full rounded-md border px-3 text-sm focus:outline-none"
        >
          <option value="DRAFT">{isAr ? "مسودة" : "Draft"}</option>
          <option value="OPEN">{isAr ? "مفتوحة" : "Open"}</option>
          <option value="CLOSED">{isAr ? "مغلقة" : "Closed"}</option>
        </select>
      </div>

      <div>
        <label className="text-brand-primary mb-1 block text-xs font-semibold">
          {isAr ? "العنوان (إنجليزي)" : "Title (English)"}
        </label>
        <Input name="titleEn" placeholder="Fall 2026 Recruitment" required />
      </div>

      <div>
        <label className="text-brand-primary mb-1 block text-xs font-semibold">
          {isAr ? "العنوان (عربي)" : "Title (Arabic)"}
        </label>
        <Input name="titleAr" placeholder="تقديم خريف 2026" required />
      </div>

      <div>
        <label className="text-brand-primary mb-1 block text-xs font-semibold">
          {isAr ? "تاريخ الفتح (اختياري)" : "Opens At (Optional)"}
        </label>
        <Input name="opensAt" type="datetime-local" />
      </div>

      <div>
        <label className="text-brand-primary mb-1 block text-xs font-semibold">
          {isAr ? "تاريخ الإغلاق (اختياري)" : "Closes At (Optional)"}
        </label>
        <Input name="closesAt" type="datetime-local" />
      </div>

      <div className="md:col-span-2">
        <label className="text-brand-primary mb-1 block text-xs font-semibold">
          {isAr ? "الوصف (إنجليزي)" : "Description (English)"}
        </label>
        <Input name="descriptionEn" placeholder="Optional description shown on public join page" />
      </div>

      <div className="md:col-span-2">
        <label className="text-brand-primary mb-1 block text-xs font-semibold">
          {isAr ? "الوصف (عربي)" : "Description (Arabic)"}
        </label>
        <Input name="descriptionAr" placeholder="وصف اختياري يظهر في صفحة الانضمام" />
      </div>

      <div className="md:col-span-2">
        <Button type="submit" variant="primary" disabled={pending}>
          {pending
            ? isAr
              ? "جارٍ الحفظ..."
              : "Creating..."
            : isAr
              ? "إنشاء دورة تقديم"
              : "Create Recruitment Cycle"}
        </Button>
      </div>
    </form>
  );
}

export function CycleStatusForm({
  locale,
  cycleId,
  currentStatus,
}: {
  locale: Locale;
  cycleId: string;
  currentStatus: string;
}) {
  const isAr = locale === "ar";
  const [state, action, pending] = useActionState(updateCycleStatusAction, INITIAL);

  return (
    <form action={action} className="flex flex-wrap items-center gap-2">
      <input type="hidden" name="locale" value={locale} />
      <input type="hidden" name="cycleId" value={cycleId} />
      <select
        name="status"
        defaultValue={currentStatus}
        className="border-input bg-background text-foreground focus:border-brand-accent h-8 rounded-md border px-2 text-xs focus:outline-none"
      >
        <option value="DRAFT">DRAFT</option>
        <option value="SCHEDULED">SCHEDULED</option>
        <option value="OPEN">OPEN</option>
        <option value="CLOSED">CLOSED</option>
        <option value="COMPLETED">COMPLETED</option>
        <option value="CANCELLED">CANCELLED</option>
      </select>
      <Button type="submit" size="sm" variant="outline" disabled={pending}>
        {isAr ? "تحديث" : "Update"}
      </Button>
      {state.status === "error" && state.message ? (
        <span className="text-danger text-xs">{state.message}</span>
      ) : null}
    </form>
  );
}
