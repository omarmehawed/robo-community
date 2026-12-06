"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { DEFAULT_LOCALE, isSupportedLocale, type Locale } from "@/i18n";
import { AppError } from "@/lib/errors";
import { getCurrentAuthContext } from "@/modules/auth-server";
import {
  createEvent,
  recordManualAttendance,
  registerMemberForEvent,
  updateEventStatus,
} from "../services/events.service";

async function getMeta() {
  const h = await headers();
  const forwarded = h.get("x-forwarded-for");
  return {
    ipAddress: forwarded ? (forwarded.split(",")[0]?.trim() ?? null) : h.get("x-real-ip"),
    userAgent: h.get("user-agent"),
  };
}

function normalizeLocale(raw: FormDataEntryValue | null): Locale {
  if (typeof raw === "string" && isSupportedLocale(raw)) return raw;
  return DEFAULT_LOCALE;
}

export interface EventsActionState {
  status: "idle" | "success" | "error";
  message?: string;
}

export async function createEventAction(
  _prev: EventsActionState,
  formData: FormData,
): Promise<EventsActionState> {
  const locale = normalizeLocale(formData.get("locale"));
  const authCtx = await getCurrentAuthContext();
  if (!authCtx) redirect(`/${locale}/login`);

  const rawCap = String(formData.get("capacity") ?? "").trim();
  const rawPts = String(formData.get("attendancePoints") ?? "").trim();

  try {
    await createEvent(
      authCtx,
      {
        slug: String(formData.get("slug") ?? ""),
        titleEn: String(formData.get("titleEn") ?? ""),
        titleAr: String(formData.get("titleAr") ?? ""),
        shortDescriptionEn: String(formData.get("shortDescriptionEn") ?? ""),
        shortDescriptionAr: String(formData.get("shortDescriptionAr") ?? ""),
        descriptionEn: String(formData.get("descriptionEn") ?? ""),
        descriptionAr: String(formData.get("descriptionAr") ?? ""),
        category: String(formData.get("category") ?? "WORKSHOP"),
        startsAt: String(formData.get("startsAt") ?? ""),
        endsAt: String(formData.get("endsAt") ?? ""),
        locationEn: String(formData.get("locationEn") ?? ""),
        locationAr: String(formData.get("locationAr") ?? ""),
        format: String(formData.get("format") ?? "PHYSICAL") as "PHYSICAL" | "ONLINE" | "HYBRID",
        capacity: rawCap === "" ? null : Number(rawCap),
        registrationMode: String(formData.get("registrationMode") ?? "OPEN") as
          "OPEN" | "MEMBERS_ONLY" | "APPROVAL_REQUIRED" | "CLOSED",
        status: String(formData.get("status") ?? "DRAFT") as "DRAFT" | "PUBLISHED",
        isPublic: formData.get("isPublic") === "on",
        attendancePoints: rawPts === "" ? null : Number(rawPts),
      },
      await getMeta(),
    );
    revalidatePath(`/${locale}/admin/events`);
    revalidatePath(`/${locale}/events`);
    return { status: "success" };
  } catch (error) {
    return {
      status: "error",
      message: error instanceof AppError ? error.message : "Failed to create event.",
    };
  }
}

export async function updateEventStatusAction(
  _prev: EventsActionState,
  formData: FormData,
): Promise<EventsActionState> {
  const locale = normalizeLocale(formData.get("locale"));
  const authCtx = await getCurrentAuthContext();
  if (!authCtx) redirect(`/${locale}/login`);

  const eventId = String(formData.get("eventId") ?? "");
  try {
    await updateEventStatus(
      authCtx,
      {
        eventId,
        status: String(formData.get("status") ?? "DRAFT") as
          "DRAFT" | "PUBLISHED" | "COMPLETED" | "CANCELLED",
        isPublic: formData.get("isPublic") === "on",
      },
      await getMeta(),
    );
    revalidatePath(`/${locale}/admin/events`);
    revalidatePath(`/${locale}/admin/events/${eventId}`);
    revalidatePath(`/${locale}/events`);
    return { status: "success" };
  } catch (error) {
    return {
      status: "error",
      message: error instanceof AppError ? error.message : "Failed to update event.",
    };
  }
}

export async function registerMemberForEventAction(
  _prev: EventsActionState,
  formData: FormData,
): Promise<EventsActionState> {
  const locale = normalizeLocale(formData.get("locale"));
  const authCtx = await getCurrentAuthContext();
  if (!authCtx) redirect(`/${locale}/login`);

  const eventId = String(formData.get("eventId") ?? "");
  try {
    await registerMemberForEvent(
      authCtx,
      eventId,
      String(formData.get("memberId") ?? ""),
      await getMeta(),
    );
    revalidatePath(`/${locale}/admin/events/${eventId}`);
    return { status: "success" };
  } catch (error) {
    return {
      status: "error",
      message: error instanceof AppError ? error.message : "Failed to register member.",
    };
  }
}

export async function recordAttendanceAction(
  _prev: EventsActionState,
  formData: FormData,
): Promise<EventsActionState> {
  const locale = normalizeLocale(formData.get("locale"));
  const authCtx = await getCurrentAuthContext();
  if (!authCtx) redirect(`/${locale}/login`);

  const eventId = String(formData.get("eventId") ?? "");
  try {
    await recordManualAttendance(
      authCtx,
      {
        eventId,
        memberId: String(formData.get("memberId") ?? ""),
        status: String(formData.get("status") ?? "PRESENT") as
          "PRESENT" | "ABSENT" | "EXCUSED" | "LATE",
        method: String(formData.get("method") ?? "ORGANIZER_CHECKIN") as
          "MANUAL" | "ORGANIZER_CHECKIN",
        correctionReason: String(formData.get("correctionReason") ?? ""),
      },
      await getMeta(),
    );
    revalidatePath(`/${locale}/admin/events/${eventId}`);
    revalidatePath(`/${locale}/admin/points`);
    return { status: "success" };
  } catch (error) {
    return {
      status: "error",
      message: error instanceof AppError ? error.message : "Failed to record attendance.",
    };
  }
}
