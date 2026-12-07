import { type Locale } from "@/i18n";
import { type AuthErrorCode } from "@/modules/auth";

export interface AuthCopy {
  common: {
    backToHome: string;
    showPassword: string;
    hidePassword: string;
    usernameLabel: string;
    usernamePlaceholder: string;
    passwordLabel: string;
    passwordPlaceholder: string;
    confirmPasswordLabel: string;
    confirmPasswordPlaceholder: string;
    tokenLabel: string;
    tokenPlaceholder: string;
    passwordPolicyHint: string;
    signOut: string;
    goToLogin: string;
  };
  errors: Record<AuthErrorCode, string>;
  login: {
    overline: string;
    title: string;
    description: string;
    rememberMe: string;
    submit: string;
    submitting: string;
    forgotPasswordLink: string;
    activateAccountLink: string;
    noPublicSignupNote: string;
  };
  activate: {
    overline: string;
    title: string;
    description: string;
    submit: string;
    submitting: string;
    successTitle: string;
    successBody: string;
  };
  forgotPassword: {
    overline: string;
    title: string;
    description: string;
    adminAssistedNote: string;
    submit: string;
    submitting: string;
    successTitle: string;
    successBody: string;
    haveTokenLink: string;
  };
  resetPassword: {
    overline: string;
    title: string;
    description: string;
    newPasswordLabel: string;
    submit: string;
    submitting: string;
    successTitle: string;
    successBody: string;
  };
  security: {
    overline: string;
    title: string;
    description: string;
    currentPasswordLabel: string;
    newPasswordLabel: string;
    confirmNewPasswordLabel: string;
    submit: string;
    submitting: string;
    successTitle: string;
    successBody: string;
    sessionInfoTitle: string;
    signedInAs: string;
    assignedRoles: string;
    activeSessionExpires: string;
    goToWorkspace: string;
    goToAdmin: string;
  };
  workspace: {
    overline: string;
    title: string;
    description: string;
    rolesTitle: string;
    securityCta: string;
    adminCta: string;
    phaseNotice: string;
  };
  adminGate: {
    overline: string;
    title: string;
    description: string;
    authorizedBadge: string;
    deniedTitle: string;
    deniedDescription: string;
    phaseNotice: string;
    securityCta: string;
    workspaceCta: string;
  };
}

