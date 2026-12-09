import "server-only";
import { randomBytes, randomInt } from "node:crypto";
import {
  AccountStatus,
  AuditResult,
  type FunctionalRoleKey,
  MembershipStatus,
  NotificationCategory,
  PasswordResetRequestStatus,
  type Prisma,
  SystemRole,
} from "@/generated/prisma/client";
import { CACHE_TAGS, invalidatePublicCache } from "@/lib/cache/public-cache";
import { buildCsv } from "@/lib/csv";
import { AuthorizationError, ConflictError, NotFoundError, ValidationError } from "@/lib/errors";
import { buildPaginationMeta, type PaginationMeta } from "@/lib/pagination";
import { getPrismaClient } from "@/lib/prisma";
import { parseUserAgentSummary, type ParsedUserAgent } from "@/lib/user-agent";
import { recordAuditEvent } from "@/modules/audit";
import { emailSchema, strongPasswordSchema, usernameSchema } from "@/modules/auth";
import {
  generateOpaqueToken,
  hashOpaqueToken,
  hashPassword,
  revokeAllUserSessions,
  revokeSessionById,
} from "@/modules/auth-server";
import {
  assertPermission,
  isSuperAdmin,
  PERMISSIONS,
  requireSuperAdmin,
  type AuthPrincipal,
  type FunctionalRoleValue,
  type MembershipStatusValue,
  type SystemRoleValue,
} from "@/modules/rbac";
import { dispatchSystemTelegramEvent } from "@/modules/telegram-server";
import { isValidAcademicYear, isValidFacultyDepartment } from "../constants/academic";
import {
  getUserAuthorizationDetail,
  type RequestMeta,
  type UserAuthorizationDetail,
} from "./admin-rbac.service";

const ALLOWED_PAGE_SIZES = new Set([15, 25, 50, 100]);
const PASSWORD_RESET_TOKEN_TTL_MS = 30 * 60 * 1000;

export type UserDirectorySortBy =
  "createdAt" | "lastLoginAt" | "displayName" | "username" | "status";

export interface ListUsersDirectoryQuery {
  q?: string | undefined;
  status?: AccountStatus | undefined;
  systemRole?: SystemRoleValue | undefined;
  functionalRole?: FunctionalRoleValue | undefined;
  committeeId?: string | undefined;
  createdFrom?: string | undefined;
  createdTo?: string | undefined;
  sortBy?: UserDirectorySortBy | undefined;
  sortDir?: "asc" | "desc" | undefined;
  page?: number | undefined;
  pageSize?: number | undefined;
}

export interface UserDirectoryItem {
  id: string;
  username: string;
  email: string | null;
  firstName: string | null;
  lastName: string | null;
  displayName: string;
  phone: string | null;
  avatarFileId: string | null;
  status: AccountStatus;
  systemRole: SystemRoleValue;
  functionalRole: FunctionalRoleValue | null;
  membershipStatus: MembershipStatusValue | null;
  memberCode: string | null;
  committeeId: string | null;
  committeeCode: string | null;
  committeeNameEn: string | null;
  committeeNameAr: string | null;
  activeOverrideCount: number;
  lastActiveAt: Date | null;
  lastLoginAt: Date | null;
  createdAt: Date;
}

export interface UserDirectoryResult {
  items: UserDirectoryItem[];
  pagination: PaginationMeta;
  committees: Array<{ id: string; code: string; nameEn: string; nameAr: string }>;
  functionalRoles: Array<{
    id: string;
    key: FunctionalRoleValue;
    nameEn: string;
    nameAr: string;
    requiresCommittee: boolean;
  }>;
}

export interface CreateAdminUserInput {
  firstName: string;
  lastName: string;
  displayName?: string | undefined;
  username: string;
  email?: string | null | undefined;
  phone?: string | null | undefined;
  systemRole: SystemRoleValue;
  functionalRole?: FunctionalRoleValue | null | undefined;
  committeeId?: string | null | undefined;
  academicId?: string | null | undefined;
  academicYear?: string | null | undefined;
  faculty?: string | null | undefined;
  department?: string | null | undefined;
  password?: string | undefined;
  mustChangePassword?: boolean | undefined;
}

export interface UpdateAdminUserProfileInput {
  firstName?: string | null | undefined;
  lastName?: string | null | undefined;
  displayName: string;
  username: string;
  phone?: string | null | undefined;
  bio?: string | null | undefined;
  academicId?: string | null | undefined;
  academicYear?: string | null | undefined;
  faculty?: string | null | undefined;
  department?: string | null | undefined;
  status?: "ACTIVE" | "SUSPENDED" | "FROZEN" | undefined;
  removeAvatar?: boolean | undefined;
}

export interface BulkUserActionInput {
  action: "ACTIVATE" | "SUSPEND" | "ASSIGN_FUNCTIONAL_ROLE";
  userIds: string[];
  functionalRole?: FunctionalRoleValue | null | undefined;
  committeeId?: string | null | undefined;
  reason?: string | undefined;
}

export interface BulkUserActionResult {
  succeeded: string[];
  failed: Array<{ userId: string; reason: string }>;
}

export interface AdminUserSessionSummary {
  id: string;
  createdAt: Date;
  lastSeenAt: Date;
  expiresAt: Date;
  rememberMe: boolean;
  ipAddress: string | null;
  userAgent: string | null;
  parsedUa: ParsedUserAgent;
}

export interface AdminUserAuditEntry {
  id: string;
  action: string;
  targetType: string | null;
  targetId: string | null;
  result: AuditResult;
  ipAddress: string | null;
  metadata: unknown;
  createdAt: Date;
  actorDisplayName: string | null;
}

export interface UserAdminDetailTabs {
  profile: {
    id: string;
    username: string;
    email: string | null;
    firstName: string | null;
    lastName: string | null;
    displayName: string;
    phone: string | null;
    bio: string | null;
    academicId: string | null;
    academicYear: string | null;
    faculty: string | null;
    department: string | null;
    avatarFileId: string | null;
    status: AccountStatus;
    systemRole: SystemRoleValue;
    membershipStatus: MembershipStatusValue | null;
    memberCode: string | null;
    committeeId: string | null;
    committeeNameEn: string | null;
    committeeNameAr: string | null;
    functionalRole: FunctionalRoleValue | null;
    lastActiveAt: Date | null;
    lastLoginAt: Date | null;
    createdAt: Date;
    updatedAt: Date;
    deactivatedAt: Date | null;
  };
  authorization: UserAuthorizationDetail;
  functionalRoles: Array<{
    id: string;
    key: FunctionalRoleValue;
    nameEn: string;
    nameAr: string;
    requiresCommittee: boolean;
  }>;
  security: {
    mustChangePassword: boolean;
    passwordChangedAt: Date | null;
    failedLoginAttempts: number;
    lockedUntil: Date | null;
    hasPassword: boolean;
    activeSessions: AdminUserSessionSummary[];
  };
  auditTrail: AdminUserAuditEntry[];
}

function normalizePageSize(raw: number | undefined): number {
  if (raw && ALLOWED_PAGE_SIZES.has(raw)) {
    return raw;
  }
  return 15;
}

