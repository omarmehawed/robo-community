"use client";

import { useActionState } from "react";
import { Alert, Button, Input } from "@/components/ui";
import { type Locale } from "@/i18n";
import {
  approveResultAction,
  type CompetitionActionState,
  createCompetitionAction,
  createCompetitionStageAction,
  createTeamAction,
  queueCompetitionPointsAction,
  recordResultAction,
  registerIndividualAction,
  reviewParticipationAction,
  reviewSubmissionAction,
  submitCompetitionWorkAction,
  updateCompetitionLifecycleAction,
  updateStageStatusAction,
} from "@/modules/competitions";

const INITIAL: CompetitionActionState = { status: "idle" };

const SELECT_CLS =
  "border-input bg-background text-foreground focus:border-brand-accent h-10 w-full rounded-md border px-3 text-sm focus:outline-none";

export function CreateCompetitionForm({
  locale,
  committees,
}: {
  locale: Locale;
  committees: Array<{ id: string; code: string; nameEn: string; nameAr: string }>;
}) {
  const isAr = locale === "ar";
  const [state, action, pending] = useActionState(createCompetitionAction, INITIAL);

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
              ? "تم إنشاء المسابقة كمسودة بنجاح."
              : "Competition created in DRAFT status successfully."}
          </Alert>
        </div>
      ) : null}

      <Input name="slug" placeholder="robo-autonomous-challenge-2026" required />
      <Input
        name="category"
        defaultValue="ROBOTICS"
        placeholder="ROBOTICS / AI / EMBEDDED"
        required
      />
      <Input name="titleEn" placeholder="Competition Title (English)" required />
      <Input name="titleAr" placeholder="عنوان المسابقة (عربي)" required />
      <Input name="shortDescriptionEn" placeholder="Short description (English)" required />
      <Input name="shortDescriptionAr" placeholder="وصف مختصر (عربي)" required />
      <Input name="descriptionEn" placeholder="Full description (English)" required />
      <Input name="descriptionAr" placeholder="الوصف الكامل (عربي)" required />

      <select name="hostType" defaultValue="ROBO_ORGANIZED" className={SELECT_CLS}>
        <option value="ROBO_ORGANIZED">{isAr ? "تنظيم ROBO" : "ROBO Organized"}</option>
        <option value="EXTERNAL_PARTICIPATION">
          {isAr ? "مشاركة خارجية" : "External Participation"}
        </option>
        <option value="PARTNER_HOSTED">{isAr ? "باستضافة شريك" : "Partner Hosted"}</option>
      </select>

      <select name="format" defaultValue="PHYSICAL" className={SELECT_CLS}>
        <option value="PHYSICAL">PHYSICAL</option>
        <option value="ONLINE">ONLINE</option>
        <option value="HYBRID">HYBRID</option>
      </select>

      <select name="participationMode" defaultValue="BOTH" className={SELECT_CLS}>
        <option value="BOTH">{isAr ? "أفراد وفرق" : "Individual & Team"}</option>
        <option value="INDIVIDUAL">{isAr ? "أفراد فقط" : "Individual Only"}</option>
        <option value="TEAM">{isAr ? "فرق فقط" : "Team Only"}</option>
      </select>

      <select name="eligibilityPolicy" defaultValue="ACTIVE_MEMBERS_ONLY" className={SELECT_CLS}>
        <option value="ACTIVE_MEMBERS_ONLY">
          {isAr ? "الأعضاء النشطون فقط" : "Active ROBO Members Only"}
        </option>
        <option value="ACTIVE_WITH_APPROVED_EXCEPTIONS">
          {isAr ? "الأعضاء النشطون + استثناءات معتمدة" : "Active Members + Approved Exceptions"}
        </option>
        <option value="OPEN_INTERNAL_SELECTION">
          {isAr ? "اختيار داخلي من الإدارة" : "Internal Selection"}
        </option>
      </select>

      <div>
        <label className="text-brand-primary mb-1 block text-xs font-semibold">
          {isAr ? "تاريخ البداية *" : "Start Date *"}
        </label>
        <Input name="startsAt" type="datetime-local" required />
      </div>
      <div>
        <label className="text-brand-primary mb-1 block text-xs font-semibold">
          {isAr ? "تاريخ النهاية (اختياري)" : "End Date (Optional)"}
        </label>
        <Input name="endsAt" type="datetime-local" />
      </div>

      <Input name="locationEn" placeholder="Location (English)" required />
      <Input name="locationAr" placeholder="المكان (عربي)" required />

      <Input
        name="minTeamSize"
        type="number"
        min={1}
        placeholder={isAr ? "أقل حجم للفريق" : "Min team size"}
      />
      <Input
        name="maxTeamSize"
        type="number"
        min={1}
        placeholder={isAr ? "أقصى حجم للفريق" : "Max team size"}
      />

      <select name="committeeId" defaultValue="" className={SELECT_CLS}>
        <option value="">{isAr ? "بدون لجنة محددة" : "No specific committee"}</option>
        {committees.map((c) => (
          <option key={c.id} value={c.id}>
            {c.code} — {isAr ? c.nameAr : c.nameEn}
          </option>
        ))}
      </select>

      <Input
        name="organizerNameEn"
        placeholder={isAr ? "الجهة المنظمة (اختياري)" : "Host / Organizer (optional)"}
      />

      <div className="md:col-span-2">
        <Button type="submit" variant="primary" size="sm" disabled={pending}>
          {pending
            ? isAr
              ? "جارٍ الإنشاء..."
              : "Creating..."
            : isAr
              ? "إنشاء مسابقة (مسودة)"
              : "Create Competition (Draft)"}
        </Button>
      </div>
    </form>
  );
}

