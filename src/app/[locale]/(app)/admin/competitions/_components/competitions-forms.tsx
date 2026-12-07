"use client";

import { useActionState } from "react";
import { FormDialog, FormDialogFooter, useFormDialogSuccess } from "@/components/shared";
import { Alert, Button, Input, Label } from "@/components/ui";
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
  onCancel,
  onSuccess,
}: {
  locale: Locale;
  committees: Array<{ id: string; code: string; nameEn: string; nameAr: string }>;
  onCancel?: () => void;
  onSuccess?: () => void;
}) {
  const isAr = locale === "ar";
  const [state, action, pending] = useActionState(createCompetitionAction, INITIAL);

  useFormDialogSuccess(state.status, onSuccess);

  return (
    <form action={action} className="flex flex-col gap-4">
      <input type="hidden" name="locale" value={locale} />
      {state.status === "error" && state.message ? (
        <Alert variant="danger">{state.message}</Alert>
      ) : null}

      <div className="grid gap-3 md:grid-cols-2">
        <div className="flex flex-col gap-1.5 text-start">
          <Label htmlFor="comp-slug" required>
            {isAr ? "المعرف (Slug)" : "Slug"}
          </Label>
          <Input id="comp-slug" name="slug" placeholder="robo-autonomous-challenge-2026" required />
        </div>

        <div className="flex flex-col gap-1.5 text-start">
          <Label htmlFor="comp-category" required>
            {isAr ? "التصنيف" : "Category"}
          </Label>
          <Input
            id="comp-category"
            name="category"
            defaultValue="ROBOTICS"
            placeholder="ROBOTICS / AI / EMBEDDED"
            required
          />
        </div>

        <div className="flex flex-col gap-1.5 text-start">
          <Label htmlFor="comp-title-en" required>
            {isAr ? "عنوان المسابقة (إنجليزي)" : "Competition Title (English)"}
          </Label>
          <Input
            id="comp-title-en"
            name="titleEn"
            placeholder="Competition Title (English)"
            required
          />
        </div>

        <div className="flex flex-col gap-1.5 text-start">
          <Label htmlFor="comp-title-ar" required>
            {isAr ? "عنوان المسابقة (عربي)" : "Competition Title (Arabic)"}
          </Label>
          <Input id="comp-title-ar" name="titleAr" placeholder="عنوان المسابقة (عربي)" required />
        </div>

        <div className="flex flex-col gap-1.5 text-start">
          <Label htmlFor="comp-short-en" required>
            {isAr ? "وصف مختصر (إنجليزي)" : "Short Description (English)"}
          </Label>
          <Input
            id="comp-short-en"
            name="shortDescriptionEn"
            placeholder="Short description (English)"
            required
          />
        </div>

        <div className="flex flex-col gap-1.5 text-start">
          <Label htmlFor="comp-short-ar" required>
            {isAr ? "وصف مختصر (عربي)" : "Short Description (Arabic)"}
          </Label>
          <Input
            id="comp-short-ar"
            name="shortDescriptionAr"
            placeholder="وصف مختصر (عربي)"
            required
          />
        </div>

        <div className="flex flex-col gap-1.5 text-start">
          <Label htmlFor="comp-desc-en" required>
            {isAr ? "الوصف الكامل (إنجليزي)" : "Full Description (English)"}
          </Label>
          <Input
            id="comp-desc-en"
            name="descriptionEn"
            placeholder="Full description (English)"
            required
          />
        </div>

        <div className="flex flex-col gap-1.5 text-start">
          <Label htmlFor="comp-desc-ar" required>
            {isAr ? "الوصف الكامل (عربي)" : "Full Description (Arabic)"}
          </Label>
          <Input
            id="comp-desc-ar"
            name="descriptionAr"
            placeholder="الوصف الكامل (عربي)"
            required
          />
        </div>

        <div className="flex flex-col gap-1.5 text-start">
          <Label htmlFor="comp-host-type">{isAr ? "جهة التنظيم" : "Host Type"}</Label>
          <select
            id="comp-host-type"
            name="hostType"
            defaultValue="ROBO_ORGANIZED"
            className={SELECT_CLS}
          >
            <option value="ROBO_ORGANIZED">{isAr ? "تنظيم ROBO" : "ROBO Organized"}</option>
            <option value="EXTERNAL_PARTICIPATION">
              {isAr ? "مشاركة خارجية" : "External Participation"}
            </option>
            <option value="PARTNER_HOSTED">{isAr ? "باستضافة شريك" : "Partner Hosted"}</option>
          </select>
        </div>

        <div className="flex flex-col gap-1.5 text-start">
          <Label htmlFor="comp-format">{isAr ? "الصيغة" : "Format"}</Label>
          <select id="comp-format" name="format" defaultValue="PHYSICAL" className={SELECT_CLS}>
            <option value="PHYSICAL">PHYSICAL</option>
            <option value="ONLINE">ONLINE</option>
            <option value="HYBRID">HYBRID</option>
          </select>
        </div>

        <div className="flex flex-col gap-1.5 text-start">
          <Label htmlFor="comp-mode">{isAr ? "نمط المشاركة" : "Participation Mode"}</Label>
          <select
            id="comp-mode"
            name="participationMode"
            defaultValue="BOTH"
            className={SELECT_CLS}
          >
            <option value="BOTH">{isAr ? "أفراد وفرق" : "Individual & Team"}</option>
            <option value="INDIVIDUAL">{isAr ? "أفراد فقط" : "Individual Only"}</option>
            <option value="TEAM">{isAr ? "فرق فقط" : "Team Only"}</option>
          </select>
        </div>

        <div className="flex flex-col gap-1.5 text-start">
          <Label htmlFor="comp-elig">{isAr ? "سياسة الأهلية" : "Eligibility Policy"}</Label>
          <select
            id="comp-elig"
            name="eligibilityPolicy"
            defaultValue="ACTIVE_MEMBERS_ONLY"
            className={SELECT_CLS}
          >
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
        </div>

        <div className="flex flex-col gap-1.5 text-start">
          <Label htmlFor="comp-starts" required>
            {isAr ? "تاريخ البداية" : "Start Date"}
          </Label>
          <Input id="comp-starts" name="startsAt" type="datetime-local" required />
        </div>

        <div className="flex flex-col gap-1.5 text-start">
          <Label htmlFor="comp-ends">
            {isAr ? "تاريخ النهاية (اختياري)" : "End Date (Optional)"}
          </Label>
          <Input id="comp-ends" name="endsAt" type="datetime-local" />
        </div>

        <div className="flex flex-col gap-1.5 text-start">
          <Label htmlFor="comp-loc-en" required>
            {isAr ? "المكان (إنجليزي)" : "Location (English)"}
          </Label>
          <Input id="comp-loc-en" name="locationEn" placeholder="Location (English)" required />
        </div>

        <div className="flex flex-col gap-1.5 text-start">
          <Label htmlFor="comp-loc-ar" required>
            {isAr ? "المكان (عربي)" : "Location (Arabic)"}
          </Label>
          <Input id="comp-loc-ar" name="locationAr" placeholder="المكان (عربي)" required />
        </div>

        <div className="flex flex-col gap-1.5 text-start">
          <Label htmlFor="comp-min-team">{isAr ? "أقل حجم للفريق" : "Min Team Size"}</Label>
          <Input
            id="comp-min-team"
            name="minTeamSize"
            type="number"
            min={1}
            placeholder={isAr ? "مثال: 2" : "e.g. 2"}
          />
        </div>

        <div className="flex flex-col gap-1.5 text-start">
          <Label htmlFor="comp-max-team">{isAr ? "أقصى حجم للفريق" : "Max Team Size"}</Label>
          <Input
            id="comp-max-team"
            name="maxTeamSize"
            type="number"
            min={1}
            placeholder={isAr ? "مثال: 5" : "e.g. 5"}
          />
        </div>

        <div className="flex flex-col gap-1.5 text-start">
          <Label htmlFor="comp-committee">{isAr ? "اللجنة" : "Committee"}</Label>
          <select id="comp-committee" name="committeeId" defaultValue="" className={SELECT_CLS}>
            <option value="">{isAr ? "بدون لجنة محددة" : "No specific committee"}</option>
            {committees.map((c) => (
              <option key={c.id} value={c.id}>
                {c.code} — {isAr ? c.nameAr : c.nameEn}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-col gap-1.5 text-start">
          <Label htmlFor="comp-organizer">
            {isAr ? "الجهة المنظمة (اختياري)" : "Host / Organizer (Optional)"}
          </Label>
          <Input
            id="comp-organizer"
            name="organizerNameEn"
            placeholder={isAr ? "اسم الجهة المنظمة" : "Host / Organizer name"}
          />
        </div>
      </div>

      <FormDialogFooter
        locale={locale}
        onCancel={onCancel}
        pending={pending}
        submitLabel={isAr ? "إنشاء مسابقة (مسودة)" : "Create Competition (Draft)"}
        pendingLabel={isAr ? "جارٍ الإنشاء..." : "Creating..."}
      />
    </form>
  );
}

export function CreateCompetitionDialog({
  locale,
  committees,
}: {
  locale: Locale;
  committees: Array<{ id: string; code: string; nameEn: string; nameAr: string }>;
}) {
  const isAr = locale === "ar";
  return (
    <FormDialog
      locale={locale}
      size="2xl"
      triggerLabel={isAr ? "إنشاء مسابقة" : "Create Competition"}
      title={isAr ? "إنشاء مسابقة جديدة" : "Create New Competition"}
      description={
        isAr
          ? "أدخل تفاصيل المسابقة وسياسة المشاركة والأهلية. تُنشأ المسابقة كمسودة ويمكن نشرها لاحقاً."
          : "Configure bilingual competition details, participation mode, and eligibility. Created in DRAFT status."
      }
      successMessage={
        isAr
          ? "تم إنشاء المسابقة كمسودة بنجاح."
          : "Competition created in DRAFT status successfully."
      }
    >
      {({ close, onSuccess }) => (
        <CreateCompetitionForm
          locale={locale}
          committees={committees}
          onCancel={close}
          onSuccess={() => onSuccess()}
        />
      )}
    </FormDialog>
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

export function AddStageForm({
  locale,
  competitionId,
  onCancel,
  onSuccess,
}: {
  locale: Locale;
  competitionId: string;
  onCancel?: () => void;
  onSuccess?: () => void;
}) {
  const isAr = locale === "ar";
  const [state, action, pending] = useActionState(createCompetitionStageAction, INITIAL);

  useFormDialogSuccess(state.status, onSuccess);

  return (
    <form action={action} className="flex flex-col gap-4">
      <input type="hidden" name="locale" value={locale} />
      <input type="hidden" name="competitionId" value={competitionId} />
      {state.status === "error" && state.message ? (
        <Alert variant="danger">{state.message}</Alert>
      ) : null}

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5 text-start">
          <Label htmlFor="stage-order" required>
            {isAr ? "ترتيب المرحلة" : "Sort Order"}
          </Label>
          <Input
            id="stage-order"
            name="sortOrder"
            type="number"
            min={1}
            defaultValue={1}
            required
          />
        </div>

        <div className="flex items-end pb-2">
          <label className="flex items-center gap-2 text-xs">
            <input type="checkbox" name="isPublic" defaultChecked />
            {isAr ? "مرحلة عامة" : "Public stage"}
          </label>
        </div>

        <div className="flex flex-col gap-1.5 text-start">
          <Label htmlFor="stage-title-en" required>
            {isAr ? "عنوان المرحلة (إنجليزي)" : "Stage Title (EN)"}
          </Label>
          <Input id="stage-title-en" name="titleEn" placeholder="Stage Title (EN)" required />
        </div>

        <div className="flex flex-col gap-1.5 text-start">
          <Label htmlFor="stage-title-ar" required>
            {isAr ? "عنوان المرحلة (عربي)" : "Stage Title (AR)"}
          </Label>
          <Input id="stage-title-ar" name="titleAr" placeholder="عنوان المرحلة (AR)" required />
        </div>

        <div className="flex flex-col gap-1.5 text-start">
          <Label htmlFor="stage-desc-en">{isAr ? "الوصف (إنجليزي)" : "Description (EN)"}</Label>
          <Input id="stage-desc-en" name="descriptionEn" placeholder="Description (EN)" />
        </div>

        <div className="flex flex-col gap-1.5 text-start">
          <Label htmlFor="stage-desc-ar">{isAr ? "الوصف (عربي)" : "Description (AR)"}</Label>
          <Input id="stage-desc-ar" name="descriptionAr" placeholder="الوصف (AR)" />
        </div>
      </div>

      <FormDialogFooter
        locale={locale}
        onCancel={onCancel}
        pending={pending}
        submitLabel={isAr ? "إضافة مرحلة" : "Add Stage"}
        pendingLabel={isAr ? "جارٍ الإضافة..." : "Adding..."}
      />
    </form>
  );
}

export function AddStageDialog({
  locale,
  competitionId,
}: {
  locale: Locale;
  competitionId: string;
}) {
  const isAr = locale === "ar";
  return (
    <FormDialog
      locale={locale}
      size="lg"
      triggerLabel={isAr ? "إضافة مرحلة" : "Add Stage"}
      triggerVariant="outline"
      title={isAr ? "إضافة مرحلة للمسابقة" : "Add Competition Stage"}
      description={
        isAr
          ? "أضف مرحلة جديدة باللغتين العربية والإنجليزية مع تحديد ترتيبها وظهورها العام."
          : "Add a new competition stage with sort order, bilingual titles, and visibility."
      }
      successMessage={isAr ? "تمت إضافة المرحلة بنجاح." : "Competition stage added."}
    >
      {({ close, onSuccess }) => (
        <AddStageForm
          locale={locale}
          competitionId={competitionId}
          onCancel={close}
          onSuccess={() => onSuccess()}
        />
      )}
    </FormDialog>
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
  onCancel,
  onSuccess,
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
  onCancel?: () => void;
  onSuccess?: () => void;
}) {
  const isAr = locale === "ar";
  const [state, action, pending] = useActionState(registerIndividualAction, INITIAL);

  useFormDialogSuccess(state.status, onSuccess);

  return (
    <form action={action} className="flex flex-col gap-4">
      <input type="hidden" name="locale" value={locale} />
      <input type="hidden" name="competitionId" value={competitionId} />
      {state.status === "error" && state.message ? (
        <Alert variant="danger">{state.message}</Alert>
      ) : null}

      <div className="flex flex-col gap-1.5 text-start">
        <Label htmlFor="part-member" required>
          {isAr ? "العضو الفردي" : "Individual Member"}
        </Label>
        <select id="part-member" name="memberId" required defaultValue="" className={SELECT_CLS}>
          <option value="" disabled>
            {isAr ? "اختر عضواً فردياً..." : "Select individual member..."}
          </option>
          {members.map((m) => (
            <option key={m.id} value={m.id}>
              {m.memberCode} — {isAr ? m.fullNameAr : m.fullNameEn} ({m.status})
            </option>
          ))}
        </select>
      </div>

      <label className="flex items-center gap-2 text-xs">
        <input type="checkbox" name="approveException" />
        {isAr ? "استثناء معتمد" : "Approved exception"}
      </label>

      <FormDialogFooter
        locale={locale}
        onCancel={onCancel}
        pending={pending}
        submitLabel={isAr ? "تسجيل مشارك" : "Add Participant"}
        pendingLabel={isAr ? "جارٍ التسجيل..." : "Adding..."}
      />
    </form>
  );
}

export function AdminRegisterParticipantDialog({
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
  return (
    <FormDialog
      locale={locale}
      size="md"
      triggerLabel={isAr ? "إضافة مشارك" : "Add Participant"}
      triggerVariant="outline"
      title={isAr ? "تسجيل مشارك فردي" : "Register Individual Participant"}
      description={
        isAr
          ? "اختر عضواً لتسجيله كمشارك فردي في هذه المسابقة."
          : "Select a member to register as an individual participant in this competition."
      }
      successMessage={isAr ? "تم تسجيل المشارك بنجاح." : "Participant registered."}
    >
      {({ close, onSuccess }) => (
        <AdminRegisterParticipantForm
          locale={locale}
          competitionId={competitionId}
          members={members}
          onCancel={close}
          onSuccess={() => onSuccess()}
        />
      )}
    </FormDialog>
  );
}

export function CreateTeamForm({
  locale,
  competitionId,
  members,
  onCancel,
  onSuccess,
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
  onCancel?: () => void;
  onSuccess?: () => void;
}) {
  const isAr = locale === "ar";
  const [state, action, pending] = useActionState(createTeamAction, INITIAL);

  useFormDialogSuccess(state.status, onSuccess);

  return (
    <form action={action} className="flex flex-col gap-4">
      <input type="hidden" name="locale" value={locale} />
      <input type="hidden" name="competitionId" value={competitionId} />
      {state.status === "error" && state.message ? (
        <Alert variant="danger">{state.message}</Alert>
      ) : null}

      <div className="grid gap-3 md:grid-cols-2">
        <div className="flex flex-col gap-1.5 text-start">
          <Label htmlFor="team-name" required>
            {isAr ? "اسم الفريق" : "Team Name"}
          </Label>
          <Input
            id="team-name"
            name="name"
            placeholder={isAr ? "اسم الفريق" : "Team Name"}
            required
          />
        </div>

        <div className="flex flex-col gap-1.5 text-start">
          <Label htmlFor="team-coord">
            {isAr ? "منسق الفريق (اختياري)" : "Team Coordinator (Optional)"}
          </Label>
          <select id="team-coord" name="coordinatorMemberId" defaultValue="" className={SELECT_CLS}>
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
        </div>

        <div className="flex flex-col gap-1.5 text-start md:col-span-2">
          <Label htmlFor="team-members">
            {isAr ? "أعضاء الفريق (يمكن اختيار أكثر من عضو)" : "Team Members (Multi-select)"}
          </Label>
          <select
            id="team-members"
            name="memberIds"
            multiple
            size={5}
            className="border-input bg-background text-foreground w-full rounded-md border p-2 text-xs"
          >
            {members.map((m) => (
              <option key={m.id} value={m.id}>
                {m.memberCode} — {isAr ? m.fullNameAr : m.fullNameEn} ({m.status})
              </option>
            ))}
          </select>
        </div>
      </div>

      <FormDialogFooter
        locale={locale}
        onCancel={onCancel}
        pending={pending}
        submitLabel={isAr ? "إنشاء فريق مسابقة" : "Create Competition Team"}
        pendingLabel={isAr ? "جارٍ الإنشاء..." : "Creating..."}
      />
    </form>
  );
}

export function CreateTeamDialog({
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
  return (
    <FormDialog
      locale={locale}
      size="lg"
      triggerLabel={isAr ? "إنشاء فريق" : "Create Team"}
      triggerVariant="outline"
      title={isAr ? "إنشاء فريق مسابقة" : "Create Competition Team"}
      description={
        isAr
          ? "أدخل اسم الفريق واختر أعضاء الفريق والمنسق (اختياري)."
          : "Name the competition team and select team members and an optional coordinator."
      }
      successMessage={isAr ? "تم إنشاء فريق المسابقة بنجاح." : "Competition team created."}
    >
      {({ close, onSuccess }) => (
        <CreateTeamForm
          locale={locale}
          competitionId={competitionId}
          members={members}
          onCancel={close}
          onSuccess={() => onSuccess()}
        />
      )}
    </FormDialog>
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
  onCancel,
  onSuccess,
}: {
  locale: Locale;
  competitionId: string;
  participations: Array<{ id: string; label: string }>;
  stages: Array<{ id: string; titleEn: string; titleAr: string }>;
  r2Configured: boolean;
  onCancel?: () => void;
  onSuccess?: () => void;
}) {
  const isAr = locale === "ar";
  const [state, action, pending] = useActionState(submitCompetitionWorkAction, INITIAL);

  useFormDialogSuccess(state.status, onSuccess);

  return (
    <form action={action} className="flex flex-col gap-4">
      <input type="hidden" name="locale" value={locale} />
      <input type="hidden" name="competitionId" value={competitionId} />
      {state.status === "error" && state.message ? (
        <Alert variant="danger">{state.message}</Alert>
      ) : null}

      <div className="grid gap-3 md:grid-cols-2">
        <div className="flex flex-col gap-1.5 text-start">
          <Label htmlFor="sub-participation" required>
            {isAr ? "المشارك / الفريق" : "Participant / Team"}
          </Label>
          <select
            id="sub-participation"
            name="participationId"
            required
            defaultValue=""
            className={SELECT_CLS}
          >
            <option value="" disabled>
              {isAr ? "اختر المشارك / الفريق..." : "Select participant / team..."}
            </option>
            {participations.map((p) => (
              <option key={p.id} value={p.id}>
                {p.label}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-col gap-1.5 text-start">
          <Label htmlFor="sub-type">{isAr ? "نوع التسليم" : "Submission Type"}</Label>
          <select
            id="sub-type"
            name="submissionType"
            defaultValue="DOCUMENT"
            className={SELECT_CLS}
          >
            <option value="DOCUMENT">DOCUMENT</option>
            <option value="PRESENTATION">PRESENTATION</option>
            <option value="VIDEO_LINK">VIDEO_LINK</option>
            <option value="TECHNICAL_REPORT">TECHNICAL_REPORT</option>
            <option value="PROTOTYPE">PROTOTYPE</option>
            <option value="EXTERNAL_REFERENCE">EXTERNAL_REFERENCE</option>
          </select>
        </div>

        <div className="flex flex-col gap-1.5 text-start">
          <Label htmlFor="sub-title" required>
            {isAr ? "عنوان التسليم" : "Submission Title"}
          </Label>
          <Input
            id="sub-title"
            name="title"
            placeholder={isAr ? "عنوان التسليم" : "Submission Title"}
            required
          />
        </div>

        <div className="flex flex-col gap-1.5 text-start">
          <Label htmlFor="sub-stage">{isAr ? "المرحلة (اختياري)" : "Stage (Optional)"}</Label>
          <select id="sub-stage" name="stageId" defaultValue="" className={SELECT_CLS}>
            <option value="">{isAr ? "عام (بدون مرحلة)" : "General (no stage)"}</option>
            {stages.map((s) => (
              <option key={s.id} value={s.id}>
                {isAr ? s.titleAr : s.titleEn}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-col gap-1.5 text-start">
          <Label htmlFor="sub-desc" required>
            {isAr ? "وصف التسليم" : "Submission Summary"}
          </Label>
          <Input
            id="sub-desc"
            name="description"
            placeholder={isAr ? "وصف التسليم" : "Submission summary"}
            required
          />
        </div>

        <div className="flex flex-col gap-1.5 text-start">
          <Label htmlFor="sub-url">
            {isAr ? "رابط خارجي (اختياري)" : "External URL (Optional)"}
          </Label>
          <Input id="sub-url" name="externalUrl" type="url" placeholder="https://..." />
        </div>

        <div className="flex flex-col gap-1.5 text-start md:col-span-2">
          <Label htmlFor="sub-file">
            {isAr
              ? "ملف خاص (يُحفظ في Cloudflare R2 الخاص فقط)"
              : "Private File Attachment (stored privately in Cloudflare R2)"}
          </Label>
          <input
            id="sub-file"
            type="file"
            name="file"
            disabled={!r2Configured}
            className="text-xs disabled:opacity-50"
          />
          {!r2Configured ? (
            <p className="text-muted-foreground text-xs">
              {isAr
                ? "تخزين R2 غير مهيأ حالياً في متغيرات البيئة؛ يمكنك استخدام الروابط الخارجية المعتمدة."
                : "R2_* credentials are not configured in this environment yet; external validated links remain active."}
            </p>
          ) : null}
        </div>
      </div>

      <FormDialogFooter
        locale={locale}
        onCancel={onCancel}
        pending={pending}
        submitLabel={isAr ? "حفظ التسليم" : "Record Submission"}
        pendingLabel={isAr ? "جارٍ الحفظ..." : "Recording..."}
      />
    </form>
  );
}

export function AdminSubmissionDialog({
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
  return (
    <FormDialog
      locale={locale}
      size="xl"
      triggerLabel={isAr ? "تسجيل تسليم" : "Record Submission"}
      triggerVariant="outline"
      title={isAr ? "تسجيل تسليم ومرفق خاص" : "Record Competition Submission"}
      description={
        isAr
          ? "اربط التسليم بالمشارك أو الفريق وأضف رابطاً خارجياً أو ملفاً خاصاً عبر R2."
          : "Record a submission for a participant or team with an optional external link or private R2 file."
      }
      successMessage={isAr ? "تم تسجيل التسليم بنجاح." : "Submission recorded securely."}
    >
      {({ close, onSuccess }) => (
        <AdminSubmissionForm
          locale={locale}
          competitionId={competitionId}
          participations={participations}
          stages={stages}
          r2Configured={r2Configured}
          onCancel={close}
          onSuccess={() => onSuccess()}
        />
      )}
    </FormDialog>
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
  onCancel,
  onSuccess,
}: {
  locale: Locale;
  competitionId: string;
  participations: Array<{ id: string; label: string }>;
  onCancel?: () => void;
  onSuccess?: () => void;
}) {
  const isAr = locale === "ar";
  const [state, action, pending] = useActionState(recordResultAction, INITIAL);

  useFormDialogSuccess(state.status, onSuccess);

  return (
    <form action={action} className="flex flex-col gap-4">
      <input type="hidden" name="locale" value={locale} />
      <input type="hidden" name="competitionId" value={competitionId} />
      {state.status === "error" && state.message ? (
        <Alert variant="danger">{state.message}</Alert>
      ) : null}

      <div className="grid gap-3 md:grid-cols-2">
        <div className="flex flex-col gap-1.5 text-start">
          <Label htmlFor="res-outcome">{isAr ? "نوع النتيجة" : "Outcome Type"}</Label>
          <select id="res-outcome" name="outcomeType" defaultValue="AWARD" className={SELECT_CLS}>
            <option value="AWARD">AWARD</option>
            <option value="PLACEMENT">PLACEMENT</option>
            <option value="QUALIFICATION">QUALIFICATION</option>
            <option value="PARTICIPATION_VERIFIED">PARTICIPATION_VERIFIED</option>
          </select>
        </div>

        <div className="flex flex-col gap-1.5 text-start">
          <Label htmlFor="res-rank">
            {isAr ? "المركز (اختياري)" : "Placement Rank (Optional)"}
          </Label>
          <Input
            id="res-rank"
            name="placementRank"
            type="number"
            min={1}
            placeholder={isAr ? "مثال: 1" : "e.g. 1"}
          />
        </div>

        <div className="flex flex-col gap-1.5 text-start">
          <Label htmlFor="res-title-en" required>
            {isAr ? "عنوان النتيجة (إنجليزي)" : "Result Title (EN)"}
          </Label>
          <Input id="res-title-en" name="resultTitleEn" placeholder="Result Title (EN)" required />
        </div>

        <div className="flex flex-col gap-1.5 text-start">
          <Label htmlFor="res-title-ar" required>
            {isAr ? "عنوان النتيجة (عربي)" : "Result Title (AR)"}
          </Label>
          <Input id="res-title-ar" name="resultTitleAr" placeholder="عنوان النتيجة (AR)" required />
        </div>

        <div className="flex flex-col gap-1.5 text-start">
          <Label htmlFor="res-award-en">
            {isAr ? "اسم الجائزة (إنجليزي، اختياري)" : "Award Name (EN, Optional)"}
          </Label>
          <Input id="res-award-en" name="awardNameEn" placeholder="Award Name (EN)" />
        </div>

        <div className="flex flex-col gap-1.5 text-start">
          <Label htmlFor="res-award-ar">
            {isAr ? "اسم الجائزة (عربي، اختياري)" : "Award Name (AR, Optional)"}
          </Label>
          <Input id="res-award-ar" name="awardNameAr" placeholder="اسم الجائزة (AR)" />
        </div>

        <div className="flex flex-col gap-1.5 text-start">
          <Label htmlFor="res-part">
            {isAr ? "المشارك / الفريق (اختياري)" : "Participant / Team"}
          </Label>
          <select id="res-part" name="participationId" defaultValue="" className={SELECT_CLS}>
            <option value="">
              {isAr ? "نتيجة عامة للفريق (اختياري)" : "General / team outcome (optional)"}
            </option>
            {participations.map((p) => (
              <option key={p.id} value={p.id}>
                {p.label}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-col gap-1.5 text-start">
          <Label htmlFor="res-evidence">
            {isAr ? "رابط الدليل (اختياري)" : "Evidence URL (Optional)"}
          </Label>
          <Input id="res-evidence" name="evidenceUrl" type="url" placeholder="https://..." />
        </div>
      </div>

      <FormDialogFooter
        locale={locale}
        onCancel={onCancel}
        pending={pending}
        submitLabel={isAr ? "تسجيل نتيجة (بانتظار الاعتماد)" : "Record Result (Pending Approval)"}
        pendingLabel={isAr ? "جارٍ التسجيل..." : "Recording..."}
      />
    </form>
  );
}

export function RecordResultDialog({
  locale,
  competitionId,
  participations,
}: {
  locale: Locale;
  competitionId: string;
  participations: Array<{ id: string; label: string }>;
}) {
  const isAr = locale === "ar";
  return (
    <FormDialog
      locale={locale}
      size="xl"
      triggerLabel={isAr ? "تسجيل نتيجة" : "Record Result"}
      triggerVariant="primary"
      title={isAr ? "تسجيل نتيجة مسابقة جديدة" : "Record Verified Outcome"}
      description={
        isAr
          ? "سجّل نتيجة أو جائزة بانتظار الاعتماد والنشر العام."
          : "Record a competition outcome or award pending approval."
      }
      successMessage={
        isAr ? "تم تسجيل النتيجة بانتظار الاعتماد." : "Result recorded (pending approval)."
      }
    >
      {({ close, onSuccess }) => (
        <RecordResultForm
          locale={locale}
          competitionId={competitionId}
          participations={participations}
          onCancel={close}
          onSuccess={() => onSuccess()}
        />
      )}
    </FormDialog>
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
  onCancel,
  onSuccess,
}: {
  locale: Locale;
  competitionId: string;
  members: Array<{ id: string; memberCode: string; fullNameEn: string; fullNameAr: string }>;
  onCancel?: () => void;
  onSuccess?: () => void;
}) {
  const isAr = locale === "ar";
  const [state, action, pending] = useActionState(queueCompetitionPointsAction, INITIAL);

  useFormDialogSuccess(state.status, onSuccess);

  return (
    <form action={action} className="flex flex-col gap-4">
      <input type="hidden" name="locale" value={locale} />
      <input type="hidden" name="competitionId" value={competitionId} />
      {state.status === "error" && state.message ? (
        <Alert variant="danger">{state.message}</Alert>
      ) : null}

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5 text-start sm:col-span-2">
          <Label htmlFor="qpts-member" required>
            {isAr ? "العضو" : "Member"}
          </Label>
          <select id="qpts-member" name="memberId" required defaultValue="" className={SELECT_CLS}>
            <option value="" disabled>
              {isAr ? "اختر العضو..." : "Select member..."}
            </option>
            {members.map((m) => (
              <option key={m.id} value={m.id}>
                {m.memberCode} — {isAr ? m.fullNameAr : m.fullNameEn}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-col gap-1.5 text-start">
          <Label htmlFor="qpts-key" required>
            {isAr ? "مفتاح النشاط" : "Activity Key"}
          </Label>
          <Input
            id="qpts-key"
            name="activityKey"
            placeholder="participation / finalist / win"
            required
          />
        </div>

        <div className="flex flex-col gap-1.5 text-start">
          <Label htmlFor="qpts-amount" required>
            {isAr ? "النقاط" : "Points"}
          </Label>
          <Input
            id="qpts-amount"
            name="amount"
            type="number"
            min={1}
            placeholder={isAr ? "مثال: 30" : "e.g. 30"}
            required
          />
        </div>

        <div className="flex flex-col gap-1.5 text-start sm:col-span-2">
          <Label htmlFor="qpts-reason" required>
            {isAr ? "السبب الموثّق" : "Verified Reason"}
          </Label>
          <Input
            id="qpts-reason"
            name="reason"
            placeholder={isAr ? "السبب الموثّق" : "Verified reason"}
            required
          />
        </div>

        <label className="flex items-center gap-2 text-xs sm:col-span-2">
          <input type="checkbox" name="isWinOrAward" />
          {isAr ? "جائزة / فوز (COMPETITION_WIN)" : "Award / Win (COMPETITION_WIN)"}
        </label>
      </div>

      <FormDialogFooter
        locale={locale}
        onCancel={onCancel}
        pending={pending}
        submitLabel={isAr ? "إنشاء معاملة نقاط معلّقة" : "Queue Pending Points"}
        pendingLabel={isAr ? "جارٍ الإرسال..." : "Queueing..."}
      />
    </form>
  );
}

export function QueueCompetitionPointsDialog({
  locale,
  competitionId,
  members,
}: {
  locale: Locale;
  competitionId: string;
  members: Array<{ id: string; memberCode: string; fullNameEn: string; fullNameAr: string }>;
}) {
  const isAr = locale === "ar";
  return (
    <FormDialog
      locale={locale}
      size="lg"
      triggerLabel={isAr ? "إضافة نقاط معلّقة" : "Queue Points"}
      triggerVariant="outline"
      title={isAr ? "إنشاء معاملة نقاط معلّقة للمسابقة" : "Queue Pending Competition Points"}
      description={
        isAr
          ? "أرسل نقاط المسابقة كمعاملة معلّقة ليتم اعتمادها في سجل النقاط الموحد."
          : "Queue a pending points transaction linked to this competition for approval in the Points ledger."
      }
      successMessage={
        isAr
          ? "تم إرسال نقاط المسابقة كمعاملة معلّقة في سجل النقاط."
          : "Competition points queued as PENDING in Points ledger."
      }
    >
      {({ close, onSuccess }) => (
        <QueueCompetitionPointsForm
          locale={locale}
          competitionId={competitionId}
          members={members}
          onCancel={close}
          onSuccess={() => onSuccess()}
        />
      )}
    </FormDialog>
  );
}