function generateMemberCode(): string {
  const year = new Date().getFullYear();
  const suffix = randomBytes(3).toString("hex").toUpperCase();
  return `ROBO-${year}-${suffix}`;
}

async function assertNotLastActiveSuperAdmin(targetUserId: string): Promise<void> {
  const prisma = getPrismaClient();
  const target = await prisma.user.findUnique({
    where: { id: targetUserId },
    select: { id: true, systemRole: true, status: true },
  });
  if (!target) {
    throw new NotFoundError("Target user not found.");
  }
  if (target.systemRole === SystemRole.SUPER_ADMIN && target.status === AccountStatus.ACTIVE) {
    const activeSuperAdminCount = await prisma.user.count({
      where: { systemRole: SystemRole.SUPER_ADMIN, status: AccountStatus.ACTIVE },
    });
    if (activeSuperAdminCount <= 1) {
      throw new ConflictError(
        "Cannot suspend, freeze, or deactivate the last active Super Admin account.",
      );
    }
  }
}

export async function listUsersDirectory(
  actor: AuthPrincipal,
  query: ListUsersDirectoryQuery = {},
): Promise<UserDirectoryResult> {
  assertPermission(actor, PERMISSIONS.SYSTEM_USERS_MANAGE);

  const prisma = getPrismaClient();
  const page = Math.max(1, Math.floor(query.page ?? 1));
  const pageSize = normalizePageSize(query.pageSize);
  const skip = (page - 1) * pageSize;

  const where: Prisma.UserWhereInput = {};
  const trimmedQ = query.q?.trim();
  if (trimmedQ) {
    where.OR = [
      { displayName: { contains: trimmedQ, mode: "insensitive" } },
      { firstName: { contains: trimmedQ, mode: "insensitive" } },
      { lastName: { contains: trimmedQ, mode: "insensitive" } },
      { username: { contains: trimmedQ, mode: "insensitive" } },
      { email: { contains: trimmedQ, mode: "insensitive" } },
      { memberProfile: { memberCode: { contains: trimmedQ, mode: "insensitive" } } },
    ];
  }

  if (query.status) {
    where.status = query.status;
  }
  if (query.systemRole) {
    where.systemRole = query.systemRole;
  }
  if (query.functionalRole || query.committeeId) {
    where.memberProfile = {
      ...(query.functionalRole
        ? {
            functionalRoleAssignments: {
              some: { endedAt: null, roleKey: query.functionalRole as FunctionalRoleKey },
            },
          }
        : {}),
      ...(query.committeeId
        ? {
            committeeMemberships: {
              some: { endedAt: null, committeeId: query.committeeId },
            },
          }
        : {}),
    };
  }

  if (query.createdFrom || query.createdTo) {
    const createdFilter: Prisma.DateTimeFilter = {};
    if (query.createdFrom) {
      const from = new Date(query.createdFrom);
      if (!Number.isNaN(from.getTime())) {
        createdFilter.gte = from;
      }
    }
    if (query.createdTo) {
      const to = new Date(query.createdTo);
      if (!Number.isNaN(to.getTime())) {
        to.setHours(23, 59, 59, 999);
        createdFilter.lte = to;
      }
    }
    if (createdFilter.gte || createdFilter.lte) {
      where.createdAt = createdFilter;
    }
  }

  const sortDir: "asc" | "desc" = query.sortDir === "asc" ? "asc" : "desc";
  const sortBy: UserDirectorySortBy = query.sortBy ?? "createdAt";
  const orderBy: Prisma.UserOrderByWithRelationInput[] = [
    sortBy === "lastLoginAt"
      ? { lastLoginAt: { sort: sortDir, nulls: "last" } }
      : { [sortBy]: sortDir },
    { id: "asc" },
  ];

  const [total, users, committees, functionalRoles] = await Promise.all([
    prisma.user.count({ where }),
    prisma.user.findMany({
      where,
      orderBy,
      skip,
      take: pageSize,
      select: {
        id: true,
        username: true,
        email: true,
        firstName: true,
        lastName: true,
        displayName: true,
        phone: true,
        avatarFileId: true,
        status: true,
        systemRole: true,
        lastLoginAt: true,
        createdAt: true,
        sessions: {
          orderBy: { lastSeenAt: "desc" },
          take: 1,
          select: { lastSeenAt: true },
        },
        memberProfile: {
          select: {
            status: true,
            memberCode: true,
            committeeMemberships: {
              where: { endedAt: null },
              take: 1,
              include: {
                committee: { select: { id: true, code: true, nameEn: true, nameAr: true } },
              },
            },
            functionalRoleAssignments: {
              where: { endedAt: null },
              take: 1,
              select: { roleKey: true },
            },
          },
        },
        _count: {
          select: {
            permissionOverrides: { where: { revokedAt: null } },
          },
        },
      },
    }),
    prisma.committee.findMany({
      where: { isActive: true },
      orderBy: { nameEn: "asc" },
      select: { id: true, code: true, nameEn: true, nameAr: true },
    }),
    prisma.functionalRole.findMany({
      orderBy: { sortOrder: "asc" },
      select: { id: true, key: true, nameEn: true, nameAr: true, requiresCommittee: true },
    }),
  ]);

  const items: UserDirectoryItem[] = users.map((u) => {
    const activeMembership = u.memberProfile?.committeeMemberships[0] ?? null;
    const activeRole = u.memberProfile?.functionalRoleAssignments[0] ?? null;
    return {
      id: u.id,
      username: u.username,
      email: u.email,
      firstName: u.firstName,
      lastName: u.lastName,
      displayName: u.displayName,
      phone: u.phone,
      avatarFileId: u.avatarFileId,
      status: u.status,
      systemRole: u.systemRole as SystemRoleValue,
      functionalRole: (activeRole?.roleKey ?? null) as FunctionalRoleValue | null,
      membershipStatus: (u.memberProfile?.status ?? null) as MembershipStatusValue | null,
      memberCode: u.memberProfile?.memberCode ?? null,
      committeeId: activeMembership?.committee.id ?? null,
      committeeCode: activeMembership?.committee.code ?? null,
      committeeNameEn: activeMembership?.committee.nameEn ?? null,
      committeeNameAr: activeMembership?.committee.nameAr ?? null,
      activeOverrideCount: u._count.permissionOverrides,
      lastActiveAt: u.sessions[0]?.lastSeenAt ?? null,
      lastLoginAt: u.lastLoginAt,
      createdAt: u.createdAt,
    };
  });

  return {
    items,
    pagination: buildPaginationMeta(total, page, pageSize),
    committees,
    functionalRoles: functionalRoles.map((r) => ({
      id: r.id,
      key: r.key as FunctionalRoleValue,
      nameEn: r.nameEn,
      nameAr: r.nameAr,
      requiresCommittee: r.requiresCommittee,
    })),
  };
}

