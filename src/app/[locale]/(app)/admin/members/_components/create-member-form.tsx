"use client";

import { useActionState } from "react";
import { FormDialog, FormDialogFooter, useFormDialogSuccess } from "@/components/shared";
import { Alert, Input, Label } from "@/components/ui";
import { type Locale } from "@/i18n";
import { createMemberAction, type MemberActionState } from "@/modules/members";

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
  const [state, formAction, pending] = useActionState(createMemberAction, initialState);
  const isAr = locale === "ar";

  useFormDialogSuccess(state.status, onSuccess);

  return (
    <form action={formAction} className="flex flex-col gap-4">
      <input type="hidden" name="locale" value={locale} />

      {state.status === "error" && state.message ? (
        <Alert variant="danger">{state.message}</Alert>
      ) : null}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5 text-start">
          <Label htmlFor="m-code" required>
            {isAr ? "رقم العضوية" : "Member ID"}
          </Label>
          <Input id="m-code" name="memberCode" placeholder="ROBO-0001" required />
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

        <div className="flex flex-col gap-1.5 text-start">
          <Label htmlFor="m-name-en" required>
            {isAr ? "الاسم الكامل (إنجليزي)" : "Full Name (English)"}
          </Label>
          <Input id="m-name-en" name="fullNameEn" placeholder="Ahmed Hassan" required />
        </div>

        <div className="flex flex-col gap-1.5 text-start">
          <Label htmlFor="m-name-ar" required>
            {isAr ? "الاسم الكامل (عربي)" : "Full Name (Arabic)"}
          </Label>
          <Input id="m-name-ar" name="fullNameAr" placeholder="أحمد حسن" required />
        </div>

        <div className="flex flex-col gap-1.5 text-start">
          <Label htmlFor="m-committee">{isAr ? "اللجنة النشطة" : "Active Committee"}</Label>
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
          <Label htmlFor="m-phone">{isAr ? "رقم الهاتف (خاص)" : "Phone (Private)"}</Label>
          <Input id="m-phone" name="phone" placeholder="+20..." />
        </div>
      </div>

      <FormDialogFooter
        locale={locale}
        onCancel={onCancel}
        pending={pending}
        submitLabel={isAr ? "إنشاء سجل العضو" : "Create Member"}
        pendingLabel={isAr ? "جاري الحفظ..." : "Creating..."}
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
      size="xl"
      triggerLabel={isAr ? "إضافة عضو" : "Add Member"}
      title={isAr ? "إضافة سجل عضو جديد" : "Add New Member Record"}
      description={
        isAr
          ? "أدخل بيانات العضو الأساسية ويمكنك تعيين لجنة نشطة اختيارياً."
          : "Enter the member's details and optionally assign an initial active committee."
      }
      successMessage={isAr ? "تم إنشاء سجل العضو بنجاح." : "Member record created cleanly."}
    >
      {({ close, onSuccess }) => (
        <CreateMemberForm
          locale={locale}
          committees={committees}
          onCancel={close}
          onSuccess={() => onSuccess()}
        />
      )}
    </FormDialog>
  );
}
