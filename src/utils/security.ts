// Frontend Input Sanitization, SQL/PostgREST Injection Guard, and Redis Cache Invalidation

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const ALLOWED_CLASSES = new Set(['all', '4th', '5th', '6th', '7th', '8th', '9th', '10th']);

export function isValidUUID(value: unknown): value is string {
  return typeof value === 'string' && UUID_REGEX.test(value.trim());
}

export function sanitizeClassFilter(value: string | undefined | null, fallback = 'all'): string {
  if (!value) return fallback;
  const cleaned = value.trim();
  return ALLOWED_CLASSES.has(cleaned) ? cleaned : fallback;
}

/**
 * Strip dangerous control characters, SQL meta sequences, and PostgREST filter operators
 * from user-entered search terms before using them in queries or client filters.
 */
export function sanitizeSearchInput(raw: string, maxLength = 100): string {
  return raw
    .replace(/[\u0000-\u001F\u007F]/g, '')
    .replace(/[;'"`\\]/g, '')
    .slice(0, maxLength);
}

/**
 * Escape special PostgREST / SQL LIKE wildcards when building parameterized queries.
 */
export function escapeLikePattern(raw: string): string {
  return sanitizeSearchInput(raw).replace(/[%_*]/g, '');
}

/**
 * Invalidate server Redis cache keys after mutations (best-effort, non-blocking).
 */
export async function invalidateRedisCache(
  scopes: Array<'leaderboard' | 'exams' | 'push'>,
  targetClass?: string
): Promise<void> {
  try {
    await fetch('/api/cache/invalidate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        scopes,
        targetClass: targetClass ? sanitizeClassFilter(targetClass) : undefined,
      }),
    });
  } catch {
    // Non-blocking: local dev without Vercel API or transient network issue
  }
}
