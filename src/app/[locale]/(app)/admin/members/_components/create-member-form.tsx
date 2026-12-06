"use client";

import { UserPlus } from "lucide-react";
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
import { createMemberAction, type MemberActionState } from "@/modules/members";

export interface CreateMemberFormProps {
  locale: Locale;
  committees: { id: string; code: string; nameEn: string; nameAr: string }[];
}

const initialState: MemberActionState = { status: "idle" };

export function CreateMemberForm({ locale, committees }: CreateMemberFormProps) {
  const [state, formAction, pending] = useActionState(createMemberAction, initialState);
  const isAr = locale === "ar";

  return (
    <Card className="border-brand-accent/35 overflow-hidden">
      <div aria-hidden="true" className="bg-brand-accent h-1 w-full" />
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <UserPlus className="text-accent-text h-4.5 w-4.5" aria-hidden="true" />
          <span>{isAr ? "إضافة سجل عضو جديد" : "Add New Member Record"}</span>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <form action={formAction} className="flex flex-col gap-4">
          <input type="hidden" name="locale" value={locale} />

          {state.status === "success" ? (
            <Alert variant="success">
              {isAr ? "تم إنشاء سجل العضو بنجاح." : "Member record created cleanly."}
            </Alert>
          ) : null}
          {state.status === "error" && state.message ? (
            <Alert variant="danger">{state.message}</Alert>
          ) : null}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div className="flex flex-col gap-1.5 text-start">
              <Label htmlFor="m-code" required>
                {isAr ? "رقم العضوية" : "Member ID"}
              </Label>
              <Input id="m-code" name="memberCode" placeholder="ROBO-0001" required />
            </div>

            <div className="flex flex-col gap-1.5 text-start">
              <Label htmlFor="m-name-en" required>
                {isAr ? "الاسم الكامل (إنجليزي)" : "Full Name (English)"}
              </Label>
              <Input id="m-name-en" name="fullNameEn" placeholder="Ahmed Hassan" required />
            </div>

            <div className="flex flex-col gap-1.5 text-start">
              <Label htmlFor="m-name-ar" required>
                {isAr ? "الاسم الكامل (عربي)" : "Full Name (Arabic)"}
              </Label>
              <Input id="m-name-ar" name="fullNameAr" placeholder="أحمد حسن" required />
            </div>

            <div className="flex flex-col gap-1.5 text-start">
              <Label htmlFor="m-committee">{isAr ? "اللجنة النشطة" : "Active Committee"}</Label>
              <select
                id="m-committee"
                name="committeeId"
                className="border-border bg-background text-foreground h-10 rounded-md border px-3 text-sm"
              >
                <option value="">{isAr ? "بدون لجنة حالياً" : "No committee yet"}</option>
                {committees.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.code} — {isAr ? c.nameAr : c.nameEn}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-col gap-1.5 text-start">
              <Label htmlFor="m-phone">{isAr ? "رقم الهاتف (خاص)" : "Phone (Private)"}</Label>
              <Input id="m-phone" name="phone" placeholder="+20..." />
            </div>

            <div className="flex flex-col gap-1.5 text-start">
              <Label htmlFor="m-status">{isAr ? "حالة العضوية" : "Membership Status"}</Label>
              <select
                id="m-status"
                name="status"
                defaultValue="ACTIVE"
                className="border-border bg-background text-foreground h-10 rounded-md border px-3 text-sm"
              >
                <option value="ACTIVE">{isAr ? "نشط (ACTIVE)" : "Active"}</option>
                <option value="INACTIVE">{isAr ? "غير نشط (INACTIVE)" : "Inactive"}</option>
                <option value="ALUMNI">{isAr ? "خريج (ALUMNI)" : "Alumni"}</option>
              </select>
            </div>
          </div>

          <div className="flex justify-start">
            <Button type="submit" variant="primary" loading={pending}>
              {pending
                ? isAr
                  ? "جاري الحفظ..."
                  : "Creating..."
                : isAr
                  ? "إنشاء سجل العضو"
                  : "Create Member"}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
