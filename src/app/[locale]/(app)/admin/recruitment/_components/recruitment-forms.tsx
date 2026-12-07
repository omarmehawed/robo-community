"use client";

import { useActionState } from "react";
import { FormDialog, FormDialogFooter, useFormDialogSuccess } from "@/components/shared";
import { Alert, Button, Input, Label } from "@/components/ui";
import { type Locale } from "@/i18n";
import {
  createCycleAction,
  type RecruitmentActionState,
  updateCycleStatusAction,
} from "@/modules/recruitment";

const INITIAL: RecruitmentActionState = { status: "idle" };

export function CreateCycleForm({
  locale,
  onCancel,
  onSuccess,
}: {
  locale: Locale;
  onCancel?: () => void;
  onSuccess?: () => void;
}) {
  const isAr = locale === "ar";
  const [state, action, pending] = useActionState(createCycleAction, INITIAL);

  useFormDialogSuccess(state.status, onSuccess);

  return (
    <form action={action} className="flex flex-col gap-4">
      <input type="hidden" name="locale" value={locale} />
      {state.status === "error" && state.message ? (
        <Alert variant="danger">{state.message}</Alert>
      ) : null}

      <div className="grid gap-3 md:grid-cols-2">
        <div className="flex flex-col gap-1.5 text-start">
          <Label htmlFor="cycle-slug" required>
            {isAr ? "المعرف (Slug)" : "Slug"}
          </Label>
          <Input id="cycle-slug" name="slug" placeholder="fall-2026" required />
        </div>

        <div className="flex flex-col gap-1.5 text-start">
          <Label htmlFor="cycle-status">{isAr ? "الحالة الأولية" : "Initial Status"}</Label>
          <select
            id="cycle-status"
            name="status"
            defaultValue="DRAFT"
            className="border-input bg-background text-foreground focus:border-brand-accent h-10 w-full rounded-md border px-3 text-sm focus:outline-none"
          >
            <option value="DRAFT">{isAr ? "مسودة" : "Draft"}</option>
            <option value="OPEN">{isAr ? "مفتوحة" : "Open"}</option>
            <option value="CLOSED">{isAr ? "مغلقة" : "Closed"}</option>
          </select>
        </div>

        <div className="flex flex-col gap-1.5 text-start">
          <Label htmlFor="cycle-title-en" required>
            {isAr ? "العنوان (إنجليزي)" : "Title (English)"}
          </Label>
          <Input id="cycle-title-en" name="titleEn" placeholder="Fall 2026 Recruitment" required />
        </div>

        <div className="flex flex-col gap-1.5 text-start">
          <Label htmlFor="cycle-title-ar" required>
            {isAr ? "العنوان (عربي)" : "Title (Arabic)"}
          </Label>
          <Input id="cycle-title-ar" name="titleAr" placeholder="تقديم خريف 2026" required />
        </div>

        <div className="flex flex-col gap-1.5 text-start">
          <Label htmlFor="cycle-opens">
            {isAr ? "تاريخ الفتح (اختياري)" : "Opens At (Optional)"}
          </Label>
          <Input id="cycle-opens" name="opensAt" type="datetime-local" />
        </div>

        <div className="flex flex-col gap-1.5 text-start">
          <Label htmlFor="cycle-closes">
            {isAr ? "تاريخ الإغلاق (اختياري)" : "Closes At (Optional)"}
          </Label>
          <Input id="cycle-closes" name="closesAt" type="datetime-local" />
        </div>

        <div className="flex flex-col gap-1.5 text-start md:col-span-2">
          <Label htmlFor="cycle-desc-en">
            {isAr ? "الوصف (إنجليزي)" : "Description (English)"}
          </Label>
          <Input
            id="cycle-desc-en"
            name="descriptionEn"
            placeholder="Optional description shown on public join page"
          />
        </div>

        <div className="flex flex-col gap-1.5 text-start md:col-span-2">
          <Label htmlFor="cycle-desc-ar">{isAr ? "الوصف (عربي)" : "Description (Arabic)"}</Label>
          <Input
            id="cycle-desc-ar"
            name="descriptionAr"
            placeholder="وصف اختياري يظهر في صفحة الانضمام"
          />
        </div>
      </div>

      <FormDialogFooter
        locale={locale}
        onCancel={onCancel}
        pending={pending}
        submitLabel={isAr ? "إنشاء دورة تقديم" : "Create Recruitment Cycle"}
        pendingLabel={isAr ? "جارٍ الحفظ..." : "Creating..."}
      />
    </form>
  );
}

export function CreateCycleDialog({ locale }: { locale: Locale }) {
  const isAr = locale === "ar";
  return (
    <FormDialog
      locale={locale}
      size="xl"
      triggerLabel={isAr ? "دورة تقديم جديدة" : "New Recruitment Cycle"}
      title={isAr ? "إنشاء دورة تقديم جديدة" : "Create New Recruitment Cycle"}
      description={
        isAr
          ? "حدد اسم الدورة والفترة الزمنية والحالة الأولية."
          : "Configure the cycle slug, bilingual titles, schedule window, and initial status."
      }
      successMessage={
        isAr ? "تم إنشاء دورة التقديم بنجاح." : "Recruitment cycle created successfully."
      }
    >
      {({ close, onSuccess }) => (
        <CreateCycleForm locale={locale} onCancel={close} onSuccess={() => onSuccess()} />
      )}
    </FormDialog>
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
