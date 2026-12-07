"use client";

import { CalendarPlus, ClipboardCheck, UserCheck } from "lucide-react";
import { useActionState } from "react";
import { FormDialog, FormDialogFooter, useFormDialogSuccess } from "@/components/shared";
import { Alert, Button, Input, Label } from "@/components/ui";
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
  onCancel,
  onSuccess,
}: {
  locale: Locale;
  applicationId: string;
  onCancel?: () => void;
  onSuccess?: () => void;
}) {
  const isAr = locale === "ar";
  const [state, action, pending] = useActionState(recordEvaluationAction, INITIAL);

  useFormDialogSuccess(state.status, onSuccess);

  return (
    <form action={action} className="flex flex-col gap-4">
      <input type="hidden" name="locale" value={locale} />
      <input type="hidden" name="applicationId" value={applicationId} />
      {state.status === "error" && state.message ? (
        <Alert variant="danger">{state.message}</Alert>
      ) : null}

      <div className="flex flex-col gap-1.5 text-start">
        <Label htmlFor="eval-assessment" required>
          {isAr ? "التقييم العام" : "Overall Assessment"}
        </Label>
        <Input
          id="eval-assessment"
          name="overallAssessment"
          placeholder={isAr ? "مثال: قوي تقنياً ومناسب للجنة" : "Overall assessment summary"}
          required
        />
      </div>

      <div className="flex flex-col gap-1.5 text-start">
        <Label htmlFor="eval-notes">{isAr ? "ملاحظات خاصة للمراجع" : "Private Notes"}</Label>
        <Input
          id="eval-notes"
          name="privateNotes"
          placeholder={isAr ? "ملاحظات داخلية (اختياري)" : "Private reviewer notes (optional)"}
        />
      </div>

      <FormDialogFooter
        locale={locale}
        onCancel={onCancel}
        pending={pending}
        submitLabel={isAr ? "تسجيل التقييم" : "Record Evaluation"}
        pendingLabel={isAr ? "جارٍ الحفظ..." : "Saving..."}
      />
    </form>
  );
}

export function RecordEvaluationDialog({
  locale,
  applicationId,
}: {
  locale: Locale;
  applicationId: string;
}) {
  const isAr = locale === "ar";
  return (
    <FormDialog
      locale={locale}
      size="md"
      triggerLabel={isAr ? "تسجيل التقييم" : "Record Evaluation"}
      triggerVariant="outline"
      triggerIcon={<ClipboardCheck className="h-4 w-4" aria-hidden="true" />}
      title={isAr ? "تسجيل تقييم للمتقدم" : "Record Applicant Evaluation"}
      description={
        isAr
          ? "أضف ملخص التقييم والملاحظات الخاصة لملف هذا المتقدم."
          : "Add an evaluation summary and private reviewer notes for this applicant."
      }
      successMessage={isAr ? "تم حفظ التقييم." : "Evaluation saved."}
    >
      {({ close, onSuccess }) => (
        <EvaluationForm
          locale={locale}
          applicationId={applicationId}
          onCancel={close}
          onSuccess={() => onSuccess()}
        />
      )}
    </FormDialog>
  );
}

export function InterviewScheduleForm({
  locale,
  applicationId,
  onCancel,
  onSuccess,
}: {
  locale: Locale;
  applicationId: string;
  onCancel?: () => void;
  onSuccess?: () => void;
}) {
  const isAr = locale === "ar";
  const [state, action, pending] = useActionState(scheduleInterviewAction, INITIAL);

  useFormDialogSuccess(state.status, onSuccess);

  return (
    <form action={action} className="flex flex-col gap-4">
      <input type="hidden" name="locale" value={locale} />
      <input type="hidden" name="applicationId" value={applicationId} />
      {state.status === "error" && state.message ? (
        <Alert variant="danger">{state.message}</Alert>
      ) : null}

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5 text-start">
          <Label htmlFor="interview-at" required>
            {isAr ? "موعد المقابلة" : "Scheduled Date & Time"}
          </Label>
          <Input id="interview-at" name="scheduledAt" type="datetime-local" required />
        </div>

        <div className="flex flex-col gap-1.5 text-start">
          <Label htmlFor="interview-location" required>
            {isAr ? "المكان أو رابط المقابلة" : "Location / Meeting Link"}
          </Label>
          <Input
            id="interview-location"
            name="locationOrMeeting"
            placeholder={isAr ? "قاعة / رابط الاجتماع" : "Room / Meeting link"}
            required
          />
        </div>
      </div>

      <div className="flex flex-col gap-1.5 text-start">
        <Label htmlFor="interview-notes">{isAr ? "ملاحظات المقابلة" : "Interview Notes"}</Label>
        <Input
          id="interview-notes"
          name="privateNotes"
          placeholder={isAr ? "ملاحظات داخلية (اختياري)" : "Interview notes (optional)"}
        />
      </div>

      <FormDialogFooter
        locale={locale}
        onCancel={onCancel}
        pending={pending}
        submitLabel={isAr ? "جدولة المقابلة" : "Schedule Interview"}
        pendingLabel={isAr ? "جارٍ الجدولة..." : "Scheduling..."}
      />
    </form>
  );
}