export function CompetitionLifecycleForm({
  locale,
  competitionId,
  currentStatus,
  isPublic,
  canPublish,
}: {
  locale: Locale;
  competitionId: string;
  currentStatus: string;
  isPublic: boolean;
  canPublish: boolean;
}) {
  const isAr = locale === "ar";
  const [state, action, pending] = useActionState(updateCompetitionLifecycleAction, INITIAL);

  return (
    <form action={action} className="flex flex-wrap items-center gap-3">
      <input type="hidden" name="locale" value={locale} />
      <input type="hidden" name="competitionId" value={competitionId} />
      <select
        name="status"
        defaultValue={currentStatus}
        className="border-input bg-background text-foreground h-9 rounded-md border px-3 text-xs"
      >
        <option value="DRAFT">DRAFT</option>
        <option value="SCHEDULED">SCHEDULED</option>
        <option value="REGISTRATION_OPEN">REGISTRATION_OPEN</option>
        <option value="REGISTRATION_CLOSED">REGISTRATION_CLOSED</option>
        <option value="SELECTION_IN_PROGRESS">SELECTION_IN_PROGRESS</option>
        <option value="ONGOING">ONGOING</option>
        <option value="COMPLETED">COMPLETED</option>
        <option value="CANCELLED">CANCELLED</option>
      </select>
      {canPublish ? (
        <label className="flex items-center gap-1.5 text-xs">
          <input type="checkbox" name="isPublic" defaultChecked={isPublic} />
          {isAr ? "ظهور عام على الموقع" : "Publicly Visible"}
        </label>
      ) : null}
      <Button type="submit" size="sm" variant="primary" disabled={pending}>
        {isAr ? "تحديث الحالة" : "Update Lifecycle"}
      </Button>
      {state.status === "error" && state.message ? (
        <span className="text-danger text-xs">{state.message}</span>
      ) : null}
      {state.status === "success" ? (
        <span className="text-success text-xs">{isAr ? "تم التحديث" : "Updated"}</span>
      ) : null}
    </form>
  );
}

