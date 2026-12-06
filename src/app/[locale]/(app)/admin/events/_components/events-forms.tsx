"use client";

import { useActionState } from "react";
import { Alert, Button, Input } from "@/components/ui";
import { type Locale } from "@/i18n";
import {
  createEventAction,
  type EventsActionState,
  recordAttendanceAction,
  registerMemberForEventAction,
  updateEventStatusAction,
} from "@/modules/events";

const INITIAL: EventsActionState = { status: "idle" };

export function CreateEventForm({ locale }: { locale: Locale }) {
  const isAr = locale === "ar";
  const [state, action, pending] = useActionState(createEventAction, INITIAL);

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
            {isAr ? "تم إنشاء الفعالية بنجاح." : "Event created successfully."}
          </Alert>
        </div>
      ) : null}

      <Input name="slug" placeholder="robotics-workshop-2026" required />
      <Input name="category" defaultValue="WORKSHOP" placeholder="WORKSHOP / SEMINAR" required />
      <Input name="titleEn" placeholder="Event Title (English)" required />
      <Input name="titleAr" placeholder="عنوان الفعالية (عربي)" required />
      <Input name="shortDescriptionEn" placeholder="Short summary (English)" required />
      <Input name="shortDescriptionAr" placeholder="ملخص قصير (عربي)" required />
      <Input name="descriptionEn" placeholder="Full description (English)" required />
      <Input name="descriptionAr" placeholder="الوصف الكامل (عربي)" required />
      <Input name="startsAt" type="datetime-local" required />
      <Input name="endsAt" type="datetime-local" />
      <Input name="locationEn" placeholder="Location (English)" required />
      <Input name="locationAr" placeholder="المكان (عربي)" required />

      <select
        name="format"
        defaultValue="PHYSICAL"
        className="border-input bg-background text-foreground focus:border-brand-accent h-10 w-full rounded-md border px-3 text-sm focus:outline-none"
      >
        <option value="PHYSICAL">PHYSICAL</option>
        <option value="ONLINE">ONLINE</option>
        <option value="HYBRID">HYBRID</option>
      </select>

      <select
        name="status"
        defaultValue="DRAFT"
        className="border-input bg-background text-foreground focus:border-brand-accent h-10 w-full rounded-md border px-3 text-sm focus:outline-none"
      >
        <option value="DRAFT">DRAFT</option>
        <option value="PUBLISHED">PUBLISHED</option>
      </select>

      <Input
        name="capacity"
        type="number"
        min={1}
        placeholder={isAr ? "السعة (اختياري)" : "Capacity (optional)"}
      />
      <Input
        name="attendancePoints"
        type="number"
        min={0}
        placeholder={isAr ? "نقاط الحضور (تُنشأ كمعلّقة)" : "Attendance points (Pending)"}
      />

      <label className="flex items-center gap-2 text-xs md:col-span-2">
        <input type="checkbox" name="isPublic" />
        {isAr
          ? "عرض في صفحة الفعاليات العامة عند النشر"
          : "Show on public Events page when published"}
      </label>

      <div className="md:col-span-2">
        <Button type="submit" variant="primary" size="sm" disabled={pending}>
          {pending
            ? isAr
              ? "جارٍ الإنشاء..."
              : "Creating..."
            : isAr
              ? "إنشاء فعالية"
              : "Create Event"}
        </Button>
      </div>
    </form>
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
}: {
  locale: Locale;
  eventId: string;
  members: Array<{ id: string; memberCode: string; fullNameEn: string; fullNameAr: string }>;
}) {
  const isAr = locale === "ar";
  const [state, action, pending] = useActionState(registerMemberForEventAction, INITIAL);

  return (
    <form action={action} className="flex flex-wrap items-center gap-2">
      <input type="hidden" name="locale" value={locale} />
      <input type="hidden" name="eventId" value={eventId} />
      <select
        name="memberId"
        required
        defaultValue=""
        className="border-input bg-background text-foreground focus:border-brand-accent h-9 max-w-xs rounded-md border px-3 text-sm focus:outline-none"
      >
        <option value="" disabled>
          {isAr ? "اختر عضواً للتسجيل..." : "Select member to register..."}
        </option>
        {members.map((m) => (
          <option key={m.id} value={m.id}>
            {m.memberCode} — {isAr ? m.fullNameAr : m.fullNameEn}
          </option>
        ))}
      </select>
      <Button type="submit" size="sm" variant="outline" disabled={pending}>
        {isAr ? "تسجيل العضو" : "Register Member"}
      </Button>
      {state.status === "error" && state.message ? (
        <span className="text-danger text-xs">{state.message}</span>
      ) : null}
    </form>
  );
}

export function ManualAttendanceForm({
  locale,
  eventId,
  members,
}: {
  locale: Locale;
  eventId: string;
  members: Array<{ id: string; memberCode: string; fullNameEn: string; fullNameAr: string }>;
}) {
  const isAr = locale === "ar";
  const [state, action, pending] = useActionState(recordAttendanceAction, INITIAL);

  return (
    <form action={action} className="grid gap-3 md:grid-cols-4">
      <input type="hidden" name="locale" value={locale} />
      <input type="hidden" name="eventId" value={eventId} />
      {state.status === "error" && state.message ? (
        <div className="md:col-span-4">
          <Alert variant="danger">{state.message}</Alert>
        </div>
      ) : null}
      {state.status === "success" ? (
        <div className="md:col-span-4">
          <Alert variant="success">
            {isAr ? "تم تسجيل الحضور بنجاح." : "Attendance recorded successfully."}
          </Alert>
        </div>
      ) : null}

      <select
        name="memberId"
        required
        defaultValue=""
        className="border-input bg-background text-foreground focus:border-brand-accent h-10 w-full rounded-md border px-3 text-sm focus:outline-none"
      >
        <option value="" disabled>
          {isAr ? "اختر العضو..." : "Select member..."}
        </option>
        {members.map((m) => (
          <option key={m.id} value={m.id}>
            {m.memberCode} — {isAr ? m.fullNameAr : m.fullNameEn}
          </option>
        ))}
      </select>

      <select
        name="status"
        defaultValue="PRESENT"
        className="border-input bg-background text-foreground focus:border-brand-accent h-10 w-full rounded-md border px-3 text-sm focus:outline-none"
      >
        <option value="PRESENT">PRESENT</option>
        <option value="LATE">LATE</option>
        <option value="EXCUSED">EXCUSED</option>
        <option value="ABSENT">ABSENT</option>
      </select>

      <select
        name="method"
        defaultValue="ORGANIZER_CHECKIN"
        className="border-input bg-background text-foreground focus:border-brand-accent h-10 w-full rounded-md border px-3 text-sm focus:outline-none"
      >
        <option value="ORGANIZER_CHECKIN">{isAr ? "تسجيل المنظم" : "Organizer Check-In"}</option>
        <option value="MANUAL">{isAr ? "إدخال يدوي" : "Manual Entry"}</option>
      </select>

      <Input
        name="correctionReason"
        placeholder={isAr ? "سبب التعديل (عند التحديث فقط)" : "Reason (if correcting)"}
      />

      <div className="md:col-span-4">
        <Button type="submit" variant="primary" size="sm" disabled={pending}>
          {isAr ? "تسجيل / تحديث الحضور" : "Record / Update Attendance"}
        </Button>
      </div>
    </form>
  );
}
