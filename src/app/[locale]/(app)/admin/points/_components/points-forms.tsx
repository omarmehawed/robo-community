"use client";

import { RotateCcw } from "lucide-react";
import { useActionState } from "react";
import { FormDialog, FormDialogFooter, useFormDialogSuccess } from "@/components/shared";
import { Alert, Button, Input, Label } from "@/components/ui";
import { type Locale } from "@/i18n";
import {
  createAchievementAction,
  createCorrectionAction,
  type PointsActionState,
  reviewAchievementAction,
  reviewPointsAction,
  submitPointsAction,
  updateRankDefinitionAction,
} from "@/modules/points";

const INITIAL: PointsActionState = { status: "idle" };
const SELECT_CLS =
  "border-input bg-background text-foreground focus:border-brand-accent h-10 w-full rounded-md border px-3 text-sm focus:outline-none";

export function SubmitPointsForm({
  locale,
  members,
  onCancel,
  onSuccess,
}: {
  locale: Locale;
  members: Array<{ id: string; memberCode: string; fullNameEn: string; fullNameAr: string }>;
  onCancel?: () => void;
  onSuccess?: () => void;
}) {
  const isAr = locale === "ar";
  const [state, action, pending] = useActionState(submitPointsAction, INITIAL);

  useFormDialogSuccess(state.status, onSuccess);

  return (
    <form action={action} className="flex flex-col gap-4">
      <input type="hidden" name="locale" value={locale} />
      <input type="hidden" name="source" value="ACTIVITY" />
      {state.status === "error" && state.message ? (
        <Alert variant="danger">{state.message}</Alert>
      ) : null}

      <div className="flex flex-col gap-3">
        <div className="flex flex-col gap-1.5 text-start">
          <Label htmlFor="pts-member" required>
            {isAr ? "العضو" : "Member"}
          </Label>
          <select id="pts-member" name="memberId" required defaultValue="" className={SELECT_CLS}>
            <option value="" disabled>
              {isAr ? "اختر عضواً..." : "Select member..."}
            </option>
            {members.map((m) => (
              <option key={m.id} value={m.id}>
                {m.memberCode} — {isAr ? m.fullNameAr : m.fullNameEn}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-col gap-1.5 text-start">
          <Label htmlFor="pts-amount" required>
            {isAr ? "النقاط" : "Points Amount"}
          </Label>
          <Input
            id="pts-amount"
            name="amount"
            type="number"
            placeholder={isAr ? "مثال: 25" : "e.g. 25"}
            required
          />
        </div>

        <div className="flex flex-col gap-1.5 text-start">
          <Label htmlFor="pts-reason" required>
            {isAr ? "السبب / المبرر" : "Reason / Justification"}
          </Label>
          <Input
            id="pts-reason"
            name="reason"
            placeholder={isAr ? "السبب / المبرر" : "Reason / justification"}
            required
          />
        </div>
      </div>

      <FormDialogFooter
        locale={locale}
        onCancel={onCancel}
        pending={pending}
        submitLabel={isAr ? "إرسال معاملة نقاط (معلّقة)" : "Submit Pending Points Transaction"}
        pendingLabel={isAr ? "جارٍ الإرسال..." : "Submitting..."}
      />
    </form>
  );
}

export function SubmitPointsDialog({
  locale,
  members,
}: {
  locale: Locale;
  members: Array<{ id: string; memberCode: string; fullNameEn: string; fullNameAr: string }>;
}) {
  const isAr = locale === "ar";
  return (
    <FormDialog
      locale={locale}
      size="md"
      triggerLabel={isAr ? "إضافة نقاط" : "Submit Points"}
      title={isAr ? "إضافة معاملة نقاط" : "Submit Points Transaction"}
      description={
        isAr
          ? "تُنشأ المعاملة بحالة معلّقة (PENDING) حتى يتم اعتمادها في سجل النقاط الموحد."
          : "Creates a pending points transaction that enters the approval queue."
      }
      successMessage={
        isAr
          ? "تم إرسال معاملة النقاط بانتظار الاعتماد."
          : "Points transaction submitted for approval."
      }
    >
      {({ close, onSuccess }) => (
        <SubmitPointsForm
          locale={locale}
          members={members}
          onCancel={close}
          onSuccess={() => onSuccess()}
        />
      )}
    </FormDialog>
  );
}

export function ReviewPointsForm({
  locale,
  transactionId,
}: {
  locale: Locale;
  transactionId: string;
}) {
  const isAr = locale === "ar";
  const [state, action, pending] = useActionState(reviewPointsAction, INITIAL);

  return (
    <form action={action} className="flex flex-wrap items-center gap-2">
      <input type="hidden" name="locale" value={locale} />
      <input type="hidden" name="transactionId" value={transactionId} />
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

export function CorrectionForm({
  locale,
  transactionId,
  memberLabel,
  originalAmount,
  originalReason,
  onCancel,
  onSuccess,
}: {
  locale: Locale;
  transactionId: string;
  memberLabel?: string;
  originalAmount?: number;
  originalReason?: string;
  onCancel?: () => void;
  onSuccess?: () => void;
}) {
  const isAr = locale === "ar";
  const [state, action, pending] = useActionState(createCorrectionAction, INITIAL);

  useFormDialogSuccess(state.status, onSuccess);

  return (
    <form action={action} className="flex flex-col gap-4">
      <input type="hidden" name="locale" value={locale} />
      <input type="hidden" name="relatedTransactionId" value={transactionId} />
      {state.status === "error" && state.message ? (
        <Alert variant="danger">{state.message}</Alert>
      ) : null}

      {memberLabel !== undefined || originalAmount !== undefined ? (
        <div className="border-border bg-surface-secondary rounded-lg border p-3 text-xs">
          <div className="text-brand-primary font-semibold">
            {memberLabel}
            {originalAmount !== undefined
              ? ` · ${originalAmount > 0 ? `+${originalAmount}` : originalAmount} ${isAr ? "نقطة" : "pts"}`
              : ""}
          </div>
          {originalReason ? <p className="text-muted-foreground mt-1">{originalReason}</p> : null}
        </div>
      ) : null}

      <div className="flex flex-col gap-1.5 text-start">
        <Label htmlFor={`corr-delta-${transactionId}`} required>
          {isAr ? "قيمة التصحيح (موجب أو سالب)" : "Correction Delta (positive or negative)"}
        </Label>
        <Input
          id={`corr-delta-${transactionId}`}
          name="deltaAmount"
          type="number"
          placeholder={isAr ? "مثال: -10" : "e.g. -10"}
          required
        />
      </div>

      <div className="flex flex-col gap-1.5 text-start">
        <Label htmlFor={`corr-reason-${transactionId}`} required>
          {isAr ? "سبب التصحيح" : "Correction Reason"}
        </Label>
        <Input
          id={`corr-reason-${transactionId}`}
          name="reason"
          placeholder={isAr ? "اشرح سبب التصحيح التعويضي" : "Explain the compensating correction"}
          required
        />
      </div>

      <FormDialogFooter
        locale={locale}
        onCancel={onCancel}
        pending={pending}
        submitLabel={isAr ? "تسجيل معاملة تصحيح" : "Create Correction"}
        pendingLabel={isAr ? "جارٍ التسجيل..." : "Recording..."}
      />
    </form>
  );
}

export function CorrectionDialog({
  locale,
  transactionId,
  memberLabel,
  originalAmount,
  originalReason,
}: {
  locale: Locale;
  transactionId: string;
  memberLabel: string;
  originalAmount: number;
  originalReason: string;
}) {
  const isAr = locale === "ar";
  return (
    <FormDialog
      locale={locale}
      size="md"
      triggerLabel={isAr ? "تصحيح" : "Correct"}
      triggerVariant="outline"
      triggerSize="sm"
      triggerIcon={<RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />}
      title={isAr ? "إنشاء معاملة تصحيح تعويضية" : "Create Compensating Correction"}
      description={
        isAr
          ? "لا يتم تعديل أو حذف المعاملة الأصلية؛ سيتم إنشاء معاملة CORRECTION جديدة مرتبطة بها."
          : "Original ledger entries are immutable. This creates a linked compensating CORRECTION transaction."
      }
      successMessage={isAr ? "تم تسجيل معاملة التصحيح بنجاح." : "Correction transaction recorded."}
    >
      {({ close, onSuccess }) => (
        <CorrectionForm
          locale={locale}
          transactionId={transactionId}
          memberLabel={memberLabel}
          originalAmount={originalAmount}
          originalReason={originalReason}
          onCancel={close}
          onSuccess={() => onSuccess()}
        />
      )}
    </FormDialog>
  );
}

export function RankConfigForm({
  locale,
  rankKey,
  minApprovedPoints,
  requiredAchievementCount,
  autoPromotionEnabled,
}: {
  locale: Locale;
  rankKey: string;
  minApprovedPoints: number | null;
  requiredAchievementCount: number | null;
  autoPromotionEnabled: boolean;
}) {
  const isAr = locale === "ar";
  const [state, action, pending] = useActionState(updateRankDefinitionAction, INITIAL);

  return (
    <form action={action} className="flex flex-wrap items-center gap-2">
      <input type="hidden" name="locale" value={locale} />
      <input type="hidden" name="key" value={rankKey} />
      <Input
        name="minApprovedPoints"
        type="number"
        min={0}
        defaultValue={minApprovedPoints ?? ""}
        placeholder={isAr ? "غير محدد" : "Unset"}
        className="h-8 w-28 text-xs"
      />
      <Input
        name="requiredAchievementCount"
        type="number"
        min={0}
        defaultValue={requiredAchievementCount ?? ""}
        placeholder={isAr ? "إنجازات" : "Achievements"}
        className="h-8 w-28 text-xs"
      />
      <label className="flex items-center gap-1 text-xs">
        <input type="checkbox" name="autoPromotionEnabled" defaultChecked={autoPromotionEnabled} />
        {isAr ? "ترقية تلقائية" : "Auto"}
      </label>
      <Button type="submit" size="sm" variant="outline" disabled={pending}>
        {isAr ? "حفظ" : "Save"}
      </Button>
      {state.status === "success" ? (
        <span className="text-success text-xs">{isAr ? "تم الحفظ" : "Saved"}</span>
      ) : null}
      {state.status === "error" && state.message ? (
        <span className="text-danger text-xs">{state.message}</span>
      ) : null}
    </form>
  );
}

export function CreateAchievementForm({
  locale,
  members,
  onCancel,
  onSuccess,
}: {
  locale: Locale;
  members: Array<{ id: string; memberCode: string; fullNameEn: string; fullNameAr: string }>;
  onCancel?: () => void;
  onSuccess?: () => void;
}) {
  const isAr = locale === "ar";
  const [state, action, pending] = useActionState(createAchievementAction, INITIAL);

  useFormDialogSuccess(state.status, onSuccess);

  return (
    <form action={action} className="flex flex-col gap-4">
      <input type="hidden" name="locale" value={locale} />
      {state.status === "error" && state.message ? (
        <Alert variant="danger">{state.message}</Alert>
      ) : null}

      <div className="grid gap-3 md:grid-cols-2">
        <div className="flex flex-col gap-1.5 text-start">
          <Label htmlFor="ach-title-en" required>
            {isAr ? "العنوان (إنجليزي)" : "Title (English)"}
          </Label>
          <Input id="ach-title-en" name="titleEn" placeholder="Title (English)" required />
        </div>

        <div className="flex flex-col gap-1.5 text-start">
          <Label htmlFor="ach-title-ar" required>
            {isAr ? "العنوان (عربي)" : "Title (Arabic)"}
          </Label>
          <Input id="ach-title-ar" name="titleAr" placeholder="العنوان (عربي)" required />
        </div>

        <div className="flex flex-col gap-1.5 text-start">
          <Label htmlFor="ach-desc-en" required>
            {isAr ? "الوصف (إنجليزي)" : "Description (English)"}
          </Label>
          <Input
            id="ach-desc-en"
            name="descriptionEn"
            placeholder="Description (English)"
            required
          />
        </div>

        <div className="flex flex-col gap-1.5 text-start">
          <Label htmlFor="ach-desc-ar" required>
            {isAr ? "الوصف (عربي)" : "Description (Arabic)"}
          </Label>
          <Input id="ach-desc-ar" name="descriptionAr" placeholder="الوصف (عربي)" required />
        </div>

        <div className="flex flex-col gap-1.5 text-start">
          <Label htmlFor="ach-category">{isAr ? "التصنيف" : "Category"}</Label>
          <select id="ach-category" name="category" defaultValue="TECHNICAL" className={SELECT_CLS}>
            <option value="TECHNICAL">TECHNICAL</option>
            <option value="COMPETITION">COMPETITION</option>
            <option value="TRAINING">TRAINING</option>
            <option value="COMMUNITY">COMMUNITY</option>
            <option value="ORGANIZATIONAL">ORGANIZATIONAL</option>
          </select>
        </div>

        <div className="flex flex-col gap-1.5 text-start">
          <Label htmlFor="ach-date" required>
            {isAr ? "تاريخ الإنجاز" : "Achievement Date"}
          </Label>
          <Input id="ach-date" name="achievedAt" type="date" required />
        </div>

        <div className="flex flex-col gap-1.5 text-start md:col-span-2">
          <Label htmlFor="ach-member">{isAr ? "العضو (اختياري)" : "Member (Optional)"}</Label>
          <select id="ach-member" name="memberId" defaultValue="" className={SELECT_CLS}>
            <option value="">
              {isAr ? "إنجاز عام للفريق (اختياري)" : "Team-level (optional)"}
            </option>
            {members.map((m) => (
              <option key={m.id} value={m.id}>
                {m.memberCode} — {isAr ? m.fullNameAr : m.fullNameEn}
              </option>
            ))}
          </select>
        </div>

        <label className="flex items-center gap-2 text-xs md:col-span-2">
          <input type="checkbox" name="isPublic" />
          {isAr ? "نشر في صفحة الإنجازات العامة بعد الاعتماد" : "Show publicly after approval"}
        </label>
      </div>

      <FormDialogFooter
        locale={locale}
        onCancel={onCancel}
        pending={pending}
        submitLabel={isAr ? "تسجيل إنجاز" : "Record Achievement"}
        pendingLabel={isAr ? "جارٍ التسجيل..." : "Recording..."}
      />
    </form>
  );
}

export function CreateAchievementDialog({
  locale,
  members,
}: {
  locale: Locale;
  members: Array<{ id: string; memberCode: string; fullNameEn: string; fullNameAr: string }>;
}) {
  const isAr = locale === "ar";
  return (
    <FormDialog
      locale={locale}
      size="xl"
      triggerLabel={isAr ? "إضافة إنجاز" : "Record Achievement"}
      triggerVariant="outline"
      title={isAr ? "إضافة إنجاز جديد" : "Record New Achievement"}
      description={
        isAr
          ? "سجّل إنجازاً للعضو أو للفريق باللغتين العربية والإنجليزية بانتظار الاعتماد."
          : "Record a member or team-level achievement pending approval."
      }
      successMessage={
        isAr ? "تم تسجيل الإنجاز بانتظار الاعتماد." : "Achievement created (pending approval)."
      }
    >
      {({ close, onSuccess }) => (
        <CreateAchievementForm
          locale={locale}
          members={members}
          onCancel={close}
          onSuccess={() => onSuccess()}
        />
      )}
    </FormDialog>
  );
}

export function ReviewAchievementForm({
  locale,
  achievementId,
  isPublic,
}: {
  locale: Locale;
  achievementId: string;
  isPublic: boolean;
}) {
  const isAr = locale === "ar";
  const [state, action, pending] = useActionState(reviewAchievementAction, INITIAL);

  return (
    <form action={action} className="flex flex-wrap items-center gap-2">
      <input type="hidden" name="locale" value={locale} />
      <input type="hidden" name="achievementId" value={achievementId} />
      <label className="flex items-center gap-1 text-xs">
        <input type="checkbox" name="isPublic" defaultChecked={isPublic} />
        {isAr ? "عام" : "Public"}
      </label>
      <Button
        type="submit"
        name="approvalStatus"
        value="APPROVED"
        size="sm"
        variant="primary"
        disabled={pending}
      >
        {isAr ? "اعتماد" : "Approve"}
      </Button>
      <Button
        type="submit"
        name="approvalStatus"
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
