/**
 * Goldemy — ماندگاریِ وضعیتِ تور
 *
 * یک کلید، یک شیء کوچک. عمداً جدا از localStorage خامِ پخش‌شده در بقیه‌ی
 * کدِ هوگو (MUTE_KEY و غیره) تا اگر روزی شکلِ ذخیره عوض شد، فقط همین دو تابع
 * عوض شوند.
 */

import type { TourState, TourStatus } from './types';

const KEY = 'goldemy_hugo_tour_state';

const DEFAULT_STATE: TourState = { status: 'not_started', stepId: null };

export function loadTourState(): TourState {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return DEFAULT_STATE;
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed.status === 'string') {
      return { status: parsed.status as TourStatus, stepId: parsed.stepId ?? null };
    }
  } catch {
    /* داده‌ی خراب — نادیده گرفته می‌شود، انگار هیچ‌وقت ذخیره نشده. */
  }
  return DEFAULT_STATE;
}

export function saveTourState(state: TourState): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    /* حافظه‌ی محلی پر یا خاموش — تور همچنان در همین نشست کار می‌کند، فقط resume نمی‌شود. */
  }
}
