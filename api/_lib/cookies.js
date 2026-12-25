// Secure Cookie Configuration & Header Serialization Utilities

function sanitizeCookieToken(val) {
  return String(val || '').replace(/[\r\n;,\s]/g, '');
}

/**
 * Determine whether the incoming request is over HTTPS (or production Vercel).
 */
export function isSecureRequest(req) {
  const proto = req?.headers?.['x-forwarded-proto'] || '';
  return (
    proto === 'https' ||
    process.env.VERCEL === '1' ||
    process.env.NODE_ENV === 'production'
  );
}

/**
 * Serialize a hardened cookie with HttpOnly, Secure (on HTTPS), SameSite=Lax, Path=/.
 */
export function serializeSecureCookie(name, value, options = {}, req = null) {
  const safeName = sanitizeCookieToken(name);
  const safeValue = encodeURIComponent(String(value ?? '').replace(/[\r\n]/g, ''));

  const parts = [`${safeName}=${safeValue}`];
  parts.push(`Path=${options.path || '/'}`);

  if (typeof options.maxAge === 'number') {
    parts.push(`Max-Age=${Math.floor(options.maxAge)}`);
  }

  if (options.httpOnly !== false) {
    parts.push('HttpOnly');
  }

  const sameSite = options.sameSite || 'Lax';
  parts.push(`SameSite=${sameSite}`);

  if (options.secure ?? isSecureRequest(req)) {
    parts.push('Secure');
  }

  return parts.join('; ');
}

export function parseCookies(cookieHeader = '') {
  const out = {};
  if (!cookieHeader || typeof cookieHeader !== 'string') return out;
  for (const pair of cookieHeader.split(';')) {
    const idx = pair.indexOf('=');
    if (idx === -1) continue;
    const key = pair.slice(0, idx).trim();
    const val = pair.slice(idx + 1).trim();
    if (key) {
      try {
        out[key] = decodeURIComponent(val);
      } catch {
        out[key] = val;
      }
    }
  }
  return out;
}
