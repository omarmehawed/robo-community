# Public Contact Submissions — Architecture & Privacy

## 1. Form Fields & Server Validation

Implemented in `src/modules/contact/schemas/contact.schema.ts` (Zod, bilingual `en`/`ar` error messages):

| Field            | Constraints                                                  |
| ---------------- | ------------------------------------------------------------ |
| `name`           | Required, trimmed, 2–120 characters                          |
| `email`          | Required, trimmed, lowercased, valid email, ≤ 254 characters |
| `subject`        | Required, trimmed, 3–200 characters                          |
| `message`        | Required, trimmed, 10–4,000 characters                       |
| `privacyConsent` | Required checkbox (`true`)                                   |
| `website`        | Hidden anti-spam honeypot field (must be empty)              |

## 2. Database Structure (`ContactSubmission`)

Defined in `prisma/schema.prisma` (`@@map("contact_submissions")`) and `prisma/migrations/0002_add_contact_submissions/migration.sql`:

- `id` (UUID PK), `name`, `email`, `subject`, `message`, `status` (`PENDING | REVIEWED | RESOLVED | ARCHIVED`), `consent_accepted_at` (`TIMESTAMPTZ`), `created_at`, `updated_at`.
- Indexed on `(status, created_at)` and backed by `public.set_updated_at()`.

## 3. Submission Workflow & Abuse Protection

1. `ContactForm` invokes Server Action `submitContactAction()` (`src/modules/contact/actions/submit-contact.action.ts`).
2. `submitContactMessage()` validates with Zod on the server, rejects triggered honeypots, applies a sliding-window per-IP rate limit (5 requests / 10 minutes), and enforces a 2-minute duplicate payload fingerprint cooldown.
3. Persists via write-only `prismaContactRepository.create()`.
4. Never exposes raw database errors or stack traces to visitors.

## 4. Access Restrictions, Notifications & Retention

- **Write-only public surface:** No public read/list API or repository query exists for `contact_submissions`.
- **No emails or Telegram yet:** Email service is outside ROBO's architecture; Telegram notifications belong to Phase 12.
- **Retention policy:** Pending formal organizational approval (explicitly noted on the draft Privacy Policy page).
