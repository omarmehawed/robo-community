"use client";

import { useActionState } from "react";
import { Alert, Button, Input } from "@/components/ui";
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

export function SubmitPointsForm({
  locale,
  members,
}: {
  locale: Locale;
  members: Array<{ id: string; memberCode: string; fullNameEn: string; fullNameAr: string }>;
}) {
  const isAr = locale === "ar";
  const [state, action, pending] = useActionState(submitPointsAction, INITIAL);

  return (
    <form action={action} className="grid gap-3 md:grid-cols-3">
      <input type="hidden" name="locale" value={locale} />
      <input type="hidden" name="source" value="ACTIVITY" />
      {state.status === "error" && state.message ? (
        <div className="md:col-span-3">
          <Alert variant="danger">{state.message}</Alert>
        </div>
      ) : null}
      {state.status === "success" ? (
        <div className="md:col-span-3">
          <Alert variant="success">
            {isAr
              ? "تم إرسال معاملة النقاط بانتظار الاعتماد."
              : "Points transaction submitted for approval."}
          </Alert>
        </div>
      ) : null}

      <select
        name="memberId"
        required
        defaultValue=""
        className="border-input bg-background text-foreground focus:border-brand-accent h-10 w-full rounded-md border px-3 text-sm focus:outline-none"
      >
        <option value="" disabled>
          {isAr ? "اختر عضواً..." : "Select member..."}
        </option>
        {members.map((m) => (
          <option key={m.id} value={m.id}>
            {m.memberCode} — {isAr ? m.fullNameAr : m.fullNameEn}
          </option>
        ))}
      </select>
      <Input
        name="amount"
        type="number"
        placeholder={isAr ? "النقاط (مثال: 25)" : "Points"}
        required
      />
      <Input
        name="reason"
        placeholder={isAr ? "السبب / المبرر" : "Reason / justification"}
        required
      />

      <div className="md:col-span-3">
        <Button type="submit" variant="primary" size="sm" disabled={pending}>
          {isAr ? "إرسال معاملة نقاط (معلّقة)" : "Submit Pending Points Transaction"}
        </Button>
      </div>
    </form>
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
}: {
  locale: Locale;
  transactionId: string;
}) {
  const isAr = locale === "ar";
  const [state, action, pending] = useActionState(createCorrectionAction, INITIAL);

  return (
    <form action={action} className="flex flex-wrap items-center gap-2">
      <input type="hidden" name="locale" value={locale} />
      <input type="hidden" name="relatedTransactionId" value={transactionId} />
      <Input
        name="deltaAmount"
        type="number"
        placeholder={isAr ? "التعديل (مثال: -10)" : "Delta (e.g. -10)"}
        className="h-8 w-28 text-xs"
        required
      />
      <Input
        name="reason"
        placeholder={isAr ? "سبب التصحيح" : "Correction reason"}
        className="h-8 w-44 text-xs"
        required
      />
      <Button type="submit" size="sm" variant="outline" disabled={pending}>
        {isAr ? "تصحيح" : "Correct"}
      </Button>
      {state.status === "error" && state.message ? (
        <span className="text-danger text-xs">{state.message}</span>
      ) : null}
    </form>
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
}: {
  locale: Locale;
  members: Array<{ id: string; memberCode: string; fullNameEn: string; fullNameAr: string }>;
}) {
  const isAr = locale === "ar";
  const [state, action, pending] = useActionState(createAchievementAction, INITIAL);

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
            {isAr
              ? "تم تسجيل الإنجاز بانتظار الاعتماد."
              : "Achievement created (pending approval)."}
          </Alert>
        </div>
      ) : null}

      <Input name="titleEn" placeholder="Title (English)" required />
      <Input name="titleAr" placeholder="العنوان (عربي)" required />
      <Input name="descriptionEn" placeholder="Description (English)" required />
      <Input name="descriptionAr" placeholder="الوصف (عربي)" required />
      <select
        name="category"
        defaultValue="TECHNICAL"
        className="border-input bg-background text-foreground focus:border-brand-accent h-10 w-full rounded-md border px-3 text-sm focus:outline-none"
      >
        <option value="TECHNICAL">TECHNICAL</option>
        <option value="COMPETITION">COMPETITION</option>
        <option value="TRAINING">TRAINING</option>
        <option value="COMMUNITY">COMMUNITY</option>
        <option value="ORGANIZATIONAL">ORGANIZATIONAL</option>
      </select>
      <Input name="achievedAt" type="date" required />
      <select
        name="memberId"
        defaultValue=""
        className="border-input bg-background text-foreground focus:border-brand-accent h-10 w-full rounded-md border px-3 text-sm focus:outline-none"
      >
        <option value="">{isAr ? "إنجاز عام للفريق (اختياري)" : "Team-level (optional)"}</option>
        {members.map((m) => (
          <option key={m.id} value={m.id}>
            {m.memberCode} — {isAr ? m.fullNameAr : m.fullNameEn}
          </option>
        ))}
      </select>
      <label className="flex items-center gap-2 text-xs">
        <input type="checkbox" name="isPublic" />
        {isAr ? "نشر في صفحة الإنجازات العامة بعد الاعتماد" : "Show publicly after approval"}
      </label>
      <div className="md:col-span-2">
        <Button type="submit" variant="primary" size="sm" disabled={pending}>
          {isAr ? "تسجيل إنجاز" : "Record Achievement"}
        </Button>
      </div>
    </form>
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
