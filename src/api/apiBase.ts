/** Shared Django API base (defaults to hosted Railway backend). */

const DEFAULT_API_BASE = 'https://cropeye-mobilebackend-production.up.railway.app';

export function getApiBase(): string {
  const raw = (import.meta.env.VITE_API_BASE_URL as string | undefined)?.trim() || '';
  let base = raw.replace(/\/$/, '') || DEFAULT_API_BASE;

  try {
    const u = new URL(base);
    const host = u.hostname;
    if (host === '127.0.0.1' || host === 'localhost') {
      u.protocol = 'http:';
      if (u.port === '8000' || u.port === '') u.port = '8001';
      base = u.origin;
    }
  } catch {
    base = DEFAULT_API_BASE;
  }

  return base;
}