export function ScheduleInterviewDialog({
  locale,
  applicationId,
}: {
  locale: Locale;
  applicationId: string;
}) {
  const isAr = locale === "ar";
  return (
    <FormDialog
      locale={locale}
      size="lg"
      triggerLabel={isAr ? "جدولة مقابلة" : "Schedule Interview"}
      triggerVariant="outline"
      triggerIcon={<CalendarPlus className="h-4 w-4" aria-hidden="true" />}
      title={isAr ? "جدولة مقابلة للمتقدم" : "Schedule Applicant Interview"}
      description={
        isAr
          ? "حدد موعد ومكان أو رابط المقابلة مع المتقدم."
          : "Set the date, time, and location or meeting link for this interview."
      }
      successMessage={isAr ? "تمت جدولة المقابلة." : "Interview scheduled."}
    >
      {({ close, onSuccess }) => (
        <InterviewScheduleForm
          locale={locale}
          applicationId={applicationId}
          onCancel={close}
          onSuccess={() => onSuccess()}
        />
      )}
    </FormDialog>
  );
}

export function OnboardApplicantForm({
  locale,
  applicationId,
  onCancel,
  onSuccess,
}: {
  locale: Locale;
  applicationId: string;
  onCancel?: () => void;
  onSuccess?: () => void;
}) {
  const isAr = locale === "ar";
  const [state, action, pending] = useActionState(onboardApplicantAction, INITIAL);

  useFormDialogSuccess(state.status, onSuccess);

  return (
    <form action={action} className="flex flex-col gap-4">
      <input type="hidden" name="locale" value={locale} />
      <input type="hidden" name="applicationId" value={applicationId} />
      {state.status === "error" && state.message ? (
        <Alert variant="danger">{state.message}</Alert>
      ) : null}

      <div className="flex flex-col gap-1.5 text-start">
        <Label htmlFor="onboard-member-code" required>
          {isAr ? "رمز العضوية الجديد" : "New Member Code"}
        </Label>
        <Input
          id="onboard-member-code"
          name="memberCode"
          placeholder={isAr ? "مثال: ROBO-2026-042" : "e.g. ROBO-2026-042"}
          required
        />
      </div>

      <div className="flex flex-col gap-1.5 text-start">
        <Label htmlFor="onboard-username">
          {isAr ? "اسم المستخدم (اختياري)" : "Username (optional)"}
        </Label>
        <Input
          id="onboard-username"
          name="username"
          placeholder={
            isAr
              ? "يُشتق تلقائياً من رمز العضوية إن تُرك فارغاً"
              : "Derived from member code if left blank"
          }
        />
      </div>

      <FormDialogFooter
        locale={locale}
        onCancel={onCancel}
        pending={pending}
        submitLabel={isAr ? "ضم المتقدم كعضو رسمي" : "Onboard Accepted Applicant"}
        pendingLabel={isAr ? "جارٍ الضم..." : "Onboarding..."}
      />
    </form>
  );
}

export function OnboardApplicantDialog({
  locale,
  applicationId,
}: {
  locale: Locale;
  applicationId: string;
}) {
  const isAr = locale === "ar";
  return (
    <FormDialog
      locale={locale}
      size="md"
      triggerLabel={isAr ? "ضم المتقدم" : "Onboard Applicant"}
      triggerVariant="primary"
      triggerIcon={<UserCheck className="h-4 w-4" aria-hidden="true" />}
      title={isAr ? "ضم المتقدم كعضو رسمي" : "Onboard Accepted Applicant"}
      description={
        isAr
          ? "أدخل رمز العضوية الرسمي لإنشاء سجل العضو وتعيين اللجنة المفضلة تلقائياً."
          : "Assign an official member code to create the member record and committee membership."
      }
      successMessage={
        isAr
          ? "تم إنشاء سجل العضو وتعيين اللجنة بنجاح."
          : "Member record created and committee assigned successfully."
      }
    >
      {({ close, onSuccess }) => (
        <OnboardApplicantForm
          locale={locale}
          applicationId={applicationId}
          onCancel={close}
          onSuccess={() => onSuccess()}
        />
      )}
    </FormDialog>
  );
}
