import { z } from "zod";
import {
  AuditResult,
  type SubmissionReviewStatus,
  type TaskPriority,
  type TaskStatus,
} from "@/generated/prisma/client";
import { AuthorizationError, ConflictError, NotFoundError, ValidationError } from "@/lib/errors";
import { getPrismaClient } from "@/lib/prisma";
import { recordAuditEvent } from "@/modules/audit";
import { type AuthPrincipal, assertPermission, PERMISSIONS } from "@/modules/rbac";

const ALLOWED_TRANSITIONS: Record<TaskStatus, readonly TaskStatus[]> = {
  DRAFT: ["OPEN", "CANCELLED"],
  OPEN: ["IN_PROGRESS", "SUBMITTED", "CANCELLED"],
  IN_PROGRESS: ["SUBMITTED", "OPEN", "CANCELLED"],
  SUBMITTED: ["UNDER_REVIEW", "COMPLETED", "IN_PROGRESS", "REJECTED"],
  UNDER_REVIEW: ["COMPLETED", "IN_PROGRESS", "REJECTED"],
  REJECTED: ["IN_PROGRESS", "SUBMITTED", "CANCELLED"],
  COMPLETED: [],
  CANCELLED: [],
};

export function isValidTaskTransition(from: TaskStatus, to: TaskStatus): boolean {
  return ALLOWED_TRANSITIONS[from].includes(to);
}

export const createTaskSchema = z.object({
  title: z.string().trim().min(3).max(180),
  description: z.string().trim().min(5).max(3000),
  instructions: z.string().trim().max(3000).optional(),
  category: z.string().trim().min(2).max(64).default("GENERAL"),
  priority: z.enum(["LOW", "MEDIUM", "HIGH", "URGENT"]).default("MEDIUM"),
  committeeId: z.string().uuid().optional().or(z.literal("")),
  assignToCommittee: z.boolean().default(false),
  memberIds: z.array(z.string().uuid()).default([]),
  dueAt: z.string().optional().or(z.literal("")),
  proposedPoints: z.number().int().min(0).max(10000).nullable().optional(),
});

export const submitWorkSchema = z.object({
  assignmentId: z.string().uuid(),
  description: z.string().trim().min(5).max(3000),
  evidenceUrl: z.string().trim().url().optional().or(z.literal("")),
});

export async function createTaskAndAssign(
  actor: AuthPrincipal,
  rawInput: z.infer<typeof createTaskSchema>,
  meta: { ipAddress?: string | null; userAgent?: string | null },
) {
  assertPermission(actor, PERMISSIONS.TASKS_MANAGE);

  const parsed = createTaskSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new ValidationError(parsed.error.issues[0]?.message ?? "Invalid task payload.");
  }

  const data = parsed.data;
  const prisma = getPrismaClient();

  const targetMemberIds = new Set<string>(data.memberIds);
  if (data.assignToCommittee && data.committeeId) {
    const activeMemberships = await prisma.committeeMembership.findMany({
      where: { committeeId: data.committeeId, endedAt: null, member: { status: "ACTIVE" } },
      select: { memberId: true },
    });
    for (const m of activeMemberships) targetMemberIds.add(m.memberId);
  }

  if (targetMemberIds.size === 0) {
    throw new ValidationError(
      "Select at least one member or a committee with active members to assign this task.",
    );
  }

  const dueAt = data.dueAt ? new Date(data.dueAt) : null;
  if (dueAt && Number.isNaN(dueAt.getTime())) {
    throw new ValidationError("Invalid due date.");
  }

  const created = await prisma.$transaction(async (tx) => {
    const task = await tx.task.create({
      data: {
        title: data.title,
        description: data.description,
        instructions: data.instructions || null,
        category: data.category,
        priority: data.priority as TaskPriority,
        committeeId: data.committeeId || null,
        createdById: actor.userId,
        dueAt,
        status: "OPEN",
        proposedPoints: data.proposedPoints ?? null,
      },
    });

    await tx.taskAssignment.createMany({
      data: Array.from(targetMemberIds).map((memberId) => ({
        taskId: task.id,
        memberId,
        status: "OPEN",
      })),
      skipDuplicates: true,
    });

    return task;
  });

  await recordAuditEvent({
    actorUserId: actor.userId,
    action: "TASK_CREATED",
    targetType: "Task",
    targetId: created.id,
    result: AuditResult.SUCCESS,
    ipAddress: meta.ipAddress ?? null,
    userAgent: meta.userAgent ?? null,
    metadata: { assigneeCount: targetMemberIds.size, proposedPoints: created.proposedPoints },
  });

  return created;
}

