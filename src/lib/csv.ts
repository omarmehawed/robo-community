/**
 * RFC-4180 CSV serializer with CSV / Spreadsheet Formula Injection protection.
 *
 * Any cell whose first non-whitespace character (or first character) is one of
 * `=`, `+`, `-`, `@`, `\t`, or `\r` is prefixed with a single quote (`'`) so
 * Excel, Google Sheets, and LibreOffice Calc treat it strictly as plain text.
 * Control characters (NUL..US except LF) are stripped/normalized.
 */

const FORMULA_PREFIX_RE = /^[\s]*[=+\-@\t\r]/;
const CONTROL_CHARS_RE = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g;

export function sanitizeCsvValue(value: unknown): string {
  if (value === null || value === undefined) {
    return "";
  }
  const raw =
    value instanceof Date ? value.toISOString() : typeof value === "string" ? value : String(value);

  const normalized = raw.replace(/\r\n?/g, "\n").replace(CONTROL_CHARS_RE, "");
  if (normalized.length === 0) {
    return "";
  }

  if (FORMULA_PREFIX_RE.test(normalized)) {
    return `'${normalized}`;
  }

  return normalized;
}

export function escapeCsvCell(value: unknown): string {
  const safe = sanitizeCsvValue(value);
  if (/[",\n\r]/.test(safe)) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}

export function buildCsv(
  headers: readonly string[],
  rows: ReadonlyArray<ReadonlyArray<unknown>>,
): string {
  const lines: string[] = [headers.map((header) => escapeCsvCell(header)).join(",")];
  for (const row of rows) {
    lines.push(row.map((cell) => escapeCsvCell(cell)).join(","));
  }
  // UTF-8 BOM helps Excel open Arabic/Unicode names cleanly while remaining valid UTF-8 CSV.
  return `\uFEFF${lines.join("\r\n")}\r\n`;
}
