import { z } from "zod";
import { type Locale } from "@/i18n";

const VALIDATION_MESSAGES = {
  en: {
    nameMin: "Please enter your full name (at least 2 characters).",
    nameMax: "Full name must be 120 characters or fewer.",
    emailInvalid: "Please enter a valid email address.",
    emailMax: "Email address is too long.",
    subjectMin: "Please enter a subject (at least 3 characters).",
    subjectMax: "Subject must be 200 characters or fewer.",
    messageMin: "Please enter a message of at least 10 characters.",
    messageMax: "Message must be 4,000 characters or fewer.",
    consentRequired: "You must accept the Privacy Policy before submitting.",
  },
  ar: {
    nameMin: "يرجى إدخال الاسم الكامل (حرفان على الأقل).",
    nameMax: "يجب ألا يتجاوز الاسم الكامل 120 حرفاً.",
    emailInvalid: "يرجى إدخال بريد إلكتروني صحيح.",
    emailMax: "البريد الإلكتروني طويل جداً.",
    subjectMin: "يرجى إدخال موضوع للرسالة (3 أحرف على الأقل).",
    subjectMax: "يجب ألا يتجاوز الموضوع 200 حرف.",
    messageMin: "يرجى كتابة رسالة لا تقل عن 10 أحرف.",
    messageMax: "يجب ألا تتجاوز الرسالة 4000 حرف.",
    consentRequired: "يجب الموافقة على سياسة الخصوصية قبل الإرسال.",
  },
} as const;

export function createContactSubmissionSchema(locale: Locale = "en") {
  const m = VALIDATION_MESSAGES[locale];

  return z.object({
    name: z.string().trim().min(2, m.nameMin).max(120, m.nameMax),
    email: z.string().trim().toLowerCase().max(254, m.emailMax).pipe(z.email(m.emailInvalid)),
    subject: z.string().trim().min(3, m.subjectMin).max(200, m.subjectMax),
    message: z.string().trim().min(10, m.messageMin).max(4000, m.messageMax),
    privacyConsent: z.literal(true, { message: m.consentRequired }),
    website: z.string().max(200).optional().default(""),
  });
}

export type ValidatedContactSubmission = z.infer<ReturnType<typeof createContactSubmissionSchema>>;
