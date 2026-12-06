"use client";

import { useActionState } from "react";
import { Alert, Button, Input } from "@/components/ui";
import { type Locale } from "@/i18n";
import { type RecruitmentActionState, submitPublicApplicationAction } from "@/modules/recruitment";

const INITIAL: RecruitmentActionState = { status: "idle" };

interface PublicApplyFormProps {
  locale: Locale;
  cycleId: string;
  committees: Array<{ id: string; nameEn: string; nameAr: string }>;
}

export function PublicApplyForm({ locale, cycleId, committees }: PublicApplyFormProps) {
  const isAr = locale === "ar";
  const [state, action, pending] = useActionState(submitPublicApplicationAction, INITIAL);

  if (state.status === "success") {
    return (
      <Alert variant="success">
        {isAr
          ? "تم استلام طلب انضمامك بنجاح! سيقوم فريق ROBO بمراجعة طلبك والتواصل معك عبر القنوات الرسمية."
          : "Your application has been received! The ROBO team will review it and follow up through official communication channels."}
      </Alert>
    );
  }

  return (
    <form action={action} className="grid gap-4 md:grid-cols-2">
      <input type="hidden" name="cycleId" value={cycleId} />

      {state.status === "error" && state.message ? (
        <div className="md:col-span-2">
          <Alert variant="danger">{state.message}</Alert>
        </div>
      ) : null}

      <div>
        <label className="text-brand-primary mb-1 block text-xs font-semibold">
          {isAr ? "الاسم الكامل *" : "Full Name *"}
        </label>
        <Input name="applicantFullName" required />
      </div>

      <div>
        <label className="text-brand-primary mb-1 block text-xs font-semibold">
          {isAr ? "البريد الإلكتروني *" : "Email Address *"}
        </label>
        <Input name="applicantEmail" type="email" required />
      </div>

      <div>
        <label className="text-brand-primary mb-1 block text-xs font-semibold">
          {isAr ? "رقم الهاتف *" : "Phone Number *"}
        </label>
        <Input name="applicantPhone" required />
      </div>

      <div>
        <label className="text-brand-primary mb-1 block text-xs font-semibold">
          {isAr ? "اللجنة المفضلة *" : "Preferred Committee *"}
        </label>
        <select
          name="preferredCommitteeId"
          required
          defaultValue=""
          className="border-input bg-background text-foreground focus:border-brand-accent h-10 w-full rounded-md border px-3 text-sm focus:outline-none"
        >
          <option value="" disabled>
            {isAr ? "اختر لجنة..." : "Select a committee..."}
          </option>
          {committees.map((c) => (
            <option key={c.id} value={c.id}>
              {isAr ? c.nameAr : c.nameEn}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label className="text-brand-primary mb-1 block text-xs font-semibold">
          {isAr ? "الجامعة / الكلية" : "University / Faculty"}
        </label>
        <Input name="universityName" />
      </div>

      <div>
        <label className="text-brand-primary mb-1 block text-xs font-semibold">
          {isAr ? "السنة الدراسية" : "Academic Year"}
        </label>
        <Input name="academicYear" />
      </div>

      <div className="md:col-span-2">
        <label className="text-brand-primary mb-1 block text-xs font-semibold">
          {isAr ? "المهارات التقنية أو التنظيمية" : "Technical or Organizational Skills"}
        </label>
        <Input name="skills" />
      </div>

      <div className="md:col-span-2">
        <label className="text-brand-primary mb-1 block text-xs font-semibold">
          {isAr ? "الخبرة السابقة أو المشاريع" : "Previous Experience or Projects"}
        </label>
        <Input name="experience" />
      </div>

      <div className="md:col-span-2">
        <label className="text-brand-primary mb-1 block text-xs font-semibold">
          {isAr ? "لماذا تريد الانضمام إلى ROBO؟ *" : "Why do you want to join ROBO? *"}
        </label>
        <textarea
          name="motivation"
          rows={4}
          required
          className="border-input bg-background text-foreground focus:border-brand-accent w-full rounded-md border px-3 py-2 text-sm focus:outline-none"
        />
      </div>

      <div className="md:col-span-2">
        <label className="text-brand-secondary flex items-start gap-2 text-xs">
          <input type="checkbox" name="consent" required className="mt-0.5" />
          <span>
            {isAr
              ? "أوافق على معالجة بيانات طلبي بشكل خاص من قبل فريق إدارة ROBO لأغراض التقييم والقبول فقط."
              : "I consent to ROBO administrators reviewing my application privately for recruitment and onboarding purposes."}
          </span>
        </label>
      </div>

      <div className="md:col-span-2">
        <Button type="submit" variant="primary" disabled={pending}>
          {pending
            ? isAr
              ? "جارٍ الإرسال..."
              : "Submitting..."
            : isAr
              ? "إرسال طلب الانضمام"
              : "Submit Application"}
        </Button>
      </div>
    </form>
  );
}
