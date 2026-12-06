"use client";

import { useActionState } from "react";
import { Alert, Button, Input } from "@/components/ui";
import { type Locale } from "@/i18n";
import {
  onboardApplicantAction,
  recordEvaluationAction,
  type RecruitmentActionState,
  scheduleInterviewAction,
  updateApplicationStatusAction,
} from "@/modules/recruitment";

const INITIAL: RecruitmentActionState = { status: "idle" };

export function ApplicationStatusForm({
  locale,
  applicationId,
  currentStatus,
}: {
  locale: Locale;
  applicationId: string;
  currentStatus: string;
}) {
  const isAr = locale === "ar";
  const [state, action, pending] = useActionState(updateApplicationStatusAction, INITIAL);

  return (
    <form action={action} className="flex flex-col gap-3">
      <input type="hidden" name="locale" value={locale} />
      <input type="hidden" name="applicationId" value={applicationId} />
      {state.status === "error" && state.message ? (
        <Alert variant="danger">{state.message}</Alert>
      ) : null}
      {state.status === "success" ? (
        <Alert variant="success">{isAr ? "تم تحديث الحالة." : "Status updated."}</Alert>
      ) : null}

      <div className="grid gap-3 md:grid-cols-2">
        <select
          name="newStatus"
          defaultValue={currentStatus}
          className="border-input bg-background text-foreground focus:border-brand-accent h-10 w-full rounded-md border px-3 text-sm focus:outline-none"
        >
          <option value="SUBMITTED">SUBMITTED</option>
          <option value="UNDER_REVIEW">UNDER_REVIEW</option>
          <option value="SHORTLISTED">SHORTLISTED</option>
          <option value="INTERVIEW_SCHEDULED">INTERVIEW_SCHEDULED</option>
          <option value="INTERVIEW_COMPLETED">INTERVIEW_COMPLETED</option>
          <option value="ACCEPTED">ACCEPTED</option>
          <option value="REJECTED">REJECTED</option>
          <option value="WITHDRAWN">WITHDRAWN</option>
        </select>
        <Input name="note" placeholder={isAr ? "ملاحظة داخلية (اختياري)" : "Internal note"} />
      </div>
      <div>
        <Button type="submit" variant="primary" size="sm" disabled={pending}>
          {isAr ? "تحديث حالة الطلب" : "Update Application Status"}
        </Button>
      </div>
    </form>
  );
}

export function EvaluationForm({
  locale,
  applicationId,
}: {
  locale: Locale;
  applicationId: string;
}) {
  const isAr = locale === "ar";
  const [state, action, pending] = useActionState(recordEvaluationAction, INITIAL);

  return (
    <form action={action} className="flex flex-col gap-3">
      <input type="hidden" name="locale" value={locale} />
      <input type="hidden" name="applicationId" value={applicationId} />
      {state.status === "error" && state.message ? (
        <Alert variant="danger">{state.message}</Alert>
      ) : null}
      {state.status === "success" ? (
        <Alert variant="success">{isAr ? "تم حفظ التقييم." : "Evaluation saved."}</Alert>
      ) : null}

      <Input
        name="overallAssessment"
        placeholder={isAr ? "التقييم العام (مثال: قوي تقنياً)" : "Overall assessment summary"}
        required
      />
      <Input name="privateNotes" placeholder={isAr ? "ملاحظات خاصة للمراجع" : "Private notes"} />
      <div>
        <Button type="submit" variant="outline" size="sm" disabled={pending}>
          {isAr ? "تسجيل التقييم" : "Record Evaluation"}
        </Button>
      </div>
    </form>
  );
}

export function InterviewScheduleForm({
  locale,
  applicationId,
}: {
  locale: Locale;
  applicationId: string;
}) {
  const isAr = locale === "ar";
  const [state, action, pending] = useActionState(scheduleInterviewAction, INITIAL);

  return (
    <form action={action} className="flex flex-col gap-3">
      <input type="hidden" name="locale" value={locale} />
      <input type="hidden" name="applicationId" value={applicationId} />
      {state.status === "error" && state.message ? (
        <Alert variant="danger">{state.message}</Alert>
      ) : null}
      {state.status === "success" ? (
        <Alert variant="success">{isAr ? "تمت جدولة المقابلة." : "Interview scheduled."}</Alert>
      ) : null}

      <div className="grid gap-3 md:grid-cols-2">
        <Input name="scheduledAt" type="datetime-local" required />
        <Input
          name="locationOrMeeting"
          placeholder={isAr ? "المكان أو رابط المقابلة" : "Room / Meeting link"}
          required
        />
      </div>
      <Input name="privateNotes" placeholder={isAr ? "ملاحظات المقابلة" : "Interview notes"} />
      <div>
        <Button type="submit" variant="outline" size="sm" disabled={pending}>
          {isAr ? "جدولة المقابلة" : "Schedule Interview"}
        </Button>
      </div>
    </form>
  );
}

export function OnboardApplicantForm({
  locale,
  applicationId,
}: {
  locale: Locale;
  applicationId: string;
}) {
  const isAr = locale === "ar";
  const [state, action, pending] = useActionState(onboardApplicantAction, INITIAL);

  return (
    <form action={action} className="flex flex-wrap items-center gap-3">
      <input type="hidden" name="locale" value={locale} />
      <input type="hidden" name="applicationId" value={applicationId} />
      <Input
        name="memberCode"
        placeholder={isAr ? "رمز العضو (مثال: ROBO-2026-042)" : "Member code (e.g. ROBO-2026-042)"}
        className="max-w-xs"
        required
      />
      <Button type="submit" variant="primary" disabled={pending}>
        {pending
          ? isAr
            ? "جارٍ الضم..."
            : "Onboarding..."
          : isAr
            ? "ضم المتقدم كعضو رسمي"
            : "Onboard Accepted Applicant"}
      </Button>
      {state.status === "error" && state.message ? (
        <div className="w-full">
          <Alert variant="danger">{state.message}</Alert>
        </div>
      ) : null}
      {state.status === "success" ? (
        <div className="w-full">
          <Alert variant="success">
            {isAr
              ? "تم إنشاء سجل العضو وتعيين اللجنة بنجاح."
              : "Member record created and committee assigned successfully."}
          </Alert>
        </div>
      ) : null}
    </form>
  );
}
