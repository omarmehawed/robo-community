"use client";

import { useActionState } from "react";
import { FormDialog, FormDialogFooter, useFormDialogSuccess } from "@/components/shared";
import { Alert, Button, Input, Label } from "@/components/ui";
import { type Locale } from "@/i18n";
import {
  createTaskAction,
  reviewTaskSubmissionAction,
  type TasksActionState,
} from "@/modules/tasks";

const INITIAL: TasksActionState = { status: "idle" };
const SELECT_CLS =
  "border-input bg-background text-foreground focus:border-brand-accent h-10 w-full rounded-md border px-3 text-sm focus:outline-none";

export function CreateTaskForm({
  locale,
  members,
  committees,
  onCancel,
  onSuccess,
}: {
  locale: Locale;
  members: Array<{ id: string; memberCode: string; fullNameEn: string; fullNameAr: string }>;
  committees: Array<{ id: string; code: string; nameEn: string; nameAr: string }>;
  onCancel?: () => void;
  onSuccess?: () => void;
}) {
  const isAr = locale === "ar";
  const [state, action, pending] = useActionState(createTaskAction, INITIAL);

  useFormDialogSuccess(state.status, onSuccess);

  return (
    <form action={action} className="flex flex-col gap-4">
      <input type="hidden" name="locale" value={locale} />
      {state.status === "error" && state.message ? (
        <Alert variant="danger">{state.message}</Alert>
      ) : null}

      <div className="grid gap-3 md:grid-cols-2">
        <div className="flex flex-col gap-1.5 text-start md:col-span-2">
          <Label htmlFor="task-title" required>
            {isAr ? "عنوان المهمة" : "Task Title"}
          </Label>
          <Input id="task-title" name="title" required />
        </div>

        <div className="flex flex-col gap-1.5 text-start md:col-span-2">
          <Label htmlFor="task-desc" required>
            {isAr ? "الوصف" : "Description"}
          </Label>
          <textarea
            id="task-desc"
            name="description"
            rows={3}
            required
            className="border-input bg-background text-foreground focus:border-brand-accent w-full rounded-md border px-3 py-2 text-sm focus:outline-none"
          />
        </div>

        <div className="flex flex-col gap-1.5 text-start">
          <Label htmlFor="task-category" required>
            {isAr ? "التصنيف" : "Category"}
          </Label>
          <Input id="task-category" name="category" defaultValue="TECHNICAL" required />
        </div>

        <div className="flex flex-col gap-1.5 text-start">
          <Label htmlFor="task-priority">{isAr ? "الأولوية" : "Priority"}</Label>
          <select id="task-priority" name="priority" defaultValue="MEDIUM" className={SELECT_CLS}>
            <option value="LOW">LOW</option>
            <option value="MEDIUM">MEDIUM</option>
            <option value="HIGH">HIGH</option>
            <option value="URGENT">URGENT</option>
          </select>
        </div>

        <div className="flex flex-col gap-1.5 text-start">
          <Label htmlFor="task-due">
            {isAr ? "تاريخ الاستحقاق (اختياري)" : "Due Date (Optional)"}
          </Label>
          <Input id="task-due" name="dueAt" type="datetime-local" />
        </div>

        <div className="flex flex-col gap-1.5 text-start">
          <Label htmlFor="task-points">
            {isAr ? "النقاط المقترحة (تُنشأ كمعلّقة)" : "Proposed Points (Creates Pending)"}
          </Label>
          <Input
            id="task-points"
            name="proposedPoints"
            type="number"
            min={0}
            placeholder="e.g. 20"
          />
        </div>

        <div className="flex flex-col gap-1.5 text-start">
          <Label htmlFor="task-committee">{isAr ? "اللجنة" : "Committee"}</Label>
          <select id="task-committee" name="committeeId" defaultValue="" className={SELECT_CLS}>
            <option value="">{isAr ? "بدون لجنة محددة" : "No specific committee"}</option>
            {committees.map((c) => (
              <option key={c.id} value={c.id}>
                {c.code} — {isAr ? c.nameAr : c.nameEn}
              </option>
            ))}
          </select>
          <label className="mt-1 flex items-center gap-2 text-xs">
            <input type="checkbox" name="assignToCommittee" />
            {isAr ? "تعيين لجميع أعضاء اللجنة النشطين" : "Assign to all active committee members"}
          </label>
        </div>

        <div className="flex flex-col gap-1.5 text-start">
          <Label htmlFor="task-members">
            {isAr ? "أعضاء محددون (يمكن اختيار أكثر من عضو)" : "Specific Members (Multi-select)"}
          </Label>
          <select
            id="task-members"
            name="memberIds"
            multiple
            size={4}
            className="border-input bg-background text-foreground w-full rounded-md border p-2 text-xs"
          >
            {members.map((m) => (
              <option key={m.id} value={m.id}>
                {m.memberCode} — {isAr ? m.fullNameAr : m.fullNameEn}
              </option>
            ))}
          </select>
        </div>
      </div>

      <FormDialogFooter
        locale={locale}
        onCancel={onCancel}
        pending={pending}
        submitLabel={isAr ? "إنشاء وتعيين المهمة" : "Create & Assign Task"}
        pendingLabel={isAr ? "جارٍ الإنشاء..." : "Creating..."}
      />
    </form>
  );
}

