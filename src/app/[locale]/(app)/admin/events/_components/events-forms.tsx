"use client";

import { useActionState } from "react";
import { FormDialog, FormDialogFooter, useFormDialogSuccess } from "@/components/shared";
import { Alert, Button, Input, Label } from "@/components/ui";
import { type Locale } from "@/i18n";
import {
  createEventAction,
  type EventsActionState,
  recordAttendanceAction,
  registerMemberForEventAction,
  updateEventStatusAction,
} from "@/modules/events";

const INITIAL: EventsActionState = { status: "idle" };
const SELECT_CLS =
  "border-input bg-background text-foreground focus:border-brand-accent h-10 w-full rounded-md border px-3 text-sm focus:outline-none";

export function CreateEventForm({
  locale,
  onCancel,
  onSuccess,
}: {
  locale: Locale;
  onCancel?: () => void;
  onSuccess?: () => void;
}) {
  const isAr = locale === "ar";
  const [state, action, pending] = useActionState(createEventAction, INITIAL);

  useFormDialogSuccess(state.status, onSuccess);

  return (
    <form action={action} className="flex flex-col gap-4">
      <input type="hidden" name="locale" value={locale} />
      {state.status === "error" && state.message ? (
        <Alert variant="danger">{state.message}</Alert>
      ) : null}

      <div className="grid gap-3 md:grid-cols-2">
        <div className="flex flex-col gap-1.5 text-start">
          <Label htmlFor="ev-slug" required>
            {isAr ? "المعرف (Slug)" : "Slug"}
          </Label>
          <Input id="ev-slug" name="slug" placeholder="robotics-workshop-2026" required />
        </div>

        <div className="flex flex-col gap-1.5 text-start">
          <Label htmlFor="ev-category" required>
            {isAr ? "التصنيف" : "Category"}
          </Label>
          <Input
            id="ev-category"
            name="category"
            defaultValue="WORKSHOP"
            placeholder="WORKSHOP / SEMINAR"
            required
          />
        </div>

        <div className="flex flex-col gap-1.5 text-start">
          <Label htmlFor="ev-title-en" required>
            {isAr ? "عنوان الفعالية (إنجليزي)" : "Event Title (English)"}
          </Label>
          <Input id="ev-title-en" name="titleEn" placeholder="Event Title (English)" required />
        </div>

        <div className="flex flex-col gap-1.5 text-start">
          <Label htmlFor="ev-title-ar" required>
            {isAr ? "عنوان الفعالية (عربي)" : "Event Title (Arabic)"}
          </Label>
          <Input id="ev-title-ar" name="titleAr" placeholder="عنوان الفعالية (عربي)" required />
        </div>

        <div className="flex flex-col gap-1.5 text-start">
          <Label htmlFor="ev-short-en" required>
            {isAr ? "ملخص قصير (إنجليزي)" : "Short Summary (English)"}
          </Label>
          <Input
            id="ev-short-en"
            name="shortDescriptionEn"
            placeholder="Short summary (English)"
            required
          />
        </div>

        <div className="flex flex-col gap-1.5 text-start">
          <Label htmlFor="ev-short-ar" required>
            {isAr ? "ملخص قصير (عربي)" : "Short Summary (Arabic)"}
          </Label>
          <Input
            id="ev-short-ar"
            name="shortDescriptionAr"
            placeholder="ملخص قصير (عربي)"
            required
          />
        </div>

        <div className="flex flex-col gap-1.5 text-start">
          <Label htmlFor="ev-desc-en" required>
            {isAr ? "الوصف الكامل (إنجليزي)" : "Full Description (English)"}
          </Label>
          <Input
            id="ev-desc-en"
            name="descriptionEn"
            placeholder="Full description (English)"
            required
          />
        </div>

        <div className="flex flex-col gap-1.5 text-start">
          <Label htmlFor="ev-desc-ar" required>
            {isAr ? "الوصف الكامل (عربي)" : "Full Description (Arabic)"}
          </Label>
          <Input id="ev-desc-ar" name="descriptionAr" placeholder="الوصف الكامل (عربي)" required />
        </div>

        <div className="flex flex-col gap-1.5 text-start">
          <Label htmlFor="ev-starts" required>
            {isAr ? "تاريخ ووقت البداية" : "Starts At"}
          </Label>
          <Input id="ev-starts" name="startsAt" type="datetime-local" required />
        </div>

        <div className="flex flex-col gap-1.5 text-start">
          <Label htmlFor="ev-ends">
            {isAr ? "تاريخ ووقت النهاية (اختياري)" : "Ends At (Optional)"}
          </Label>
          <Input id="ev-ends" name="endsAt" type="datetime-local" />
        </div>

        <div className="flex flex-col gap-1.5 text-start">
          <Label htmlFor="ev-loc-en" required>
            {isAr ? "المكان (إنجليزي)" : "Location (English)"}
          </Label>
          <Input id="ev-loc-en" name="locationEn" placeholder="Location (English)" required />
        </div>

        <div className="flex flex-col gap-1.5 text-start">
          <Label htmlFor="ev-loc-ar" required>
            {isAr ? "المكان (عربي)" : "Location (Arabic)"}
          </Label>
          <Input id="ev-loc-ar" name="locationAr" placeholder="المكان (عربي)" required />
        </div>

        <div className="flex flex-col gap-1.5 text-start">
          <Label htmlFor="ev-format">{isAr ? "صيغة الفعالية" : "Format"}</Label>
          <select id="ev-format" name="format" defaultValue="PHYSICAL" className={SELECT_CLS}>
            <option value="PHYSICAL">PHYSICAL</option>
            <option value="ONLINE">ONLINE</option>
            <option value="HYBRID">HYBRID</option>
          </select>
        </div>

        <div className="flex flex-col gap-1.5 text-start">
          <Label htmlFor="ev-status">{isAr ? "حالة النشر الأولية" : "Initial Status"}</Label>
          <select id="ev-status" name="status" defaultValue="DRAFT" className={SELECT_CLS}>
            <option value="DRAFT">DRAFT</option>
            <option value="PUBLISHED">PUBLISHED</option>
          </select>
        </div>

        <div className="flex flex-col gap-1.5 text-start">
          <Label htmlFor="ev-capacity">{isAr ? "السعة (اختياري)" : "Capacity (Optional)"}</Label>
          <Input
            id="ev-capacity"
            name="capacity"
            type="number"
            min={1}
            placeholder={isAr ? "مثال: 50" : "e.g. 50"}
          />
        </div>

        <div className="flex flex-col gap-1.5 text-start">
          <Label htmlFor="ev-points">
            {isAr ? "نقاط الحضور (تُنشأ كمعلّقة)" : "Attendance Points (Pending)"}
          </Label>
          <Input
            id="ev-points"
            name="attendancePoints"
            type="number"
            min={0}
            placeholder={isAr ? "مثال: 10" : "e.g. 10"}
          />
        </div>

        <label className="flex items-center gap-2 text-xs md:col-span-2">
          <input type="checkbox" name="isPublic" />
          {isAr
            ? "عرض في صفحة الفعاليات العامة عند النشر"
            : "Show on public Events page when published"}
        </label>
      </div>

      <FormDialogFooter
        locale={locale}
        onCancel={onCancel}
        pending={pending}
        submitLabel={isAr ? "إنشاء فعالية" : "Create Event"}
        pendingLabel={isAr ? "جارٍ الإنشاء..." : "Creating..."}
      />
    </form>
  );
}

