"use client";

import { useActionState } from "react";
import {
  Alert,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Input,
  Label,
} from "@/components/ui";
import { type Locale } from "@/i18n";
import {
  changeMemberStatusAction,
  transferCommitteeAction,
  type MemberActionState,
} from "@/modules/members";

const initialState: MemberActionState = { status: "idle" };

export function MemberLifecycleForms({
  locale,
  memberId,
  currentStatus,
  currentCommitteeId,
  committees,
}: {
  locale: Locale;
  memberId: string;
  currentStatus: "ACTIVE" | "INACTIVE" | "ALUMNI";
  currentCommitteeId: string | null;
  committees: { id: string; code: string; nameEn: string; nameAr: string }[];
}) {
  const [transferState, transferAction, transferPending] = useActionState(
    transferCommitteeAction,
    initialState,
  );
  const [statusState, statusAction, statusPending] = useActionState(
    changeMemberStatusAction,
    initialState,
  );
  const isAr = locale === "ar";

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
      {/* Transactional Committee Transfer */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">
            {isAr ? "نقل اللجنة (يحفظ السجل التاريخي)" : "Committee Transfer (Preserves History)"}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <form action={transferAction} className="flex flex-col gap-3">
            <input type="hidden" name="locale" value={locale} />
            <input type="hidden" name="memberId" value={memberId} />

            {transferState.status === "success" ? (
              <Alert variant="success">
                {isAr
                  ? "تم نقل اللجنة وحفظ السجل السابق."
                  : "Committee transferred; prior history preserved."}
              </Alert>
            ) : null}
            {transferState.status === "error" && transferState.message ? (
              <Alert variant="danger">{transferState.message}</Alert>
            ) : null}

            <div className="flex flex-col gap-1.5 text-start">
              <Label htmlFor="transfer-committee">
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

            <Button type="submit" variant="primary" size="sm" loading={transferPending}>
              {isAr ? "تأكيد النقل" : "Transfer Committee"}
            </Button>
          </form>
        </CardContent>
      </Card>

      {/* Membership Lifecycle Status */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">
            {isAr ? "تغيير حالة العضوية" : "Membership Lifecycle Status"}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <form action={statusAction} className="flex flex-col gap-3">
            <input type="hidden" name="locale" value={locale} />
            <input type="hidden" name="memberId" value={memberId} />

            {statusState.status === "success" ? (
              <Alert variant="success">
                {isAr
                  ? "تم تحديث حالة العضوية وتسجيلها."
                  : "Membership status updated and recorded."}
              </Alert>
            ) : null}
            {statusState.status === "error" && statusState.message ? (
              <Alert variant="danger">{statusState.message}</Alert>
            ) : null}

            <div className="flex flex-col gap-1.5 text-start">
              <Label htmlFor="lifecycle-status">{isAr ? "الحالة الجديدة" : "New Status"}</Label>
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
              <Label htmlFor="lifecycle-reason">
                {isAr ? "السبب (اختياري)" : "Reason (optional)"}
              </Label>
              <Input id="lifecycle-reason" name="reason" />
            </div>

            <Button type="submit" variant="outline" size="sm" loading={statusPending}>
              {isAr ? "تحديث الحالة" : "Update Status"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