export async function createAdminUser(
  actor: AuthPrincipal,
  input: CreateAdminUserInput,
  meta: RequestMeta,
): Promise<{ id: string; username: string }> {
  assertPermission(actor, PERMISSIONS.SYSTEM_USERS_MANAGE);
  if (input.systemRole === "SUPER_ADMIN") {
    requireSuperAdmin(actor);
  }

  const firstName = input.firstName.trim();
  const lastName = input.lastName.trim();
  if (firstName.length < 1 || firstName.length > 80) {
    throw new ValidationError("First name must be between 1 and 80 characters.");
  }
  if (lastName.length < 1 || lastName.length > 80) {
    throw new ValidationError("Last name must be between 1 and 80 characters.");
  }

  const displayName = (input.displayName?.trim() || `${firstName} ${lastName}`).trim();
  if (displayName.length < 2 || displayName.length > 160) {
    throw new ValidationError("Display name must be between 2 and 160 characters.");
  }

  const parsedUsername = usernameSchema.safeParse(input.username);
  if (!parsedUsername.success) {
    throw new ValidationError(parsedUsername.error.issues[0]?.message ?? "Invalid username.");
  }
  const username = parsedUsername.data;

  let email: string | null = null;
  if (input.email && input.email.trim().length > 0) {
    const parsedEmail = emailSchema.safeParse(input.email);
    if (!parsedEmail.success) {
      throw new ValidationError(parsedEmail.error.issues[0]?.message ?? "Invalid email.");
    }
    email = parsedEmail.data;
  }

  const phone = input.phone?.trim() ? input.phone.trim().slice(0, 32) : null;

  const isStudent = input.systemRole === "STUDENT";
  const academicId =
    isStudent && input.academicId?.trim() ? input.academicId.trim().slice(0, 64) : null;
  const academicYear =
    isStudent && input.academicYear?.trim() ? input.academicYear.trim().slice(0, 32) : null;
  const faculty = isStudent && input.faculty?.trim() ? input.faculty.trim().slice(0, 120) : null;
  const department =
    isStudent && input.department?.trim() ? input.department.trim().slice(0, 120) : null;

  if (isStudent && !isValidAcademicYear(academicYear)) {
    throw new ValidationError("Invalid Academic Year selected.");
  }
  if (isStudent && !isValidFacultyDepartment(faculty, department)) {
    throw new ValidationError("Selected Department does not belong to the selected Faculty.");
  }

  // Every newly created user gets a 1-3 initial password (or strong password) and must change it on first login
  const rawInitialPwd = input.password?.trim() || String(randomInt(1, 4));
  const isSimpleDigitPwd = rawInitialPwd === "1" || rawInitialPwd === "2" || rawInitialPwd === "3";
  if (!isSimpleDigitPwd) {
    const parsedPassword = strongPasswordSchema.safeParse(rawInitialPwd);
    if (!parsedPassword.success) {
      throw new ValidationError(
        parsedPassword.error.issues[0]?.message ?? "Password does not meet security policy.",
      );
    }
  }
  const forceChange = isSimpleDigitPwd ? true : Boolean(input.mustChangePassword);
  const passwordHash = await hashPassword(rawInitialPwd);

  const prisma = getPrismaClient();
  const [existingUsername, existingEmail] = await Promise.all([
    prisma.user.findUnique({ where: { username }, select: { id: true } }),
    email ? prisma.user.findUnique({ where: { email }, select: { id: true } }) : null,
  ]);

  if (existingUsername) {
    throw new ConflictError("Username is already in use.");
  }
  if (existingEmail) {
    throw new ConflictError("Email address is already in use.");
  }

  let functionalRoleRecord: {
    id: string;
    key: FunctionalRoleKey;
    requiresCommittee: boolean;
  } | null = null;
  if (input.functionalRole) {
    functionalRoleRecord = await prisma.functionalRole.findUnique({
      where: { key: input.functionalRole as FunctionalRoleKey },
      select: { id: true, key: true, requiresCommittee: true },
    });
    if (!functionalRoleRecord) {
      throw new ValidationError("Selected Functional Role does not exist.");
    }
    if (functionalRoleRecord.requiresCommittee && !input.committeeId) {
      throw new ValidationError("This Functional Role requires a Committee assignment.");
    }
  }

  if (input.committeeId) {
    const committee = await prisma.committee.findUnique({
      where: { id: input.committeeId },
      select: { id: true, isActive: true },
    });
    if (!committee || !committee.isActive) {
      throw new ValidationError("Selected Committee is invalid or inactive.");
    }
  }

  const created = await prisma.$transaction(async (tx) => {
    const user = await tx.user.create({
      data: {
        username,
        email,
        firstName,
        lastName,
        displayName,
        phone,
        academicId,
        academicYear,
        faculty,
        department,
        passwordHash,
        status: AccountStatus.ACTIVE,
        systemRole: input.systemRole as SystemRole,
        mustChangePassword: forceChange,
        passwordChangedAt: new Date(),
      },
      select: { id: true, username: true },
    });

    if (functionalRoleRecord || input.committeeId) {
      const member = await tx.member.create({
        data: {
          userId: user.id,
          memberCode: generateMemberCode(),
          fullNameEn: displayName,
          fullNameAr: displayName,
          status: MembershipStatus.ACTIVE,
        },
        select: { id: true },
      });

      if (input.committeeId) {
        await tx.committeeMembership.create({
          data: {
            memberId: member.id,
            committeeId: input.committeeId,
            assignedById: actor.userId,
          },
        });
      }

      if (functionalRoleRecord) {
        await tx.functionalRoleAssignment.create({
          data: {
            memberId: member.id,
            functionalRoleId: functionalRoleRecord.id,
            roleKey: functionalRoleRecord.key,
            committeeId: functionalRoleRecord.requiresCommittee
              ? (input.committeeId ?? null)
              : null,
            assignedById: actor.userId,
          },
        });
      }
    }

    return user;
  });

  await recordAuditEvent({
    actorUserId: actor.userId,
    action: "ADMIN_USER_CREATED",
    targetType: "User",
    targetId: created.id,
    result: AuditResult.SUCCESS,
    ipAddress: meta.ipAddress ?? null,
    userAgent: meta.userAgent ?? null,
    metadata: {
      username: created.username,
      systemRole: input.systemRole,
      functionalRole: input.functionalRole ?? null,
      committeeId: input.committeeId ?? null,
      status: AccountStatus.ACTIVE,
      mustChangePassword: Boolean(input.mustChangePassword),
    },
  });

  return {
    id: created.id,
    username: created.username,
  };
}

