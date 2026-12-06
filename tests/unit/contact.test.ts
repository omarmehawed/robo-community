import { beforeEach, describe, expect, it, vi } from "vitest";
import { ConflictError, DatabaseError, ValidationError } from "@/lib/errors";
import { createContactSubmissionSchema } from "@/modules/contact/schemas/contact.schema";
import {
  resetContactAbuseState,
  submitContactMessage,
} from "@/modules/contact/services/contact.service";

describe("Contact form validation & service business rules", () => {
  beforeEach(() => {
    resetContactAbuseState();
  });

  const validPayload = {
    name: "  Omar Hassan  ",
    email: "  OMAR@EXAMPLE.COM  ",
    subject: "Partnership Inquiry",
    message: "Hello ROBO team, we would like to collaborate on a robotics workshop.",
    privacyConsent: true,
    website: "",
    locale: "en" as const,
  };

  it("validates, trims, and normalizes valid input in EN and AR", () => {
    const parsed = createContactSubmissionSchema("en").parse(validPayload);
    expect(parsed.name).toBe("Omar Hassan");
    expect(parsed.email).toBe("omar@example.com");

    const invalidAr = createContactSubmissionSchema("ar").safeParse({
      name: "",
      email: "bad-email",
      subject: "Hi",
      message: "short",
      privacyConsent: false,
    });
    expect(invalidAr.success).toBe(false);
    if (!invalidAr.success) {
      expect(invalidAr.error.issues.some((i) => i.message.includes("يرجى"))).toBe(true);
    }
  });

  it("persists valid submissions via repository and blocks rapid duplicates", async () => {
    const createMock = vi.fn().mockResolvedValue({ id: "sub-001", createdAt: new Date() });

    const res = await submitContactMessage(validPayload, {
      repository: { create: createMock },
      clientKey: "127.0.0.1",
      now: () => 1_000_000,
    });
    expect(res.submissionId).toBe("sub-001");
    expect(createMock).toHaveBeenCalledTimes(1);

    // Same payload within cooldown is rejected as duplicate
    await expect(
      submitContactMessage(validPayload, {
        repository: { create: createMock },
        clientKey: "127.0.0.1",
        now: () => 1_010_000,
      }),
    ).rejects.toThrow(ConflictError);
  });

  it("rejects honeypot spam submissions without touching the database", async () => {
    const createMock = vi.fn();
    await expect(
      submitContactMessage(
        { ...validPayload, website: "https://spam.example.com" },
        { repository: { create: createMock }, clientKey: "10.0.0.2" },
      ),
    ).rejects.toThrow(ValidationError);
    expect(createMock).not.toHaveBeenCalled();
  });

  it("enforces per-IP rate limiting", async () => {
    const createMock = vi.fn().mockResolvedValue({ id: "sub-rl", createdAt: new Date() });

    for (let i = 0; i < 5; i++) {
      await submitContactMessage(
        { ...validPayload, subject: `Inquiry #${i + 1}` },
        { repository: { create: createMock }, clientKey: "10.0.0.99", now: () => 2_000_000 + i },
      );
    }

    await expect(
      submitContactMessage(
        { ...validPayload, subject: "Inquiry #6" },
        { repository: { create: createMock }, clientKey: "10.0.0.99", now: () => 2_000_010 },
      ),
    ).rejects.toThrow(ConflictError);
  });

  it("maps repository errors safely to DatabaseError without leaking credentials", async () => {
    const failingRepo = {
      create: vi.fn().mockRejectedValue(new Error("postgresql://user:secret@host/db refused")),
    };

    let caught: unknown;
    try {
      await submitContactMessage(validPayload, {
        repository: failingRepo,
        clientKey: "10.0.0.5",
      });
    } catch (err) {
      caught = err;
    }

    expect(caught).toBeInstanceOf(DatabaseError);
    expect((caught as DatabaseError).message).not.toContain("secret");
  });
});
