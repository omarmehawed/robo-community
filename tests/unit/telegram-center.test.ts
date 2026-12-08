import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import { ValidationError } from "@/lib/errors";
import { SYSTEM_TELEGRAM_TEMPLATES } from "@/modules/telegram/constants/system-templates";
import { renderSingleLanguageTemplate } from "@/modules/telegram/services/telegram-template-renderer";

const PLACEHOLDER_RE = /\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g;

describe("ROBO Telegram Single-Language Template Catalog (39 Seeded Arabic Templates)", () => {
  it("contains all 39 canonical single-language templates seeded in Arabic (AR)", () => {
    expect(SYSTEM_TELEGRAM_TEMPLATES).toHaveLength(39);

    const templateKeys = new Set<string>();
    const eventKeys = new Set<string>();

    for (const tpl of SYSTEM_TELEGRAM_TEMPLATES) {
      expect(tpl.language).toBe("AR");
      expect(tpl.title.trim().length).toBeGreaterThan(0);
      expect(tpl.body.trim().length).toBeGreaterThan(0);

      // Strictly enforce single-language schema: no bilingual dual columns
      expect("titleAr" in tpl).toBe(false);
      expect("titleEn" in tpl).toBe(false);
      expect("bodyAr" in tpl).toBe(false);
      expect("bodyEn" in tpl).toBe(false);

      // Unique keys
      expect(templateKeys.has(tpl.templateKey)).toBe(false);
      expect(eventKeys.has(tpl.eventKey)).toBe(false);
      templateKeys.add(tpl.templateKey);
      eventKeys.add(tpl.eventKey);

      // Every placeholder used in title/body must be declared in supportedVariables
      const allowed = new Set(tpl.supportedVariables);
      const combined = `${tpl.title}\n${tpl.body}`;
      for (const match of combined.matchAll(PLACEHOLDER_RE)) {
        const varName = match[1];
        expect(varName).toBeDefined();
        expect(allowed.has(varName!)).toBe(true);
      }
    }
  });

  it("renders every seeded Arabic template cleanly when all declared variables are supplied", () => {
    for (const tpl of SYSTEM_TELEGRAM_TEMPLATES) {
      const vars: Record<string, string> = {};
      for (const v of tpl.supportedVariables) {
        vars[v] = v.endsWith("_url") ? "https://robo.example.com/workspace" : `value_${v}`;
      }

      const rendered = renderSingleLanguageTemplate(
        {
          templateKey: tpl.templateKey,
          language: tpl.language,
          title: tpl.title,
          body: tpl.body,
          supportedVariables: tpl.supportedVariables,
          isEnabled: true,
        },
        vars,
      );

      expect(rendered.language).toBe("AR");
      expect(rendered.html).toContain("<b>");
      expect(rendered.html.length).toBeLessThanOrEqual(4096);
      expect(rendered.html).not.toMatch(PLACEHOLDER_RE);
    }
  });
});

describe("renderSingleLanguageTemplate", () => {
  const baseTemplate = {
    templateKey: "AUTH_LOGIN_SUCCESS",
    language: "AR" as const,
    title: "تسجيل دخول جديد إلى حسابك",
    body: "مرحبًا {{user_name}} من {{ip_address}} — {{security_url}}",
    supportedVariables: ["user_name", "ip_address", "security_url"],
    isEnabled: true,
  };

  it("escapes HTML entities in interpolated variables and formats Telegram HTML safely", () => {
    const rendered = renderSingleLanguageTemplate(baseTemplate, {
      user_name: "<script>alert(1)</script>",
      ip_address: "10.0.0.1 & proxy",
      security_url: "https://robo.example.com/en/settings/security",
    });

    expect(rendered.html).toContain("&lt;script&gt;alert(1)&lt;/script&gt;");
    expect(rendered.html).toContain("10.0.0.1 &amp; proxy");
    expect(rendered.html).toContain("<b>تسجيل دخول جديد إلى حسابك</b>");
  });

  it("respects EN language when an admin switches the template language to EN", () => {
    const rendered = renderSingleLanguageTemplate(
      {
        ...baseTemplate,
        language: "EN",
        title: "New Sign-In Detected",
        body: "Hello {{user_name}} from {{ip_address}} — {{security_url}}",
      },
      {
        user_name: "Omar",
        ip_address: "197.1.2.3",
        security_url: "/en/settings/security",
      },
    );

    expect(rendered.language).toBe("EN");
    expect(rendered.title).toBe("New Sign-In Detected");
    expect(rendered.body).toContain("Hello Omar");
  });

  it("rejects disabled templates", () => {
    expect(() =>
      renderSingleLanguageTemplate(
        { ...baseTemplate, isEnabled: false },
        { user_name: "Omar", ip_address: "1.1.1.1", security_url: "/security" },
      ),
    ).toThrow(ValidationError);
  });

  it("rejects missing required placeholder values", () => {
    expect(() =>
      renderSingleLanguageTemplate(baseTemplate, {
        user_name: "Omar",
        security_url: "/security",
      }),
    ).toThrow(ValidationError);
  });

  it("rejects undeclared placeholders in template text", () => {
    expect(() =>
      renderSingleLanguageTemplate(
        {
          ...baseTemplate,
          body: "مرحبًا {{user_name}} {{secret_token}}",
        },
        { user_name: "Omar", secret_token: "nope" },
      ),
    ).toThrow(ValidationError);
  });

  it("rejects unsafe javascript: URLs in *_url variables", () => {
    expect(() =>
      renderSingleLanguageTemplate(baseTemplate, {
        user_name: "Omar",
        ip_address: "1.1.1.1",
        security_url: "javascript:alert(1)",
      }),
    ).toThrow(ValidationError);
  });

  it("rejects rendered payloads exceeding Telegram's 4096-character limit without silent truncation", () => {
    expect(() =>
      renderSingleLanguageTemplate(baseTemplate, {
        user_name: "A".repeat(4200),
        ip_address: "1.1.1.1",
        security_url: "/security",
      }),
    ).toThrow(ValidationError);
  });

  it("computes RFC 7636 S256 PKCE code challenge deterministically", () => {
    const verifier = "dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk";
    const expected = createHash("sha256").update(verifier).digest("base64url");
    expect(expected).toBe("E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM");
  });
});