export function AddStageForm({ locale, competitionId }: { locale: Locale; competitionId: string }) {
  const isAr = locale === "ar";
  const [state, action, pending] = useActionState(createCompetitionStageAction, INITIAL);

  return (
    <form action={action} className="grid gap-3 md:grid-cols-3">
      <input type="hidden" name="locale" value={locale} />
      <input type="hidden" name="competitionId" value={competitionId} />
      {state.status === "error" && state.message ? (
        <div className="md:col-span-3">
          <Alert variant="danger">{state.message}</Alert>
        </div>
      ) : null}
      <Input name="sortOrder" type="number" min={1} defaultValue={1} required />
      <Input name="titleEn" placeholder="Stage Title (EN)" required />
      <Input name="titleAr" placeholder="عنوان المرحلة (AR)" required />
      <Input name="descriptionEn" placeholder="Description (EN)" />
      <Input name="descriptionAr" placeholder="الوصف (AR)" />
      <label className="flex items-center gap-2 text-xs">
        <input type="checkbox" name="isPublic" defaultChecked />
        {isAr ? "مرحلة عامة" : "Public stage"}
      </label>
      <div className="md:col-span-3">
        <Button type="submit" size="sm" variant="outline" disabled={pending}>
          {isAr ? "إضافة مرحلة" : "Add Stage"}
        </Button>
      </div>
    </form>
  );
}

export function UpdateStageStatusForm({
  locale,
  competitionId,
  stageId,
  currentStatus,
}: {
  locale: Locale;
  competitionId: string;
  stageId: string;
  currentStatus: string;
}) {
  const isAr = locale === "ar";
  const [, action, pending] = useActionState(updateStageStatusAction, INITIAL);

  return (
    <form action={action} className="flex items-center gap-2">
      <input type="hidden" name="locale" value={locale} />
      <input type="hidden" name="competitionId" value={competitionId} />
      <input type="hidden" name="stageId" value={stageId} />
      <select
        name="status"
        defaultValue={currentStatus}
        className="border-input bg-background text-foreground h-8 rounded-md border px-2 text-xs"
      >
        <option value="UPCOMING">UPCOMING</option>
        <option value="OPEN">OPEN</option>
        <option value="IN_REVIEW">IN_REVIEW</option>
        <option value="COMPLETED">COMPLETED</option>
        <option value="CANCELLED">CANCELLED</option>
      </select>
      <Button type="submit" size="sm" variant="outline" disabled={pending}>
        {isAr ? "حفظ" : "Save"}
      </Button>
    </form>
  );
}

export function AdminRegisterParticipantForm({
  locale,
  competitionId,
  members,
}: {
  locale: Locale;
  competitionId: string;
  members: Array<{
    id: string;
    memberCode: string;
    fullNameEn: string;
    fullNameAr: string;
    status: string;
  }>;
}) {
  const isAr = locale === "ar";
  const [state, action, pending] = useActionState(registerIndividualAction, INITIAL);

  return (
    <form action={action} className="flex flex-wrap items-center gap-2">
      <input type="hidden" name="locale" value={locale} />
      <input type="hidden" name="competitionId" value={competitionId} />
      <select
        name="memberId"
        required
        defaultValue=""
        className="border-input bg-background text-foreground h-9 max-w-xs rounded-md border px-3 text-xs"
      >
        <option value="" disabled>
          {isAr ? "اختر عضواً فردياً..." : "Select individual member..."}
        </option>
        {members.map((m) => (
          <option key={m.id} value={m.id}>
            {m.memberCode} — {isAr ? m.fullNameAr : m.fullNameEn} ({m.status})
          </option>
        ))}
      </select>
      <label className="flex items-center gap-1 text-xs">
        <input type="checkbox" name="approveException" />
        {isAr ? "استثناء معتمد" : "Approved exception"}
      </label>
      <Button type="submit" size="sm" variant="outline" disabled={pending}>
        {isAr ? "تسجيل مشارك" : "Add Participant"}
      </Button>
      {state.status === "error" && state.message ? (
        <span className="text-danger text-xs">{state.message}</span>
      ) : null}
    </form>
  );
}