export function CreateEventDialog({ locale }: { locale: Locale }) {
  const isAr = locale === "ar";
  return (
    <FormDialog
      locale={locale}
      size="2xl"
      triggerLabel={isAr ? "إنشاء فعالية" : "Create Event"}
      title={isAr ? "إنشاء فعالية جديدة" : "Create New Event"}
      description={
        isAr
          ? "أدخل تفاصيل الفعالية باللغتين العربية والإنجليزية وحدد الموعد والسعة ونقاط الحضور."
          : "Configure bilingual event details, schedule, format, capacity, and optional attendance points."
      }
      successMessage={isAr ? "تم إنشاء الفعالية بنجاح." : "Event created successfully."}
    >
      {({ close, onSuccess }) => (
        <CreateEventForm locale={locale} onCancel={close} onSuccess={() => onSuccess()} />
      )}
    </FormDialog>
  );
}

export function UpdateEventStatusForm({
  locale,
  eventId,
  currentStatus,
  isPublic,
}: {
  locale: Locale;
  eventId: string;
  currentStatus: string;
  isPublic: boolean;
}) {
  const isAr = locale === "ar";
  const [state, action, pending] = useActionState(updateEventStatusAction, INITIAL);

  return (
    <form action={action} className="flex flex-wrap items-center gap-2">
      <input type="hidden" name="locale" value={locale} />
      <input type="hidden" name="eventId" value={eventId} />
      <select
        name="status"
        defaultValue={currentStatus}
        className="border-input bg-background text-foreground focus:border-brand-accent h-8 rounded-md border px-2 text-xs focus:outline-none"
      >
        <option value="DRAFT">DRAFT</option>
        <option value="PUBLISHED">PUBLISHED</option>
        <option value="COMPLETED">COMPLETED</option>
        <option value="CANCELLED">CANCELLED</option>
      </select>
      <label className="flex items-center gap-1 text-xs">
        <input type="checkbox" name="isPublic" defaultChecked={isPublic} />
        {isAr ? "عام" : "Public"}
      </label>
      <Button type="submit" size="sm" variant="outline" disabled={pending}>
        {isAr ? "تحديث" : "Update"}
      </Button>
      {state.status === "error" && state.message ? (
        <span className="text-danger text-xs">{state.message}</span>
      ) : null}
    </form>
  );
}

