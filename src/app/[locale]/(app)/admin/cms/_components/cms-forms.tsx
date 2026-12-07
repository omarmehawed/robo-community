"use client";

import { FileEdit, Upload } from "lucide-react";
import { useActionState } from "react";
import { FormDialog, FormDialogFooter, useFormDialogSuccess } from "@/components/shared";
import { Alert, Button, Input, Label } from "@/components/ui";
import { type Locale } from "@/i18n";
import {
  CMS_PAGE_KEYS,
  type CmsActionState,
  createPartnerAction,
  restoreCmsRevisionAction,
  saveCmsPageDraftAction,
  saveNavigationAction,
  transitionCmsPageStatusAction,
  updatePartnerStatusAction,
  uploadCmsMediaAction,
} from "@/modules/cms";

const INITIAL: CmsActionState = { status: "idle" };
const SELECT_CLS =
  "border-input bg-background text-foreground focus:border-brand-accent h-10 w-full rounded-md border px-3 text-sm focus:outline-none";

export function CmsPageEditorForm({
  locale,
  defaultPageKey = "home",
  onCancel,
  onSuccess,
}: {
  locale: Locale;
  defaultPageKey?: string | undefined;
  onCancel?: (() => void) | undefined;
  onSuccess?: (() => void) | undefined;
}) {
  const isAr = locale === "ar";
  const [state, action, pending] = useActionState(saveCmsPageDraftAction, INITIAL);

  useFormDialogSuccess(state.status, onSuccess);

  return (
    <form action={action} className="flex flex-col gap-4">
      <input type="hidden" name="locale" value={locale} />
      {state.status === "error" && state.message ? (
        <Alert variant="danger">{state.message}</Alert>
      ) : null}

      <div className="grid gap-3 md:grid-cols-2">
        <div className="flex flex-col gap-1.5 text-start md:col-span-2">
          <Label htmlFor="cms-page-key" required>
            {isAr ? "مفتاح الصفحة" : "Page Key"}
          </Label>
          <select
            id="cms-page-key"
            name="pageKey"
            defaultValue={defaultPageKey}
            className={SELECT_CLS}
          >
            {CMS_PAGE_KEYS.map((k) => (
              <option key={k} value={k}>
                {k}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-col gap-1.5 text-start">
          <Label htmlFor="cms-heading-en" required>
            {isAr ? "عنوان القسم (إنجليزي)" : "Section Heading (English)"}
          </Label>
          <Input
            id="cms-heading-en"
            name="headingEn"
            placeholder="Section Heading (English)"
            required
          />
        </div>

        <div className="flex flex-col gap-1.5 text-start">
          <Label htmlFor="cms-heading-ar" required>
            {isAr ? "عنوان القسم (عربي)" : "Section Heading (Arabic)"}
          </Label>
          <Input id="cms-heading-ar" name="headingAr" placeholder="عنوان القسم (عربي)" required />
        </div>

        <div className="flex flex-col gap-1.5 text-start">
          <Label htmlFor="cms-body-en" required>
            {isAr ? "المحتوى التحريري (إنجليزي)" : "Editorial Body (English)"}
          </Label>
          <Input id="cms-body-en" name="bodyEn" placeholder="Editorial Body (English)" required />
        </div>

        <div className="flex flex-col gap-1.5 text-start">
          <Label htmlFor="cms-body-ar" required>
            {isAr ? "المحتوى التحريري (عربي)" : "Editorial Body (Arabic)"}
          </Label>
          <Input id="cms-body-ar" name="bodyAr" placeholder="المحتوى التحريري (عربي)" required />
        </div>

        <div className="flex flex-col gap-1.5 text-start">
          <Label htmlFor="cms-seo-title-en">
            {isAr ? "عنوان SEO (إنجليزي، اختياري)" : "SEO Title (EN, Optional)"}
          </Label>
          <Input id="cms-seo-title-en" name="seoTitleEn" placeholder="SEO Title (EN)" />
        </div>

        <div className="flex flex-col gap-1.5 text-start">
          <Label htmlFor="cms-seo-title-ar">
            {isAr ? "عنوان SEO (عربي، اختياري)" : "SEO Title (AR, Optional)"}
          </Label>
          <Input id="cms-seo-title-ar" name="seoTitleAr" placeholder="عنوان SEO (عربي)" />
        </div>

        <div className="flex flex-col gap-1.5 text-start">
          <Label htmlFor="cms-seo-desc-en">
            {isAr ? "وصف الميتا (إنجليزي، اختياري)" : "Meta Description (EN, Optional)"}
          </Label>
          <Input id="cms-seo-desc-en" name="seoDescEn" placeholder="Meta Description (EN)" />
        </div>

        <div className="flex flex-col gap-1.5 text-start">
          <Label htmlFor="cms-seo-desc-ar">
            {isAr ? "وصف الميتا (عربي، اختياري)" : "Meta Description (AR, Optional)"}
          </Label>
          <Input id="cms-seo-desc-ar" name="seoDescAr" placeholder="وصف الميتا (عربي)" />
        </div>

        <div className="flex flex-col gap-1.5 text-start md:col-span-2">
          <Label htmlFor="cms-rev-note">
            {isAr ? "ملاحظة التعديل (للمراجعات)" : "Revision Note"}
          </Label>
          <Input
            id="cms-rev-note"
            name="note"
            placeholder={isAr ? "ملاحظة التعديل (للمراجعات)" : "Revision note"}
          />
        </div>
      </div>

      <FormDialogFooter
        locale={locale}
        onCancel={onCancel}
        pending={pending}
        submitLabel={isAr ? "حفظ المسودة وتسجيل مراجعة" : "Save Draft & Record Revision"}
        pendingLabel={isAr ? "جارٍ الحفظ..." : "Saving..."}
      />
    </form>
  );
}

export function CmsPageEditorDialog({
  locale,
  defaultPageKey,
  mode = "create",
}: {
  locale: Locale;
  defaultPageKey?: string;
  mode?: "create" | "edit";
}) {
  const isAr = locale === "ar";
  const isEdit = mode === "edit";

  return (
    <FormDialog
      locale={locale}
      size="2xl"
      triggerLabel={
        isEdit ? (isAr ? "تعديل" : "Edit Page") : isAr ? "إنشاء / تعديل صفحة" : "Create Page"
      }
      triggerVariant={isEdit ? "outline" : "primary"}
      triggerIcon={isEdit ? <FileEdit className="h-3.5 w-3.5" aria-hidden="true" /> : undefined}
      title={
        isEdit
          ? isAr
            ? `تعديل مسودة الصفحة (${defaultPageKey ?? ""})`
            : `Edit Page Draft (${defaultPageKey ?? ""})`
          : isAr
            ? "إنشاء أو تعديل مسودة صفحة CMS"
            : "Create / Edit CMS Page Draft"
      }
      description={
        isAr
          ? "أدخل المحتوى التحريري باللغتين وبيانات SEO. يتم تسجيل نسخة مراجعة تلقائياً."
          : "Edit bilingual structured copy and SEO metadata. An immutable revision is recorded on save."
      }
      successMessage={
        isAr
          ? "تم حفظ مسودة الصفحة وتسجيل نسخة في سجل المراجعات."
          : "CMS draft saved and revision recorded."
      }
    >
      {({ close, onSuccess }) => (
        <CmsPageEditorForm
          locale={locale}
          defaultPageKey={defaultPageKey}
          onCancel={close}
          onSuccess={() => onSuccess()}
        />
      )}
    </FormDialog>
  );
}

export function CmsStatusTransitionForm({
  locale,
  pageKey,
  canPublish,
}: {
  locale: Locale;
  pageKey: string;
  canPublish: boolean;
}) {
  const isAr = locale === "ar";
  const [state, action, pending] = useActionState(transitionCmsPageStatusAction, INITIAL);

  return (
    <form action={action} className="flex flex-wrap items-center gap-1.5">
      <input type="hidden" name="locale" value={locale} />
      <input type="hidden" name="pageKey" value={pageKey} />
      <Button
        type="submit"
        name="nextStatus"
        value="IN_REVIEW"
        size="sm"
        variant="outline"
        disabled={pending}
      >
        {isAr ? "إرسال للمراجعة" : "Review"}
      </Button>
      {canPublish ? (
        <Button
          type="submit"
          name="nextStatus"
          value="PUBLISHED"
          size="sm"
          variant="primary"
          disabled={pending}
        >
          {isAr ? "نشر" : "Publish"}
        </Button>
      ) : null}
      {state.status === "error" && state.message ? (
        <span className="text-danger text-xs">{state.message}</span>
      ) : null}
    </form>
  );
}

export function RestoreRevisionButton({
  locale,
  revisionId,
}: {
  locale: Locale;
  revisionId: string;
}) {
  const isAr = locale === "ar";
  const [, action, pending] = useActionState(restoreCmsRevisionAction, INITIAL);
  return (
    <form action={action}>
      <input type="hidden" name="locale" value={locale} />
      <input type="hidden" name="revisionId" value={revisionId} />
      <Button type="submit" size="sm" variant="outline" disabled={pending}>
        {isAr ? "استعادة" : "Restore"}
      </Button>
    </form>
  );
}

export function CreatePartnerForm({
  locale,
  onCancel,
  onSuccess,
}: {
  locale: Locale;
  onCancel?: () => void;
  onSuccess?: () => void;
}) {
  const isAr = locale === "ar";
  const [state, action, pending] = useActionState(createPartnerAction, INITIAL);

  useFormDialogSuccess(state.status, onSuccess);

  return (
    <form action={action} className="flex flex-col gap-4">
      <input type="hidden" name="locale" value={locale} />
      {state.status === "error" && state.message ? (
        <Alert variant="danger">{state.message}</Alert>
      ) : null}

      <div className="grid gap-3 md:grid-cols-2">
        <div className="flex flex-col gap-1.5 text-start">
          <Label htmlFor="partner-name-en" required>
            {isAr ? "اسم الشريك (إنجليزي)" : "Partner Name (EN)"}
          </Label>
          <Input id="partner-name-en" name="nameEn" placeholder="Partner Name (EN)" required />
        </div>

        <div className="flex flex-col gap-1.5 text-start">
          <Label htmlFor="partner-name-ar" required>
            {isAr ? "اسم الشريك (عربي)" : "Partner Name (AR)"}
          </Label>
          <Input id="partner-name-ar" name="nameAr" placeholder="اسم الشريك (AR)" required />
        </div>

        <div className="flex flex-col gap-1.5 text-start">
          <Label htmlFor="partner-desc-en">{isAr ? "الوصف (إنجليزي)" : "Description (EN)"}</Label>
          <Input id="partner-desc-en" name="descriptionEn" placeholder="Description (EN)" />
        </div>

        <div className="flex flex-col gap-1.5 text-start">
          <Label htmlFor="partner-desc-ar">{isAr ? "الوصف (عربي)" : "Description (AR)"}</Label>
          <Input id="partner-desc-ar" name="descriptionAr" placeholder="الوصف (AR)" />
        </div>

        <div className="flex flex-col gap-1.5 text-start">
          <Label htmlFor="partner-url">{isAr ? "الموقع الإلكتروني" : "Website URL"}</Label>
          <Input
            id="partner-url"
            name="websiteUrl"
            type="url"
            placeholder="https://partner.example"
          />
        </div>

        <div className="flex flex-col gap-1.5 text-start">
          <Label htmlFor="partner-cat">{isAr ? "التصنيف" : "Category"}</Label>
          <Input id="partner-cat" name="category" placeholder="Academic / Industry / Sponsor" />
        </div>
      </div>

      <FormDialogFooter
        locale={locale}
        onCancel={onCancel}
        pending={pending}
        submitLabel={isAr ? "إضافة شريك موثّق" : "Add Verified Partner"}
        pendingLabel={isAr ? "جارٍ الإضافة..." : "Adding..."}
      />
    </form>
  );
}

export function CreatePartnerDialog({ locale }: { locale: Locale }) {
  const isAr = locale === "ar";
  return (
    <FormDialog
      locale={locale}
      size="xl"
      triggerLabel={isAr ? "إضافة شريك" : "Add Partner"}
      triggerVariant="outline"
      title={isAr ? "إضافة شريك موثّق" : "Add Verified Partner"}
      description={
        isAr
          ? "أدخل بيانات الشريك باللغتين العربية والإنجليزية. يُضاف كمسودة حتى يتم نشره."
          : "Add a verified partner in DRAFT status until published."
      }
      successMessage={isAr ? "تم إضافة الشريك كمسودة." : "Partner created as draft."}
    >
      {({ close, onSuccess }) => (
        <CreatePartnerForm locale={locale} onCancel={close} onSuccess={() => onSuccess()} />
      )}
    </FormDialog>
  );
}

export function PartnerStatusButton({ locale, partnerId }: { locale: Locale; partnerId: string }) {
  const isAr = locale === "ar";
  const [, action, pending] = useActionState(updatePartnerStatusAction, INITIAL);
  return (
    <form action={action} className="flex items-center gap-1.5">
      <input type="hidden" name="locale" value={locale} />
      <input type="hidden" name="partnerId" value={partnerId} />
      <Button
        type="submit"
        name="status"
        value="PUBLISHED"
        size="sm"
        variant="primary"
        disabled={pending}
      >
        {isAr ? "نشر" : "Publish"}
      </Button>
      <Button
        type="submit"
        name="status"
        value="ARCHIVED"
        size="sm"
        variant="outline"
        disabled={pending}
      >
        {isAr ? "أرشفة" : "Archive"}
      </Button>
    </form>
  );
}

export function UploadMediaForm({
  locale,
  r2Configured,
  onCancel,
  onSuccess,
}: {
  locale: Locale;
  r2Configured: boolean;
  onCancel?: () => void;
  onSuccess?: () => void;
}) {
  const isAr = locale === "ar";
  const [state, action, pending] = useActionState(uploadCmsMediaAction, INITIAL);

  useFormDialogSuccess(state.status, onSuccess);

  return (
    <form action={action} className="flex flex-col gap-4">
      <input type="hidden" name="locale" value={locale} />
      {state.status === "error" && state.message ? (
        <Alert variant="danger">{state.message}</Alert>
      ) : null}

      {!r2Configured ? (
        <Alert variant="info">
          {isAr
            ? "اضبط متغيرات R2_* لتفعيل رفع وسائط CMS العامة."
            : "Configure R2_* environment variables to enable durable public media uploads."}
        </Alert>
      ) : null}

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5 text-start">
          <Label htmlFor="media-alt-en" required>
            {isAr ? "النص البديل (إنجليزي)" : "Alt Text (English)"}
          </Label>
          <Input id="media-alt-en" name="altTextEn" placeholder="Alt Text (EN)" required />
        </div>

        <div className="flex flex-col gap-1.5 text-start">
          <Label htmlFor="media-alt-ar" required>
            {isAr ? "النص البديل (عربي)" : "Alt Text (Arabic)"}
          </Label>
          <Input id="media-alt-ar" name="altTextAr" placeholder="النص البديل (AR)" required />
        </div>

        <div className="flex flex-col gap-1.5 text-start sm:col-span-2">
          <Label htmlFor="media-file" required>
            {isAr ? "ملف الصورة (PNG / JPEG / WebP)" : "Image File (PNG / JPEG / WebP)"}
          </Label>
          <input
            id="media-file"
            type="file"
            name="file"
            accept="image/png,image/jpeg,image/webp"
            disabled={!r2Configured}
            className="text-xs disabled:opacity-50"
          />
        </div>
      </div>

      <FormDialogFooter
        locale={locale}
        onCancel={onCancel}
        pending={pending}
        submitDisabled={!r2Configured}
        submitLabel={isAr ? "رفع صورة عامة إلى R2" : "Upload Public Asset to R2"}
        pendingLabel={isAr ? "جارٍ الرفع..." : "Uploading..."}
      />
    </form>
  );
}

export function UploadMediaDialog({
  locale,
  r2Configured,
}: {
  locale: Locale;
  r2Configured: boolean;
}) {
  const isAr = locale === "ar";
  return (
    <FormDialog
      locale={locale}
      size="lg"
      triggerLabel={isAr ? "رفع وسائط" : "Upload Media"}
      triggerVariant="outline"
      triggerIcon={<Upload className="h-4 w-4" aria-hidden="true" />}
      title={isAr ? "رفع وسائط عامة إلى Cloudflare R2" : "Upload Public Media Asset (R2)"}
      description={
        isAr
          ? "ارفع صورة عامة مع النص البديل باللغتين العربية والإنجليزية."
          : "Upload a public image asset with bilingual alt text to Cloudflare R2."
      }
      successMessage={isAr ? "تم رفع الوسائط العامة بنجاح." : "Public media asset uploaded."}
    >
      {({ close, onSuccess }) => (
        <UploadMediaForm
          locale={locale}
          r2Configured={r2Configured}
          onCancel={close}
          onSuccess={() => onSuccess()}
        />
      )}
    </FormDialog>
  );
}

export function NavigationConfigForm({ locale }: { locale: Locale }) {
  const isAr = locale === "ar";
  const [state, action, pending] = useActionState(saveNavigationAction, INITIAL);

  return (
    <form action={action} className="grid gap-3 md:grid-cols-2">
      <input type="hidden" name="locale" value={locale} />
      {state.status === "success" ? (
        <div className="md:col-span-2">
          <Alert variant="success">{isAr ? "تم حفظ إعدادات التذييل." : "Footer copy saved."}</Alert>
        </div>
      ) : null}
      <Input name="footerSummaryEn" placeholder="Footer Description (EN)" />
      <Input name="footerSummaryAr" placeholder="وصف التذييل (AR)" />
      <label className="flex items-center gap-2 text-xs md:col-span-2">
        <input type="checkbox" name="publish" />
        {isAr
          ? "نشر التحديث فوراً (مع الحفاظ على زر تسجيل الدخول)"
          : "Publish immediately (Login & Join buttons preserved)"}
      </label>
      <div className="md:col-span-2">
        <Button type="submit" size="sm" variant="outline" disabled={pending}>
          {isAr ? "حفظ إعدادات التصفح والتذييل" : "Save Navigation & Footer Copy"}
        </Button>
      </div>
    </form>
  );
}