export async function updateAdminUserProfile(
  actor: AuthPrincipal,
  userId: string,
  input: UpdateAdminUserProfileInput,
  meta: RequestMeta,
): Promise<{ id: string }> {
  assertPermission(actor, PERMISSIONS.SYSTEM_USERS_MANAGE);

  const prisma = getPrismaClient();
  const target = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      username: true,
      displayName: true,
      status: true,
      systemRole: true,
      passwordHash: true,
    },
  });
  if (!target) {
    throw new NotFoundError("User not found.");
  }
  if (target.systemRole === SystemRole.SUPER_ADMIN && !isSuperAdmin(actor)) {
    throw new AuthorizationError("Only a Super Admin can modify another Super Admin account.");
  }

  const parsedUsername = usernameSchema.safeParse(input.username);
  if (!parsedUsername.success) {
    throw new ValidationError(parsedUsername.error.issues[0]?.message ?? "Invalid username.");
  }
  const nextUsername = parsedUsername.data;
  if (nextUsername !== target.username) {
    const conflict = await prisma.user.findUnique({
      where: { username: nextUsername },
      select: { id: true },
    });
    if (conflict) {
      throw new ConflictError("Username is already in use.");
    }
  }

  const displayName = input.displayName.trim();
  if (displayName.length < 2 || displayName.length > 160) {
    throw new ValidationError("Display name must be between 2 and 160 characters.");
  }

  const firstName = input.firstName?.trim() ? input.firstName.trim().slice(0, 80) : null;
  const lastName = input.lastName?.trim() ? input.lastName.trim().slice(0, 80) : null;
  const phone = input.phone?.trim() ? input.phone.trim().slice(0, 32) : null;
  const bio = input.bio?.trim() ? input.bio.trim().slice(0, 500) : null;

  const isStudent = target.systemRole === SystemRole.STUDENT;
  const academicId =
    isStudent && input.academicId?.trim() ? input.academicId.trim().slice(0, 64) : null;
  const academicYear =
    isStudent && input.academicYear?.trim() ? input.academicYear.trim().slice(0, 32) : null;
  const faculty = isStudent && input.faculty?.trim() ? input.faculty.trim().slice(0, 120) : null;
  const department =
    isStudent && input.department?.trim() ? input.department.trim().slice(0, 120) : null;

  if (isStudent && !isValidAcademicYear(academicYear)) {
    throw new ValidationError("Invalid Academic Year selected.");
  }
  if (isStudent && !isValidFacultyDepartment(faculty, department)) {
    throw new ValidationError("Selected Department does not belong to the selected Faculty.");
  }

  let nextStatus = target.status;
  if (input.status && input.status !== target.status) {
    if (input.status === "SUSPENDED" || input.status === "FROZEN") {
      if (target.id === actor.userId) {
        throw new ConflictError("You cannot suspend or freeze your own account.");
      }
      await assertNotLastActiveSuperAdmin(target.id);
      nextStatus = input.status === "SUSPENDED" ? AccountStatus.SUSPENDED : AccountStatus.FROZEN;
    } else if (input.status === "ACTIVE") {
      if (!target.passwordHash) {
        throw new ConflictError(
          "Account cannot be activated without a password. Issue an activation link instead.",
        );
      }
      nextStatus = AccountStatus.ACTIVE;
    }
  }

  await prisma.user.update({
    where: { id: target.id },
    data: {
      firstName,
      lastName,
      displayName,
      username: nextUsername,
      phone,
      bio,
      ...(isStudent ? { academicId, academicYear, faculty, department } : {}),
      status: nextStatus,
      ...(nextStatus === AccountStatus.ACTIVE ? { deactivatedAt: null } : {}),
      ...(nextStatus === AccountStatus.FROZEN ? { deactivatedAt: new Date() } : {}),
      ...(input.removeAvatar ? { avatarFileId: null } : {}),
    },
  });

  invalidatePublicCache(CACHE_TAGS.PUBLIC_LEADERSHIP);

  // Never mutate Member.status when suspending or freezing an account!
  if (
    nextStatus !== target.status &&
    (nextStatus === AccountStatus.SUSPENDED || nextStatus === AccountStatus.FROZEN)
  ) {
    await revokeAllUserSessions(target.id);
  }

  await recordAuditEvent({
    actorUserId: actor.userId,
    action:
      nextStatus !== target.status ? "ADMIN_USER_STATUS_CHANGED" : "ADMIN_USER_PROFILE_UPDATED",
    targetType: "User",
    targetId: target.id,
    result: AuditResult.SUCCESS,
    ipAddress: meta.ipAddress ?? null,
    userAgent: meta.userAgent ?? null,
    metadata: {
      previousStatus: target.status,
      newStatus: nextStatus,
      previousUsername: target.username,
      newUsername: nextUsername,
      removedAvatar: Boolean(input.removeAvatar),
    },
  });

  return { id: target.id };
}

export async function assignUserFunctionalRole(
  actor: AuthPrincipal,
  userId: string,
  input: {
    functionalRole: FunctionalRoleValue | null;
    committeeId: string | null;
    reason: string;
  },
  meta: RequestMeta,
): Promise<{ userId: string }> {
  assertPermission(actor, PERMISSIONS.SYSTEM_USERS_MANAGE);

  const reason = input.reason.trim();
  if (reason.length < 4 || reason.length > 400) {
    throw new ValidationError("A clear reason (4-400 characters) is required.");
  }

  const prisma = getPrismaClient();
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      displayName: true,
      systemRole: true,
      memberProfile: { select: { id: true } },
    },
  });
  if (!user) {
    throw new NotFoundError("User not found.");
  }
  if (user.systemRole === SystemRole.SUPER_ADMIN && !isSuperAdmin(actor)) {
    throw new AuthorizationError("Only a Super Admin can modify a Super Admin's role assignment.");
  }

  let roleRecord: { id: string; key: FunctionalRoleKey; requiresCommittee: boolean } | null = null;
  if (input.functionalRole) {
    roleRecord = await prisma.functionalRole.findUnique({
      where: { key: input.functionalRole as FunctionalRoleKey },
      select: { id: true, key: true, requiresCommittee: true },
    });
    if (!roleRecord) {
      throw new ValidationError("Functional Role not found.");
    }
    if (roleRecord.requiresCommittee && !input.committeeId) {
      throw new ValidationError("This Functional Role requires an active Committee.");
    }
  }

  if (input.committeeId) {
    const committee = await prisma.committee.findUnique({
      where: { id: input.committeeId },
      select: { id: true, isActive: true },
    });
    if (!committee || !committee.isActive) {
      throw new ValidationError("Selected Committee is invalid or inactive.");
    }
  }

  const now = new Date();
  await prisma.$transaction(async (tx) => {
    let memberId = user.memberProfile?.id ?? null;
    if (!memberId && (roleRecord || input.committeeId)) {
      const createdMember = await tx.member.create({
        data: {
          userId: user.id,
          memberCode: generateMemberCode(),
          fullNameEn: user.displayName,
          fullNameAr: user.displayName,
          status: MembershipStatus.ACTIVE,
        },
        select: { id: true },
      });
      memberId = createdMember.id;
    }

    if (!memberId) {
      return;
    }

    // Update committee membership if specified
    if (input.committeeId !== null) {
      await tx.committeeMembership.updateMany({
        where: { memberId, endedAt: null, committeeId: { not: input.committeeId } },
        data: { endedAt: now },
      });
      const existingMembership = await tx.committeeMembership.findFirst({
        where: { memberId, committeeId: input.committeeId, endedAt: null },
        select: { id: true },
      });
      if (!existingMembership) {
        await tx.committeeMembership.create({
          data: { memberId, committeeId: input.committeeId, assignedById: actor.userId },
        });
      }
    }

    // End active functional role assignment(s)
    await tx.functionalRoleAssignment.updateMany({
      where: { memberId, endedAt: null },
      data: { endedAt: now },
    });

    if (roleRecord) {
      await tx.functionalRoleAssignment.create({
        data: {
          memberId,
          functionalRoleId: roleRecord.id,
          roleKey: roleRecord.key,
          committeeId: roleRecord.requiresCommittee ? input.committeeId : null,
          assignedById: actor.userId,
        },
      });
    }
  });

  await recordAuditEvent({
    actorUserId: actor.userId,
    action: "ADMIN_USER_FUNCTIONAL_ROLE_UPDATED",
    targetType: "User",
    targetId: user.id,
    result: AuditResult.SUCCESS,
    ipAddress: meta.ipAddress ?? null,
    userAgent: meta.userAgent ?? null,
    metadata: {
      functionalRole: input.functionalRole,
      committeeId: input.committeeId,
      reason,
    },
  });

  return { userId: user.id };
}

