"use client";

import { Save } from "lucide-react";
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
import { type AdminCopy } from "@/content/admin/copy";
import { type Locale } from "@/i18n";
import { updateSystemSettingsAction, type AdminActionState } from "@/modules/admin";

export interface SettingsFormProps {
  locale: Locale;
  copy: AdminCopy["settings"];
  canManage: boolean;
  initialValues: {
    platformName: string;
    defaultLocale: "en" | "ar";
    sessionStandardHours: number;
    sessionRememberDays: number;
    maxConcurrentSessions: number;
  };
}

const initialState: AdminActionState = { status: "idle" };

export function SettingsForm({ locale, copy, canManage, initialValues }: SettingsFormProps) {
  const [state, formAction, pending] = useActionState(updateSystemSettingsAction, initialState);

  return (
    <form action={formAction} className="flex flex-col gap-6">
      <input type="hidden" name="locale" value={locale} />

      {!canManage ? <Alert variant="info">{copy.readOnlyNotice}</Alert> : null}
      {state.status === "success" ? <Alert variant="success">{copy.savedSuccess}</Alert> : null}
      {state.status === "error" && state.message ? (
        <Alert variant="danger">{state.message}</Alert>
      ) : null}

      <Card>
        <CardHeader>
          <CardTitle>{copy.generalTitle}</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5 text-start">
            <Label htmlFor="setting-platform-name">{copy.platformNameLabel}</Label>
            <Input
              id="setting-platform-name"
              name="platformName"
              defaultValue={initialValues.platformName}
              disabled={!canManage}
              required
            />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>{copy.localizationTitle}</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5 text-start">
            <Label htmlFor="setting-default-locale">{copy.defaultLocaleLabel}</Label>
            <select
              id="setting-default-locale"
              name="defaultLocale"
              defaultValue={initialValues.defaultLocale}
              disabled={!canManage}
              className="border-border bg-background text-foreground h-10 rounded-md border px-3 text-sm disabled:opacity-60"
            >
              <option value="en">English (en)</option>
              <option value="ar">العربية (ar)</option>
            </select>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>{copy.securityTitle}</CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="flex flex-col gap-1.5 text-start">
            <Label htmlFor="setting-standard-hours">{copy.sessionStandardLabel}</Label>
            <Input
              id="setting-standard-hours"
              name="sessionStandardHours"
              type="number"
              min={1}
              max={72}
              defaultValue={initialValues.sessionStandardHours}
              disabled={!canManage}
              required
            />
          </div>

          <div className="flex flex-col gap-1.5 text-start">
            <Label htmlFor="setting-remember-days">{copy.sessionRememberLabel}</Label>
            <Input
              id="setting-remember-days"
              name="sessionRememberDays"
              type="number"
              min={1}
              max={30}
              defaultValue={initialValues.sessionRememberDays}
              disabled={!canManage}
              required
            />
          </div>

          <div className="flex flex-col gap-1.5 text-start">
            <Label htmlFor="setting-max-sessions">{copy.maxConcurrentLabel}</Label>
            <Input
              id="setting-max-sessions"
              name="maxConcurrentSessions"
              type="number"
              min={1}
              max={10}
              defaultValue={initialValues.maxConcurrentSessions}
              disabled={!canManage}
              required
            />
          </div>
        </CardContent>
      </Card>

      {canManage ? (
        <div className="flex justify-start">
          <Button
            type="submit"
            variant="primary"
            size="lg"
            loading={pending}
            leadingIcon={<Save className="h-4 w-4" aria-hidden="true" />}
          >
            {pending ? copy.savingButton : copy.saveButton}
          </Button>
        </div>
      ) : null}
    </form>
  );
}
