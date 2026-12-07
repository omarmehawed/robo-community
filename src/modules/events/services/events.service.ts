import { z } from "zod";
import {
  type AttendanceMethod,
  type AttendanceStatus,
  AuditResult,
  type EventFormat,
  type EventRegistrationMode,
  type EventStatus,
} from "@/generated/prisma/client";
import {
  CACHE_TAGS,
  createPublicCachedQuery,
  invalidatePublicCache,
} from "@/lib/cache/public-cache";
import { ConflictError, NotFoundError, ValidationError } from "@/lib/errors";
import { buildPaginationMeta, normalizePagination } from "@/lib/pagination";
import { getPrismaClient } from "@/lib/prisma";
import { recordAuditEvent } from "@/modules/audit";
import { type AuthPrincipal, assertPermission, PERMISSIONS } from "@/modules/rbac";

export function shouldGenerateAttendancePoints(
  status: AttendanceStatus,
  attendancePoints: number | null,
  alreadyAwarded: boolean,
): boolean {
  return (
    status === "PRESENT" && attendancePoints !== null && attendancePoints > 0 && !alreadyAwarded
  );
}

export const createEventSchema = z.object({
  slug: z
    .string()
    .trim()
    .min(3)
    .max(100)
    .regex(/^[a-z0-9-]+$/, "Slug must contain lowercase letters, numbers, and hyphens."),
  titleEn: z.string().trim().min(3).max(160),
  titleAr: z.string().trim().min(3).max(160),
  shortDescriptionEn: z.string().trim().min(5).max(500),
  shortDescriptionAr: z.string().trim().min(5).max(500),
  descriptionEn: z.string().trim().min(5).max(4000),
  descriptionAr: z.string().trim().min(5).max(4000),
  category: z.string().trim().min(2).max(64).default("WORKSHOP"),
  startsAt: z.string().min(4),
  endsAt: z.string().optional().or(z.literal("")),
  locationEn: z.string().trim().min(2).max(180),
  locationAr: z.string().trim().min(2).max(180),
  format: z.enum(["PHYSICAL", "ONLINE", "HYBRID"]).default("PHYSICAL"),
  capacity: z.number().int().min(1).max(10000).nullable().optional(),
  registrationMode: z.enum(["OPEN", "MEMBERS_ONLY", "APPROVAL_REQUIRED", "CLOSED"]).default("OPEN"),
  status: z.enum(["DRAFT", "PUBLISHED"]).default("DRAFT"),
  isPublic: z.boolean().default(false),
  attendancePoints: z.number().int().min(0).max(1000).nullable().optional(),
});

export async function createEvent(
  actor: AuthPrincipal,
  rawInput: z.infer<typeof createEventSchema>,
  meta: { ipAddress?: string | null; userAgent?: string | null },
) {
  assertPermission(actor, PERMISSIONS.EVENTS_CREATE);

  const parsed = createEventSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new ValidationError(parsed.error.issues[0]?.message ?? "Invalid event details.");
  }

  const data = parsed.data;
  const startsAt = new Date(data.startsAt);
  const endsAt = data.endsAt ? new Date(data.endsAt) : null;
  if (Number.isNaN(startsAt.getTime()) || (endsAt && Number.isNaN(endsAt.getTime()))) {
    throw new ValidationError("Invalid event dates.");
  }
  if (endsAt && endsAt <= startsAt) {
    throw new ValidationError("Event end time must be after start time.");
  }

  const prisma = getPrismaClient();
  const existing = await prisma.event.findUnique({ where: { slug: data.slug } });
  if (existing) throw new ConflictError("An event with this slug already exists.");

  const created = await prisma.event.create({
    data: {
      slug: data.slug,
      titleEn: data.titleEn,
      titleAr: data.titleAr,
      shortDescriptionEn: data.shortDescriptionEn,
      shortDescriptionAr: data.shortDescriptionAr,
      descriptionEn: data.descriptionEn,
      descriptionAr: data.descriptionAr,
      category: data.category,
      startsAt,
      endsAt,
      locationEn: data.locationEn,
      locationAr: data.locationAr,
      format: data.format as EventFormat,
      capacity: data.capacity ?? null,
      registrationMode: data.registrationMode as EventRegistrationMode,
      status: data.status as EventStatus,
      isPublic: data.isPublic,
      attendancePoints: data.attendancePoints ?? null,
      createdById: actor.userId,
    },
  });

  invalidatePublicCache(CACHE_TAGS.PUBLIC_EVENTS);

  await recordAuditEvent({
    actorUserId: actor.userId,
    action: "EVENT_CREATED",
    targetType: "Event",
    targetId: created.id,
    result: AuditResult.SUCCESS,
    ipAddress: meta.ipAddress ?? null,
    userAgent: meta.userAgent ?? null,
    metadata: { slug: created.slug, status: created.status, isPublic: created.isPublic },
  });

  return created;
}

