"use client";

import { useActionState } from "react";
import { Alert, Button, Input } from "@/components/ui";
import { type Locale } from "@/i18n";
import { startTaskAction, submitTaskWorkAction, type TasksActionState } from "@/modules/tasks";

const INITIAL: TasksActionState = { status: "idle" };

export function StartTaskButton({
  locale,
  assignmentId,
}: {
  locale: Locale;
  assignmentId: string;
}) {
  const isAr = locale === "ar";
  const [state, action, pending] = useActionState(startTaskAction, INITIAL);

  return (
    <form action={action} className="flex items-center gap-3">
      <input type="hidden" name="locale" value={locale} />
      <input type="hidden" name="assignmentId" value={assignmentId} />
      <Button type="submit" variant="outline" size="sm" disabled={pending}>
        {isAr ? "بدء العمل على المهمة" : "Mark In Progress"}
      </Button>
      {state.status === "error" && state.message ? (
        <span className="text-danger text-xs">{state.message}</span>
      ) : null}
    </form>
  );
}

export function SubmitWorkForm({ locale, assignmentId }: { locale: Locale; assignmentId: string }) {
  const isAr = locale === "ar";
  const [state, action, pending] = useActionState(submitTaskWorkAction, INITIAL);

  return (
    <form action={action} className="flex flex-col gap-3">
      <input type="hidden" name="locale" value={locale} />
      <input type="hidden" name="assignmentId" value={assignmentId} />
      {state.status === "error" && state.message ? (
        <Alert variant="danger">{state.message}</Alert>
      ) : null}
      {state.status === "success" ? (
        <Alert variant="success">
          {isAr ? "تم إرسال التسليم للمراجعة." : "Submission sent for review."}
        </Alert>
      ) : null}

      <div>
        <label className="text-brand-primary mb-1 block text-xs font-semibold">
          {isAr ? "ملخص العمل المنجز *" : "Work Summary *"}
        </label>
        <textarea
          name="description"
          rows={4}
          required
          className="border-input bg-background text-foreground focus:border-brand-accent w-full rounded-md border px-3 py-2 text-sm focus:outline-none"
        />
      </div>

      <div>
        <label className="text-brand-primary mb-1 block text-xs font-semibold">
          {isAr ? "رابط الدليل / المستودع (اختياري)" : "Evidence / Repo URL (Optional)"}
        </label>
        <Input name="evidenceUrl" type="url" placeholder="https://..." />
      </div>

      <div>
        <Button type="submit" variant="primary" size="sm" disabled={pending}>
          {pending
            ? isAr
              ? "جارٍ الإرسال..."
              : "Submitting..."
            : isAr
              ? "إرسال التسليم"
              : "Submit Work"}
        </Button>
      </div>
    </form>
  );
}