const authCopyEn: AuthCopy = {
  common: {
    backToHome: "Back to ROBO Website",
    showPassword: "Show password",
    hidePassword: "Hide password",
    usernameLabel: "Email or Username",
    usernamePlaceholder: "e.g. omar@robo.org or ahmed.hassan",
    passwordLabel: "Password",
    passwordPlaceholder: "Enter your password",
    confirmPasswordLabel: "Confirm Password",
    confirmPasswordPlaceholder: "Re-enter your password",
    tokenLabel: "Verification Token",
    tokenPlaceholder: "Paste your single-use token",
    passwordPolicyHint:
      "At least 12 characters with uppercase, lowercase, a number, and a special character.",
    signOut: "Sign Out",
    goToLogin: "Continue to Sign In",
  },
  errors: {
    INVALID_CREDENTIALS: "Invalid username or password. Please check your credentials.",
    ACCOUNT_INACTIVE:
      "Your account is not active yet. Please complete account activation or contact a ROBO administrator.",
    ACCOUNT_FROZEN:
      "This account is frozen because its ROBO membership is inactive. Please contact a ROBO administrator.",
    ACCOUNT_SUSPENDED:
      "This account has been suspended. Please contact a ROBO administrator for assistance.",
    ACCOUNT_DISABLED: "This account has been disabled and cannot sign in.",
    RATE_LIMITED: "Too many attempts. Please wait a few minutes before trying again.",
    INVALID_OR_EXPIRED_TOKEN: "This link or token is invalid, expired, or has already been used.",
    INVALID_CURRENT_PASSWORD: "Your current password is incorrect.",
    VALIDATION_ERROR: "Please review the highlighted fields and try again.",
  },
  login: {
    overline: "ROBO ACCESS",
    title: "Sign In to ROBO Ecosystem",
    description:
      "Access your authorized ROBO member or administrative workspace with your assigned account.",
    rememberMe: "Keep me signed in for 14 days on this trusted device",
    submit: "Sign In",
    submitting: "Signing in...",
    forgotPasswordLink: "Forgot password?",
    activateAccountLink: "Have an activation link?",
    noPublicSignupNote:
      "ROBO does not offer open public registration. Accounts are provisioned through approved community processes.",
  },
  activate: {
    overline: "ACCOUNT ACTIVATION",
    title: "Activate Your ROBO Account",
    description:
      "Use your authorized single-use activation link to set your password and activate access.",
    submit: "Activate Account",
    submitting: "Activating...",
    successTitle: "Account Activated",
    successBody:
      "Your ROBO account is now active. You can sign in using your username and new password.",
  },
  forgotPassword: {
    overline: "PASSWORD RECOVERY",
    title: "Request Password Recovery",
    description:
      "Submit your username to initiate an administrator-assisted password recovery request.",
    adminAssistedNote:
      "ROBO does not send automated recovery emails. After verifying your identity through an approved channel, an authorized administrator will issue a single-use 30-minute reset link.",
    submit: "Submit Recovery Request",
    submitting: "Submitting...",
    successTitle: "Recovery Request Recorded",
    successBody:
      "If an eligible active account matches that username, a recovery request has been logged for administrator verification.",
    haveTokenLink: "Already received a reset link?",
  },
  resetPassword: {
    overline: "RESET PASSWORD",
    title: "Set a New Password",
    description:
      "Enter your single-use recovery token and choose a strong new password. All existing sessions will be signed out.",
    newPasswordLabel: "New Password",
    submit: "Reset Password",
    submitting: "Resetting...",
    successTitle: "Password Updated",
    successBody:
      "Your password has been reset and all previous sessions have been revoked. Please sign in with your new password.",
  },
  security: {
    overline: "ACCOUNT SECURITY",
    title: "Password & Session Security",
    description:
      "Update your password securely. Changing your password revokes all other active sessions and rotates your current session.",
    currentPasswordLabel: "Current Password",
    newPasswordLabel: "New Password",
    confirmNewPasswordLabel: "Confirm New Password",
    submit: "Update Password",
    submitting: "Updating...",
    successTitle: "Password Changed",
    successBody:
      "Your password has been updated, all other sessions were revoked, and your current session token has been rotated.",
    sessionInfoTitle: "Current Authenticated Session",
    signedInAs: "Signed in as",
    assignedRoles: "Assigned Platform Roles",
    activeSessionExpires: "Session expires",
    goToWorkspace: "Member Workspace",
    goToAdmin: "Admin Control Center",
  },
  workspace: {
    overline: "AUTHENTICATED WORKSPACE",
    title: "ROBO Member Workspace",
    description:
      "Your session is verified server-side. Dedicated member profile and committee tools will appear here in upcoming phases.",
    rolesTitle: "Your Active Platform Roles",
    securityCta: "Password & Security",
    adminCta: "Admin Access Gate",
    phaseNotice:
      "Phase 4 establishes secure authentication, session management, and server-side RBAC. Full workspace modules arrive in Phases 5 and 6.",
  },
  adminGate: {
    overline: "PROTECTED ADMIN AREA",
    title: "Admin Control Center Foundation",
    description:
      "Server-side authentication and RBAC authorization verified. The full Admin Control Center will be implemented in Phase 5.",
    authorizedBadge: "RBAC Authorized",
    deniedTitle: "Access Denied",
    deniedDescription:
      "Your account does not hold the required administrative permission to access this area.",
    phaseNotice:
      "Phase 4 protects this route via PostgreSQL session verification and centralized RBAC. Phase 5 will deliver the full Admin sidebar, dashboard, RBAC UI, audit logs, and settings.",
    securityCta: "Account Security",
    workspaceCta: "Return to Workspace",
  },
};

