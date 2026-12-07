import { z } from "zod";

export const membershipStatusSchema = z.enum(["ACTIVE", "INACTIVE", "ALUMNI"]);
export const functionalRoleKeySchema = z.enum([
  "BOARD_HEAD",
  "BOARD_VICE_HEAD",
  "COMMITTEE_HEAD",
  "COMMITTEE_VICE_HEAD",
  "COMMITTEE_MEMBER",
]);
export const leadershipPositionSchema = functionalRoleKeySchema;

export const createMemberSchema = z.object({
  memberCode: z
    .string()
    .trim()
    .toUpperCase()
    .min(3, "Member ID must be at least 3 characters.")
    .max(32),
  fullNameEn: z.string().trim().min(2, "English full name is required.").max(120),
  fullNameAr: z.string().trim().min(2, "Arabic full name is required.").max(120),
  phone: z.string().trim().max(32).optional().or(z.literal("")),
  universityId: z.string().trim().max(64).optional().or(z.literal("")),
  committeeId: z.string().uuid().optional().or(z.literal("")),
  status: membershipStatusSchema.default("ACTIVE"),
});

export const updateMemberSchema = z.object({
  fullNameEn: z.string().trim().min(2).max(120),
  fullNameAr: z.string().trim().min(2).max(120),
  phone: z.string().trim().max(32).optional().or(z.literal("")),
  universityId: z.string().trim().max(64).optional().or(z.literal("")),
});

export const transferCommitteeSchema = z.object({
  memberId: z.string().uuid(),
  targetCommitteeId: z.string().uuid(),
  reason: z.string().trim().max(300).optional().or(z.literal("")),
});

export const changeMemberStatusSchema = z.object({
  memberId: z.string().uuid(),
  newStatus: membershipStatusSchema,
  reason: z.string().trim().max(300).optional().or(z.literal("")),
});

export const assignLeadershipSchema = z.object({
  memberId: z.string().uuid(),
  position: functionalRoleKeySchema,
  committeeId: z.string().uuid().optional().or(z.literal("")),
  notes: z.string().trim().max(300).optional().or(z.literal("")),
});

export type CreateMemberInput = z.infer<typeof createMemberSchema>;
export type UpdateMemberInput = z.infer<typeof updateMemberSchema>;
export type TransferCommitteeInput = z.infer<typeof transferCommitteeSchema>;
export type ChangeMemberStatusInput = z.infer<typeof changeMemberStatusSchema>;
export type AssignLeadershipInput = z.infer<typeof assignLeadershipSchema>;
