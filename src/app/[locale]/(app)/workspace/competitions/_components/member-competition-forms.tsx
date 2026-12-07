"use client";

import { useActionState } from "react";
import { Alert, Button } from "@/components/ui";
import { type Locale } from "@/i18n";
import { type CompetitionActionState, registerIndividualAction } from "@/modules/competitions";

const INITIAL: CompetitionActionState = { status: "idle" };

export function MemberRegisterCompetitionButton({
  locale,
  competitionId,
}: {
  locale: Locale;
  competitionId: string;
}) {
  const isAr = locale === "ar";
  const [state, action, pending] = useActionState(registerIndividualAction, INITIAL);

  return (
    <form action={action} className="flex flex-col gap-2">
      <input type="hidden" name="locale" value={locale} />
      <input type="hidden" name="competitionId" value={competitionId} />
      <Button type="submit" size="sm" variant="primary" disabled={pending}>
        {pending
          ? isAr
            ? "جارٍ التسجيل..."
            : "Registering..."
          : isAr
            ? "التسجيل في المسابقة"
            : "Register to Participate"}
      </Button>
      {state.status === "error" && state.message ? (
        <Alert variant="danger">{state.message}</Alert>
      ) : null}
      {state.status === "success" ? (
        <Alert variant="success">
          {isAr ? "تم إرسال طلب مشاركتك بنجاح." : "Your participation request has been submitted."}
        </Alert>
      ) : null}
    </form>
  );
}
