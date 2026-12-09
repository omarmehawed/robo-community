import "server-only";
import { AuditResult } from "@/generated/prisma/client";
import { getPrismaClient } from "@/lib/prisma";
import { recordAuditEvent } from "@/modules/audit";
import { type AuthPrincipal, hasPermission, PERMISSIONS } from "@/modules/rbac";
import { fetchStoredFileBytes, getStoredFileMetadata } from "./storage.service";

export type FileDeliveryResult =
  | { kind: "ok"; body: Buffer; mimeType: string; originalName: string; isPublic: boolean }
  | { kind: "error"; status: 401 | 403 | 404 | 503; message: string };

/**
 * Enforces resource-level authorization & IDOR protection before delivering any stored file.
 * Private files require authentication, RBAC permission, AND ownership/relationship verification.
 */
export async function resolveAuthorizedFileDelivery(
  fileId: string,
  authCtx: AuthPrincipal | null,
): Promise<FileDeliveryResult> {
  let file;
  try {
    file = await getStoredFileMetadata(fileId);
  } catch {
    return { kind: "error", status: 503, message: "File service temporarily unavailable." };
  }
  if (!file) {
    return { kind: "error", status: 404, message: "File not found." };
  }

  if (file.visibility === "PUBLIC") {
    try {
      const obj = await fetchStoredFileBytes(file.storageKey);
      return {
        kind: "ok",
        body: obj.body,
        mimeType: file.mimeType,
        originalName: file.originalName,
        isPublic: true,
      };
    } catch {
      return { kind: "error", status: 503, message: "File unavailable." };
    }
  }

  if (!authCtx) {
    if (file.module === "USER_AVATAR") {
      const publicLeader = await getPrismaClient().user.findFirst({
        where: {
          avatarFileId: file.id,
          status: "ACTIVE",
          memberProfile: {
            status: "ACTIVE",
            roleAssignments: {
              some: {
                endedAt: null,
                roleKey: {
                  in: ["BOARD_HEAD", "BOARD_VICE_HEAD", "COMMITTEE_HEAD", "COMMITTEE_VICE_HEAD"],
                },
              },
            },
          },
        },
        select: { id: true },
      });
      if (publicLeader) {
        try {
          const obj = await fetchStoredFileBytes(file.storageKey);
          return {
            kind: "ok",
            body: obj.body,
            mimeType: file.mimeType,
            originalName: file.originalName,
            isPublic: true,
          };
        } catch {
          return { kind: "error", status: 503, message: "File unavailable." };
        }
      }
    }
    return { kind: "error", status: 401, message: "Authentication required." };
  }

  const prisma = getPrismaClient();
  let authorized = false;

  if (file.module === "COMPETITION_SUBMISSION") {
    const submission = await prisma.competitionSubmission.findFirst({
      where: { fileId: file.id },
      include: {
        participation: {
          include: {
            team: {
              include: {
                members: { where: { leftAt: null }, select: { memberId: true } },
              },
            },
          },
        },
      },
    });

    if (submission) {
      if (hasPermission(authCtx, PERMISSIONS.COMPETITIONS_SUBMISSIONS_REVIEW)) {
        authorized = true;
      } else if (
        hasPermission(authCtx, PERMISSIONS.COMPETITIONS_VIEW, { ownerUserId: authCtx.userId })
      ) {
        const member = await prisma.member.findUnique({
          where: { userId: authCtx.userId },
          select: { id: true },
        });
        if (member) {
          const isIndividualOwner = submission.participation.memberId === member.id;
          const isTeamMember = Boolean(
            submission.participation.team?.members.some((m) => m.memberId === member.id),
          );
          if (isIndividualOwner || isTeamMember) {
            authorized = true;
          }
        }
      }
    } else if (file.uploadedById === authCtx.userId) {
      authorized = true;
    }
  } else if (file.module === "COMPETITION_RESULT_EVIDENCE") {
    authorized =
      hasPermission(authCtx, PERMISSIONS.COMPETITIONS_RESULTS_MANAGE) ||
      hasPermission(authCtx, PERMISSIONS.COMPETITIONS_RESULTS_APPROVE) ||
      hasPermission(authCtx, PERMISSIONS.COMPETITIONS_VIEW);
  } else if (file.module === "COMPETITION_STAGE_FILE") {
    authorized =
      hasPermission(authCtx, PERMISSIONS.COMPETITIONS_STAGES_MANAGE) ||
      hasPermission(authCtx, PERMISSIONS.COMPETITIONS_VIEW);
  } else if (file.module === "USER_AVATAR") {
    if (
      file.uploadedById === authCtx.userId ||
      hasPermission(authCtx, PERMISSIONS.SYSTEM_USERS_MANAGE) ||
      hasPermission(authCtx, PERMISSIONS.MEMBERS_DIRECTORY_VIEW)
    ) {
      authorized = true;
    } else {
      const owner = await prisma.user.findFirst({
        where: { id: authCtx.userId, avatarFileId: file.id },
        select: { id: true },
      });
      authorized = Boolean(owner);
    }
  } else if (file.uploadedById === authCtx.userId) {
    authorized = true;
  }

  if (!authorized) {
    await recordAuditEvent({
      actorUserId: authCtx.userId,
      action: "PRIVATE_FILE_ACCESS_DENIED",
      targetType: "StoredFile",
      targetId: file.id,
      result: AuditResult.FAILURE,
      metadata: { module: file.module },
    });
    return { kind: "error", status: 403, message: "Forbidden." };
  }

  try {
    const obj = await fetchStoredFileBytes(file.storageKey);
    await recordAuditEvent({
      actorUserId: authCtx.userId,
      action: "PRIVATE_FILE_ACCESSED",
      targetType: "StoredFile",
      targetId: file.id,
      result: AuditResult.SUCCESS,
      metadata: { module: file.module },
    });

    return {
      kind: "ok",
      body: obj.body,
      mimeType: file.mimeType,
      originalName: file.originalName,
      isPublic: false,
    };
  } catch {
    return {
      kind: "error",
      status: 503,
      message: "Stored file object could not be retrieved.",
    };
  }
}
