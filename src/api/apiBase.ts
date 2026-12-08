/** Django API base for Owner + Marketing portals. */

const RAILWAY_API = 'https://cropeye-mobilebackend-production.up.railway.app';

function isLocalHost(url: string): boolean {
  return /^https?:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/i.test(url);
}

/** Stale tunnel URLs must never be used in production builds. */
function isBlockedTunnel(url: string): boolean {
  return /ngrok/i.test(url) || /\.loca\.lt$/i.test(url) || /cloudflared|trycloudflare/i.test(url);
}

export function getApiBase(): string {
  const raw = (import.meta.env.VITE_API_BASE_URL as string | undefined)?.trim() || '';
  const cleaned = raw.replace(/\/$/, '');

  // Explicit local Docker backend (dev only)
  if (cleaned && isLocalHost(cleaned)) {
    return cleaned;
  }

  // Local Vite: same-origin /api → vite.config.ts proxy (no browser CORS)
  if (import.meta.env.DEV) {
    return '';
  }

  // Production: never honor ngrok/tunnel leftovers from old Vercel env vars
  if (cleaned && (cleaned.startsWith('http://') || cleaned.startsWith('https://'))) {
    if (isBlockedTunnel(cleaned)) {
      return RAILWAY_API;
    }
    return cleaned;
  }

  return RAILWAY_API;
}
