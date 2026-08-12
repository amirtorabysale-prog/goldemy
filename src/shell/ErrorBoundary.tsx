/**
 * آخرین تور ایمنی رابط کاربری.
 *
 * دکمه عمداً localStorage را پاک می‌کند: بیشترِ خطاهای غیرقابل‌بازیابیِ این
 * برنامه از یک وضعیت ذخیره‌شده‌ی خراب می‌آیند (توکن نامعتبر، داده‌ی قدیمی)، و
 * رفرش ساده همان وضعیت را دوباره می‌خواند.
 */

import React from 'react';
import { X } from 'lucide-react';

export class ErrorBoundary extends React.Component<{children: React.ReactNode}, {hasError: boolean, error: Error | null}> {
  constructor(props: {children: React.ReactNode}) { super(props); this.state = { hasError: false, error: null }; }
  static getDerivedStateFromError(error: Error) { return { hasError: true, error }; }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#0d0f14] flex flex-col items-center justify-center p-6 text-center" dir="rtl">
          <div className="bg-[#1e222d] border border-red-500/30 p-6 rounded-2xl max-w-md shadow-2xl">
            <X className="h-12 w-12 text-red-400 mx-auto mb-4" />
            <h2 className="text-white font-bold mb-2 text-lg">خطای سیستم</h2>
            <p className="text-gray-400 text-xs mb-4">برنامه دچار اختلال شد.</p>
            <button onClick={() => { localStorage.clear(); window.location.reload(); }} className="w-full bg-red-500 hover:bg-red-600 text-white font-bold py-3 rounded-xl mt-4 cursor-pointer">پاکسازی و شروع مجدد</button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

