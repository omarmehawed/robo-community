"use client";

import { useActionState } from "react";
import {
  FormDialog,
  FormDialogFooter,
  UserMentionPicker,
  useFormDialogSuccess,
} from "@/components/shared";
import { Alert, Label } from "@/components/ui";
import { type Locale } from "@/i18n";
import { createMemberFromUserAction, type MemberActionState } from "@/modules/members";

export interface CreateMemberFormProps {
  locale: Locale;
  committees: { id: string; code: string; nameEn: string; nameAr: string }[];
  onCancel?: () => void;
  onSuccess?: () => void;
}

const initialState: MemberActionState = { status: "idle" };

export function CreateMemberForm({
  locale,
  committees,
  onCancel,
  onSuccess,
}: CreateMemberFormProps) {
  const [state, formAction, pending] = useActionState(createMemberFromUserAction, initialState);
  const isAr = locale === "ar";

  useFormDialogSuccess(state.status, onSuccess);

  return (
    <form action={formAction} className="flex flex-col gap-4">
      <input type="hidden" name="locale" value={locale} />

      {state.status === "error" && state.message ? (
        <Alert variant="danger">{state.message}</Alert>
      ) : null}

      <div className="flex flex-col gap-1.5 text-start">
        <Label required>
          {isAr ? "ابحث واختر المستخدم عبر @" : "Search & Select Existing User (@ Mention)"}
        </Label>
        <UserMentionPicker locale={locale} inputName="userId" required />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5 text-start">
          <Label htmlFor="m-committee">{isAr ? "تعيين في لجنة" : "Assign to Committee"}</Label>
          <select
            id="m-committee"
            name="committeeId"
            className="border-border bg-background text-foreground h-10 rounded-md border px-3 text-sm"
          >
            <option value="">{isAr ? "بدون لجنة حالياً" : "No committee yet"}</option>
            {committees.map((c) => (
              <option key={c.id} value={c.id}>
                {c.code} — {isAr ? c.nameAr : c.nameEn}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-col gap-1.5 text-start">
          <Label htmlFor="m-status">{isAr ? "حالة العضوية" : "Membership Status"}</Label>
          <select
            id="m-status"
            name="status"
            defaultValue="ACTIVE"
            className="border-border bg-background text-foreground h-10 rounded-md border px-3 text-sm"
          >
            <option value="ACTIVE">{isAr ? "نشط (ACTIVE)" : "Active"}</option>
            <option value="INACTIVE">{isAr ? "غير نشط (INACTIVE)" : "Inactive"}</option>
            <option value="ALUMNI">{isAr ? "خريج (ALUMNI)" : "Alumni"}</option>
          </select>
        </div>
      </div>

      <FormDialogFooter
        locale={locale}
        onCancel={onCancel}
        pending={pending}
        submitLabel={isAr ? "إضافة إلى المجتمع" : "Add Member to Community"}
        pendingLabel={isAr ? "جارٍ الإضافة..." : "Adding..."}
      />
    </form>
  );
}

export function CreateMemberDialog({
  locale,
  committees,
}: {
  locale: Locale;
  committees: { id: string; code: string; nameEn: string; nameAr: string }[];
}) {
  const isAr = locale === "ar";

  return (
    <FormDialog
      locale={locale}
      size="lg"
      triggerLabel={isAr ? "إضافة عضو (@)" : "Add Member (@)"}
      title={isAr ? "إضافة عضو من المستخدمين" : "Add Member from Existing Users"}
      description={
        isAr
          ? "اضغط @ أو ابحث عن المستخدم بالاسم أو اسم المستخدم لإضافته وتعيينه في اللجنة."
          : "Click @ or search by name / @username to assign an existing ROBO user as a community member."
      }
    >
      {({ close, onSuccess }) => (
        <CreateMemberForm
          locale={locale}
          committees={committees}
          onCancel={close}
          onSuccess={onSuccess}
        />
      )}
    </FormDialog>
  );
}
