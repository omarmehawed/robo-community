import { ValidationError } from "@/lib/errors";

const PLACEHOLDER_RE = /\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g;
const TELEGRAM_HTML_LIMIT = 4096;

function escapeHtml(text: string): string {
  return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function validateUrlIfNeeded(varName: string, value: string): void {
  if (!varName.endsWith("_url")) return;
  const trimmed = value.trim();
  if (trimmed.startsWith("/")) {
    if (trimmed.startsWith("//") || /[\s<>"]/.test(trimmed)) {
      throw new ValidationError(`Invalid internal URL for variable "${varName}".`);
    }
    return;
  }
  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    throw new ValidationError(`Invalid URL for variable "${varName}".`);
  }
  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
    throw new ValidationError(`Unsupported URL protocol for variable "${varName}".`);
  }
}

export interface SingleLanguageTemplateRecord {
  templateKey: string;
  language: "AR" | "EN";
  title: string;
  body: string;
  supportedVariables: readonly string[];
  isEnabled: boolean;
}

export interface RenderedTelegramTemplate {
  templateKey: string;
  language: "AR" | "EN";
  title: string;
  body: string;
  html: string;
}

/**
 * Pure, deterministic single-language template renderer.
 * - Uses ONLY the template's stored single language, title, and body.
 * - Rejects disabled templates, empty content, undeclared placeholders, and missing required variables.
 * - Escapes HTML safely and enforces Telegram's 4096-char limit without silent truncation.
 */
export function renderSingleLanguageTemplate(
  template: SingleLanguageTemplateRecord,
  variables: Record<string, string | number | null | undefined>,
): RenderedTelegramTemplate {
  if (!template.isEnabled) {
    throw new ValidationError(`Template "${template.templateKey}" is disabled.`);
  }
  if (!template.title.trim() || !template.body.trim()) {
    throw new ValidationError(
      `Template "${template.templateKey}" has empty title or body for language ${template.language}.`,
    );
  }

  const allowedSet = new Set(template.supportedVariables);

  const interpolate = (raw: string): string =>
    raw.replace(PLACEHOLDER_RE, (_match, varName: string) => {
      if (!allowedSet.has(varName)) {
        throw new ValidationError(
          `Undeclared variable "{{${varName}}}" in template "${template.templateKey}".`,
        );
      }
      const rawVal = variables[varName];
      if (rawVal === undefined || rawVal === null || String(rawVal).trim().length === 0) {
        throw new ValidationError(
          `Missing required variable "${varName}" for template "${template.templateKey}".`,
        );
      }
      const strVal = String(rawVal).trim();
      validateUrlIfNeeded(varName, strVal);
      return strVal;
    });

  const renderedTitle = interpolate(template.title).trim();
  const renderedBody = interpolate(template.body).trim();

  if (PLACEHOLDER_RE.test(renderedTitle) || PLACEHOLDER_RE.test(renderedBody)) {
    throw new ValidationError(`Unresolved placeholder remained in "${template.templateKey}".`);
  }

  const html = `<b>${escapeHtml(renderedTitle)}</b>\n\n${escapeHtml(renderedBody)}`;
  if (html.length > TELEGRAM_HTML_LIMIT) {
    throw new ValidationError(
      `Rendered message for "${template.templateKey}" exceeds Telegram's ${TELEGRAM_HTML_LIMIT}-char limit (${html.length} chars).`,
    );
  }

  return {
    templateKey: template.templateKey,
    language: template.language,
    title: renderedTitle,
    body: renderedBody,
    html,
  };
}
