import { describe, expect, it } from "vitest";
import { createIsolatedPrismaClient } from "@/lib/prisma";
import {
  resetContactAbuseState,
  submitContactMessage,
} from "@/modules/contact/services/contact.service";

describe("ContactSubmission integration", () => {
  it("persists normalized fields via repository contract", async () => {
    resetContactAbuseState();
    const saved: Array<{ name: string; email: string; consentAcceptedAt: Date }> = [];

    const result = await submitContactMessage(
      {
        name: "  Sara Ali  ",
        email: "  SARA@ROBO.ORG ",
        subject: "Workshop Collaboration",
        message: "We would like to discuss hosting a student robotics session.",
        privacyConsent: true,
        locale: "en",
      },
      {
        clientKey: "integration-mock",
        repository: {
          async create(data) {
            saved.push({
              name: data.name,
              email: data.email,
              consentAcceptedAt: data.consentAcceptedAt,
            });
            return { id: "mock-uuid-1", createdAt: new Date() };
          },
        },
      },
    );

    expect(result.submissionId).toBe("mock-uuid-1");
    expect(saved).toHaveLength(1);
    expect(saved[0]?.name).toBe("Sara Ali");
    expect(saved[0]?.email).toBe("sara@robo.org");
    expect(saved[0]?.consentAcceptedAt).toBeInstanceOf(Date);
  });

  // Live PostgreSQL persistence test — runs ONLY against a dedicated TEST_DATABASE_URL,
  // never against production, and deletes ONLY the exact test record created here.
  const testDbUrl = process.env.TEST_DATABASE_URL;
  const runLiveDbTest = testDbUrl && process.env.NODE_ENV !== "production" ? it : it.skip;

  runLiveDbTest(
    "persists, retrieves, and cleans up a uniquely identifiable test submission",
    async () => {
      resetContactAbuseState();
      const { client, disconnect } = createIsolatedPrismaClient(testDbUrl!);
      let createdId: string | undefined;

      try {
        const uniqueTag = `e2e-test-${Date.now()}`;
        const result = await submitContactMessage(
          {
            name: "Automated Test Runner",
            email: `${uniqueTag}@test.local`,
            subject: `Test Subject ${uniqueTag}`,
            message: `Automated persistence verification payload (${uniqueTag}).`,
            privacyConsent: true,
            locale: "en",
          },
          {
            clientKey: `live-${uniqueTag}`,
            repository: {
              async create(data) {
                const row = await client.contactSubmission.create({
                  data: { ...data, status: "PENDING" },
                  select: { id: true, createdAt: true },
                });
                return row;
              },
            },
          },
        );

        createdId = result.submissionId;
        const retrieved = await client.contactSubmission.findUnique({
          where: { id: createdId },
        });
        expect(retrieved).not.toBeNull();
        expect(retrieved?.email).toBe(`${uniqueTag}@test.local`);
        expect(retrieved?.status).toBe("PENDING");
      } finally {
        if (createdId) {
          await client.contactSubmission.delete({ where: { id: createdId } });
        }
        await disconnect();
      }
    },
  );
});
