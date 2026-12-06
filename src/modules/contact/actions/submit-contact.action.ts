"use server";

import { headers } from "next/headers";
import { type Locale } from "@/i18n";
import { normalizeError } from "@/lib/errors";
import { type ActionResult } from "@/lib/http";
import { submitContactMessage } from "../services/contact.service";
import { type ContactSubmissionInput, type ContactSubmissionResult } from "../types/contact.types";

/**
 * Server Action for the public Contact form.
 * Persists validated submissions to PostgreSQL without sending emails or Telegram notifications.
 */
export async function submitContactAction(
  input: ContactSubmissionInput,
): Promise<ActionResult<ContactSubmissionResult>> {
  try {
    const requestHeaders = await headers();
    const forwardedFor = requestHeaders.get("x-forwarded-for");
    const clientIp =
      forwardedFor?.split(",")[0]?.trim() ?? requestHeaders.get("x-real-ip") ?? "unknown";

    const locale: Locale = input.locale === "ar" ? "ar" : "en";
    const result = await submitContactMessage({ ...input, locale }, { clientKey: clientIp });

    return { success: true, data: result };
  } catch (error: unknown) {
    const appError = normalizeError(error);
    return {
      success: false,
      error: {
        code: appError.code,
        message: appError.expose
          ? appError.message
          : "Unable to process your message right now. Please try again later.",
        ...(appError.expose && appError.details !== undefined ? { details: appError.details } : {}),
      },
    };
  }
}
