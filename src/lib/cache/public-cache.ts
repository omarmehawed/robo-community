import "server-only";
import { revalidateTag, unstable_cache } from "next/cache";

/**
 * Canonical cache tags for strictly PUBLIC or STATIC reference data.
 * NEVER store user-specific, private, or authorization-sensitive data under these tags.
 */
export const CACHE_TAGS = {
  COMMITTEES: "robo:ref:committees",
  RANKS: "robo:ref:ranks",
  PUBLIC_LEADERSHIP: "robo:public:leadership",
  PUBLIC_EVENTS: "robo:public:events",
  PUBLIC_COMPETITIONS: "robo:public:competitions",
  PUBLIC_ACHIEVEMENTS: "robo:public:achievements",
  PUBLIC_PARTNERS: "robo:public:partners",
} as const;

export type CacheTag = (typeof CACHE_TAGS)[keyof typeof CACHE_TAGS];

/**
 * Invalidates one or more public/reference cache tags using Next.js 16's two-argument
 * `revalidateTag(tag, "max")`. Safely no-ops when called outside a Next.js request context
 * (e.g., CLI scripts or unit tests).
 */
export function invalidatePublicCache(...tags: CacheTag[]): void {
  for (const tag of tags) {
    try {
      revalidateTag(tag, "max");
    } catch {
      // Safe no-op outside Next.js request lifecycle
    }
  }
}

/**
 * Wraps a strictly public/reference database query with Next.js `unstable_cache`.
 * Falls back to direct execution when invoked outside Next.js incremental cache runtime
 * (e.g., unit tests or standalone scripts).
 */
export function createPublicCachedQuery<TArgs extends unknown[], TResult>(
  fn: (...args: TArgs) => Promise<TResult>,
  keyParts: string[],
  options: { tags: CacheTag[]; revalidate: number },
): (...args: TArgs) => Promise<TResult> {
  const cachedFn = unstable_cache(fn, keyParts, {
    tags: options.tags,
    revalidate: options.revalidate,
  });

  return async (...args: TArgs): Promise<TResult> => {
    try {
      return await cachedFn(...args);
    } catch {
      return fn(...args);
    }
  };
}