export function CreateTeamForm({
  locale,
  competitionId,
  members,
}: {
  locale: Locale;
  competitionId: string;
  members: Array<{
    id: string;
    memberCode: string;
    fullNameEn: string;
    fullNameAr: string;
    status: string;
  }>;
}) {
  const isAr = locale === "ar";
  const [state, action, pending] = useActionState(createTeamAction, INITIAL);

  return (
    <form action={action} className="grid gap-3 md:grid-cols-2">
      <input type="hidden" name="locale" value={locale} />
      <input type="hidden" name="competitionId" value={competitionId} />
      {state.status === "error" && state.message ? (
        <div className="md:col-span-2">
          <Alert variant="danger">{state.message}</Alert>
        </div>
      ) : null}
      <Input name="name" placeholder={isAr ? "اسم الفريق" : "Team Name"} required />
      <select name="coordinatorMemberId" defaultValue="" className={SELECT_CLS}>
        <option value="">
          {isAr
            ? "منسق الفريق (اختياري — ليس دوراً تنظيمياً)"
            : "Team Coordinator (optional, competition-scoped)"}
        </option>
        {members.map((m) => (
          <option key={m.id} value={m.id}>
            {m.memberCode} — {isAr ? m.fullNameAr : m.fullNameEn}
          </option>
        ))}
      </select>
      <div className="md:col-span-2">
        <label className="text-brand-primary mb-1 block text-xs font-semibold">
          {isAr ? "أعضاء الفريق (يمكن اختيار أكثر من عضو)" : "Team Members (Multi-select)"}
        </label>
        <select
          name="memberIds"
          multiple
          size={4}
          className="border-input bg-background text-foreground w-full rounded-md border p-2 text-xs"
        >
          {members.map((m) => (
            <option key={m.id} value={m.id}>
              {m.memberCode} — {isAr ? m.fullNameAr : m.fullNameEn} ({m.status})
            </option>
          ))}
        </select>
      </div>
      <div className="md:col-span-2">
        <Button type="submit" size="sm" variant="primary" disabled={pending}>
          {isAr ? "إنشاء فريق مسابقة" : "Create Competition Team"}
        </Button>
      </div>
    </form>
  );
}

export function ReviewParticipationButtons({
  locale,
  competitionId,
  participationId,
}: {
  locale: Locale;
  competitionId: string;
  participationId: string;
}) {
  const isAr = locale === "ar";
  const [, action, pending] = useActionState(reviewParticipationAction, INITIAL);

  return (
    <form action={action} className="flex items-center gap-1.5">
      <input type="hidden" name="locale" value={locale} />
      <input type="hidden" name="competitionId" value={competitionId} />
      <input type="hidden" name="participationId" value={participationId} />
      <Button
        type="submit"
        name="decision"
        value="ACCEPTED"
        size="sm"
        variant="primary"
        disabled={pending}
      >
        {isAr ? "قبول" : "Accept"}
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
    </form>
  );
}

export function AdminSubmissionForm({
  locale,
  competitionId,
  participations,
  stages,
  r2Configured,
}: {
  locale: Locale;
  competitionId: string;
  participations: Array<{ id: string; label: string }>;
  stages: Array<{ id: string; titleEn: string; titleAr: string }>;
  r2Configured: boolean;
}) {
  const isAr = locale === "ar";
  const [state, action, pending] = useActionState(submitCompetitionWorkAction, INITIAL);

  return (
    <form action={action} className="grid gap-3 md:grid-cols-2">
      <input type="hidden" name="locale" value={locale} />
      <input type="hidden" name="competitionId" value={competitionId} />
      {state.status === "error" && state.message ? (
        <div className="md:col-span-2">
          <Alert variant="danger">{state.message}</Alert>
        </div>
      ) : null}
      {state.status === "success" ? (
        <div className="md:col-span-2">
          <Alert variant="success">
            {isAr ? "تم تسجيل التسليم بنجاح." : "Submission recorded securely."}
          </Alert>
        </div>
      ) : null}

      <select name="participationId" required defaultValue="" className={SELECT_CLS}>
        <option value="" disabled>
          {isAr ? "اختر المشارك / الفريق..." : "Select participant / team..."}
        </option>
        {participations.map((p) => (
          <option key={p.id} value={p.id}>
            {p.label}
          </option>
        ))}
      </select>

      <select name="submissionType" defaultValue="DOCUMENT" className={SELECT_CLS}>
        <option value="DOCUMENT">DOCUMENT</option>
        <option value="PRESENTATION">PRESENTATION</option>
        <option value="VIDEO_LINK">VIDEO_LINK</option>
        <option value="TECHNICAL_REPORT">TECHNICAL_REPORT</option>
        <option value="PROTOTYPE">PROTOTYPE</option>
        <option value="EXTERNAL_REFERENCE">EXTERNAL_REFERENCE</option>
      </select>

      <Input name="title" placeholder={isAr ? "عنوان التسليم" : "Submission Title"} required />
      <select name="stageId" defaultValue="" className={SELECT_CLS}>
        <option value="">{isAr ? "عام (بدون مرحلة)" : "General (no stage)"}</option>
        {stages.map((s) => (
          <option key={s.id} value={s.id}>
            {isAr ? s.titleAr : s.titleEn}
          </option>
        ))}
      </select>

      <Input
        name="description"
        placeholder={isAr ? "وصف التسليم" : "Submission summary"}
        required
      />
      <Input name="externalUrl" type="url" placeholder="https://... (optional link)" />

      <div className="md:col-span-2">
        <label className="text-brand-primary mb-1 block text-xs font-semibold">
          {isAr
            ? "ملف خاص (يُحفظ في Cloudflare R2 الخاص فقط)"
            : "Private File Attachment (stored privately in Cloudflare R2)"}
        </label>
        <input
          type="file"
          name="file"
          disabled={!r2Configured}
          className="text-xs disabled:opacity-50"
        />
        {!r2Configured ? (
          <p className="text-muted-foreground mt-1 text-xs">
            {isAr
              ? "تخزين R2 غير مهيأ حالياً في متغيرات البيئة؛ يمكنك استخدام الروابط الخارجية المعتمدة."
              : "R2_* credentials are not configured in this environment yet; external validated links remain active."}
          </p>
        ) : null}
      </div>

      <div className="md:col-span-2">
        <Button type="submit" size="sm" variant="primary" disabled={pending}>
          {isAr ? "حفظ التسليم" : "Record Submission"}
        </Button>
      </div>
    </form>
  );
}