export async function bulkUserAction(
  actor: AuthPrincipal,
  input: BulkUserActionInput,
  meta: RequestMeta,
): Promise<BulkUserActionResult> {
  assertPermission(actor, PERMISSIONS.SYSTEM_USERS_MANAGE);

  const uniqueIds = Array.from(new Set(input.userIds.map((id) => id.trim()).filter(Boolean)));
  if (uniqueIds.length === 0) {
    throw new ValidationError("Select at least one user.");
  }
  if (uniqueIds.length > 100) {
    throw new ValidationError("Bulk actions are limited to 100 users at a time.");
  }

  const prisma = getPrismaClient();
  const targets = await prisma.user.findMany({
    where: { id: { in: uniqueIds } },
    select: {
      id: true,
      username: true,
      displayName: true,
      status: true,
      systemRole: true,
      passwordHash: true,
      memberProfile: { select: { id: true } },
    },
  });
  const targetById = new Map(targets.map((t) => [t.id, t]));

  const succeeded: string[] = [];
  const failed: Array<{ userId: string; reason: string }> = [];

  for (const id of uniqueIds) {
    const target = targetById.get(id);
    if (!target) {
      failed.push({ userId: id, reason: "User not found." });
      continue;
    }
    if (target.systemRole === SystemRole.SUPER_ADMIN && !isSuperAdmin(actor)) {
      failed.push({ userId: id, reason: "Only Super Admin can modify a Super Admin." });
      continue;
    }

    try {
      if (input.action === "SUSPEND") {
        if (target.id === actor.userId) {
          throw new ConflictError("Cannot suspend your own account.");
        }
        await assertNotLastActiveSuperAdmin(target.id);
        await prisma.user.update({
          where: { id: target.id },
          data: { status: AccountStatus.SUSPENDED },
        });
        await revokeAllUserSessions(target.id);
        succeeded.push(target.id);
      } else if (input.action === "ACTIVATE") {
        if (!target.passwordHash) {
          throw new ConflictError("Pending account requires activation token before activation.");
        }
        await prisma.user.update({
          where: { id: target.id },
          data: { status: AccountStatus.ACTIVE, deactivatedAt: null },
        });
        succeeded.push(target.id);
      } else if (input.action === "ASSIGN_FUNCTIONAL_ROLE") {
        await assignUserFunctionalRole(
          actor,
          target.id,
          {
            functionalRole: input.functionalRole ?? null,
            committeeId: input.committeeId ?? null,
            reason: input.reason?.trim() || "Bulk functional role assignment",
          },
          meta,
        );
        succeeded.push(target.id);
      }
    } catch (err) {
      failed.push({
        userId: target.id,
        reason: err instanceof Error ? err.message : "Operation failed.",
      });
    }
  }

  await recordAuditEvent({
    actorUserId: actor.userId,
    action: "ADMIN_USERS_BULK_ACTION",
    targetType: "User",
    targetId: null,
    result: failed.length === 0 ? AuditResult.SUCCESS : AuditResult.FAILURE,
    ipAddress: meta.ipAddress ?? null,
    userAgent: meta.userAgent ?? null,
    metadata: {
      bulkAction: input.action,
      requestedCount: uniqueIds.length,
      succeededCount: succeeded.length,
      failedCount: failed.length,
      functionalRole: input.functionalRole ?? null,
      committeeId: input.committeeId ?? null,
    },
  });

  return { succeeded, failed };
}

export async function getUserAdminDetailTabs(
  actor: AuthPrincipal,
  userId: string,
): Promise<UserAdminDetailTabs> {
  assertPermission(actor, PERMISSIONS.SYSTEM_USERS_MANAGE);

  const prisma = getPrismaClient();
  const now = new Date();

  const [user, authorization, functionalRoles, activeSessions, auditRows] = await Promise.all([
    prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        username: true,
        email: true,
        firstName: true,
        lastName: true,
        displayName: true,
        phone: true,
        bio: true,
        academicId: true,
        academicYear: true,
        faculty: true,
        department: true,
        avatarFileId: true,
        status: true,
        systemRole: true,
        mustChangePassword: true,
        passwordChangedAt: true,
        failedLoginAttempts: true,
        lockedUntil: true,
        lastLoginAt: true,
        createdAt: true,
        updatedAt: true,
        deactivatedAt: true,
        passwordHash: true,
        sessions: {
          orderBy: { lastSeenAt: "desc" },
          take: 1,
          select: { lastSeenAt: true },
        },
        memberProfile: {
          select: {
            status: true,
            memberCode: true,
            committeeMemberships: {
              where: { endedAt: null },
              take: 1,
              include: { committee: { select: { id: true, nameEn: true, nameAr: true } } },
            },
            functionalRoleAssignments: {
              where: { endedAt: null },
              take: 1,
              select: { roleKey: true },
            },
          },
        },
      },
    }),
    getUserAuthorizationDetail(actor, userId),
    prisma.functionalRole.findMany({
      orderBy: { sortOrder: "asc" },
      select: { id: true, key: true, nameEn: true, nameAr: true, requiresCommittee: true },
    }),
    prisma.session.findMany({
      where: { userId, revokedAt: null, expiresAt: { gt: now } },
      orderBy: { lastSeenAt: "desc" },
      select: {
        id: true,
        createdAt: true,
        lastSeenAt: true,
        expiresAt: true,
        rememberMe: true,
        ipAddress: true,
        userAgent: true,
      },
    }),
    prisma.auditLog.findMany({
      where: {
        OR: [{ actorUserId: userId }, { targetType: "User", targetId: userId }],
      },
      orderBy: { createdAt: "desc" },
      take: 50,
      select: {
        id: true,
        action: true,
        targetType: true,
        targetId: true,
        result: true,
        ipAddress: true,
        metadata: true,
        createdAt: true,
        actor: { select: { displayName: true } },
      },
    }),
  ]);

  if (!user) {
    throw new NotFoundError("User not found.");
  }

  const activeCommittee = user.memberProfile?.committeeMemberships[0]?.committee ?? null;
  const activeRole = user.memberProfile?.functionalRoleAssignments[0]?.roleKey ?? null;

  return {
    profile: {
      id: user.id,
      username: user.username,
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      displayName: user.displayName,
      phone: user.phone,
      bio: user.bio,
      academicId: user.academicId,
      academicYear: user.academicYear,
      faculty: user.faculty,
      department: user.department,
      avatarFileId: user.avatarFileId,
      status: user.status,
      systemRole: user.systemRole as SystemRoleValue,
      membershipStatus: (user.memberProfile?.status ?? null) as MembershipStatusValue | null,
      memberCode: user.memberProfile?.memberCode ?? null,
      committeeId: activeCommittee?.id ?? null,
      committeeNameEn: activeCommittee?.nameEn ?? null,
      committeeNameAr: activeCommittee?.nameAr ?? null,
      functionalRole: (activeRole ?? null) as FunctionalRoleValue | null,
      lastActiveAt: user.sessions[0]?.lastSeenAt ?? null,
      lastLoginAt: user.lastLoginAt,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
      deactivatedAt: user.deactivatedAt,
    },
    authorization,
    functionalRoles: functionalRoles.map((r) => ({
      id: r.id,
      key: r.key as FunctionalRoleValue,
      nameEn: r.nameEn,
      nameAr: r.nameAr,
      requiresCommittee: r.requiresCommittee,
    })),
    security: {
      mustChangePassword: user.mustChangePassword,
      passwordChangedAt: user.passwordChangedAt,
      failedLoginAttempts: user.failedLoginAttempts,
      lockedUntil: user.lockedUntil,
      hasPassword: Boolean(user.passwordHash),
      activeSessions: activeSessions.map((s) => ({
        ...s,
        parsedUa: parseUserAgentSummary(s.userAgent),
      })),
    },
    auditTrail: auditRows.map((row) => ({
      id: row.id,
      action: row.action,
      targetType: row.targetType,
      targetId: row.targetId,
      result: row.result,
      ipAddress: row.ipAddress,
      metadata: row.metadata,
      createdAt: row.createdAt,
      actorDisplayName: row.actor?.displayName ?? null,
    })),
  };
}

