import { describe, expect, it } from "vitest";
import {
  assertStorageVisibilityPolicy,
  generateSafeObjectKey,
  sanitizeOriginalFilename,
  verifyFileMagicBytes,
} from "@/lib/storage/validation";
import {
  canUserAccessSubmissionFile,
  checkMemberCompetitionEligibility,
  isCompetitionPubliclyVisible,
  isCompetitionRegistrationOpen,
  isValidCompetitionTransition,
} from "@/modules/competitions-server";
import { PERMISSIONS } from "@/modules/rbac";

describe("Phase 11 — Competitions Lifecycle & Visibility Rules", () => {
  it("enforces valid status transitions and preserves completed/cancelled history", () => {
    expect(isValidCompetitionTransition("DRAFT", "SCHEDULED")).toBe(true);
    expect(isValidCompetitionTransition("SCHEDULED", "REGISTRATION_OPEN")).toBe(true);
    expect(isValidCompetitionTransition("REGISTRATION_OPEN", "REGISTRATION_CLOSED")).toBe(true);
    expect(isValidCompetitionTransition("ONGOING", "COMPLETED")).toBe(true);
    expect(isValidCompetitionTransition("COMPLETED", "ONGOING")).toBe(false);
    expect(isValidCompetitionTransition("CANCELLED", "REGISTRATION_OPEN")).toBe(false);
  });

  it("never exposes DRAFT competitions publicly even if isPublic is toggled", () => {
    expect(isCompetitionPubliclyVisible({ isPublic: true, status: "DRAFT" })).toBe(false);
    expect(isCompetitionPubliclyVisible({ isPublic: false, status: "ONGOING" })).toBe(false);
    expect(isCompetitionPubliclyVisible({ isPublic: true, status: "REGISTRATION_OPEN" })).toBe(
      true,
    );
  });

  it("enforces registration window boundaries", () => {
    const now = new Date("2026-11-10T12:00:00Z");
    expect(
      isCompetitionRegistrationOpen(
        {
          status: "REGISTRATION_OPEN",
          registrationOpensAt: new Date("2026-11-01T00:00:00Z"),
          registrationClosesAt: new Date("2026-11-20T00:00:00Z"),
        },
        now,
      ),
    ).toBe(true);

    expect(
      isCompetitionRegistrationOpen(
        {
          status: "REGISTRATION_CLOSED",
          registrationOpensAt: new Date("2026-11-01T00:00:00Z"),
          registrationClosesAt: new Date("2026-11-20T00:00:00Z"),
        },
        now,
      ),
    ).toBe(false);

    expect(
      isCompetitionRegistrationOpen(
        {
          status: "REGISTRATION_OPEN",
          registrationOpensAt: new Date("2026-11-15T00:00:00Z"),
          registrationClosesAt: new Date("2026-11-20T00:00:00Z"),
        },
        now,
      ),
    ).toBe(false);
  });
});

describe("Phase 11 — Member Eligibility Policy", () => {
  it("allows ACTIVE members and blocks INACTIVE/ALUMNI unless explicit exception is approved", () => {
    expect(checkMemberCompetitionEligibility("ACTIVE", "ACTIVE_MEMBERS_ONLY", false).eligible).toBe(
      true,
    );
    expect(
      checkMemberCompetitionEligibility("INACTIVE", "ACTIVE_MEMBERS_ONLY", true).eligible,
    ).toBe(false);
    expect(
      checkMemberCompetitionEligibility("ALUMNI", "ACTIVE_WITH_APPROVED_EXCEPTIONS", false)
        .eligible,
    ).toBe(false);
    expect(
      checkMemberCompetitionEligibility("ALUMNI", "ACTIVE_WITH_APPROVED_EXCEPTIONS", true).eligible,
    ).toBe(true);
  });
});

