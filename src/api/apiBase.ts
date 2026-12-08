/** Django API base for Owner + Marketing portals. */

const RAILWAY_API = 'https://cropeye-mobilebackend-production.up.railway.app';

export function getApiBase(): string {
  const raw = (import.meta.env.VITE_API_BASE_URL as string | undefined)?.trim() || '';
  const cleaned = raw.replace(/\/$/, '');

  // Explicit local Docker backend
  if (/^https?:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/i.test(cleaned)) {
    return cleaned;
  }

  // Local Vite: same-origin /api → vite.config.ts proxy (no browser CORS)
  if (import.meta.env.DEV) {
    return '';
  }

  // Production (Vercel): call Railway directly so /api is never served as index.html
  if (cleaned.startsWith('http://') || cleaned.startsWith('https://')) {
    return cleaned;
  }

  return RAILWAY_API;
}
