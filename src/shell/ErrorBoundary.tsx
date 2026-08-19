/**
 * Goldemy — آخرین تور ایمنی رابط کاربری.
 *
 * ⚠️ کاربر هیچ‌وقت نباید stack trace، خطای Prisma، یا مسیرِ سرور را ببیند —
 * فقط همین یک پیام. جزئیاتِ واقعی (کامپوننت، پشته، مسیر) فقط به Sentry می‌رود
 * (src/lib/sentry.ts)، نه به صفحه.
 *
 * دو دکمه، دو سطح تلاش:
 *   «تلاش دوباره»            — فقط state خطا را پاک می‌کند و دوباره رندر می‌کند؛
 *                              بیشترِ خطاهای رندرِ لحظه‌ای همین‌جا حل می‌شوند.
 *   «پاکسازی و شروع مجدد»    — localStorage را پاک و صفحه را رفرش می‌کند؛
 *                              برای وضعیتِ ذخیره‌شده‌ی خراب (توکن نامعتبر، داده‌ی
 *                              قدیمی) که «تلاش دوباره» به‌تنهایی حلش نمی‌کند.
 */

import React from 'react';
import { X, RotateCcw } from 'lucide-react';
import { captureClientError, getLastSentryEventId } from '../lib/sentry';

interface State {
  hasError: boolean;
  eventId: string | null;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, eventId: null };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    const eventId = captureClientError(error, {
      route: window.location.pathname,
      extra: { componentStack: info.componentStack },
    });
    this.setState({ eventId });
  }

  handleRetry = () => this.setState({ hasError: false, eventId: null });

  render() {
    if (this.state.hasError) {
      const eventId = this.state.eventId ?? getLastSentryEventId();
      return (
        <div className="min-h-screen bg-[#0d0f14] flex flex-col items-center justify-center p-6 text-center" dir="rtl">
          <div className="bg-[#1e222d] border border-red-500/30 p-6 rounded-2xl max-w-md shadow-2xl">
            <X className="h-12 w-12 text-red-400 mx-auto mb-4" />
            <h2 className="text-white font-bold mb-2 text-lg">مشکلی پیش اومد</h2>
            <p className="text-gray-400 text-xs">یه مشکلی پیش اومد. گزارشش برای تیم فنی ارسال شد.</p>
            {eventId && (
              <p dir="ltr" className="text-gray-600 text-[10px] font-mono mt-2">کد پیگیری: {eventId}</p>
            )}
            <button
              onClick={this.handleRetry}
              className="w-full flex items-center justify-center gap-2 bg-amber-500 hover:bg-amber-400 text-slate-900 font-bold py-3 rounded-xl mt-4 cursor-pointer"
            >
              <RotateCcw className="h-4 w-4" /> تلاش دوباره
            </button>
            <button
              onClick={() => { localStorage.clear(); window.location.reload(); }}
              className="w-full bg-[#131722] border border-[#2a2e39] text-gray-300 font-bold py-3 rounded-xl mt-2 cursor-pointer"
            >
              پاکسازی و شروع مجدد
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
