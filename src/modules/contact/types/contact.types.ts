import { type Locale } from "@/i18n";

export interface ContactSubmissionInput {
  name: string;
  email: string;
  subject: string;
  message: string;
  privacyConsent: boolean;
  /** Hidden anti-spam honeypot field — must remain empty for human visitors. */
  website?: string;
  locale?: Locale;
}

export interface ContactSubmissionRecord {
  id: string;
  createdAt: Date;
}

export interface ContactSubmissionResult {
  submissionId: string;
}
