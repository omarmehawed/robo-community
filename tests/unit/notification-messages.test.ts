import { describe, expect, it } from "vitest";
import {
  buildSafeTelegramBroadcastHtml,
  resolveLocalizedNotificationText,
  TELEGRAM_MAX_MESSAGE_LENGTH,
  validateNotificationActionUrl,
} from "@/modules/notifications";
import { PERMISSION_BY_KEY, PERMISSIONS, STUDENT_BASE_GRANTS } from "@/modules/rbac";

describe("Notification Messages — URL, Localization & Telegram Safety", () => {
  it("accepts safe internal ROBO routes and external HTTPS URLs, and rejects unsafe schemes", () => {
    expect(validateNotificationActionUrl("")).toBeNull();
    expect(validateNotificationActionUrl("   ")).toBeNull();
    expect(validateNotificationActionUrl("/en/workspace/competitions")).toBe(
      "/en/workspace/competitions",
    );
    expect(validateNotificationActionUrl("https://robo.community/events")).toBe(
      "https://robo.community/events",
    );

    expect(() => validateNotificationActionUrl("http://insecure.test")).toThrow();
    expect(() => validateNotificationActionUrl("javascript:alert(1)")).toThrow();
    expect(() => validateNotificationActionUrl("data:text/html,<script>1</script>")).toThrow();
    expect(() => validateNotificationActionUrl("//protocol-relative.test")).toThrow();
  });

  it("selects localized title/body with safe fallback and never returns empty text", () => {
    const enOnly = {
      titleEn: "Competition Open",
      titleAr: "",
      bodyEn: "Register before Friday.",
      bodyAr: "",
      actionLabelEn: "Open",
      actionLabelAr: null,
    };
    expect(resolveLocalizedNotificationText(enOnly, "ar")).toEqual({
      title: "Competition Open",
      body: "Register before Friday.",
      actionLabel: "Open",
    });

    const bilingual = {
      titleEn: "Meeting",
      titleAr: "اجتماع",
      bodyEn: "At 8 PM",
      bodyAr: "الساعة 8 مساءً",
      actionLabelEn: "Details",
      actionLabelAr: "التفاصيل",
    };
    expect(resolveLocalizedNotificationText(bilingual, "ar")).toEqual({
      title: "اجتماع",
      body: "الساعة 8 مساءً",
      actionLabel: "التفاصيل",
    });
    expect(resolveLocalizedNotificationText(bilingual, "en")).toEqual({
      title: "Meeting",
      body: "At 8 PM",
      actionLabel: "Details",
    });
  });

  it("escapes HTML safely for Telegram and rejects messages exceeding 4096 chars without silent truncation", () => {
    const html = buildSafeTelegramBroadcastHtml("Alert <All> & Team", "Check <script>x</script>");
    expect(html).toBe(
      "<b>Alert &lt;All&gt; &amp; Team</b>\n\nCheck &lt;script&gt;x&lt;/script&gt;",
    );

    const tooLongBody = "A".repeat(TELEGRAM_MAX_MESSAGE_LENGTH);
    expect(() => buildSafeTelegramBroadcastHtml("Title", tooLongBody)).toThrow();
  });

  it("registers all 6 notification_messages.* RBAC permissions without granting them to baseline students", () => {
    const keys = [
      PERMISSIONS.NOTIFICATION_MESSAGES_VIEW,
      PERMISSIONS.NOTIFICATION_MESSAGES_CREATE,
      PERMISSIONS.NOTIFICATION_MESSAGES_SEND,
      PERMISSIONS.NOTIFICATION_MESSAGES_VIEW_HISTORY,
      PERMISSIONS.NOTIFICATION_MESSAGES_VIEW_DELIVERY_REPORTS,
      PERMISSIONS.NOTIFICATION_MESSAGES_RETRY_FAILED,
    ];
    for (const key of keys) {
      expect(PERMISSION_BY_KEY.get(key)).toBeDefined();
      expect(STUDENT_BASE_GRANTS.some((g) => g.key === key)).toBe(false);
    }
  });
});
