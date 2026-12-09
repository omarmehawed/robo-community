"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { DEFAULT_LOCALE, isSupportedLocale, type Locale } from "@/i18n";
import { AppError } from "@/lib/errors";
import { getCurrentAuthContext } from "@/modules/auth-server";
import {
  assignLeadershipRole,
  assignLeadershipRoleFromUser,
  endLeadershipAssignment,
} from "../services/leadership.service";
import {
  assignMemberFromUser,
  changeMemberStatus,
  createMemberRecord,
  transferMemberCommittee,
  updateMemberRecord,
} from "../services/members.service";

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

export interface MemberActionState {
  status: "idle" | "success" | "error";
  message?: string;
}

export async function createMemberFromUserAction(
  _prev: MemberActionState,
  formData: FormData,
): Promise<MemberActionState> {
  const locale = normalizeLocale(formData.get("locale"));
  const authCtx = await getCurrentAuthContext();
  if (!authCtx) redirect(`/${locale}/login`);

  try {
    await assignMemberFromUser(
      authCtx,
      {
        userId: String(formData.get("userId") ?? ""),
        committeeId: String(formData.get("committeeId") ?? ""),
        status: String(formData.get("status") ?? "ACTIVE") as "ACTIVE" | "INACTIVE" | "ALUMNI",
      },
      await getMeta(),
    );
    revalidatePath(`/${locale}/admin`);
    revalidatePath(`/${locale}/admin/members`);
    revalidatePath(`/${locale}/admin/committees`);
    revalidatePath(`/${locale}/admin/users`);
    return { status: "success" };
  } catch (error) {
    return {
      status: "error",
      message: error instanceof AppError ? error.message : "Failed to add member from user.",
    };
  }
}

export async function createMemberAction(
  _prev: MemberActionState,
  formData: FormData,
): Promise<MemberActionState> {
  const locale = normalizeLocale(formData.get("locale"));
  const authCtx = await getCurrentAuthContext();
  if (!authCtx) redirect(`/${locale}/login`);

  try {
    await createMemberRecord(
      authCtx,
      {
        memberCode: String(formData.get("memberCode") ?? ""),
        fullNameEn: String(formData.get("fullNameEn") ?? ""),
        fullNameAr: String(formData.get("fullNameAr") ?? ""),
        phone: String(formData.get("phone") ?? ""),
        universityId: String(formData.get("universityId") ?? ""),
        committeeId: String(formData.get("committeeId") ?? ""),
        status: String(formData.get("status") ?? "ACTIVE") as "ACTIVE" | "INACTIVE" | "ALUMNI",
      },
      await getMeta(),
    );
    revalidatePath(`/${locale}/admin`);
    revalidatePath(`/${locale}/admin/members`);
    revalidatePath(`/${locale}/admin/committees`);
    return { status: "success" };
  } catch (error) {
    return {
      status: "error",
      message: error instanceof AppError ? error.message : "Failed to create member.",
    };
  }
}

export async function updateMemberAction(
  _prev: MemberActionState,
  formData: FormData,
): Promise<MemberActionState> {
  const locale = normalizeLocale(formData.get("locale"));
  const authCtx = await getCurrentAuthContext();
  if (!authCtx) redirect(`/${locale}/login`);

  const memberId = String(formData.get("memberId") ?? "");
  try {
    await updateMemberRecord(
      authCtx,
      memberId,
      {
        fullNameEn: String(formData.get("fullNameEn") ?? ""),
        fullNameAr: String(formData.get("fullNameAr") ?? ""),
        phone: String(formData.get("phone") ?? ""),
        universityId: String(formData.get("universityId") ?? ""),
      },
      await getMeta(),
    );
    revalidatePath(`/${locale}/admin/members`);
    revalidatePath(`/${locale}/admin/members/${memberId}`);
    return { status: "success" };
  } catch (error) {
    return {
      status: "error",
      message: error instanceof AppError ? error.message : "Failed to update member.",
    };
  }
}

