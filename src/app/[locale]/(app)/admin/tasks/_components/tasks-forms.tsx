"use client";

import { useActionState } from "react";
import { Alert, Button, Input } from "@/components/ui";
import { type Locale } from "@/i18n";
import {
  createTaskAction,
  reviewTaskSubmissionAction,
  type TasksActionState,
} from "@/modules/tasks";

const INITIAL: TasksActionState = { status: "idle" };

export function CreateTaskForm({
  locale,
  members,
  committees,
}: {
  locale: Locale;
  members: Array<{ id: string; memberCode: string; fullNameEn: string; fullNameAr: string }>;
  committees: Array<{ id: string; code: string; nameEn: string; nameAr: string }>;
}) {
  const isAr = locale === "ar";
  const [state, action, pending] = useActionState(createTaskAction, INITIAL);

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
            {isAr ? "تم إنشاء المهمة وتعيينها بنجاح." : "Task created and assigned successfully."}
          </Alert>
        </div>
      ) : null}

      <div className="md:col-span-2">
        <label className="text-brand-primary mb-1 block text-xs font-semibold">
          {isAr ? "عنوان المهمة *" : "Task Title *"}
        </label>
        <Input name="title" required />
      </div>

      <div className="md:col-span-2">
        <label className="text-brand-primary mb-1 block text-xs font-semibold">
          {isAr ? "الوصف *" : "Description *"}
        </label>
        <textarea
          name="description"
          rows={3}
          required
          className="border-input bg-background text-foreground focus:border-brand-accent w-full rounded-md border px-3 py-2 text-sm focus:outline-none"
        />
      </div>

      <div>
        <label className="text-brand-primary mb-1 block text-xs font-semibold">
          {isAr ? "التصنيف" : "Category"}
        </label>
        <Input name="category" defaultValue="TECHNICAL" required />
      </div>

      <div>
        <label className="text-brand-primary mb-1 block text-xs font-semibold">
          {isAr ? "الأولوية" : "Priority"}
        </label>
        <select
          name="priority"
          defaultValue="MEDIUM"
          className="border-input bg-background text-foreground focus:border-brand-accent h-10 w-full rounded-md border px-3 text-sm focus:outline-none"
        >
          <option value="LOW">LOW</option>
          <option value="MEDIUM">MEDIUM</option>
          <option value="HIGH">HIGH</option>
          <option value="URGENT">URGENT</option>
        </select>
      </div>

      <div>
        <label className="text-brand-primary mb-1 block text-xs font-semibold">
          {isAr ? "تاريخ الاستحقاق (اختياري)" : "Due Date (Optional)"}
        </label>
        <Input name="dueAt" type="datetime-local" />
      </div>

      <div>
        <label className="text-brand-primary mb-1 block text-xs font-semibold">
          {isAr ? "النقاط المقترحة (تُنشأ كمعلّقة)" : "Proposed Points (Creates Pending)"}
        </label>
        <Input name="proposedPoints" type="number" min={0} placeholder="e.g. 20" />
      </div>

      <div>
        <label className="text-brand-primary mb-1 block text-xs font-semibold">
          {isAr ? "اللجنة" : "Committee"}
        </label>
        <select
          name="committeeId"
          defaultValue=""
          className="border-input bg-background text-foreground focus:border-brand-accent h-10 w-full rounded-md border px-3 text-sm focus:outline-none"
        >
          <option value="">{isAr ? "بدون لجنة محددة" : "No specific committee"}</option>
          {committees.map((c) => (
            <option key={c.id} value={c.id}>
              {c.code} — {isAr ? c.nameAr : c.nameEn}
            </option>
          ))}
        </select>
        <label className="mt-2 flex items-center gap-2 text-xs">
          <input type="checkbox" name="assignToCommittee" />
          {isAr ? "تعيين لجميع أعضاء اللجنة النشطين" : "Assign to all active committee members"}
        </label>
      </div>

      <div>
        <label className="text-brand-primary mb-1 block text-xs font-semibold">
          {isAr ? "أعضاء محددون (يمكن اختيار أكثر من عضو)" : "Specific Members (Multi-select)"}
        </label>
        <select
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

      <div className="md:col-span-2">
        <Button type="submit" variant="primary" size="sm" disabled={pending}>
          {pending
            ? isAr
              ? "جارٍ الإنشاء..."
              : "Creating..."
            : isAr
              ? "إنشاء وتعيين المهمة"
              : "Create & Assign Task"}
        </Button>
      </div>
    </form>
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