export async function adminTriggerPasswordReset(
  actor: AuthPrincipal,
  userId: string,
  meta: RequestMeta,
): Promise<{ resetToken: string; expiresAt: Date }> {
  assertPermission(actor, PERMISSIONS.SYSTEM_USERS_MANAGE);

  const prisma = getPrismaClient();
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, status: true, systemRole: true },
  });
  if (!user) {
    throw new NotFoundError("User not found.");
  }
  if (user.systemRole === SystemRole.SUPER_ADMIN && !isSuperAdmin(actor)) {
    throw new AuthorizationError("Only Super Admin can issue a recovery link for a Super Admin.");
  }
  if (user.status !== AccountStatus.ACTIVE) {
    throw new ConflictError("Recovery links can only be generated for ACTIVE accounts.");
  }

  const now = new Date();
  const expiresAt = new Date(now.getTime() + PASSWORD_RESET_TOKEN_TTL_MS);
  const rawToken = generateOpaqueToken(32);

  await prisma.$transaction(async (tx) => {
    await tx.passwordResetToken.updateMany({
      where: { userId: user.id, usedAt: null, revokedAt: null },
      data: { revokedAt: now },
    });

    const request = await tx.passwordResetRequest.create({
      data: {
        userId: user.id,
        status: PasswordResetRequestStatus.APPROVED,
        approvedById: actor.userId,
        resolvedAt: now,
        requestIp: meta.ipAddress ?? null,
      },
      select: { id: true },
    });

    await tx.passwordResetToken.create({
      data: {
        requestId: request.id,
        userId: user.id,
        tokenHash: hashOpaqueToken(rawToken),
        expiresAt,
      },
    });
  });

  await recordAuditEvent({
    actorUserId: actor.userId,
    action: "ADMIN_PASSWORD_RESET_LINK_ISSUED",
    targetType: "User",
    targetId: user.id,
    result: AuditResult.SUCCESS,
    ipAddress: meta.ipAddress ?? null,
    userAgent: meta.userAgent ?? null,
    metadata: { expiresAt: expiresAt.toISOString() },
  });

  return { resetToken: rawToken, expiresAt };
}

export async function adminSetForcePasswordReset(
  actor: AuthPrincipal,
  userId: string,
  mustChangePassword: boolean,
  meta: RequestMeta,
): Promise<{ mustChangePassword: boolean }> {
  assertPermission(actor, PERMISSIONS.SYSTEM_USERS_MANAGE);

  const prisma = getPrismaClient();
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, systemRole: true },
  });
  if (!user) {
    throw new NotFoundError("User not found.");
  }
  if (user.systemRole === SystemRole.SUPER_ADMIN && !isSuperAdmin(actor)) {
    throw new AuthorizationError("Only Super Admin can update security flags for a Super Admin.");
  }

  await prisma.user.update({
    where: { id: user.id },
    data: { mustChangePassword },
  });

  await recordAuditEvent({
    actorUserId: actor.userId,
    action: "ADMIN_USER_FORCE_PASSWORD_RESET_UPDATED",
    targetType: "User",
    targetId: user.id,
    result: AuditResult.SUCCESS,
    ipAddress: meta.ipAddress ?? null,
    userAgent: meta.userAgent ?? null,
    metadata: { mustChangePassword },
  });

  if (mustChangePassword) {
    const targetUser = await prisma.user.findUnique({
      where: { id: user.id },
      select: { displayName: true },
    });
    await dispatchSystemTelegramEvent({
      templateKey: "SECURITY_FORCE_PASSWORD_RESET",
      eventKey: "security.force_password_reset.enabled",
      category: "SECURITY",
      notificationCategory: NotificationCategory.ACCOUNT_SECURITY,
      recipientUserIds: [user.id],
      affectedUserId: user.id,
      actorUserId: actor.userId,
      ipAddress: meta.ipAddress ?? null,
      userAgent: meta.userAgent ?? null,
      recordSecurityEvent: true,
      variables: {
        user_name: targetUser?.displayName ?? "User",
        admin_name: actor.displayName,
        timestamp: new Date().toISOString(),
      },
    });
  }

  return { mustChangePassword };
}

export async function adminRevokeUserSession(
  actor: AuthPrincipal,
  userId: string,
  sessionId: string,
  meta: RequestMeta,
): Promise<void> {
  assertPermission(actor, PERMISSIONS.SYSTEM_USERS_MANAGE);

  const prisma = getPrismaClient();
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, systemRole: true },
  });
  if (!user) {
    throw new NotFoundError("User not found.");
  }
  if (user.systemRole === SystemRole.SUPER_ADMIN && !isSuperAdmin(actor)) {
    throw new AuthorizationError("Only Super Admin can revoke sessions for a Super Admin.");
  }

  await revokeSessionById(sessionId, user.id);

  await recordAuditEvent({
    actorUserId: actor.userId,
    action: "ADMIN_USER_SESSION_REVOKED",
    targetType: "User",
    targetId: user.id,
    result: AuditResult.SUCCESS,
    ipAddress: meta.ipAddress ?? null,
    userAgent: meta.userAgent ?? null,
    metadata: { sessionId },
  });
}