export async function transferCommitteeAction(
  _prev: MemberActionState,
  formData: FormData,
): Promise<MemberActionState> {
  const locale = normalizeLocale(formData.get("locale"));
  const authCtx = await getCurrentAuthContext();
  if (!authCtx) redirect(`/${locale}/login`);

  const memberId = String(formData.get("memberId") ?? "");
  try {
    await transferMemberCommittee(
      authCtx,
      {
        memberId,
        targetCommitteeId: String(formData.get("targetCommitteeId") ?? ""),
        reason: String(formData.get("reason") ?? ""),
      },
      await getMeta(),
    );
    revalidatePath(`/${locale}/admin`);
    revalidatePath(`/${locale}/admin/members`);
    revalidatePath(`/${locale}/admin/members/${memberId}`);
    revalidatePath(`/${locale}/admin/committees`);
    return { status: "success" };
  } catch (error) {
    return {
      status: "error",
      message: error instanceof AppError ? error.message : "Failed to transfer committee.",
    };
  }
}

export async function changeMemberStatusAction(
  _prev: MemberActionState,
  formData: FormData,
): Promise<MemberActionState> {
  const locale = normalizeLocale(formData.get("locale"));
  const authCtx = await getCurrentAuthContext();
  if (!authCtx) redirect(`/${locale}/login`);

  const memberId = String(formData.get("memberId") ?? "");
  try {
    await changeMemberStatus(
      authCtx,
      {
        memberId,
        newStatus: String(formData.get("newStatus") ?? "ACTIVE") as
          "ACTIVE" | "INACTIVE" | "ALUMNI",
        reason: String(formData.get("reason") ?? ""),
      },
      await getMeta(),
    );
    revalidatePath(`/${locale}/admin`);
    revalidatePath(`/${locale}/admin/members`);
    revalidatePath(`/${locale}/admin/members/${memberId}`);
    revalidatePath(`/${locale}/admin/committees`);
    revalidatePath(`/${locale}/admin/leadership`);
    revalidatePath(`/${locale}/leadership`);
    return { status: "success" };
  } catch (error) {
    return {
      status: "error",
      message: error instanceof AppError ? error.message : "Failed to update membership status.",
    };
  }
}

export async function assignLeadershipAction(
  _prev: MemberActionState,
  formData: FormData,
): Promise<MemberActionState> {
  const locale = normalizeLocale(formData.get("locale"));
  const authCtx = await getCurrentAuthContext();
  if (!authCtx) redirect(`/${locale}/login`);

  try {
    const userId = String(formData.get("userId") ?? "").trim();
    const memberId = String(formData.get("memberId") ?? "").trim();
    const position = String(formData.get("position") ?? "") as
      "BOARD_HEAD" | "BOARD_VICE_HEAD" | "COMMITTEE_HEAD" | "COMMITTEE_VICE_HEAD";
    const committeeId = String(formData.get("committeeId") ?? "");
    const notes = String(formData.get("notes") ?? "");

    if (userId) {
      await assignLeadershipRoleFromUser(
        authCtx,
        { userId, position, committeeId, notes },
        await getMeta(),
      );
    } else {
      await assignLeadershipRole(
        authCtx,
        { memberId, position, committeeId, notes },
        await getMeta(),
      );
    }
    revalidatePath(`/${locale}/admin`);
    revalidatePath(`/${locale}/admin/leadership`);
    revalidatePath(`/${locale}/admin/committees`);
    revalidatePath(`/${locale}/leadership`);
    revalidatePath(`/${locale}`);
    revalidatePath(`/${locale}/committees`, "layout");
    return { status: "success" };
  } catch (error) {
    return {
      status: "error",
      message: error instanceof AppError ? error.message : "Failed to assign leadership.",
    };
  }
}

export async function endLeadershipAction(
  _prev: MemberActionState,
  formData: FormData,
): Promise<MemberActionState> {
  const locale = normalizeLocale(formData.get("locale"));
  const authCtx = await getCurrentAuthContext();
  if (!authCtx) redirect(`/${locale}/login`);

  try {
    await endLeadershipAssignment(
      authCtx,
      String(formData.get("assignmentId") ?? ""),
      await getMeta(),
    );
    revalidatePath(`/${locale}/admin`);
    revalidatePath(`/${locale}/admin/leadership`);
    revalidatePath(`/${locale}/admin/committees`);
    revalidatePath(`/${locale}/leadership`);
    return { status: "success" };
  } catch (error) {
    return {
      status: "error",
      message: error instanceof AppError ? error.message : "Failed to end leadership assignment.",
    };
  }
}
