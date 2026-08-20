/**
 * Goldemy — سینکِ تورِ هوگو با حساب کاربر
 *
 * سه عملیاتِ ساده روی /api/user/hugo-tour-*: خواندنِ وضعیت، نوشتنِ وضعیت، ثبتِ
 * رویداد برای تحلیل. عمداً جدا از tourStorage.ts (که فقط کشِ محلیِ همان مرورگر
 * است) — این فایل شبکه دارد، آن یکی ندارد.
 *
 * ⚠️ نوشتن و ثبتِ رویداد fire-and-forget‌اند: تور نباید به‌خاطر یک شبکه‌ی کند
 * یا قطع، برای کاربر بشکند. فقط خواندنِ اولیه (fetchServerTourState) نتیجه‌اش
 * مهم است — اگر شکست بخورد، HugoTourProvider به کشِ محلی برمی‌گردد.
 */

import { BACKEND_URL } from '../../lib/constants';
import type { TourId, TourState } from './types';

export type TourEventType = 'started' | 'step_viewed' | 'completed' | 'skipped';

function authedFetch(path: string, token: string, init?: RequestInit) {
  return fetch(`${BACKEND_URL}${path}`, {
    ...init,
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}`, ...(init?.headers || {}) },
  });
}

/** null یعنی شکست (شبکه/سرور) — نه «کاربر هیچ‌کدام را شروع نکرده»، که خودش status='not_started' معتبر است. */
export async function fetchServerTourState(token: string): Promise<Record<TourId, TourState> | null> {
  try {
    const res = await authedFetch('/api/user/hugo-tour-state', token);
    if (!res.ok) return null;
    const data = await res.json();
    if (!data?.state?.quickstart || !data?.state?.advanced) return null;
    return data.state as Record<TourId, TourState>;
  } catch {
    return null;
  }
}

export function pushServerTourState(token: string, tourId: TourId, state: TourState): void {
  authedFetch('/api/user/hugo-tour-state', token, {
    method: 'PUT',
    body: JSON.stringify({ tourId, status: state.status, stepId: state.stepId }),
  }).catch(() => { /* کشِ محلی همچنان resume را نگه می‌دارد */ });
}

export function logTourEvent(token: string, input: {
  tourId: TourId; eventType: TourEventType; stepId?: string | null; stepIndex?: number; totalSteps?: number;
}): void {
  authedFetch('/api/user/hugo-tour-event', token, {
    method: 'POST',
    body: JSON.stringify(input),
  }).catch(() => { /* فقط برای تحلیل است — نبودنش چیزی را برای کاربر نمی‌شکند */ });
}