export function CreateTaskDialog({
  locale,
  members,
  committees,
}: {
  locale: Locale;
  members: Array<{ id: string; memberCode: string; fullNameEn: string; fullNameAr: string }>;
  committees: Array<{ id: string; code: string; nameEn: string; nameAr: string }>;
}) {
  const isAr = locale === "ar";
  return (
    <FormDialog
      locale={locale}
      size="2xl"
      triggerLabel={isAr ? "إنشاء مهمة" : "Create Task"}
      title={isAr ? "إنشاء وتعيين مهمة جديدة" : "Create & Assign New Task"}
      description={
        isAr
          ? "أدخل تفاصيل المهمة وحدد اللجنة أو الأعضاء المعنيين والنقاط المقترحة."
          : "Define the task, priority, due date, proposed points, and target members or committee."
      }
      successMessage={
        isAr ? "تم إنشاء المهمة وتعيينها بنجاح." : "Task created and assigned successfully."
      }
    >
      {({ close, onSuccess }) => (
        <CreateTaskForm
          locale={locale}
          members={members}
          committees={committees}
          onCancel={close}
          onSuccess={() => onSuccess()}
        />
      )}
    </FormDialog>
  );
}

export function ReviewSubmissionForm({
  locale,
  submissionId,
}: {
  locale: Locale;
  submissionId: string;
}) {
  const isAr = locale === "ar";
  const [state, action, pending] = useActionState(reviewTaskSubmissionAction, INITIAL);

  return (
    <form action={action} className="flex flex-wrap items-center gap-2">
      <input type="hidden" name="locale" value={locale} />
      <input type="hidden" name="submissionId" value={submissionId} />
      <Input
        name="feedback"
        placeholder={isAr ? "ملاحظات المراجع" : "Reviewer feedback"}
        className="h-8 w-52 text-xs"
      />
      <Button
        type="submit"
        name="decision"
        value="APPROVED"
        size="sm"
        variant="primary"
        disabled={pending}
      >
        {isAr ? "اعتماد" : "Approve"}
      </Button>
      <Button
        type="submit"
        name="decision"
        value="CHANGES_REQUESTED"
        size="sm"
        variant="outline"
        disabled={pending}
      >
        {isAr ? "طلب تعديل" : "Request Changes"}
      </Button>
      <Button
        type="submit"
        name="decision"
        value="REJECTED"
        size="sm"
        variant="outline"
        disabled={pending}
      >
        {isAr ? "رفض" : "Reject"}
      </Button>
      {state.status === "error" && state.message ? (
        <span className="text-danger text-xs">{state.message}</span>
      ) : null}
    </form>
  );
}