export async function updateEventStatus(
  actor: AuthPrincipal,
  input: { eventId: string; status: EventStatus; isPublic: boolean },
  meta: { ipAddress?: string | null; userAgent?: string | null },
) {
  assertPermission(actor, PERMISSIONS.EVENTS_MANAGE);

  const prisma = getPrismaClient();
  const updated = await prisma.event.update({
    where: { id: input.eventId },
    data: { status: input.status, isPublic: input.isPublic },
  });

  invalidatePublicCache(CACHE_TAGS.PUBLIC_EVENTS);

  await recordAuditEvent({
    actorUserId: actor.userId,
    action: "EVENT_STATUS_UPDATED",
    targetType: "Event",
    targetId: updated.id,
    result: AuditResult.SUCCESS,
    ipAddress: meta.ipAddress ?? null,
    userAgent: meta.userAgent ?? null,
    metadata: { status: updated.status, isPublic: updated.isPublic },
  });

  return updated;
}

export async function registerMemberForEvent(
  actor: AuthPrincipal,
  eventId: string,
  memberId: string,
  meta: { ipAddress?: string | null; userAgent?: string | null },
) {
  assertPermission(actor, PERMISSIONS.ATTENDANCE_RECORD);

  const prisma = getPrismaClient();
  const event = await prisma.event.findUnique({ where: { id: eventId } });
  if (!event) throw new NotFoundError("Event not found.");

  const existing = await prisma.eventRegistration.findFirst({
    where: { eventId, memberId },
  });
  if (existing) throw new ConflictError("This member is already registered for the event.");

  if (event.capacity !== null) {
    const count = await prisma.eventRegistration.count({
      where: { eventId, status: { in: ["REGISTERED", "APPROVED"] } },
    });
    if (count >= event.capacity) {
      throw new ConflictError("Event capacity has been reached.");
    }
  }

  const created = await prisma.eventRegistration.create({
    data: { eventId, memberId, status: "REGISTERED" },
  });

  await recordAuditEvent({
    actorUserId: actor.userId,
    action: "EVENT_MEMBER_REGISTERED",
    targetType: "EventRegistration",
    targetId: created.id,
    result: AuditResult.SUCCESS,
    ipAddress: meta.ipAddress ?? null,
    userAgent: meta.userAgent ?? null,
    metadata: { eventId, memberId },
  });

  return created;
}

export async function recordManualAttendance(
  actor: AuthPrincipal,
  input: {
    eventId: string;
    memberId: string;
    status: AttendanceStatus;
    method: "MANUAL" | "ORGANIZER_CHECKIN";
    correctionReason?: string;
  },
  meta: { ipAddress?: string | null; userAgent?: string | null },
) {
  const prisma = getPrismaClient();
  const event = await prisma.event.findUnique({ where: { id: input.eventId } });
  if (!event) throw new NotFoundError("Event not found.");

  const existing = await prisma.eventAttendance.findFirst({
    where: { eventId: input.eventId, memberId: input.memberId },
  });

  if (existing && existing.status !== input.status) {
    assertPermission(actor, PERMISSIONS.ATTENDANCE_CORRECT);
  } else {
    assertPermission(actor, PERMISSIONS.ATTENDANCE_RECORD);
  }

  if (existing && existing.status !== input.status && !input.correctionReason?.trim()) {
    throw new ValidationError(
      "A correction reason is required when changing an existing attendance record.",
    );
  }

  const result = await prisma.$transaction(async (tx) => {
    let pointTxId = existing?.pointTransactionId ?? null;
    const needsPoints = shouldGenerateAttendancePoints(
      input.status,
      event.attendancePoints,
      Boolean(pointTxId),
    );

    if (needsPoints && event.attendancePoints) {
      const sourceRefKey = `event-attendance:${event.id}`;
      const dupPt = await tx.pointTransaction.findFirst({
        where: { memberId: input.memberId, source: "ACTIVITY", sourceRefKey },
      });
      if (!dupPt) {
        const pt = await tx.pointTransaction.create({
          data: {
            memberId: input.memberId,
            amount: event.attendancePoints,
            type: "AWARD",
            source: "ACTIVITY",
            sourceRefKey,
            reason: `Verified attendance: ${event.titleEn}`,
            status: "PENDING",
            createdById: actor.userId,
          },
        });
        pointTxId = pt.id;
      } else {
        pointTxId = dupPt.id;
      }
    }

    if (existing) {
      const updated = await tx.eventAttendance.update({
        where: { id: existing.id },
        data: {
          status: input.status,
          method: input.method as AttendanceMethod,
          recordedById: actor.userId,
          ...(pointTxId ? { pointTransactionId: pointTxId } : {}),
        },
      });

      if (existing.status !== input.status) {
        await tx.attendanceCorrectionLog.create({
          data: {
            attendanceId: existing.id,
            previousStatus: existing.status,
            newStatus: input.status,
            correctedById: actor.userId,
            reason: input.correctionReason?.trim() || "Manual organizer update",
          },
        });
      }

      return { attendance: updated, isCorrection: existing.status !== input.status };
    }

    const created = await tx.eventAttendance.create({
      data: {
        eventId: input.eventId,
        memberId: input.memberId,
        status: input.status,
        method: input.method as AttendanceMethod,
        recordedById: actor.userId,
        ...(pointTxId ? { pointTransactionId: pointTxId } : {}),
      },
    });
    return { attendance: created, isCorrection: false };
  });

  await recordAuditEvent({
    actorUserId: actor.userId,
    action: result.isCorrection ? "EVENT_ATTENDANCE_CORRECTED" : "EVENT_ATTENDANCE_RECORDED",
    targetType: "EventAttendance",
    targetId: result.attendance.id,
    result: AuditResult.SUCCESS,
    ipAddress: meta.ipAddress ?? null,
    userAgent: meta.userAgent ?? null,
    metadata: {
      eventId: input.eventId,
      memberId: input.memberId,
      status: input.status,
      method: input.method,
    },
  });

  return result.attendance;
}

