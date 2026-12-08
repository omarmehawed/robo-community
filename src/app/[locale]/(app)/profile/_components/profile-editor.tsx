"use client";

import { Camera, Trash2 } from "lucide-react";
import { useActionState, useRef, useState } from "react";
import {
  Alert,
  Avatar,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Input,
  Label,
  Textarea,
} from "@/components/ui";
import { type Locale } from "@/i18n";
import { updateOwnProfileAction, type AccountActionState } from "@/modules/account";
import { type OwnAccountSettingsData } from "@/modules/account-server";

const INITIAL_STATE: AccountActionState = { status: "idle" };

function splitFallbackName(displayName: string): { first: string; last: string } {
  const parts = displayName.trim().split(/\s+/);
  if (parts.length <= 1) {
    return { first: parts[0] ?? "", last: "" };
  }
  return { first: parts[0] ?? "", last: parts.slice(1).join(" ") };
}

export function ProfileEditor({
  locale,
  profile,
}: {
  locale: Locale;
  profile: OwnAccountSettingsData["profile"];
}) {
  const isAr = locale === "ar";
  const [state, formAction, pending] = useActionState(updateOwnProfileAction, INITIAL_STATE);

  const fallback = splitFallbackName(profile.displayName);
  const initialFirstName = profile.firstName ?? fallback.first;
  const initialLastName = profile.lastName ?? fallback.last;

  const [avatarFileId, setAvatarFileId] = useState<string | null>(profile.avatarFileId);
  const [avatarBusy, setAvatarBusy] = useState(false);
  const [avatarMessage, setAvatarMessage] = useState<{
    kind: "success" | "error";
    text: string;
  } | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  async function handleAvatarUpload(file: File) {
    setAvatarBusy(true);
    setAvatarMessage(null);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/account/avatar", {
        method: "POST",
        body: fd,
      });
      const payload = (await res.json()) as { avatarFileId?: string; error?: string };
      if (!res.ok || !payload.avatarFileId) {
        setAvatarMessage({
          kind: "error",
          text: payload.error ?? (isAr ? "فشل رفع الصورة الشخصية." : "Failed to upload avatar."),
        });
        return;
      }
      setAvatarFileId(payload.avatarFileId);
      setAvatarMessage({
        kind: "success",
        text: isAr ? "تم تحديث الصورة الشخصية بنجاح." : "Avatar updated successfully.",
      });
    } catch {
      setAvatarMessage({
        kind: "error",
        text: isAr ? "تعذر الاتصال بخدمة الملفات." : "Could not reach avatar upload endpoint.",
      });
    } finally {
      setAvatarBusy(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }

  async function handleAvatarRemove() {
    setAvatarBusy(true);
    setAvatarMessage(null);
    try {
      const res = await fetch("/api/account/avatar", { method: "DELETE" });
      if (!res.ok) {
        setAvatarMessage({
          kind: "error",
          text: isAr ? "تعذر إزالة الصورة." : "Failed to remove avatar.",
        });
        return;
      }
      setAvatarFileId(null);
      setAvatarMessage({
        kind: "success",
        text: isAr ? "تمت إزالة الصورة الشخصية." : "Avatar removed.",
      });
    } finally {
      setAvatarBusy(false);
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      {/* Avatar Upload Card */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">{isAr ? "الصورة الشخصية" : "Profile Picture"}</CardTitle>
          <CardDescription>
            {isAr
              ? "صور JPG أو PNG أو WebP بحد أقصى 2 ميجابايت."
              : "JPG, PNG, or WebP up to 2 MB (private authenticated storage)."}
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col items-center gap-4 text-center">
          <Avatar
            {...(avatarFileId ? { src: `/api/files/${avatarFileId}` } : {})}
            alt={profile.displayName}
            fallback={profile.displayName.slice(0, 2).toUpperCase()}
            size="lg"
            className="h-24 w-24 text-xl"
          />

          <div className="flex flex-wrap justify-center gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) void handleAvatarUpload(f);
              }}
            />
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={avatarBusy}
              onClick={() => fileInputRef.current?.click()}
            >
              <Camera className="me-1.5 h-4 w-4" aria-hidden="true" />
              {avatarBusy
                ? isAr
                  ? "جارٍ الرفع..."
                  : "Uploading..."
                : isAr
                  ? "تغيير الصورة"
                  : "Upload Photo"}
            </Button>
            {avatarFileId ? (
              <Button
                type="button"
                size="sm"
                variant="ghost"
                disabled={avatarBusy}
                onClick={handleAvatarRemove}
              >
                <Trash2 className="text-danger me-1 h-4 w-4" aria-hidden="true" />
                {isAr ? "إزالة" : "Remove"}
              </Button>
            ) : null}
          </div>

          {avatarMessage ? (
            <Alert
              variant={avatarMessage.kind === "success" ? "success" : "danger"}
              className="w-full text-start"
            >
              {avatarMessage.text}
            </Alert>
          ) : null}
        </CardContent>
      </Card>

      {/* Personal Info Form (First Name & Last Name only — no Display Name; Read-only Email) */}
      <Card className="lg:col-span-2">
        <CardHeader>
          <CardTitle className="text-base">
            {isAr ? "المعلومات الشخصية" : "Personal Information"}
          </CardTitle>
          <CardDescription>
            {isAr
              ? "عدّل الاسم الأول واسم العائلة ورقم الهاتف والنبذة التعريفية. البريد الإلكتروني غير قابل للتغيير."
              : "Edit your first name, last name, phone number, and bio. Your email address cannot be changed."}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {state.status !== "idle" && state.message ? (
            <Alert variant={state.status === "success" ? "success" : "danger"} className="mb-4">
              {state.message}
            </Alert>
          ) : null}

          <form action={formAction} className="grid gap-4">
            <input type="hidden" name="locale" value={locale} />

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <Label htmlFor="sp-firstName">{isAr ? "الاسم الأول *" : "First Name *"}</Label>
                <Input
                  id="sp-firstName"
                  name="firstName"
                  defaultValue={initialFirstName}
                  required
                  maxLength={80}
                  className="mt-1"
                />
              </div>
              <div>
                <Label htmlFor="sp-lastName">{isAr ? "اسم العائلة *" : "Last Name *"}</Label>
                <Input
                  id="sp-lastName"
                  name="lastName"
                  defaultValue={initialLastName}
                  required
                  maxLength={80}
                  className="mt-1"
                />
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <Label htmlFor="sp-email">
                  {isAr ? "البريد الإلكتروني (غير قابل للتعديل)" : "Email Address (Unchangeable)"}
                </Label>
                <Input
                  id="sp-email"
                  value={profile.email ?? "—"}
                  readOnly
                  disabled
                  className="bg-surface-secondary mt-1"
                />
              </div>
              <div>
                <Label htmlFor="sp-phone">{isAr ? "رقم الهاتف" : "Phone Number"}</Label>
                <Input
                  id="sp-phone"
                  name="phone"
                  defaultValue={profile.phone ?? ""}
                  maxLength={32}
                  className="mt-1"
                />
              </div>
            </div>

            <div>
              <Label htmlFor="sp-bio">{isAr ? "نبذة عني" : "Bio"}</Label>
              <Textarea
                id="sp-bio"
                name="bio"
                defaultValue={profile.bio ?? ""}
                maxLength={500}
                rows={4}
                className="mt-1"
              />
            </div>

            <div className="flex justify-end">
              <Button type="submit" disabled={pending}>
                {pending
                  ? isAr
                    ? "جارٍ الحفظ..."
                    : "Saving..."
                  : isAr
                    ? "حفظ التغييرات"
                    : "Save Profile"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
