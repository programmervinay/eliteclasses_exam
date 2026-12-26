// Backend Input Validation & SQL / PostgREST Injection Protection

export const ALLOWED_CLASSES = new Set(['all', '4th', '5th', '6th', '7th', '8th', '9th', '10th']);
export const ALLOWED_NOTIFICATION_TYPES = new Set(['exam', 'reminder', 'urgent', 'result', 'general']);

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function isValidUUID(value) {
  return typeof value === 'string' && UUID_REGEX.test(value.trim());
}

export function sanitizeClass(value, fallback = 'all') {
  if (typeof value !== 'string') return fallback;
  const cleaned = value.trim();
  return ALLOWED_CLASSES.has(cleaned) ? cleaned : fallback;
}

export function sanitizeNotificationType(value, fallback = 'exam') {
  if (typeof value !== 'string') return fallback;
  const cleaned = value.trim().toLowerCase();
  return ALLOWED_NOTIFICATION_TYPES.has(cleaned) ? cleaned : fallback;
}

/**
 * Strip null bytes, control chars, and bound string length.
 */
export function sanitizeText(value, maxLen = 500) {
  if (typeof value !== 'string') return '';
  return value
    .replace(/[\u0000-\u001F\u007F]/g, ' ')
    .trim()
    .slice(0, maxLen);
}

/**
 * Validate internal/https URLs to prevent javascript:/data: injection in links.
 */
export function sanitizeLinkUrl(value, fallback = '/dashboard') {
  if (typeof value !== 'string' || !value.trim()) return fallback;
  const trimmed = value.trim();
  if (trimmed.startsWith('/')) {
    return trimmed.slice(0, 200);
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString().slice(0, 500);
    }
  } catch {
    // fallback below
  }
  return fallback;
}

/**
 * Apply hardened HTTP security & CORS headers on API routes.
 */
export function applyApiSecurityHeaders(req, res, methods = 'GET,POST,OPTIONS') {
  const origin = req.headers.origin;
  const allowedOrigin =
    origin &&
    (origin.includes('vercel.app') || origin.startsWith('http://localhost') || origin.startsWith('http://127.0.0.1'))
      ? origin
      : '*';

  res.setHeader('Access-Control-Allow-Credentials', 'true');
  res.setHeader('Access-Control-Allow-Origin', allowedOrigin);
  res.setHeader('Access-Control-Allow-Methods', methods);
  res.setHeader(
    'Access-Control-Allow-Headers',
    'Authorization, X-CSRF-Token, X-Requested-With, Accept, Content-Type'
  );
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
}