export function RegisterMemberForm({
  locale,
  eventId,
  members,
  onCancel,
  onSuccess,
}: {
  locale: Locale;
  eventId: string;
  members: Array<{ id: string; memberCode: string; fullNameEn: string; fullNameAr: string }>;
  onCancel?: () => void;
  onSuccess?: () => void;
}) {
  const isAr = locale === "ar";
  const [state, action, pending] = useActionState(registerMemberForEventAction, INITIAL);

  useFormDialogSuccess(state.status, onSuccess);

  return (
    <form action={action} className="flex flex-col gap-4">
      <input type="hidden" name="locale" value={locale} />
      <input type="hidden" name="eventId" value={eventId} />
      {state.status === "error" && state.message ? (
        <Alert variant="danger">{state.message}</Alert>
      ) : null}

      <div className="flex flex-col gap-1.5 text-start">
        <Label htmlFor="reg-member" required>
          {isAr ? "العضو" : "Member"}
        </Label>
        <select id="reg-member" name="memberId" required defaultValue="" className={SELECT_CLS}>
          <option value="" disabled>
            {isAr ? "اختر عضواً للتسجيل..." : "Select member to register..."}
          </option>
          {members.map((m) => (
            <option key={m.id} value={m.id}>
              {m.memberCode} — {isAr ? m.fullNameAr : m.fullNameEn}
            </option>
          ))}
        </select>
      </div>

      <FormDialogFooter
        locale={locale}
        onCancel={onCancel}
        pending={pending}
        submitLabel={isAr ? "تسجيل العضو" : "Register Member"}
        pendingLabel={isAr ? "جارٍ التسجيل..." : "Registering..."}
      />
    </form>
  );
}

export function RegisterMemberDialog({
  locale,
  eventId,
  members,
}: {
  locale: Locale;
  eventId: string;
  members: Array<{ id: string; memberCode: string; fullNameEn: string; fullNameAr: string }>;
}) {
  const isAr = locale === "ar";
  return (
    <FormDialog
      locale={locale}
      size="md"
      triggerLabel={isAr ? "تسجيل عضو" : "Register Member"}
      triggerVariant="outline"
      title={isAr ? "تسجيل عضو في الفعالية" : "Register Member for Event"}
      description={
        isAr
          ? "اختر العضو لتسجيله في قائمة المسجلين لهذه الفعالية."
          : "Select a member to add to this event's registration list."
      }
      successMessage={isAr ? "تم تسجيل العضو في الفعالية بنجاح." : "Member registered for event."}
    >
      {({ close, onSuccess }) => (
        <RegisterMemberForm
          locale={locale}
          eventId={eventId}
          members={members}
          onCancel={close}
          onSuccess={() => onSuccess()}
        />
      )}
    </FormDialog>
  );
}