export async function getAdminEventsDashboardData(
  actor: AuthPrincipal,
  query?: { page?: number; pageSize?: number },
) {
  assertPermission(actor, PERMISSIONS.EVENTS_VIEW);
  const { page, pageSize, skip, take } = normalizePagination({
    page: query?.page,
    pageSize: query?.pageSize,
  });

  const prisma = getPrismaClient();
  const [statusCounts, totalRegistrations, totalAttendanceRecords, events] = await Promise.all([
    prisma.event.groupBy({
      by: ["status"],
      _count: { _all: true },
    }),
    prisma.eventRegistration.count(),
    prisma.eventAttendance.count(),
    prisma.event.findMany({
      orderBy: [{ startsAt: "desc" }, { id: "desc" }],
      skip,
      take,
      select: {
        id: true,
        slug: true,
        titleEn: true,
        titleAr: true,
        category: true,
        startsAt: true,
        endsAt: true,
        locationEn: true,
        locationAr: true,
        format: true,
        capacity: true,
        registrationMode: true,
        status: true,
        isPublic: true,
        attendancePoints: true,
        _count: { select: { registrations: true, attendances: true } },
      },
    }),
  ]);

  let totalEvents = 0;
  let publishedEvents = 0;
  for (const row of statusCounts) {
    totalEvents += row._count._all;
    if (row.status === "PUBLISHED") publishedEvents = row._count._all;
  }

  const pagination = buildPaginationMeta(totalEvents, page, pageSize);

  return {
    stats: {
      totalEvents,
      publishedEvents,
      totalRegistrations,
      totalAttendanceRecords,
    },
    pagination,
    events,
  };
}

export async function getAdminEventDetail(actor: AuthPrincipal, eventId: string) {
  assertPermission(actor, PERMISSIONS.EVENTS_VIEW);

  const prisma = getPrismaClient();
  const [event, members] = await Promise.all([
    prisma.event.findUnique({
      where: { id: eventId },
      include: {
        registrations: { orderBy: { createdAt: "desc" } },
        attendances: {
          orderBy: { checkedInAt: "desc" },
          include: { corrections: { orderBy: { createdAt: "desc" } } },
        },
      },
    }),
    prisma.member.findMany({
      orderBy: { fullNameEn: "asc" },
      select: { id: true, memberCode: true, fullNameEn: true, fullNameAr: true, status: true },
    }),
  ]);

  if (!event) throw new NotFoundError("Event not found.");
  const memberMap = new Map(members.map((m) => [m.id, m]));

  return {
    event,
    members,
    registrations: event.registrations.map((r) => ({
      ...r,
      member: r.memberId ? (memberMap.get(r.memberId) ?? null) : null,
    })),
    attendances: event.attendances.map((a) => ({
      ...a,
      member: a.memberId ? (memberMap.get(a.memberId) ?? null) : null,
    })),
  };
}

const fetchPublicPublishedEventsCached = createPublicCachedQuery(
  async () => {
    const prisma = getPrismaClient();
    return prisma.event.findMany({
      where: { status: "PUBLISHED", isPublic: true },
      orderBy: [{ startsAt: "desc" }, { id: "desc" }],
      select: {
        id: true,
        slug: true,
        titleEn: true,
        titleAr: true,
        shortDescriptionEn: true,
        shortDescriptionAr: true,
        category: true,
        startsAt: true,
        endsAt: true,
        locationEn: true,
        locationAr: true,
        format: true,
      },
      take: 60,
    });
  },
  ["public-published-events"],
  { tags: [CACHE_TAGS.PUBLIC_EVENTS], revalidate: 120 },
);

export async function getPublicPublishedEventsFromDb() {
  try {
    return await fetchPublicPublishedEventsCached();
  } catch {
    return [];
  }
}

export async function getPublicPublishedEventBySlugFromDb(slug: string) {
  try {
    const prisma = getPrismaClient();
    return await prisma.event.findFirst({
      where: { slug, status: "PUBLISHED", isPublic: true },
      select: {
        id: true,
        slug: true,
        titleEn: true,
        titleAr: true,
        shortDescriptionEn: true,
        shortDescriptionAr: true,
        descriptionEn: true,
        descriptionAr: true,
        category: true,
        startsAt: true,
        endsAt: true,
        locationEn: true,
        locationAr: true,
        format: true,
        capacity: true,
      },
    });
  } catch {
    return null;
  }
}
