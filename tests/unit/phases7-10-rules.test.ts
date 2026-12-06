import { describe, expect, it } from "vitest";
import { shouldGenerateAttendancePoints } from "@/modules/events-server";
import { computePointsBalances, determineEligibleRank } from "@/modules/points-server";
import { isCycleAcceptingApplications } from "@/modules/recruitment-server";
import { isValidTaskTransition } from "@/modules/tasks-server";

describe("Phase 7 — Recruitment Cycle Window Rules", () => {
  const now = new Date("2026-10-15T12:00:00Z");

  it("accepts applications only when status is OPEN and within window", () => {
    expect(
      isCycleAcceptingApplications(
        {
          status: "OPEN",
          opensAt: new Date("2026-10-01T00:00:00Z"),
          closesAt: new Date("2026-10-31T23:59:59Z"),
        },
        now,
      ),
    ).toBe(true);
  });

  it("rejects applications when status is CLOSED or DRAFT or outside window", () => {
    expect(
      isCycleAcceptingApplications(
        {
          status: "CLOSED",
          opensAt: new Date("2026-10-01T00:00:00Z"),
          closesAt: new Date("2026-10-31T23:59:59Z"),
        },
        now,
      ),
    ).toBe(false);

    expect(
      isCycleAcceptingApplications(
        {
          status: "OPEN",
          opensAt: new Date("2026-10-20T00:00:00Z"),
          closesAt: new Date("2026-10-31T23:59:59Z"),
        },
        now,
      ),
    ).toBe(false);
  });
});

describe("Phase 8 — Immutable Points Ledger & Configurable Ranks", () => {
  it("separates approved, pending, and rejected balances accurately with compensating corrections", () => {
    const balances = computePointsBalances([
      { amount: 50, status: "APPROVED" },
      { amount: -10, status: "APPROVED" }, // compensating correction
      { amount: 25, status: "PENDING" },
      { amount: 100, status: "REJECTED" },
    ]);
    expect(balances.approvedBalance).toBe(40);
    expect(balances.pendingBalance).toBe(25);
  });

  it("never invents rank thresholds when minApprovedPoints is null or autoPromotion is disabled", () => {
    const unconfigured = [
      {
        key: "ROOKIE" as const,
        sortOrder: 1,
        minApprovedPoints: null,
        requiredAchievementCount: null,
        autoPromotionEnabled: false,
      },
      {
        key: "ENGINEER" as const,
        sortOrder: 2,
        minApprovedPoints: null,
        requiredAchievementCount: null,
        autoPromotionEnabled: true,
      },
    ];
    expect(determineEligibleRank(500, 10, unconfigured)).toBeNull();
  });

  it("selects highest eligible rank when thresholds are configured and enabled", () => {
    const configured = [
      {
        key: "ROOKIE" as const,
        sortOrder: 1,
        minApprovedPoints: 0,
        requiredAchievementCount: null,
        autoPromotionEnabled: true,
      },
      {
        key: "ENGINEER" as const,
        sortOrder: 2,
        minApprovedPoints: 100,
        requiredAchievementCount: 1,
        autoPromotionEnabled: true,
      },
      {
        key: "INNOVATOR" as const,
        sortOrder: 3,
        minApprovedPoints: 300,
        requiredAchievementCount: 3,
        autoPromotionEnabled: true,
      },
    ];
    expect(determineEligibleRank(150, 1, configured)).toBe("ENGINEER");
    expect(determineEligibleRank(350, 2, configured)).toBe("ENGINEER");
    expect(determineEligibleRank(350, 3, configured)).toBe("INNOVATOR");
  });
});

describe("Phase 9 — Task Assignment State Transitions", () => {
  it("permits valid lifecycle transitions and blocks terminal mutations", () => {
    expect(isValidTaskTransition("OPEN", "IN_PROGRESS")).toBe(true);
    expect(isValidTaskTransition("IN_PROGRESS", "SUBMITTED")).toBe(true);
    expect(isValidTaskTransition("SUBMITTED", "COMPLETED")).toBe(true);
    expect(isValidTaskTransition("SUBMITTED", "IN_PROGRESS")).toBe(true);
    expect(isValidTaskTransition("REJECTED", "SUBMITTED")).toBe(true);
    expect(isValidTaskTransition("COMPLETED", "IN_PROGRESS")).toBe(false);
    expect(isValidTaskTransition("CANCELLED", "OPEN")).toBe(false);
  });
});

describe("Phase 10 — Manual Attendance Points Generation Rules", () => {
  it("generates pending points only once for PRESENT attendance with positive points", () => {
    expect(shouldGenerateAttendancePoints("PRESENT", 15, false)).toBe(true);
    expect(shouldGenerateAttendancePoints("PRESENT", 15, true)).toBe(false);
    expect(shouldGenerateAttendancePoints("ABSENT", 15, false)).toBe(false);
    expect(shouldGenerateAttendancePoints("EXCUSED", 15, false)).toBe(false);
    expect(shouldGenerateAttendancePoints("PRESENT", 0, false)).toBe(false);
    expect(shouldGenerateAttendancePoints("PRESENT", null, false)).toBe(false);
  });
});
