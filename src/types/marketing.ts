export interface MarketingUser {
  id: number;
  username: string;
  first_name: string;
  last_name: string;
  phone_number: string;
  email: string;
  is_staff: boolean;
  role: string;
}

export interface MarketingLoginResponse {
  access: string;
  refresh: string;
  user: MarketingUser;
}

export type OfferType = 'FREE_TRIAL' | 'DISCOUNT';

export interface MarketingOffer {
  id: number;
  title: string;
  description: string;
  offer_type: OfferType;
  trial_days: number | null;
  is_active: boolean;
  share_text?: string;
  share_url?: string;
  image_url?: string;
  poster_url?: string;
}

export interface OfferListResponse {
  offers: MarketingOffer[];
}

export interface FcmSendPayload {
  title: string;
  body: string;
  /** Optional: target one farmer; omit = all devices via backend task */
  phone?: string;
  type?: string;
  screen?: string;
  /** HH:MM or YYYY-MM-DD HH:MM — schedule; omit = send now */
  at?: string;
}

export interface FcmRecipient {
  id: number;
  name: string;
  phone: string;
  status?: string;
  error?: string;
}

export interface FcmSendResult {
  sent: number;
  failed: number;
  removed: number;
  skipped: boolean;
  got_it?: FcmRecipient[];
  did_not_get?: FcmRecipient[];
  got_it_count?: number;
  did_not_get_count?: number;
  no_device_count?: number;
}

export interface FcmSendResponse {
  ok: boolean;
  mode: 'now' | 'scheduled';
  result?: FcmSendResult | null;
  eta?: string;
  task_id?: string;
}

/** Local-only send log (backend has no FCM history list API). */
export interface FcmHistoryItem {
  id: string;
  title: string;
  body: string;
  mode: string;
  at: string;
  createdAt: string;
  ok: boolean;
  detail?: string;
  sent?: number;
  failed?: number;
  removed?: number;
  skipped?: boolean;
  got_it?: FcmRecipient[];
  did_not_get?: FcmRecipient[];
  got_it_count?: number;
  did_not_get_count?: number;
  no_device_count?: number;
}