export async function adminRevokeAllUserSessions(
  actor: AuthPrincipal,
  userId: string,
  meta: RequestMeta,
): Promise<void> {
  assertPermission(actor, PERMISSIONS.SYSTEM_USERS_MANAGE);

  const prisma = getPrismaClient();
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, systemRole: true },
  });
  if (!user) {
    throw new NotFoundError("User not found.");
  }
  if (user.systemRole === SystemRole.SUPER_ADMIN && !isSuperAdmin(actor)) {
    throw new AuthorizationError("Only Super Admin can revoke sessions for a Super Admin.");
  }

  await revokeAllUserSessions(user.id);

  await recordAuditEvent({
    actorUserId: actor.userId,
    action: "ADMIN_USER_ALL_SESSIONS_REVOKED",
    targetType: "User",
    targetId: user.id,
    result: AuditResult.SUCCESS,
    ipAddress: meta.ipAddress ?? null,
    userAgent: meta.userAgent ?? null,
  });
}

export async function deleteAdminUser(
  actor: AuthPrincipal,
  userId: string,
  meta: RequestMeta,
): Promise<{ id: string; username: string }> {
  assertPermission(actor, PERMISSIONS.SYSTEM_USERS_MANAGE);

  if (userId === actor.userId) {
    throw new ConflictError("You cannot delete your own account.");
  }

  const prisma = getPrismaClient();
  const target = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, username: true, systemRole: true, status: true },
  });
  if (!target) {
    throw new NotFoundError("User not found.");
  }
  if (target.systemRole === SystemRole.SUPER_ADMIN && !isSuperAdmin(actor)) {
    throw new AuthorizationError("Only a Super Admin can delete another Super Admin account.");
  }
  await assertNotLastActiveSuperAdmin(target.id);

  await revokeAllUserSessions(target.id);

  try {
    await prisma.user.delete({ where: { id: target.id } });
  } catch {
    throw new ConflictError(
      "This account has historical platform records attached and cannot be permanently deleted. Suspend or freeze the account instead.",
    );
  }

  await recordAuditEvent({
    actorUserId: actor.userId,
    action: "ADMIN_USER_DELETED",
    targetType: "User",
    targetId: target.id,
    result: AuditResult.SUCCESS,
    ipAddress: meta.ipAddress ?? null,
    userAgent: meta.userAgent ?? null,
    metadata: { username: target.username, systemRole: target.systemRole },
  });

  return { id: target.id, username: target.username };
}

export async function exportSelectedUsersCsv(
  actor: AuthPrincipal,
  userIds: string[],
  meta: RequestMeta,
): Promise<{ csv: string; filename: string; count: number }> {
  assertPermission(actor, PERMISSIONS.SYSTEM_USERS_MANAGE);

  const uniqueIds = Array.from(new Set(userIds.map((id) => id.trim()).filter(Boolean)));
  const prisma = getPrismaClient();

  const users = await prisma.user.findMany({
    where: uniqueIds.length > 0 ? { id: { in: uniqueIds.slice(0, 500) } } : {},
    orderBy: [{ createdAt: "desc" }, { id: "asc" }],
    take: 500,
    select: {
      id: true,
      displayName: true,
      firstName: true,
      lastName: true,
      username: true,
      email: true,
      phone: true,
      systemRole: true,
      status: true,
      lastLoginAt: true,
      createdAt: true,
      sessions: {
        orderBy: { lastSeenAt: "desc" },
        take: 1,
        select: { lastSeenAt: true },
      },
      memberProfile: {
        select: {
          memberCode: true,
          status: true,
          committeeMemberships: {
            where: { endedAt: null },
            take: 1,
            include: { committee: { select: { nameEn: true } } },
          },
          functionalRoleAssignments: {
            where: { endedAt: null },
            take: 1,
            select: { roleKey: true },
          },
        },
      },
    },
  });

  const headers = [
    "User ID",
    "Display Name",
    "First Name",
    "Last Name",
    "Username",
    "Email",
    "Phone",
    "System Role",
    "Functional Role",
    "Committee",
    "Account Status",
    "Membership Status",
    "Member Code",
    "Last Active At (UTC)",
    "Last Login At (UTC)",
    "Created At (UTC)",
  ];

  const rows = users.map((u) => [
    u.id,
    u.displayName,
    u.firstName ?? "",
    u.lastName ?? "",
    u.username,
    u.email ?? "",
    u.phone ?? "",
    u.systemRole,
    u.memberProfile?.functionalRoleAssignments[0]?.roleKey ?? "",
    u.memberProfile?.committeeMemberships[0]?.committee.nameEn ?? "",
    u.status,
    u.memberProfile?.status ?? "",
    u.memberProfile?.memberCode ?? "",
    u.sessions[0]?.lastSeenAt ?? "",
    u.lastLoginAt ?? "",
    u.createdAt,
  ]);

  const csv = buildCsv(headers, rows);
  const dateStamp = new Date().toISOString().slice(0, 10);
  const filename = `robo-users-${dateStamp}.csv`;

  await recordAuditEvent({
    actorUserId: actor.userId,
    action: "ADMIN_USERS_CSV_EXPORTED",
    targetType: "User",
    targetId: null,
    result: AuditResult.SUCCESS,
    ipAddress: meta.ipAddress ?? null,
    userAgent: meta.userAgent ?? null,
    metadata: { exportedCount: users.length, filteredBySelection: uniqueIds.length > 0 },
  });

  return { csv, filename, count: users.length };
}

export interface ExcelUserImportRow {
  rowNumber: number;
  firstName: string;
  lastName: string;
  username: string;
  email?: string | null;
  phone?: string | null;
  systemRole?: string | null;
  academicId?: string | null;
  academicYear?: string | null;
  faculty?: string | null;
  department?: string | null;
  committeeCode?: string | null;
}

export interface BulkImportUsersResult {
  totalRows: number;
  createdCount: number;
  skippedCount: number;
  createdUsers: Array<{ username: string; displayName: string; initialPassword: string }>;
  errors: Array<{ rowNumber: number; username: string; reason: string }>;
}

/**
 * Bulk imports up to 500 users from an uploaded Excel (.xlsx) workbook.
 * Every imported user receives an initial password from 1 to 3 and has
 * `mustChangePassword = true` so they must change their password and connect
 * Telegram immediately on first login.
 */