const authCopyAr: AuthCopy = {
  common: {
    backToHome: "العودة إلى موقع روبو",
    showPassword: "إظهار كلمة المرور",
    hidePassword: "إخفاء كلمة المرور",
    usernameLabel: "البريد الإلكتروني أو اسم المستخدم",
    usernamePlaceholder: "مثال: omar@robo.org أو ahmed.hassan",
    passwordLabel: "كلمة المرور",
    passwordPlaceholder: "أدخل كلمة المرور",
    confirmPasswordLabel: "تأكيد كلمة المرور",
    confirmPasswordPlaceholder: "أعد إدخال كلمة المرور",
    tokenLabel: "رمز التحقق",
    tokenPlaceholder: "الصق رمز التحقق ذو الاستخدام الواحد",
    passwordPolicyHint: "12 حرفاً على الأقل وتشمل حرفاً كبيراً وحرفاً صغيراً ورقماً ورمزاً خاصاً.",
    signOut: "تسجيل الخروج",
    goToLogin: "الانتقال إلى تسجيل الدخول",
  },
  errors: {
    INVALID_CREDENTIALS: "اسم المستخدم أو كلمة المرور غير صحيحة. يرجى التحقق من البيانات.",
    ACCOUNT_INACTIVE: "حسابك غير مفعّل بعد. يرجى إكمال تفعيل الحساب أو التواصل مع أحد مسؤولي روبو.",
    ACCOUNT_FROZEN:
      "تم تجميد هذا الحساب لأن حالة العضوية في روبو غير نشطة. يرجى التواصل مع أحد مسؤولي روبو.",
    ACCOUNT_SUSPENDED: "تم تعليق هذا الحساب. يرجى التواصل مع أحد مسؤولي روبو للمساعدة.",
    ACCOUNT_DISABLED: "تم تعطيل هذا الحساب ولا يمكن تسجيل الدخول به.",
    RATE_LIMITED: "محاولات كثيرة جداً. يرجى الانتظار بضع دقائق قبل المحاولة مجدداً.",
    INVALID_OR_EXPIRED_TOKEN:
      "هذا الرابط أو الرمز غير صالح أو منتهي الصلاحية أو تم استخدامه مسبقاً.",
    INVALID_CURRENT_PASSWORD: "كلمة المرور الحالية غير صحيحة.",
    VALIDATION_ERROR: "يرجى مراجعة الحقول المطلوبة والمحاولة مجدداً.",
  },
  login: {
    overline: "بوابة الدخول",
    title: "تسجيل الدخول إلى منظومة روبو",
    description: "ادخل إلى مساحة الأعضاء أو الإدارة المصرح لك بها باستخدام حسابك المعتمد.",
    rememberMe: "إبقاء تسجيل الدخول لمدة 14 يوماً على هذا الجهاز الموثوق",
    submit: "تسجيل الدخول",
    submitting: "جاري تسجيل الدخول...",
    forgotPasswordLink: "نسيت كلمة المرور؟",
    activateAccountLink: "لديك رابط تفعيل؟",
    noPublicSignupNote:
      "لا يتيح روبو التسجيل العام المفتوح. يتم إنشاء الحسابات عبر الإجراءات المجتمعية المعتمدة فقط.",
  },
  activate: {
    overline: "تفعيل الحساب",
    title: "تفعيل حساب روبو الخاص بك",
    description:
      "استخدم رابط التفعيل المعتمد ذي الاستخدام الواحد لتعيين كلمة المرور وتفعيل الوصول.",
    submit: "تفعيل الحساب",
    submitting: "جاري التفعيل...",
    successTitle: "تم تفعيل الحساب",
    successBody:
      "أصبح حسابك في روبو مفعّلاً الآن. يمكنك تسجيل الدخول باستخدام اسم المستخدم وكلمة المرور الجديدة.",
  },
  forgotPassword: {
    overline: "استعادة كلمة المرور",
    title: "طلب استعادة كلمة المرور",
    description: "أدخل اسم المستخدم لتقديم طلب استعادة كلمة المرور بمساعدة الإدارة.",
    adminAssistedNote:
      "لا يرسل روبو رسائل بريد إلكتروني آلية للاستعادة. بعد التحقق من هويتك عبر قناة معتمدة، يصدر المسؤول المخوّل رابط إعادة تعيين لمرة واحدة صالحاً لمدة 30 دقيقة.",
    submit: "إرسال طلب الاستعادة",
    submitting: "جاري الإرسال...",
    successTitle: "تم تسجيل طلب الاستعادة",
    successBody:
      "إذا كان هناك حساب نشط ومؤهل يطابق اسم المستخدم هذا، فقد تم تسجيل طلب الاستعادة لمراجعته من قبل الإدارة.",
    haveTokenLink: "هل استلمت رابط إعادة التعيين بالفعل؟",
  },
  resetPassword: {
    overline: "إعادة تعيين كلمة المرور",
    title: "تعيين كلمة مرور جديدة",
    description:
      "أدخل رمز الاستعادة ذا الاستخدام الواحد واختر كلمة مرور قوية جديدة. سيتم إنهاء جميع الجلسات النشطة.",
    newPasswordLabel: "كلمة المرور الجديدة",
    submit: "إعادة تعيين كلمة المرور",
    submitting: "جاري إعادة التعيين...",
    successTitle: "تم تحديث كلمة المرور",
    successBody:
      "تمت إعادة تعيين كلمة المرور وإنهاء جميع الجلسات السابقة. يرجى تسجيل الدخول بكلمة المرور الجديدة.",
  },
  security: {
    overline: "أمان الحساب",
    title: "كلمة المرور وأمان الجلسات",
    description:
      "حدّث كلمة المرور بأمان. يؤدي تغيير كلمة المرور إلى إنهاء جميع الجلسات الأخرى وتدوير رمز جلستك الحالية.",
    currentPasswordLabel: "كلمة المرور الحالية",
    newPasswordLabel: "كلمة المرور الجديدة",
    confirmNewPasswordLabel: "تأكيد كلمة المرور الجديدة",
    submit: "تحديث كلمة المرور",
    submitting: "جاري التحديث...",
    successTitle: "تم تغيير كلمة المرور",
    successBody: "تم تحديث كلمة المرور وإنهاء جميع الجلسات الأخرى وتدوير رمز جلستك الحالية بنجاح.",
    sessionInfoTitle: "الجلسة المصادق عليها حالياً",
    signedInAs: "مسجل الدخول باسم",
    assignedRoles: "أدوار المنصة المعيّنة",
    activeSessionExpires: "تنتهي الجلسة في",
    goToWorkspace: "مساحة العضو",
    goToAdmin: "لوحة التحكم الإدارية",
  },
  workspace: {
    overline: "مساحة مصادق عليها",
    title: "مساحة عضو روبو",
    description:
      "تم التحقق من جلستك على الخادم. ستظهر أدوات الملف الشخصي واللجان هنا في المراحل القادمة.",
    rolesTitle: "أدوار المنصة النشطة",
    securityCta: "كلمة المرور والأمان",
    adminCta: "بوابة الإدارة",
    phaseNotice:
      "تؤسس المرحلة الرابعة المصادقة الآمنة وإدارة الجلسات والصلاحيات على الخادم. وستصل الوحدات الكاملة في المرحلتين الخامسة والسادسة.",
  },
  adminGate: {
    overline: "منطقة إدارية محمية",
    title: "أساس لوحة التحكم الإدارية",
    description:
      "تم التحقق من المصادقة وصلاحيات الوصول على الخادم. سيتم بناء لوحة التحكم الإدارية الكاملة في المرحلة الخامسة.",
    authorizedBadge: "مصرح عبر RBAC",
    deniedTitle: "الوصول مرفوض",
    deniedDescription: "لا يملك حسابك الصلاحية الإدارية المطلوبة للوصول إلى هذه المنطقة.",
    phaseNotice:
      "تحمي المرحلة الرابعة هذا المسار عبر التحقق من جلسة PostgreSQL ونظام الصلاحيات المركزي. وستقدم المرحلة الخامسة القائمة الجانبية واللوحة وإدارة الأدوار وسجلات التدقيق والإعدادات.",
    securityCta: "أمان الحساب",
    workspaceCta: "العودة إلى المساحة",
  },
};

export function getAuthCopy(locale: Locale): AuthCopy {
  return locale === "ar" ? authCopyAr : authCopyEn;
}
