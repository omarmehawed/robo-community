/**
 * Honest, deterministic User-Agent summarizer.
 * Extracts browser and OS labels ONLY when clearly present in the raw header;
 * returns `null` when unavailable so the UI never fabricates device metadata.
 */
export interface ParsedUserAgent {
  browser: string | null;
  os: string | null;
  summary: string | null;
}

export function parseUserAgentSummary(rawUserAgent: string | null | undefined): ParsedUserAgent {
  if (!rawUserAgent || rawUserAgent.trim().length === 0) {
    return { browser: null, os: null, summary: null };
  }

  const ua = rawUserAgent.trim();

  let browser: string | null = null;
  if (/Edg\//i.test(ua)) {
    browser = "Microsoft Edge";
  } else if (/OPR\/|Opera/i.test(ua)) {
    browser = "Opera";
  } else if (/Firefox\//i.test(ua)) {
    browser = "Firefox";
  } else if (/Chrome\//i.test(ua) && !/Chromium\//i.test(ua)) {
    browser = "Chrome";
  } else if (/Chromium\//i.test(ua)) {
    browser = "Chromium";
  } else if (/Safari\//i.test(ua) && !/Chrome\//i.test(ua)) {
    browser = "Safari";
  } else if (/curl\//i.test(ua)) {
    browser = "curl";
  }

  let os: string | null = null;
  if (/Windows NT/i.test(ua)) {
    os = "Windows";
  } else if (/iPhone|iPad|iPod/i.test(ua)) {
    os = "iOS";
  } else if (/Android/i.test(ua)) {
    os = "Android";
  } else if (/Mac OS X|Macintosh/i.test(ua)) {
    os = "macOS";
  } else if (/Linux/i.test(ua)) {
    os = "Linux";
  }

  const summary = browser && os ? `${browser} on ${os}` : browser ? browser : os ? os : null;

  return { browser, os, summary };
}