export async function updateMemberAssignmentStatus(
  actor: AuthPrincipal,
  assignmentId: string,
  nextStatus: TaskStatus,
  meta: { ipAddress?: string | null; userAgent?: string | null },
) {
  assertPermission(actor, PERMISSIONS.TASKS_VIEW_OWN);

  const prisma = getPrismaClient();
  const member = await prisma.member.findUnique({ where: { userId: actor.userId } });
  if (!member) throw new AuthorizationError("No member record linked to this account.");

  const assignment = await prisma.taskAssignment.findUnique({ where: { id: assignmentId } });
  if (!assignment) throw new NotFoundError("Task assignment not found.");
  if (assignment.memberId !== member.id) {
    throw new AuthorizationError("You can only update your own assigned tasks.");
  }

  if (nextStatus !== "IN_PROGRESS") {
    throw new ValidationError("Members can only transition tasks to IN_PROGRESS directly.");
  }
  if (!isValidTaskTransition(assignment.status, nextStatus)) {
    throw new ConflictError(`Cannot transition task from ${assignment.status} to ${nextStatus}.`);
  }

  const updated = await prisma.taskAssignment.update({
    where: { id: assignment.id },
    data: {
      status: nextStatus,
      startedAt: assignment.startedAt ?? new Date(),
    },
  });

  await recordAuditEvent({
    actorUserId: actor.userId,
    action: "TASK_ASSIGNMENT_STARTED",
    targetType: "TaskAssignment",
    targetId: assignment.id,
    result: AuditResult.SUCCESS,
    ipAddress: meta.ipAddress ?? null,
    userAgent: meta.userAgent ?? null,
    metadata: { previousStatus: assignment.status, nextStatus },
  });

  return updated;
}

export async function submitTaskWork(
  actor: AuthPrincipal,
  rawInput: z.infer<typeof submitWorkSchema>,
  meta: { ipAddress?: string | null; userAgent?: string | null },
) {
  assertPermission(actor, PERMISSIONS.TASKS_VIEW_OWN);

  const parsed = submitWorkSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new ValidationError(parsed.error.issues[0]?.message ?? "Invalid task submission.");
  }

  const prisma = getPrismaClient();
  const member = await prisma.member.findUnique({ where: { userId: actor.userId } });
  if (!member) throw new AuthorizationError("No member record linked to this account.");

  const assignment = await prisma.taskAssignment.findUnique({
    where: { id: parsed.data.assignmentId },
  });
  if (!assignment) throw new NotFoundError("Task assignment not found.");
  if (assignment.memberId !== member.id) {
    throw new AuthorizationError("You can only submit work for your own assigned tasks.");
  }
  if (!isValidTaskTransition(assignment.status, "SUBMITTED")) {
    throw new ConflictError(`Cannot submit work when task is ${assignment.status}.`);
  }

  const now = new Date();
  const submission = await prisma.$transaction(async (tx) => {
    const sub = await tx.taskSubmission.create({
      data: {
        assignmentId: assignment.id,
        memberId: member.id,
        description: parsed.data.description,
        evidenceUrl: parsed.data.evidenceUrl || null,
        reviewStatus: "PENDING",
      },
    });
    await tx.taskAssignment.update({
      where: { id: assignment.id },
      data: {
        status: "SUBMITTED",
        startedAt: assignment.startedAt ?? now,
        submittedAt: now,
      },
    });
    return sub;
  });

  await recordAuditEvent({
    actorUserId: actor.userId,
    action: "TASK_WORK_SUBMITTED",
    targetType: "TaskSubmission",
    targetId: submission.id,
    result: AuditResult.SUCCESS,
    ipAddress: meta.ipAddress ?? null,
    userAgent: meta.userAgent ?? null,
    metadata: { assignmentId: assignment.id },
  });

  return submission;
}

