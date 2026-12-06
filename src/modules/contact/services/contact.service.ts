import "server-only";
import { createHash } from "node:crypto";
import { type Locale } from "@/i18n";
import { ConflictError, DatabaseError, ValidationError, normalizeError } from "@/lib/errors";
import { logger } from "@/lib/logging";
import {
  type ContactRepository,
  prismaContactRepository,
} from "../repositories/contact.repository";
import { createContactSubmissionSchema } from "../schemas/contact.schema";
import { type ContactSubmissionInput, type ContactSubmissionResult } from "../types/contact.types";

const RATE_LIMIT_WINDOW_MS = 10 * 60 * 1000; // 10 minutes
const RATE_LIMIT_MAX_REQUESTS = 5;
const DUPLICATE_COOLDOWN_MS = 2 * 60 * 1000; // 2 minutes

const ipRequestLog = new Map<string, number[]>();
const recentFingerprints = new Map<string, number>();

export function resetContactAbuseState(): void {
  ipRequestLog.clear();
  recentFingerprints.clear();
}

function checkRateLimit(clientKey: string, now: number): boolean {
  const history = (ipRequestLog.get(clientKey) ?? []).filter(
    (ts) => now - ts < RATE_LIMIT_WINDOW_MS,
  );
  if (history.length >= RATE_LIMIT_MAX_REQUESTS) {
    ipRequestLog.set(clientKey, history);
    return false;
  }
  history.push(now);
  ipRequestLog.set(clientKey, history);
  return true;
}

function createSubmissionFingerprint(email: string, subject: string, message: string): string {
  return createHash("sha256").update(`${email}|${subject}|${message}`).digest("hex");
}

function isDuplicateSubmission(fingerprint: string, now: number): boolean {
  for (const [key, ts] of recentFingerprints.entries()) {
    if (now - ts >= DUPLICATE_COOLDOWN_MS) {
      recentFingerprints.delete(key);
    }
  }
  const previous = recentFingerprints.get(fingerprint);
  if (previous !== undefined && now - previous < DUPLICATE_COOLDOWN_MS) {
    return true;
  }
  return false;
}

export interface SubmitContactDependencies {
  repository?: ContactRepository;
  clientKey?: string;
  now?: () => number;
}

const SERVICE_MESSAGES = {
  en: {
    rateLimited: "Too many submissions in a short period. Please wait a few minutes and try again.",
    duplicate: "This message was already submitted recently. Please wait before sending again.",
    spamRejected: "Unable to process your submission.",
    saveFailed: "We could not save your message right now. Please try again later.",
  },
  ar: {
    rateLimited:
      "تم إرسال عدد كبير من الرسائل خلال فترة قصيرة. يرجى الانتظار بضع دقائق والمحاولة مجدداً.",
    duplicate: "تم إرسال هذه الرسالة مؤخراً بالفعل. يرجى الانتظار قبل إعادة الإرسال.",
    spamRejected: "تعذّرت معالجة طلبك.",
    saveFailed: "تعذّر حفظ رسالتك في الوقت الحالي. يرجى المحاولة لاحقاً.",
  },
} as const;

export async function submitContactMessage(
  input: ContactSubmissionInput,
  deps: SubmitContactDependencies = {},
): Promise<ContactSubmissionResult> {
  const locale: Locale = input.locale === "ar" ? "ar" : "en";
  const messages = SERVICE_MESSAGES[locale];
  const now = (deps.now ?? Date.now)();
  const clientKey = deps.clientKey ?? "anonymous";

  // 1. Validate & normalize input on the server
  const schema = createContactSubmissionSchema(locale);
  const parsed = schema.safeParse(input);
  if (!parsed.success) {
    const fields: Record<string, string[]> = {};
    for (const issue of parsed.error.issues) {
      const key = issue.path.length > 0 ? issue.path.join(".") : "_root";
      const list = fields[key] ?? [];
      list.push(issue.message);
      fields[key] = list;
    }
    throw new ValidationError(
      locale === "ar" ? "يرجى مراجعة الحقول المطلوبة." : "Please check the highlighted fields.",
      { fields },
      parsed.error,
    );
  }

  // 2. Honeypot spam trap
  if (parsed.data.website.trim().length > 0) {
    logger.warn("Blocked suspected contact form spam (honeypot triggered)", { clientKey });
    throw new ValidationError(messages.spamRejected);
  }

  // 3. Per-client sliding-window rate limit
  if (!checkRateLimit(clientKey, now)) {
    logger.warn("Contact form rate limit exceeded", { clientKey });
    throw new ConflictError(messages.rateLimited);
  }

  // 4. Duplicate submission cooldown guard
  const fingerprint = createSubmissionFingerprint(
    parsed.data.email,
    parsed.data.subject,
    parsed.data.message,
  );
  if (isDuplicateSubmission(fingerprint, now)) {
    throw new ConflictError(messages.duplicate);
  }

  // 5. Persist via write-only repository (never expose raw DB errors to visitors)
  const repository = deps.repository ?? prismaContactRepository;
  try {
    const created = await repository.create({
      name: parsed.data.name,
      email: parsed.data.email,
      subject: parsed.data.subject,
      message: parsed.data.message,
      consentAcceptedAt: new Date(now),
    });

    recentFingerprints.set(fingerprint, now);
    logger.info("Contact submission persisted", {
      submissionId: created.id,
      locale,
    });

    return { submissionId: created.id };
  } catch (error: unknown) {
    const normalized = normalizeError(error);
    logger.error("Failed to persist contact submission", {
      code: normalized.code,
      cause: normalized.cause ?? normalized.message,
    });
    throw new DatabaseError(messages.saveFailed, error);
  }
}
