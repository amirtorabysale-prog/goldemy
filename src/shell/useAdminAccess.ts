/**
 * Goldemy — دسترسی به پنل مدیریت
 *
 * ⚠️ این یک تصمیم امنیتی نیست و نباید به‌عنوان یکی خوانده شود. تنها کارش این
 * است که گزینه‌ی پنل را نشان بدهد یا ندهد. مجوز واقعی سمت سرور و روی تک‌تکِ
 * درخواست‌های /api/admin بررسی می‌شود؛ اگر کسی مقدار را در مرورگرش دستکاری
 * کند فقط یک صفحه‌ی خالی می‌بیند که همه‌ی درخواست‌هایش ۴۰۴ می‌گیرد.
 *
 * null یعنی «هنوز نمی‌دانیم» — با false یکی نیست. صفحه‌ی پنل تا وقتی جواب
 * نیامده باید حالت انتظار نشان بدهد، نه اینکه کاربر را بیرون بیندازد.
 */

import { useEffect, useState } from 'react';

import { BACKEND_URL } from '../lib/constants';
import type { RouteId } from '../router';

export function useAdminAccess({ isLoggedIn, authToken, route, navigate }: {
  isLoggedIn: boolean;
  authToken: string;
  route: RouteId;
  navigate: (route: RouteId) => void;
}) {
  const [isAdmin, setIsAdmin] = useState<boolean | null>(null);

  useEffect(() => {
    if (!isLoggedIn || !authToken) { setIsAdmin(false); return; }
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch(`${BACKEND_URL}/api/admin/me`, { headers: { Authorization: `Bearer ${authToken}` } });
        if (!cancelled) setIsAdmin(res.ok);
      } catch { if (!cancelled) setIsAdmin(false); }
    })();
    return () => { cancelled = true; };
  }, [isLoggedIn, authToken]);

  // کاربر عادی روی /admin نمی‌ماند؛ صفحه‌ای که همه‌ی درخواست‌هایش ۴۰۴ می‌گیرد
  // فقط گیج‌کننده است.
  useEffect(() => {
    if (route === 'admin' && isAdmin === false) navigate('dashboard');
  }, [route, isAdmin, navigate]);

  return isAdmin;
}
