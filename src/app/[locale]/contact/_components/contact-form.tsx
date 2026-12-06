"use client";

import Link from "next/link";
import { type FormEvent, useState } from "react";
import { Alert, Button, Checkbox, FormField, Input, Textarea } from "@/components/ui";
import { type PublicCopy } from "@/content/public";
import { type Locale } from "@/i18n";
import { createContactSubmissionSchema, submitContactAction } from "@/modules/contact";

export interface ContactFormProps {
  locale: Locale;
  copy: PublicCopy["contact"];
}

type FieldErrors = Partial<
  Record<"name" | "email" | "subject" | "message" | "privacyConsent", string>
>;

export function ContactForm({ locale, copy }: ContactFormProps) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [privacyConsent, setPrivacyConsent] = useState(false);
  const [website, setWebsite] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submittedId, setSubmittedId] = useState<string | null>(null);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitting) return;

    setFormError(null);
    setSubmittedId(null);

    // Client-side pre-check using the exact same Zod schema as the server
    const schema = createContactSubmissionSchema(locale);
    const localValidation = schema.safeParse({
      name,
      email,
      subject,
      message,
      privacyConsent,
      website,
    });

    if (!localValidation.success) {
      const nextErrors: FieldErrors = {};
      for (const issue of localValidation.error.issues) {
        const key = issue.path[0] as keyof FieldErrors | undefined;
        if (key && !nextErrors[key]) {
          nextErrors[key] = issue.message;
        }
      }
      setFieldErrors(nextErrors);
      return;
    }

    setFieldErrors({});
    setSubmitting(true);

    try {
      const result = await submitContactAction({
        name,
        email,
        subject,
        message,
        privacyConsent,
        website,
        locale,
      });

      if (result.success) {
        setSubmittedId(result.data.submissionId);
        setName("");
        setEmail("");
        setSubject("");
        setMessage("");
        setPrivacyConsent(false);
      } else {
        const details = result.error.details as { fields?: Record<string, string[]> } | undefined;
        if (details?.fields) {
          const nextErrors: FieldErrors = {};
          for (const [key, messages] of Object.entries(details.fields)) {
            if (messages[0]) {
              nextErrors[key as keyof FieldErrors] = messages[0];
            }
          }
          setFieldErrors(nextErrors);
        }
        setFormError(result.error.message);
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-5">
      {submittedId ? (
        <Alert variant="success" title={copy.successTitle}>
          <p>{copy.successBody}</p>
        </Alert>
      ) : null}

      {formError ? (
        <Alert variant="danger" title={copy.errorTitle}>
          <p>{formError}</p>
        </Alert>
      ) : null}

      {/* Hidden anti-spam honeypot field */}
      <div className="sr-only" aria-hidden="true">
        <label htmlFor="contact-website">Website</label>
        <input
          id="contact-website"
          name="website"
          type="text"
          tabIndex={-1}
          autoComplete="off"
          value={website}
          onChange={(e) => setWebsite(e.target.value)}
        />
      </div>

      <FormField
        id="contact-name"
        label={copy.fields.name}
        required
        {...(fieldErrors.name ? { error: fieldErrors.name } : {})}
      >
        <Input
          id="contact-name"
          name="name"
          autoComplete="name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder={copy.fields.namePlaceholder}
          error={Boolean(fieldErrors.name)}
          disabled={submitting}
        />
      </FormField>

      <FormField
        id="contact-email"
        label={copy.fields.email}
        required
        {...(fieldErrors.email ? { error: fieldErrors.email } : {})}
      >
        <Input
          id="contact-email"
          name="email"
          type="email"
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder={copy.fields.emailPlaceholder}
          error={Boolean(fieldErrors.email)}
          disabled={submitting}
        />
      </FormField>

      <FormField
        id="contact-subject"
        label={copy.fields.subject}
        required
        {...(fieldErrors.subject ? { error: fieldErrors.subject } : {})}
      >
        <Input
          id="contact-subject"
          name="subject"
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
          placeholder={copy.fields.subjectPlaceholder}
          error={Boolean(fieldErrors.subject)}
          disabled={submitting}
        />
      </FormField>

      <FormField
        id="contact-message"
        label={copy.fields.message}
        required
        {...(fieldErrors.message ? { error: fieldErrors.message } : {})}
      >
        <Textarea
          id="contact-message"
          name="message"
          rows={5}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder={copy.fields.messagePlaceholder}
          error={Boolean(fieldErrors.message)}
          disabled={submitting}
        />
      </FormField>

      <div className="flex flex-col gap-1.5">
        <div className="flex items-start gap-2.5">
          <Checkbox
            id="contact-consent"
            checked={privacyConsent}
            onCheckedChange={(checked) => setPrivacyConsent(checked === true)}
            disabled={submitting}
            label={copy.fields.consent}
          />
        </div>
        <Link
          href={`/${locale}/privacy`}
          className="type-caption text-accent-text w-fit underline-offset-4 hover:underline"
        >
          {copy.privacyLink}
        </Link>
        {fieldErrors.privacyConsent ? (
          <p role="alert" className="type-caption text-danger font-medium">
            {fieldErrors.privacyConsent}
          </p>
        ) : null}
      </div>

      <div className="pt-1">
        <Button
          type="submit"
          variant="primary"
          loading={submitting}
          loadingText={copy.fields.submitting}
        >
          {copy.fields.submit}
        </Button>
      </div>
    </form>
  );
}