export function ManualAttendanceForm({
  locale,
  eventId,
  members,
  onCancel,
  onSuccess,
}: {
  locale: Locale;
  eventId: string;
  members: Array<{ id: string; memberCode: string; fullNameEn: string; fullNameAr: string }>;
  onCancel?: () => void;
  onSuccess?: () => void;
}) {
  const isAr = locale === "ar";
  const [state, action, pending] = useActionState(recordAttendanceAction, INITIAL);

  useFormDialogSuccess(state.status, onSuccess);

  return (
    <form action={action} className="flex flex-col gap-4">
      <input type="hidden" name="locale" value={locale} />
      <input type="hidden" name="eventId" value={eventId} />
      {state.status === "error" && state.message ? (
        <Alert variant="danger">{state.message}</Alert>
      ) : null}

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5 text-start sm:col-span-2">
          <Label htmlFor="att-member" required>
            {isAr ? "العضو" : "Member"}
          </Label>
          <select id="att-member" name="memberId" required defaultValue="" className={SELECT_CLS}>
            <option value="" disabled>
              {isAr ? "اختر العضو..." : "Select member..."}
            </option>
            {members.map((m) => (
              <option key={m.id} value={m.id}>
                {m.memberCode} — {isAr ? m.fullNameAr : m.fullNameEn}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-col gap-1.5 text-start">
          <Label htmlFor="att-status" required>
            {isAr ? "حالة الحضور" : "Attendance Status"}
          </Label>
          <select id="att-status" name="status" defaultValue="PRESENT" className={SELECT_CLS}>
            <option value="PRESENT">PRESENT</option>
            <option value="LATE">LATE</option>
            <option value="EXCUSED">EXCUSED</option>
            <option value="ABSENT">ABSENT</option>
          </select>
        </div>

        <div className="flex flex-col gap-1.5 text-start">
          <Label htmlFor="att-method" required>
            {isAr ? "طريقة التسجيل" : "Check-In Method"}
          </Label>
          <select
            id="att-method"
            name="method"
            defaultValue="ORGANIZER_CHECKIN"
            className={SELECT_CLS}
          >
            <option value="ORGANIZER_CHECKIN">
              {isAr ? "تسجيل المنظم" : "Organizer Check-In"}
            </option>
            <option value="MANUAL">{isAr ? "إدخال يدوي" : "Manual Entry"}</option>
          </select>
        </div>

        <div className="flex flex-col gap-1.5 text-start sm:col-span-2">
          <Label htmlFor="att-reason">
            {isAr ? "سبب التعديل (عند التصحيح فقط)" : "Correction Reason (if correcting)"}
          </Label>
          <Input
            id="att-reason"
            name="correctionReason"
            placeholder={isAr ? "سبب التعديل (عند التحديث فقط)" : "Reason (if correcting)"}
          />
        </div>
      </div>

      <FormDialogFooter
        locale={locale}
        onCancel={onCancel}
        pending={pending}
        submitLabel={isAr ? "تسجيل / تحديث الحضور" : "Record / Update Attendance"}
        pendingLabel={isAr ? "جارٍ التسجيل..." : "Recording..."}
      />
    </form>
  );
}

export function ManualAttendanceDialog({
  locale,
  eventId,
  members,
}: {
  locale: Locale;
  eventId: string;
  members: Array<{ id: string; memberCode: string; fullNameEn: string; fullNameAr: string }>;
}) {
  const isAr = locale === "ar";
  return (
    <FormDialog
      locale={locale}
      size="lg"
      triggerLabel={isAr ? "تسجيل الحضور" : "Record Attendance"}
      triggerVariant="primary"
      title={isAr ? "تسجيل الحضور اليدوي / المنظم" : "Record Manual / Organizer Attendance"}
      description={
        isAr
          ? "سجّل حضور العضو أو صحّح سجل حضور سابق مع حفظ سجل التصحيحات."
          : "Record member check-in or update an existing attendance status with auditable correction logs."
      }
      successMessage={isAr ? "تم تسجيل الحضور بنجاح." : "Attendance recorded successfully."}
    >
      {({ close, onSuccess }) => (
        <ManualAttendanceForm
          locale={locale}
          eventId={eventId}
          members={members}
          onCancel={close}
          onSuccess={() => onSuccess()}
        />
      )}
    </FormDialog>
  );
}
