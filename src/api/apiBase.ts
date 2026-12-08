/** Django API base. Hosted Railway is reached via same-origin /api (Vite/Vercel proxy). */

export function getApiBase(): string {
  const raw = (import.meta.env.VITE_API_BASE_URL as string | undefined)?.trim() || '';
  const cleaned = raw.replace(/\/$/, '');

  if (/^https?:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/i.test(cleaned)) {
    return cleaned;
  }

  return '';
}
