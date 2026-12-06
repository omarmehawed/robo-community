"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { DEFAULT_LOCALE, isSupportedLocale, type Locale } from "@/i18n";
import { AppError } from "@/lib/errors";
import { getCurrentAuthContext } from "@/modules/auth-server";
import {
  createTaskAndAssign,
  reviewTaskSubmission,
  submitTaskWork,
  updateMemberAssignmentStatus,
} from "../services/tasks.service";

async function getMeta() {
  const h = await headers();
  const forwarded = h.get("x-forwarded-for");
  return {
    ipAddress: forwarded ? (forwarded.split(",")[0]?.trim() ?? null) : h.get("x-real-ip"),
    userAgent: h.get("user-agent"),
  };
}

function normalizeLocale(raw: FormDataEntryValue | null): Locale {
  if (typeof raw === "string" && isSupportedLocale(raw)) return raw;
  return DEFAULT_LOCALE;
}

export interface TasksActionState {
  status: "idle" | "success" | "error";
  message?: string;
}

export async function createTaskAction(
  _prev: TasksActionState,
  formData: FormData,
): Promise<TasksActionState> {
  const locale = normalizeLocale(formData.get("locale"));
  const authCtx = await getCurrentAuthContext();
  if (!authCtx) redirect(`/${locale}/login`);

  const rawPoints = String(formData.get("proposedPoints") ?? "").trim();
  const memberIds = formData
    .getAll("memberIds")
    .map((v) => String(v))
    .filter(Boolean);

  try {
    await createTaskAndAssign(
      authCtx,
      {
        title: String(formData.get("title") ?? ""),
        description: String(formData.get("description") ?? ""),
        instructions: String(formData.get("instructions") ?? ""),
        category: String(formData.get("category") ?? "GENERAL"),
        priority: String(formData.get("priority") ?? "MEDIUM") as
          "LOW" | "MEDIUM" | "HIGH" | "URGENT",
        committeeId: String(formData.get("committeeId") ?? ""),
        assignToCommittee: formData.get("assignToCommittee") === "on",
        memberIds,
        dueAt: String(formData.get("dueAt") ?? ""),
        proposedPoints: rawPoints === "" ? null : Number(rawPoints),
      },
      await getMeta(),
    );
    revalidatePath(`/${locale}/admin/tasks`);
    revalidatePath(`/${locale}/workspace/tasks`);
    return { status: "success" };
  } catch (error) {
    return {
      status: "error",
      message: error instanceof AppError ? error.message : "Failed to create task.",
    };
  }
}

export async function startTaskAction(
  _prev: TasksActionState,
  formData: FormData,
): Promise<TasksActionState> {
  const locale = normalizeLocale(formData.get("locale"));
  const authCtx = await getCurrentAuthContext();
  if (!authCtx) redirect(`/${locale}/login`);

  const assignmentId = String(formData.get("assignmentId") ?? "");
  try {
    await updateMemberAssignmentStatus(authCtx, assignmentId, "IN_PROGRESS", await getMeta());
    revalidatePath(`/${locale}/workspace/tasks`);
    revalidatePath(`/${locale}/workspace/tasks/${assignmentId}`);
    return { status: "success" };
  } catch (error) {
    return {
      status: "error",
      message: error instanceof AppError ? error.message : "Failed to start task.",
    };
  }
}

export async function submitTaskWorkAction(
  _prev: TasksActionState,
  formData: FormData,
): Promise<TasksActionState> {
  const locale = normalizeLocale(formData.get("locale"));
  const authCtx = await getCurrentAuthContext();
  if (!authCtx) redirect(`/${locale}/login`);

  const assignmentId = String(formData.get("assignmentId") ?? "");
  try {
    await submitTaskWork(
      authCtx,
      {
        assignmentId,
        description: String(formData.get("description") ?? ""),
        evidenceUrl: String(formData.get("evidenceUrl") ?? ""),
      },
      await getMeta(),
    );
    revalidatePath(`/${locale}/workspace/tasks`);
    revalidatePath(`/${locale}/workspace/tasks/${assignmentId}`);
    revalidatePath(`/${locale}/admin/tasks`);
    return { status: "success" };
  } catch (error) {
    return {
      status: "error",
      message: error instanceof AppError ? error.message : "Failed to submit task work.",
    };
  }
}

export async function reviewTaskSubmissionAction(
  _prev: TasksActionState,
  formData: FormData,
): Promise<TasksActionState> {
  const locale = normalizeLocale(formData.get("locale"));
  const authCtx = await getCurrentAuthContext();
  if (!authCtx) redirect(`/${locale}/login`);

  try {
    await reviewTaskSubmission(
      authCtx,
      {
        submissionId: String(formData.get("submissionId") ?? ""),
        decision: String(formData.get("decision") ?? "REJECTED") as
          "APPROVED" | "CHANGES_REQUESTED" | "REJECTED",
        feedback: String(formData.get("feedback") ?? ""),
      },
      await getMeta(),
    );
    revalidatePath(`/${locale}/admin/tasks`);
    revalidatePath(`/${locale}/admin/points`);
    revalidatePath(`/${locale}/workspace/tasks`);
    return { status: "success" };
  } catch (error) {
    return {
      status: "error",
      message: error instanceof AppError ? error.message : "Failed to review submission.",
    };
  }
}