export function ReviewSubmissionButtons({
  locale,
  competitionId,
  submissionId,
}: {
  locale: Locale;
  competitionId: string;
  submissionId: string;
}) {
  const isAr = locale === "ar";
  const [, action, pending] = useActionState(reviewSubmissionAction, INITIAL);

  return (
    <form action={action} className="flex flex-wrap items-center gap-2">
      <input type="hidden" name="locale" value={locale} />
      <input type="hidden" name="competitionId" value={competitionId} />
      <input type="hidden" name="submissionId" value={submissionId} />
      <Input
        name="feedback"
        placeholder={isAr ? "ملاحظات المراجع" : "Feedback"}
        className="h-8 w-44 text-xs"
      />
      <Button
        type="submit"
        name="reviewStatus"
        value="APPROVED"
        size="sm"
        variant="primary"
        disabled={pending}
      >
        {isAr ? "اعتماد" : "Approve"}
      </Button>
      <Button
        type="submit"
        name="reviewStatus"
        value="REJECTED"
        size="sm"
        variant="outline"
        disabled={pending}
      >
        {isAr ? "رفض" : "Reject"}
      </Button>
    </form>
  );
}

export function RecordResultForm({
  locale,
  competitionId,
  participations,
}: {
  locale: Locale;
  competitionId: string;
  participations: Array<{ id: string; label: string }>;
}) {
  const isAr = locale === "ar";
  const [state, action, pending] = useActionState(recordResultAction, INITIAL);

  return (
    <form action={action} className="grid gap-3 md:grid-cols-2">
      <input type="hidden" name="locale" value={locale} />
      <input type="hidden" name="competitionId" value={competitionId} />
      {state.status === "error" && state.message ? (
        <div className="md:col-span-2">
          <Alert variant="danger">{state.message}</Alert>
        </div>
      ) : null}
      <select name="outcomeType" defaultValue="AWARD" className={SELECT_CLS}>
        <option value="AWARD">AWARD</option>
        <option value="PLACEMENT">PLACEMENT</option>
        <option value="QUALIFICATION">QUALIFICATION</option>
        <option value="PARTICIPATION_VERIFIED">PARTICIPATION_VERIFIED</option>
      </select>
      <Input
        name="placementRank"
        type="number"
        min={1}
        placeholder={isAr ? "المركز (اختياري)" : "Placement rank (optional)"}
      />
      <Input name="resultTitleEn" placeholder="Result Title (EN)" required />
      <Input name="resultTitleAr" placeholder="عنوان النتيجة (AR)" required />
      <Input name="awardNameEn" placeholder="Award Name (EN, optional)" />
      <Input name="awardNameAr" placeholder="اسم الجائزة (AR, optional)" />
      <select name="participationId" defaultValue="" className={SELECT_CLS}>
        <option value="">
          {isAr ? "نتيجة عامة للفريق (اختياري)" : "General / team outcome (optional)"}
        </option>
        {participations.map((p) => (
          <option key={p.id} value={p.id}>
            {p.label}
          </option>
        ))}
      </select>
      <Input name="evidenceUrl" type="url" placeholder="Evidence URL (optional)" />
      <div className="md:col-span-2">
        <Button type="submit" size="sm" variant="primary" disabled={pending}>
          {isAr ? "تسجيل نتيجة (بانتظار الاعتماد)" : "Record Result (Pending Approval)"}
        </Button>
      </div>
    </form>
  );
}

