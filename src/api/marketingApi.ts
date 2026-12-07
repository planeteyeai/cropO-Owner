import { getApiBase } from './apiBase';
import { ApiError } from './ownerApi';
import type {
  FcmHistoryItem,
  FcmSendPayload,
  FcmSendResponse,
  MarketingLoginResponse,
  MarketingOffer,
  MarketingUser,
  OfferListResponse,
} from '../types/marketing';

const API_BASE = getApiBase();
const OPS_BASE = `${API_BASE}/api/admin/ops`;
const IS_NGROK = /ngrok/i.test(API_BASE);

const ACCESS_KEY = 'marketing_access_token';
const REFRESH_KEY = 'marketing_refresh_token';
const USER_KEY = 'marketing_user';
const FCM_HISTORY_KEY = 'marketing_fcm_history';

export function getMarketingAccessToken(): string | null {
  return localStorage.getItem(ACCESS_KEY);
}

export function getStoredMarketingUser(): MarketingUser | null {
  const raw = localStorage.getItem(USER_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as MarketingUser;
  } catch {
    return null;
  }
}

export function saveMarketingSession(
  access: string,
  refresh: string,
  user: MarketingUser,
): void {
  localStorage.setItem(ACCESS_KEY, access);
  localStorage.setItem(REFRESH_KEY, refresh);
  localStorage.setItem(USER_KEY, JSON.stringify(user));
}

export function clearMarketingSession(): void {
  localStorage.removeItem(ACCESS_KEY);
  localStorage.removeItem(REFRESH_KEY);
  localStorage.removeItem(USER_KEY);
}

type UnauthorizedHandler = () => void;
let onUnauthorized: UnauthorizedHandler | null = null;

export function setMarketingUnauthorizedHandler(handler: UnauthorizedHandler): void {
  onUnauthorized = handler;
}

async function parseJson(res: Response): Promise<unknown> {
  try {
    return await res.json();
  } catch {
    return null;
  }
}

function messageFromBody(body: unknown, fallback: string): string {
  if (!body || typeof body !== 'object') return fallback;
  const b = body as { error?: string; message?: string; detail?: string };
  if (typeof b.error === 'string') return b.error;
  if (typeof b.message === 'string') return b.message;
  if (typeof b.detail === 'string') return b.detail;
  return fallback;
}

async function opsRequest<T>(
  path: string,
  options: RequestInit = {},
  auth = true,
): Promise<T> {
  const headers: Record<string, string> = {
    ...(options.headers as Record<string, string> | undefined),
  };

  const isForm = typeof FormData !== 'undefined' && options.body instanceof FormData;
  if (!isForm && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }

  if (IS_NGROK) headers['ngrok-skip-browser-warning'] = 'true';

  if (auth) {
    const token = getMarketingAccessToken();
    if (token) headers.Authorization = `Bearer ${token}`;
  }

  let res: Response;
  try {
    res = await fetch(`${OPS_BASE}${path}`, { ...options, headers });
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    if (/failed to fetch|networkerror|load failed/i.test(msg)) {
      throw new ApiError(`Cannot reach ${API_BASE} — check server or CORS`, 0);
    }
    throw new ApiError(msg || `Cannot reach ${API_BASE}`, 0);
  }

  const body = await parseJson(res);

  if (res.status === 401 || res.status === 403) {
    clearMarketingSession();
    onUnauthorized?.();
    throw new ApiError(messageFromBody(body, 'Unauthorized'), res.status);
  }

  if (!res.ok) {
    throw new ApiError(messageFromBody(body, `Request failed (${res.status})`), res.status);
  }

  return body as T;
}

export async function marketingLogin(
  phone_number: string,
  password: string,
): Promise<MarketingLoginResponse> {
  return opsRequest<MarketingLoginResponse>(
    '/login/',
    {
      method: 'POST',
      body: JSON.stringify({ phone_number, password }),
    },
    false,
  );
}

export async function marketingMe(): Promise<{ user: MarketingUser }> {
  return opsRequest<{ user: MarketingUser }>('/me/');
}

export async function listOffers(): Promise<MarketingOffer[]> {
  const res = await opsRequest<OfferListResponse>('/offers/');
  return Array.isArray(res.offers) ? res.offers : [];
}

export async function updateOffer(
  id: number,
  data: Partial<
    Pick<
      MarketingOffer,
      'title' | 'description' | 'share_text' | 'share_url' | 'is_active'
    >
  >,
): Promise<MarketingOffer> {
  return opsRequest<MarketingOffer>(`/offers/${id}/`, {
    method: 'PATCH',
    body: JSON.stringify(data),
  });
}

export async function uploadOfferMedia(
  id: number,
  image: File,
  poster?: File | null,
): Promise<MarketingOffer> {
  const form = new FormData();
  form.append('image', image);
  if (poster) form.append('poster', poster);
  return opsRequest<MarketingOffer>(`/offers/${id}/media/`, {
    method: 'POST',
    body: form,
  });
}

export async function clearOfferMedia(id: number): Promise<MarketingOffer> {
  return opsRequest<MarketingOffer>(`/offers/${id}/media/clear/`, {
    method: 'POST',
    body: JSON.stringify({}),
  });
}

export async function sendFcm(payload: FcmSendPayload): Promise<FcmSendResponse> {
  return opsRequest<FcmSendResponse>('/fcm/send/', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function loadFcmHistory(): FcmHistoryItem[] {
  try {
    const raw = localStorage.getItem(FCM_HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as FcmHistoryItem[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function appendFcmHistory(item: FcmHistoryItem): FcmHistoryItem[] {
  const next = [item, ...loadFcmHistory()].slice(0, 50);
  try {
    localStorage.setItem(FCM_HISTORY_KEY, JSON.stringify(next));
  } catch {
    /* ignore quota */
  }
  return next;
}