describe("Phase 11 — Cloudflare R2 Storage Security & Policy Separation", () => {
  it("blocks private competition modules from ever being stored as PUBLIC", () => {
    expect(() => assertStorageVisibilityPolicy("COMPETITION_SUBMISSION", "PUBLIC")).toThrow();
    expect(() => assertStorageVisibilityPolicy("COMPETITION_RESULT_EVIDENCE", "PUBLIC")).toThrow();
    expect(() => assertStorageVisibilityPolicy("COMPETITION_SUBMISSION", "PRIVATE")).not.toThrow();
    expect(() => assertStorageVisibilityPolicy("CMS_MEDIA", "PUBLIC")).not.toThrow();
  });

  it("generates opaque isolated object keys without trusting user filenames", () => {
    const privateKey = generateSafeObjectKey(
      "PRIVATE",
      "COMPETITION_SUBMISSION",
      "application/pdf",
    );
    expect(privateKey).toMatch(/^private\/competition-submission\/\d{4}\/\d{2}\/[0-9a-f-]+\.pdf$/);

    const publicKey = generateSafeObjectKey("PUBLIC", "CMS_MEDIA", "image/png");
    expect(publicKey).toMatch(/^public\/cms-media\/\d{4}\/\d{2}\/[0-9a-f-]+\.png$/);

    expect(() => generateSafeObjectKey("PUBLIC", "CMS_MEDIA", "image/svg+xml")).toThrow();
    expect(sanitizeOriginalFilename("../../etc/passwd.pdf")).toBe("passwd.pdf");
  });

  it("verifies binary magic bytes to prevent MIME spoofing", () => {
    const validPdf = Buffer.from("%PDF-1.7\n1 0 obj", "ascii");
    const spoofedPdf = Buffer.from("<script>alert(1)</script>", "utf8");
    const validPng = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

    expect(verifyFileMagicBytes(validPdf, "application/pdf")).toBe(true);
    expect(verifyFileMagicBytes(spoofedPdf, "application/pdf")).toBe(false);
    expect(verifyFileMagicBytes(validPng, "image/png")).toBe(true);
    expect(verifyFileMagicBytes(spoofedPdf, "image/png")).toBe(false);
  });
});

describe("Phase 11 — Private File Resource-Level Authorization (IDOR Prevention)", () => {
  const memberActor = {
    userId: "user-1",
    username: "member1",
    displayName: "Member One",
    systemRole: "STUDENT" as const,
    functionalRole: "COMMITTEE_MEMBER" as const,
    membershipStatus: "ACTIVE" as const,
    memberId: "member-A",
    activeCommitteeId: "c-core-tech",
    effectiveGrants: [
      {
        key: PERMISSIONS.COMPETITIONS_VIEW,
        scope: "OWN" as const,
        committeeId: null,
        source: "SYSTEM_ROLE" as const,
      },
    ],
    permissions: [PERMISSIONS.COMPETITIONS_VIEW],
  };
  const reviewerActor = {
    userId: "user-reviewer",
    username: "reviewer1",
    displayName: "Reviewer One",
    systemRole: "STUDENT" as const,
    functionalRole: "BOARD_HEAD" as const,
    membershipStatus: "ACTIVE" as const,
    memberId: "member-rev",
    activeCommitteeId: null,
    effectiveGrants: [
      {
        key: PERMISSIONS.COMPETITIONS_SUBMISSIONS_REVIEW,
        scope: "GLOBAL" as const,
        committeeId: null,
        source: "FUNCTIONAL_ROLE" as const,
      },
    ],
    permissions: [PERMISSIONS.COMPETITIONS_SUBMISSIONS_REVIEW],
  };

  it("allows reviewer, individual owner, and active team member — and blocks unrelated authenticated members (IDOR)", () => {
    expect(
      canUserAccessSubmissionFile({
        actor: reviewerActor,
        actorMemberId: null,
        submissionOwnerMemberId: "member-A",
        activeTeamMemberIds: [],
      }),
    ).toBe(true);

    expect(
      canUserAccessSubmissionFile({
        actor: memberActor,
        actorMemberId: "member-A",
        submissionOwnerMemberId: "member-A",
        activeTeamMemberIds: [],
      }),
    ).toBe(true);

    expect(
      canUserAccessSubmissionFile({
        actor: memberActor,
        actorMemberId: "member-B",
        submissionOwnerMemberId: null,
        activeTeamMemberIds: ["member-A", "member-B"],
      }),
    ).toBe(true);

    // Unrelated authenticated member MUST be denied (IDOR blocked)
    expect(
      canUserAccessSubmissionFile({
        actor: memberActor,
        actorMemberId: "member-C",
        submissionOwnerMemberId: "member-A",
        activeTeamMemberIds: ["member-A", "member-B"],
      }),
    ).toBe(false);
  });
});
