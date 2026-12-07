"use client";

import { useActionState } from "react";
import { Alert, Button, Input } from "@/components/ui";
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

export function CmsPageEditorForm({ locale }: { locale: Locale }) {
  const isAr = locale === "ar";
  const [state, action, pending] = useActionState(saveCmsPageDraftAction, INITIAL);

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
              ? "تم حفظ مسودة الصفحة وتسجيل نسخة في سجل المراجعات."
              : "CMS draft saved and revision recorded."}
          </Alert>
        </div>
      ) : null}

      <select name="pageKey" defaultValue="home" className={`${SELECT_CLS} md:col-span-2`}>
        {CMS_PAGE_KEYS.map((k) => (
          <option key={k} value={k}>
            {k}
          </option>
        ))}
      </select>

      <Input name="headingEn" placeholder="Section Heading (English)" required />
      <Input name="headingAr" placeholder="عنوان القسم (عربي)" required />
      <Input name="bodyEn" placeholder="Editorial Body (English)" required />
      <Input name="bodyAr" placeholder="المحتوى التحريري (عربي)" required />
      <Input name="seoTitleEn" placeholder="SEO Title (EN, optional)" />
      <Input name="seoTitleAr" placeholder="عنوان SEO (عربي، اختياري)" />
      <Input name="seoDescEn" placeholder="Meta Description (EN, optional)" />
      <Input name="seoDescAr" placeholder="وصف الميتا (عربي، اختياري)" />
      <Input
        name="note"
        placeholder={isAr ? "ملاحظة التعديل (للمراجعات)" : "Revision note"}
        className="md:col-span-2"
      />

      <div className="md:col-span-2">
        <Button type="submit" size="sm" variant="primary" disabled={pending}>
          {isAr ? "حفظ المسودة وتسجيل مراجعة" : "Save Draft & Record Revision"}
        </Button>
      </div>
    </form>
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

export function CreatePartnerForm({ locale }: { locale: Locale }) {
  const isAr = locale === "ar";
  const [state, action, pending] = useActionState(createPartnerAction, INITIAL);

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
            {isAr ? "تم إضافة الشريك كمسودة." : "Partner created as draft."}
          </Alert>
        </div>
      ) : null}
      <Input name="nameEn" placeholder="Partner Name (EN)" required />
      <Input name="nameAr" placeholder="اسم الشريك (AR)" required />
      <Input name="descriptionEn" placeholder="Description (EN)" />
      <Input name="descriptionAr" placeholder="الوصف (AR)" />
      <Input name="websiteUrl" type="url" placeholder="https://partner.example" />
      <Input name="category" placeholder="Academic / Industry / Sponsor" />
      <div className="md:col-span-2">
        <Button type="submit" size="sm" variant="primary" disabled={pending}>
          {isAr ? "إضافة شريك موثّق" : "Add Verified Partner"}
        </Button>
      </div>
    </form>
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
}: {
  locale: Locale;
  r2Configured: boolean;
}) {
  const isAr = locale === "ar";
  const [state, action, pending] = useActionState(uploadCmsMediaAction, INITIAL);

  return (
    <form action={action} className="grid gap-3 md:grid-cols-3">
      <input type="hidden" name="locale" value={locale} />
      {state.status === "error" && state.message ? (
        <div className="md:col-span-3">
          <Alert variant="danger">{state.message}</Alert>
        </div>
      ) : null}
      <Input name="altTextEn" placeholder="Alt Text (EN)" required />
      <Input name="altTextAr" placeholder="النص البديل (AR)" required />
      <input
        type="file"
        name="file"
        accept="image/png,image/jpeg,image/webp"
        disabled={!r2Configured}
        className="text-xs"
      />
      <div className="md:col-span-3">
        <Button type="submit" size="sm" variant="outline" disabled={pending || !r2Configured}>
          {isAr ? "رفع صورة عامة إلى R2" : "Upload Public Asset to R2"}
        </Button>
      </div>
    </form>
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
