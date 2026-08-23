/**
 * Goldemy — داده‌های مربی
 *
 * چهار چیزی که مربی از رفتار کاربر می‌سازد و همگی از سرور می‌آیند:
 *   برنامه‌ی روز · پروفایل ماهانه‌ی DNA · تعهد فعال · حافظه‌ی الگوها
 *
 * هر چهارتا یک شکل دارند: با ورود کاربر خوانده می‌شوند و با هر معامله‌ی تازه
 * دوباره. همین شباهت دلیل کنار هم بودنشان است، نه اینکه یک دامنه‌ی واحد باشند.
 *
 * ⚠️ محاسبه سمت سرور است، نه اینجا. هیچ‌کدام از این اعداد را در کلاینت
 * بازنویسی نکن — چند جای دیگر محصول همین‌ها را نشان می‌دهند و نسخه‌ی محلی
 * یعنی دو عدد ناهماهنگ.
 *
 * ⚠️ جای فراخوانی این هوک مهم است: چهار افکتش باید پشت‌سرهم و در همان جایگاه
 * قبلی‌شان در دنباله‌ی افکت‌های MainApp اجرا شوند.
 */

import { useCallback, useEffect, useState } from 'react';

import { BACKEND_URL } from '../lib/constants';
import type { CommitmentState, DailyPlanState, DnaProfileState, PatternsState } from '../types';

export function useCoachData({ isLoggedIn, authToken, totalTrades, openPositions, addToast }: {
  isLoggedIn: boolean;
  authToken: string;
  /** هر معامله‌ی بسته‌شده یعنی تصویر رفتاری عوض شده — همه دوباره خوانده می‌شوند. */
  totalTrades: number;
  openPositions: number;
  addToast: (message: string, type: 'success' | 'info' | 'error') => void;
}) {
  const [dailyPlan, setDailyPlan] = useState<DailyPlanState | null>(null);
  const [dnaProfile, setDnaProfile] = useState<DnaProfileState | null>(null);
  const [commitment, setCommitment] = useState<CommitmentState | null>(null);
  const [patterns, setPatterns] = useState<PatternsState | null>(null);
  const [acceptingRule, setAcceptingRule] = useState(false);

  const loadDailyPlan = useCallback(async () => {
    if (!authToken) return null;
    try {
      const res = await fetch(`${BACKEND_URL}/api/user/daily-plan`, { headers: { Authorization: `Bearer ${authToken}` } });
      if (!res.ok) return null;
      const data = await res.json();
      setDailyPlan(data);
      return data as DailyPlanState;
    } catch { return null; }
  }, [authToken]);

  useEffect(() => {
    if (!isLoggedIn) return;
    loadDailyPlan();
  }, [isLoggedIn, loadDailyPlan, totalTrades, openPositions]);

  /** پروفایل پویای DNA — ماه جاری با مقایسه‌ی ماه قبل و روند شش ماه. */
  useEffect(() => {
    if (!isLoggedIn || !authToken) return;
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch(`${BACKEND_URL}/api/user/dna-profile`, { headers: { Authorization: `Bearer ${authToken}` } });
        if (!res.ok) return;
        const data = await res.json();
        if (!cancelled) setDnaProfile(data);
      } catch { /* اختیاری است */ }
    })();
    return () => { cancelled = true; };
  }, [isLoggedIn, authToken, totalTrades]);

  /** تعهد فعال و وضعیت رعایتش — با هر معامله‌ی تازه دوباره سنجیده می‌شود. */
  const loadCommitment = useCallback(async () => {
    if (!authToken) return;
    try {
      const res = await fetch(`${BACKEND_URL}/api/user/commitment`, { headers: { Authorization: `Bearer ${authToken}` } });
      if (res.ok) setCommitment(await res.json());
    } catch { /* اختیاری است */ }
  }, [authToken]);

  useEffect(() => { if (isLoggedIn) loadCommitment(); }, [isLoggedIn, loadCommitment, totalTrades]);

  const acceptRule = useCallback(async (patternId: string) => {
    if (!authToken) return;
    setAcceptingRule(true);
    try {
      const res = await fetch(`${BACKEND_URL}/api/user/commitment`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${authToken}` },
        body: JSON.stringify({ patternId }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'ثبت تعهد ناموفق بود.');
      await loadCommitment();
      addToast('تعهدت ثبت شد. از حالا پیگیرش هستم.', 'success');
    } catch (e: any) {
      addToast(e.message || 'ثبت تعهد ناموفق بود.', 'error');
    } finally {
      setAcceptingRule(false);
    }
  }, [authToken, loadCommitment, addToast]);

  /** حافظه‌ی معاملاتی؛ با هر معامله‌ی تازه دوباره حساب می‌شود. */
  useEffect(() => {
    if (!isLoggedIn || !authToken) return;
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch(`${BACKEND_URL}/api/user/patterns`, { headers: { Authorization: `Bearer ${authToken}` } });
        if (!res.ok) return;
        const data = await res.json();
        if (!cancelled) setPatterns(data);
      } catch { /* اختیاری است */ }
    })();
    return () => { cancelled = true; };
  }, [isLoggedIn, authToken, totalTrades]);

  return { dailyPlan, setDailyPlan, loadDailyPlan, dnaProfile, commitment, patterns, acceptingRule, acceptRule };
}
