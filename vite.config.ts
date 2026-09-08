import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import {defineConfig} from 'vite';

export default defineConfig(() => {
  return {
    plugins: [react(), tailwindcss()],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    build: {
      // 'hidden': فایلِ .map ساخته می‌شود (برای آپلود دستی به Sentry،
      // docs/OBSERVABILITY.md) ولی هیچ sourceMappingURL در باندلِ عمومی نیست —
      // منبعِ اصلیِ کد برای کاربرِ نهایی قابل‌مشاهده نمی‌ماند.
      sourcemap: 'hidden' as const,
    },
    server: {
      // اضافه کردن دامنه برای رفع خطای Blocked request
      host: '0.0.0.0',
      allowedHosts: ['goldemy.org', 'terminal.local'],
      
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});