export function ApproveResultForm({
  locale,
  competitionId,
  resultId,
  isPublic,
}: {
  locale: Locale;
  competitionId: string;
  resultId: string;
  isPublic: boolean;
}) {
  const isAr = locale === "ar";
  const [, action, pending] = useActionState(approveResultAction, INITIAL);

  return (
    <form action={action} className="flex flex-wrap items-center gap-2">
      <input type="hidden" name="locale" value={locale} />
      <input type="hidden" name="competitionId" value={competitionId} />
      <input type="hidden" name="resultId" value={resultId} />
      <label className="flex items-center gap-1 text-xs">
        <input type="checkbox" name="isPublic" defaultChecked={isPublic} />
        {isAr ? "عام" : "Public"}
      </label>
      <label className="flex items-center gap-1 text-xs">
        <input type="checkbox" name="syncToAchievement" defaultChecked />
        {isAr ? "ربط بإنجازات المرحلة 8" : "Link Phase 8 Achievement"}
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
    </form>
  );
}

export function QueueCompetitionPointsForm({
  locale,
  competitionId,
  members,
}: {
  locale: Locale;
  competitionId: string;
  members: Array<{ id: string; memberCode: string; fullNameEn: string; fullNameAr: string }>;
}) {
  const isAr = locale === "ar";
  const [state, action, pending] = useActionState(queueCompetitionPointsAction, INITIAL);

  return (
    <form action={action} className="grid gap-3 md:grid-cols-4">
      <input type="hidden" name="locale" value={locale} />
      <input type="hidden" name="competitionId" value={competitionId} />
      {state.status === "error" && state.message ? (
        <div className="md:col-span-4">
          <Alert variant="danger">{state.message}</Alert>
        </div>
      ) : null}
      {state.status === "success" ? (
        <div className="md:col-span-4">
          <Alert variant="success">
            {isAr
              ? "تم إرسال نقاط المسابقة كمعاملة معلّقة في المرحلة 8."
              : "Competition points queued as PENDING in Phase 8 ledger."}
          </Alert>
        </div>
      ) : null}

      <select name="memberId" required defaultValue="" className={SELECT_CLS}>
        <option value="" disabled>
          {isAr ? "اختر العضو..." : "Select member..."}
        </option>
        {members.map((m) => (
          <option key={m.id} value={m.id}>
            {m.memberCode} — {isAr ? m.fullNameAr : m.fullNameEn}
          </option>
        ))}
      </select>
      <Input name="activityKey" placeholder="participation / finalist / win" required />
      <Input
        name="amount"
        type="number"
        min={1}
        placeholder={isAr ? "النقاط" : "Points"}
        required
      />
      <Input name="reason" placeholder={isAr ? "السبب الموثّق" : "Verified reason"} required />
      <label className="flex items-center gap-2 text-xs md:col-span-2">
        <input type="checkbox" name="isWinOrAward" />
        {isAr ? "جائزة / فوز (COMPETITION_WIN)" : "Award / Win (COMPETITION_WIN)"}
      </label>
      <div className="md:col-span-2">
        <Button type="submit" size="sm" variant="primary" disabled={pending}>
          {isAr ? "إنشاء معاملة نقاط معلّقة" : "Queue Pending Points"}
        </Button>
      </div>
    </form>
  );
}