export async function bulkImportUsersFromRows(
  actor: AuthPrincipal,
  rows: ExcelUserImportRow[],
  meta: RequestMeta,
): Promise<BulkImportUsersResult> {
  assertPermission(actor, PERMISSIONS.SYSTEM_USERS_MANAGE);

  if (rows.length === 0) {
    throw new ValidationError("The uploaded Excel sheet contains no user rows.");
  }
  if (rows.length > 500) {
    throw new ValidationError("Maximum 500 users can be imported in a single upload.");
  }

  const prisma = getPrismaClient();
  const [committees, memberRole] = await Promise.all([
    prisma.committee.findMany({ where: { isActive: true }, select: { id: true, code: true } }),
    prisma.functionalRole.findUnique({
      where: { key: "COMMITTEE_MEMBER" as FunctionalRoleKey },
      select: { id: true },
    }),
  ]);
  const committeeByCode = new Map(committees.map((c) => [c.code.toUpperCase(), c.id]));

  // Pre-hash the 3 allowed initial passwords ("1", "2", "3") once so 300-row imports finish in < 1s
  const preHashed = await Promise.all([hashPassword("1"), hashPassword("2"), hashPassword("3")]);

  const createdUsers: BulkImportUsersResult["createdUsers"] = [];
  const errors: BulkImportUsersResult["errors"] = [];

  for (const row of rows) {
    const firstName = row.firstName.trim();
    const lastName = row.lastName.trim();
    const rawUsername = row.username.trim();
    const rawEmail = row.email?.trim() || null;

    if (!firstName || !lastName) {
      errors.push({
        rowNumber: row.rowNumber,
        username: rawUsername || "—",
        reason: "First Name and Last Name are required.",
      });
      continue;
    }

    const parsedUsername = usernameSchema.safeParse(rawUsername);
    if (!parsedUsername.success) {
      errors.push({
        rowNumber: row.rowNumber,
        username: rawUsername || "—",
        reason: parsedUsername.error.issues[0]?.message ?? "Invalid username.",
      });
      continue;
    }
    const username = parsedUsername.data;

    let email: string | null = null;
    if (rawEmail) {
      const parsedEmail = emailSchema.safeParse(rawEmail);
      if (!parsedEmail.success) {
        errors.push({
          rowNumber: row.rowNumber,
          username,
          reason: parsedEmail.error.issues[0]?.message ?? "Invalid email.",
        });
        continue;
      }
      email = parsedEmail.data;
    }

    const rawRole = (row.systemRole?.trim().toUpperCase() || "STUDENT") as SystemRoleValue;
    const systemRole: SystemRoleValue =
      rawRole === "SUPER_ADMIN" && isSuperAdmin(actor) ? "SUPER_ADMIN" : "STUDENT";
    const isStudent = systemRole === "STUDENT";

    const academicId =
      isStudent && row.academicId?.trim() ? row.academicId.trim().slice(0, 64) : null;
    const academicYear =
      isStudent && row.academicYear?.trim() ? row.academicYear.trim().toUpperCase() : null;
    const faculty = isStudent && row.faculty?.trim() ? row.faculty.trim() : null;
    const department = isStudent && row.department?.trim() ? row.department.trim() : null;

    if (isStudent && !isValidAcademicYear(academicYear)) {
      errors.push({
        rowNumber: row.rowNumber,
        username,
        reason: `Invalid Academic Year "${academicYear}". Use FIRST_YEAR, SECOND_YEAR, THIRD_YEAR, or FOURTH_YEAR.`,
      });
      continue;
    }
    if (isStudent && !isValidFacultyDepartment(faculty, department)) {
      errors.push({
        rowNumber: row.rowNumber,
        username,
        reason: `Department "${department ?? ""}" does not match Faculty "${faculty ?? ""}".`,
      });
      continue;
    }

    const committeeCode = row.committeeCode?.trim().toUpperCase() || null;
    const committeeId = committeeCode ? (committeeByCode.get(committeeCode) ?? null) : null;
    if (committeeCode && !committeeId) {
      errors.push({
        rowNumber: row.rowNumber,
        username,
        reason: `Unknown committee code "${committeeCode}".`,
      });
      continue;
    }

    const digitIdx = randomInt(0, 3);
    const initialPassword = String(digitIdx + 1);
    const passwordHash = preHashed[digitIdx]!;
    const displayName = `${firstName} ${lastName}`.trim();

    try {
      await prisma.$transaction(async (tx) => {
        const user = await tx.user.create({
          data: {
            username,
            email,
            firstName: firstName.slice(0, 80),
            lastName: lastName.slice(0, 80),
            displayName: displayName.slice(0, 160),
            phone: row.phone?.trim() ? row.phone.trim().slice(0, 32) : null,
            academicId,
            academicYear,
            faculty,
            department,
            passwordHash,
            status: AccountStatus.ACTIVE,
            systemRole: systemRole as SystemRole,
            mustChangePassword: true,
            passwordChangedAt: new Date(),
          },
          select: { id: true },
        });

        if (committeeId) {
          const member = await tx.member.create({
            data: {
              userId: user.id,
              memberCode: generateMemberCode(),
              fullNameEn: displayName,
              fullNameAr: displayName,
              universityId: academicId,
              status: MembershipStatus.ACTIVE,
            },
            select: { id: true },
          });
          await tx.committeeMembership.create({
            data: {
              memberId: member.id,
              committeeId,
              assignedById: actor.userId,
              reason: "Imported via Excel",
            },
          });
          if (memberRole) {
            await tx.functionalRoleAssignment.create({
              data: {
                memberId: member.id,
                userId: user.id,
                functionalRoleId: memberRole.id,
                roleKey: "COMMITTEE_MEMBER" as FunctionalRoleKey,
                committeeId,
                assignedById: actor.userId,
                notes: "Assigned during Excel import",
              },
            });
          }
        }
      });

      createdUsers.push({ username, displayName, initialPassword });
    } catch {
      errors.push({
        rowNumber: row.rowNumber,
        username,
        reason: "Duplicate username or email already exists.",
      });
    }
  }

  await recordAuditEvent({
    actorUserId: actor.userId,
    action: "ADMIN_USERS_EXCEL_IMPORTED",
    targetType: "User",
    targetId: null,
    result: AuditResult.SUCCESS,
    ipAddress: meta.ipAddress ?? null,
    userAgent: meta.userAgent ?? null,
    metadata: {
      totalRows: rows.length,
      createdCount: createdUsers.length,
      skippedCount: errors.length,
    },
  });

  return {
    totalRows: rows.length,
    createdCount: createdUsers.length,
    skippedCount: errors.length,
    createdUsers,
    errors,
  };
}

export async function listActiveCommitteesForImport() {
  return getPrismaClient().committee.findMany({
    where: { isActive: true },
    orderBy: { code: "asc" },
    select: { code: true, nameEn: true, nameAr: true },
  });
}

export async function searchUsersForPicker(rawQ: string) {
  const q = rawQ.trim().replace(/^@+/, "");
  const users = await getPrismaClient().user.findMany({
    where: {
      status: AccountStatus.ACTIVE,
      ...(q.length > 0
        ? {
            OR: [
              { username: { contains: q, mode: "insensitive" } },
              { displayName: { contains: q, mode: "insensitive" } },
              { firstName: { contains: q, mode: "insensitive" } },
              { lastName: { contains: q, mode: "insensitive" } },
              { academicId: { contains: q, mode: "insensitive" } },
            ],
          }
        : {}),
    },
    orderBy: [{ displayName: "asc" }],
    take: 15,
    select: {
      id: true,
      username: true,
      displayName: true,
      avatarFileId: true,
      systemRole: true,
      memberProfile: {
        select: {
          id: true,
          memberCode: true,
          committeeMemberships: {
            where: { endedAt: null },
            take: 1,
            select: { committee: { select: { code: true } } },
          },
        },
      },
    },
  });

  return users.map((u) => ({
    id: u.id,
    username: u.username,
    displayName: u.displayName,
    avatarFileId: u.avatarFileId,
    systemRole: u.systemRole,
    memberId: u.memberProfile?.id ?? null,
    memberCode: u.memberProfile?.memberCode ?? null,
    activeCommitteeCode: u.memberProfile?.committeeMemberships[0]?.committee.code ?? null,
  }));
}
