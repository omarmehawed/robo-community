import { z } from "zod";

export const USERNAME_REGEX = /^[a-z0-9._-]{3,64}$/;

export const usernameSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(3, "Username must be at least 3 characters.")
  .max(64, "Username must be at most 64 characters.")
  .regex(
    USERNAME_REGEX,
    "Username may contain only lowercase letters, numbers, dots, underscores, and hyphens.",
  );

export const strongPasswordSchema = z
  .string()
  .min(12, "Password must be at least 12 characters long.")
  .max(128, "Password must be at most 128 characters long.")
  .refine((val) => /[a-z]/.test(val), "Password must include at least one lowercase letter.")
  .refine((val) => /[A-Z]/.test(val), "Password must include at least one uppercase letter.")
  .refine((val) => /[0-9]/.test(val), "Password must include at least one number.")
  .refine(
    (val) => /[^a-zA-Z0-9]/.test(val),
    "Password must include at least one special character.",
  );

export const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .email("Please provide a valid email address.")
  .max(254, "Email address must be at most 254 characters.");

export const loginIdentifierSchema = z
  .string()
  .trim()
  .toLowerCase()
  .refine(
    (val) => emailSchema.safeParse(val).success || usernameSchema.safeParse(val).success,
    "Enter a valid email address or username.",
  );
export const opaqueTokenSchema = z
  .string()
  .trim()
  .min(20, "Invalid or incomplete token.")
  .max(256, "Invalid token.");

export const loginSchema = z.object({
  username: loginIdentifierSchema,
  password: z.string().min(1, "Password is required.").max(128),
  rememberMe: z.boolean().optional().default(false),
});

export const activateAccountSchema = z
  .object({
    token: opaqueTokenSchema,
    password: strongPasswordSchema,
    confirmPassword: z.string().min(1, "Please confirm your password."),
  })
  .refine((data) => data.password === data.confirmPassword, {
    path: ["confirmPassword"],
    message: "Passwords do not match.",
  });

export const forgotPasswordSchema = z.object({
  username: loginIdentifierSchema,
});

export const resetPasswordSchema = z
  .object({
    token: opaqueTokenSchema,
    password: strongPasswordSchema,
    confirmPassword: z.string().min(1, "Please confirm your new password."),
  })
  .refine((data) => data.password === data.confirmPassword, {
    path: ["confirmPassword"],
    message: "Passwords do not match.",
  });

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, "Current password is required.").max(128),
    newPassword: strongPasswordSchema,
    confirmNewPassword: z.string().min(1, "Please confirm your new password."),
  })
  .refine((data) => data.newPassword === data.confirmNewPassword, {
    path: ["confirmNewPassword"],
    message: "New passwords do not match.",
  })
  .refine((data) => data.currentPassword !== data.newPassword, {
    path: ["newPassword"],
    message: "New password must be different from your current password.",
  })
  .refine((data) => data.newPassword !== "123456789", {
    path: ["newPassword"],
    message: "New password cannot be the default reset password.",
  });

export type LoginInput = z.infer<typeof loginSchema>;
export type ActivateAccountInput = z.infer<typeof activateAccountSchema>;
export type ForgotPasswordInput = z.infer<typeof forgotPasswordSchema>;
export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>;
export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;
