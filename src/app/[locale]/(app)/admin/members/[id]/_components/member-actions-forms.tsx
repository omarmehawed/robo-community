"use client";

import { ArrowLeftRight, RefreshCw } from "lucide-react";
import { useActionState } from "react";
import { FormDialog, FormDialogFooter, useFormDialogSuccess } from "@/components/shared";
import { Alert, Input, Label } from "@/components/ui";
import { type Locale } from "@/i18n";
import {
  changeMemberStatusAction,
  transferCommitteeAction,
  type MemberActionState,
} from "@/modules/members";

const initialState: MemberActionState = { status: "idle" };

function TransferCommitteeForm({
  locale,
  memberId,
  currentCommitteeId,
  committees,
  onCancel,
  onSuccess,
}: {
  locale: Locale;
  memberId: string;
  currentCommitteeId: string | null;
  committees: { id: string; code: string; nameEn: string; nameAr: string }[];
  onCancel?: () => void;
  onSuccess?: () => void;
}) {
  const [transferState, transferAction, transferPending] = useActionState(
    transferCommitteeAction,
    initialState,
  );
  const isAr = locale === "ar";

  useFormDialogSuccess(transferState.status, onSuccess);

  return (
    <form action={transferAction} className="flex flex-col gap-4">
      <input type="hidden" name="locale" value={locale} />
      <input type="hidden" name="memberId" value={memberId} />

      {transferState.status === "error" && transferState.message ? (
        <Alert variant="danger">{transferState.message}</Alert>
      ) : null}

      <div className="flex flex-col gap-1.5 text-start">
        <Label htmlFor="transfer-committee" required>
          {isAr ? "اللجنة المستهدفة" : "Target Committee"}
        </Label>
        <select
          id="transfer-committee"
          name="targetCommitteeId"
          defaultValue={currentCommitteeId ?? ""}
          className="border-border bg-background text-foreground h-10 rounded-md border px-3 text-sm"
          required
        >
          <option value="">{isAr ? "اختر لجنة..." : "Select committee..."}</option>
          {committees.map((c) => (
            <option key={c.id} value={c.id}>
              {c.code} — {isAr ? c.nameAr : c.nameEn}
            </option>
          ))}
        </select>
      </div>

      <div className="flex flex-col gap-1.5 text-start">
        <Label htmlFor="transfer-reason">
          {isAr ? "سبب النقل (اختياري)" : "Reason (optional)"}
        </Label>
        <Input id="transfer-reason" name="reason" />
      </div>

      <FormDialogFooter
        locale={locale}
        onCancel={onCancel}
        pending={transferPending}
        submitLabel={isAr ? "تأكيد النقل" : "Transfer Committee"}
        pendingLabel={isAr ? "جاري النقل..." : "Transferring..."}
      />
    </form>
  );
}

function UpdateMemberStatusForm({
  locale,
  memberId,
  currentStatus,
  onCancel,
  onSuccess,
}: {
  locale: Locale;
  memberId: string;
  currentStatus: "ACTIVE" | "INACTIVE" | "ALUMNI";
  onCancel?: () => void;
  onSuccess?: () => void;
}) {
  const [statusState, statusAction, statusPending] = useActionState(
    changeMemberStatusAction,
    initialState,
  );
  const isAr = locale === "ar";

  useFormDialogSuccess(statusState.status, onSuccess);

  return (
    <form action={statusAction} className="flex flex-col gap-4">
      <input type="hidden" name="locale" value={locale} />
      <input type="hidden" name="memberId" value={memberId} />

      {statusState.status === "error" && statusState.message ? (
        <Alert variant="danger">{statusState.message}</Alert>
      ) : null}

      <div className="flex flex-col gap-1.5 text-start">
        <Label htmlFor="lifecycle-status" required>
          {isAr ? "الحالة الجديدة" : "New Status"}
        </Label>
        <select
          id="lifecycle-status"
          name="newStatus"
          defaultValue={currentStatus}
          className="border-border bg-background text-foreground h-10 rounded-md border px-3 text-sm"
        >
          <option value="ACTIVE">ACTIVE</option>
          <option value="INACTIVE">INACTIVE</option>
          <option value="ALUMNI">ALUMNI</option>
        </select>
      </div>

      <div className="flex flex-col gap-1.5 text-start">
        <Label htmlFor="lifecycle-reason">{isAr ? "السبب (اختياري)" : "Reason (optional)"}</Label>
        <Input id="lifecycle-reason" name="reason" />
      </div>

      <FormDialogFooter
        locale={locale}
        onCancel={onCancel}
        pending={statusPending}
        submitLabel={isAr ? "تحديث الحالة" : "Update Status"}
        pendingLabel={isAr ? "جاري التحديث..." : "Updating..."}
      />
    </form>
  );
}

export function TransferCommitteeDialog({
  locale,
  memberId,
  currentCommitteeId,
  committees,
}: {
  locale: Locale;
  memberId: string;
  currentCommitteeId: string | null;
  committees: { id: string; code: string; nameEn: string; nameAr: string }[];
}) {
  const isAr = locale === "ar";
  return (
    <FormDialog
      locale={locale}
      size="md"
      triggerLabel={isAr ? "نقل اللجنة" : "Transfer Committee"}
      triggerVariant="primary"
      triggerIcon={<ArrowLeftRight className="h-4 w-4" aria-hidden="true" />}
      title={isAr ? "نقل اللجنة (يحفظ السجل التاريخي)" : "Committee Transfer (Preserves History)"}
      description={
        isAr
          ? "اختر اللجنة المستهدفة وسيتم حفظ عضوية اللجنة السابقة في السجل التاريخي."
          : "Select the target committee. The prior committee assignment will be preserved in history."
      }
      successMessage={
        isAr
          ? "تم نقل اللجنة وحفظ السجل السابق."
          : "Committee transferred; prior history preserved."
      }
    >
      {({ close, onSuccess }) => (
        <TransferCommitteeForm
          locale={locale}
          memberId={memberId}
          currentCommitteeId={currentCommitteeId}
          committees={committees}
          onCancel={close}
          onSuccess={() => onSuccess()}
        />
      )}
    </FormDialog>
  );
}

export function UpdateMemberStatusDialog({
  locale,
  memberId,
  currentStatus,
}: {
  locale: Locale;
  memberId: string;
  currentStatus: "ACTIVE" | "INACTIVE" | "ALUMNI";
}) {
  const isAr = locale === "ar";
  return (
    <FormDialog
      locale={locale}
      size="md"
      triggerLabel={isAr ? "تحديث الحالة" : "Update Status"}
      triggerVariant="outline"
      triggerIcon={<RefreshCw className="h-4 w-4" aria-hidden="true" />}
      title={isAr ? "تغيير حالة العضوية" : "Membership Lifecycle Status"}
      description={
        isAr
          ? "حدّث حالة العضوية الحالية مع تسجيل السبب في سجل الحالات."
          : "Update the member's lifecycle status and record the transition in history."
      }
      successMessage={
        isAr ? "تم تحديث حالة العضوية وتسجيلها." : "Membership status updated and recorded."
      }
    >
      {({ close, onSuccess }) => (
        <UpdateMemberStatusForm
          locale={locale}
          memberId={memberId}
          currentStatus={currentStatus}
          onCancel={close}
          onSuccess={() => onSuccess()}
        />
      )}
    </FormDialog>
  );
}
