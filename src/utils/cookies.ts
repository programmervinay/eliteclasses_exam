// Hardened Client Cookie Utility (Enforces SameSite=Lax & Secure over HTTPS)

const isHttps = () =>
  typeof window !== 'undefined' && window.location.protocol === 'https:';

function sanitizeCookieKey(name: string): string {
  return name.replace(/[^a-zA-Z0-9_-]/g, '');
}

export function setSecureCookie(
  name: string,
  value: string,
  maxAgeSeconds = 60 * 60 * 24 * 30
): void {
  if (typeof document === 'undefined') return;
  const safeName = sanitizeCookieKey(name);
  if (!safeName) return;

  const encodedVal = encodeURIComponent(value.replace(/[\r\n]/g, ''));
  const attributes = [
    `${safeName}=${encodedVal}`,
    'Path=/',
    `Max-Age=${Math.max(0, Math.floor(maxAgeSeconds))}`,
    'SameSite=Lax',
  ];

  if (isHttps()) {
    attributes.push('Secure');
  }

  document.cookie = attributes.join('; ');
}

export function getSecureCookie(name: string): string | null {
  if (typeof document === 'undefined') return null;
  const safeName = sanitizeCookieKey(name);
  if (!safeName) return null;

  const prefix = `${safeName}=`;
  const parts = document.cookie.split(';');
  for (const part of parts) {
    const trimmed = part.trim();
    if (trimmed.startsWith(prefix)) {
      try {
        return decodeURIComponent(trimmed.slice(prefix.length));
      } catch {
        return trimmed.slice(prefix.length);
      }
    }
  }
  return null;
}

export function deleteSecureCookie(name: string): void {
  setSecureCookie(name, '', 0);
}
