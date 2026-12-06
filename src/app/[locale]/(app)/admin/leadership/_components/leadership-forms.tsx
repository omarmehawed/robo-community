"use client";

import { useActionState } from "react";
import { Alert, Button, Card, CardContent, CardHeader, CardTitle, Label } from "@/components/ui";
import { type Locale } from "@/i18n";
import {
  assignLeadershipAction,
  endLeadershipAction,
  type MemberActionState,
} from "@/modules/members";

const initialState: MemberActionState = { status: "idle" };

export function AssignLeadershipForm({
  locale,
  committees,
  activeMembers,
}: {
  locale: Locale;
  committees: { id: string; code: string; nameEn: string; nameAr: string }[];
  activeMembers: {
    id: string;
    memberCode: string;
    fullNameEn: string;
    fullNameAr: string;
    activeCommitteeCode: string | null;
  }[];
}) {
  const [state, formAction, pending] = useActionState(assignLeadershipAction, initialState);
  const isAr = locale === "ar";

  return (
    <Card className="border-brand-accent/35 overflow-hidden">
      <div aria-hidden="true" className="bg-brand-accent h-1 w-full" />
      <CardHeader>
        <CardTitle className="text-base">
          {isAr ? "تعيين أو استبدال منصب قيادي" : "Assign or Replace Leadership Position"}
        </CardTitle>
      </CardHeader>
      <CardContent>
        <form action={formAction} className="flex flex-col gap-4">
          <input type="hidden" name="locale" value={locale} />

          {state.status === "success" ? (
            <Alert variant="success">
              {isAr
                ? "تم تحديث التعيين القيادي وحفظ السجل التاريخي."
                : "Leadership assignment updated; prior history preserved."}
            </Alert>
          ) : null}
          {state.status === "error" && state.message ? (
            <Alert variant="danger">{state.message}</Alert>
          ) : null}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="flex flex-col gap-1.5 text-start">
              <Label htmlFor="lead-position" required>
                {isAr ? "المنصب القيادي" : "Position"}
              </Label>
              <select
                id="lead-position"
                name="position"
                className="border-border bg-background text-foreground h-10 rounded-md border px-3 text-sm"
                required
              >
                <option value="BOARD_HEAD">{isAr ? "رئيس مجلس الإدارة" : "Board Head"}</option>
                <option value="BOARD_VICE_HEAD">
                  {isAr ? "نائب رئيس مجلس الإدارة" : "Board Vice Head"}
                </option>
                <option value="COMMITTEE_HEAD">{isAr ? "رئيس لجنة" : "Committee Head"}</option>
                <option value="COMMITTEE_VICE_HEAD">
                  {isAr ? "نائب رئيس لجنة" : "Committee Vice Head"}
                </option>
              </select>
            </div>

            <div className="flex flex-col gap-1.5 text-start">
              <Label htmlFor="lead-committee">
                {isAr ? "اللجنة (للجان فقط)" : "Committee (Committee roles only)"}
              </Label>
              <select
                id="lead-committee"
                name="committeeId"
                className="border-border bg-background text-foreground h-10 rounded-md border px-3 text-sm"
              >
                <option value="">
                  {isAr ? "مجلس الإدارة (بدون لجنة)" : "Board (No committee)"}
                </option>
                {committees.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.code} — {isAr ? c.nameAr : c.nameEn}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-col gap-1.5 text-start">
              <Label htmlFor="lead-member" required>
                {isAr ? "العضو النشط المؤهل" : "Eligible Active Member"}
              </Label>
              <select
                id="lead-member"
                name="memberId"
                className="border-border bg-background text-foreground h-10 rounded-md border px-3 text-sm"
                required
              >
                <option value="">{isAr ? "اختر عضواً نشطاً..." : "Select active member..."}</option>
                {activeMembers.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.memberCode} — {isAr ? m.fullNameAr : m.fullNameEn}
                    {m.activeCommitteeCode ? ` (${m.activeCommitteeCode})` : ""}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex justify-start">
            <Button type="submit" variant="primary" loading={pending}>
              {isAr ? "حفظ التعيين القيادي" : "Save Leadership Assignment"}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}

export function EndLeadershipButton({
  locale,
  assignmentId,
}: {
  locale: Locale;
  assignmentId: string;
}) {
  const [state, formAction, pending] = useActionState(endLeadershipAction, initialState);
  return (
    <form action={formAction} className="inline-flex items-center gap-2">
      <input type="hidden" name="locale" value={locale} />
      <input type="hidden" name="assignmentId" value={assignmentId} />
      <Button type="submit" variant="outline" size="sm" loading={pending}>
        {locale === "ar" ? "إنهاء التكليف" : "End"}
      </Button>
      {state.status === "error" && state.message ? (
        <span className="text-danger text-xs">{state.message}</span>
      ) : null}
    </form>
  );
}