export async function reviewTaskSubmission(
  actor: AuthPrincipal,
  input: {
    submissionId: string;
    decision: Exclude<SubmissionReviewStatus, "PENDING">;
    feedback?: string;
  },
  meta: { ipAddress?: string | null; userAgent?: string | null },
) {
  assertPermission(actor, PERMISSIONS.TASKS_REVIEW);

  const prisma = getPrismaClient();
  const submission = await prisma.taskSubmission.findUnique({
    where: { id: input.submissionId },
    include: { assignment: { include: { task: true } } },
  });
  if (!submission) throw new NotFoundError("Task submission not found.");
  if (submission.reviewStatus !== "PENDING") {
    throw new ConflictError("This submission has already been reviewed.");
  }

  const nextAssignmentStatus: TaskStatus =
    input.decision === "APPROVED"
      ? "COMPLETED"
      : input.decision === "CHANGES_REQUESTED"
        ? "IN_PROGRESS"
        : "REJECTED";

  const now = new Date();
  const result = await prisma.$transaction(async (tx) => {
    let createdPointTxId: string | null = null;
    const proposed = submission.assignment.task.proposedPoints;

    if (
      input.decision === "APPROVED" &&
      proposed &&
      proposed > 0 &&
      !submission.pointTransactionId
    ) {
      const sourceRefKey = `task-assignment:${submission.assignmentId}`;
      const existingPt = await tx.pointTransaction.findFirst({
        where: { memberId: submission.memberId, source: "TASK", sourceRefKey },
      });
      if (!existingPt) {
        const pt = await tx.pointTransaction.create({
          data: {
            memberId: submission.memberId,
            amount: proposed,
            type: "AWARD",
            source: "TASK",
            sourceRefKey,
            reason: `Completed task: ${submission.assignment.task.title}`,
            status: "PENDING",
            createdById: actor.userId,
          },
        });
        createdPointTxId = pt.id;
      }
    }

    const updatedSub = await tx.taskSubmission.update({
      where: { id: submission.id },
      data: {
        reviewStatus: input.decision,
        reviewerUserId: actor.userId,
        feedback: input.feedback?.trim() || null,
        reviewedAt: now,
        ...(createdPointTxId ? { pointTransactionId: createdPointTxId } : {}),
      },
    });

    await tx.taskAssignment.update({
      where: { id: submission.assignmentId },
      data: {
        status: nextAssignmentStatus,
        ...(nextAssignmentStatus === "COMPLETED" ? { completedAt: now } : {}),
      },
    });

    return { updatedSub, createdPointTxId };
  });

  await recordAuditEvent({
    actorUserId: actor.userId,
    action: "TASK_SUBMISSION_REVIEWED",
    targetType: "TaskSubmission",
    targetId: submission.id,
    result: AuditResult.SUCCESS,
    ipAddress: meta.ipAddress ?? null,
    userAgent: meta.userAgent ?? null,
    metadata: {
      decision: input.decision,
      createdPendingPointTransactionId: result.createdPointTxId,
    },
  });

  return result;
}

export async function getAdminTasksDashboardData(actor: AuthPrincipal) {
  assertPermission(actor, PERMISSIONS.TASKS_VIEW_ALL);

  const prisma = getPrismaClient();
  const [tasks, pendingSubmissions, members, committees] = await Promise.all([
    prisma.task.findMany({
      orderBy: { createdAt: "desc" },
      take: 40,
      include: { assignments: true },
    }),
    prisma.taskSubmission.findMany({
      where: { reviewStatus: "PENDING" },
      orderBy: { createdAt: "asc" },
      include: { assignment: { include: { task: true } } },
    }),
    prisma.member.findMany({
      where: { status: "ACTIVE" },
      orderBy: { fullNameEn: "asc" },
      select: { id: true, memberCode: true, fullNameEn: true, fullNameAr: true },
    }),
    prisma.committee.findMany({
      where: { isActive: true },
      orderBy: { code: "asc" },
      select: { id: true, code: true, nameEn: true, nameAr: true },
    }),
  ]);

  const memberMap = new Map(members.map((m) => [m.id, m]));
  const allAssignments = tasks.flatMap((t) => t.assignments);

  return {
    stats: {
      totalTasks: tasks.length,
      openAssignments: allAssignments.filter(
        (a) => a.status === "OPEN" || a.status === "IN_PROGRESS",
      ).length,
      pendingSubmissions: pendingSubmissions.length,
      completedAssignments: allAssignments.filter((a) => a.status === "COMPLETED").length,
    },
    tasks,
    pendingSubmissions: pendingSubmissions.map((s) => ({
      ...s,
      member: memberMap.get(s.memberId) ?? null,
    })),
    members,
    committees,
  };
}

export async function getMemberOwnTasksData(actor: AuthPrincipal) {
  assertPermission(actor, PERMISSIONS.TASKS_VIEW_OWN);

  const prisma = getPrismaClient();
  const member = await prisma.member.findUnique({ where: { userId: actor.userId } });
  if (!member) return { member: null, assignments: [] };

  const assignments = await prisma.taskAssignment.findMany({
    where: { memberId: member.id },
    orderBy: { createdAt: "desc" },
    include: {
      task: true,
      submissions: { orderBy: { createdAt: "desc" } },
    },
  });

  return { member, assignments };
}

export async function getMemberTaskAssignmentDetail(actor: AuthPrincipal, assignmentId: string) {
  assertPermission(actor, PERMISSIONS.TASKS_VIEW_OWN);

  const prisma = getPrismaClient();
  const member = await prisma.member.findUnique({ where: { userId: actor.userId } });
  if (!member) throw new AuthorizationError("No member record linked to this account.");

  const assignment = await prisma.taskAssignment.findUnique({
    where: { id: assignmentId },
    include: {
      task: true,
      submissions: { orderBy: { createdAt: "desc" } },
    },
  });
  if (!assignment) throw new NotFoundError("Task assignment not found.");
  if (assignment.memberId !== member.id) {
    throw new AuthorizationError("You can only view your own task assignments.");
  }
  return assignment;
}
