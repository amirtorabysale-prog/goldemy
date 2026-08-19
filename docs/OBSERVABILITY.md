# سلامت سیستم (Bug & Reliability Center)

مانیتورینگِ خطا و یک داشبوردِ عملیاتیِ داخلی برای گلدمی. **این جایگزینِ Sentry نیست** — Sentry منبعِ اصلیِ حقیقت برای خطاهاست؛ سیستمِ داخلی فقط لایه‌ی عملیاتیِ گلدمی روی آن است (کدام خطاها برای *ما* مهم‌اند، چند کاربر درگیرند، چه کسی دارد رویش کار می‌کند).

## معماری

### شدت (Severity)

چهار سطح در `server/services/severity.js`: `CRITICAL` (دیتابیس/احراز هویت/موتور معاملاتی از کار افتاده)، `HIGH` (ثبت سفارش، تکمیل درس، Trade DNA)، `MEDIUM` (پیش‌فرض)، `LOW` (فقط دستی، از پنل ادمین). طبقه‌بندیِ خودکار (`classifyServerError`) یک ابزارِ ابتداییِ مبتنی بر الگوی مسیر و کدِ خطای Prisma است، نه APM واقعی — برای MVP کافی است.

### شناسه‌ی همبستگی (Correlation ID)

هر درخواست یک `X-Correlation-Id` می‌گیرد (`server/middleware/correlationId.js`) — یا از کلاینت می‌آید یا همان‌جا ساخته می‌شود. همین شناسه:

- در هدرِ پاسخ برمی‌گردد،
- در بدنه‌ی هر پاسخِ خطا (`{success:false, error, correlationId}`) هست،
- به Sentry به‌عنوان تگ می‌رود،
- اگر کاربر گزارشِ مشکل بفرستد (`src/shell/SupportWidget.tsx`)، همان شناسه‌ی همان نشست با آن هماهنگ است.

نتیجه: زنجیره‌ی **گزارش کاربر ← درخواست سرور ← خطای Sentry ← لاگ سرور** با یک عدد قابل ردیابی است.

### گزارش‌گرِ یکپارچه

`server/services/incidentReporter.js` نقطه‌ی مشترکِ همه‌ی مسیرهای گزارشِ خطا است: `server/middleware/errorHandler.js` (خطاهای HTTP، فقط ۵xx)، `server/index.js` (حلقه‌ی تیکِ بازار، پیام‌های WebSocket، `uncaughtException`/`unhandledRejection`). هر بار که صدا زده می‌شود:

1. به Sentry می‌فرستد (`server/services/sentry.js`، `captureServerError`) — اگر `SENTRY_DSN` تنظیم نشده باشد، هیچ کاری نمی‌کند.
2. فقط برای `CRITICAL`/`HIGH`، یک رکوردِ `Incident` می‌سازد/به‌روز می‌کند (`server/services/incidents.js`).
3. فقط برای *اولین‌بارِ* یک `CRITICAL`، هشدار تلگرام می‌فرستد (`server/services/telegramAlert.js`).

همیشه fire-and-forget است؛ گزارش‌دهی هرگز پاسخِ کاربر را کند نمی‌کند یا نمی‌شکند.

### رکوردهای داخلیِ حادثه

جدولِ `Incident` با `fingerprint` (هش از source+route+title) دیدوپلیکیت می‌شود — تکرارِ همان خطا فقط `occurrences`/`lastSeenAt` را بالا می‌برد، ردیفِ تازه نمی‌سازد. `affectedUserIds` فهرستِ کاربرانِ متمایزِ دیده‌شده است (حداکثر ۲۰۰ تا)؛ عددِ «کاربرانِ درگیر» طولِ همین آرایه است. حادثه‌ای که `FIXED`/`IGNORED` بوده و دوباره رخ دهد، خودکار به `NEW` برمی‌گردد.

### سلامتِ عمیق (فقط ادمین)

`GET /api/admin/reliability/health` (`server/services/reliability.js`) سنجه‌های *واقعی* می‌سنجد: پینگِ زنده‌ی دیتابیس (`SELECT 1`)، تازگیِ آخرین تیکِ اوراکل، وجودِ کلید Gemini. جایی که پینگِ واقعی هزینه/تأخیر دارد (مثلاً خودِ Gemini در هر بارگذاریِ صفحه)، فقط «پیکربندی‌شده یا نه» نشان داده می‌شود — هیچ‌جا وضعیتِ ساختگی نیست. `/api/health` عمومی همان‌طور که بود می‌ماند (حداقلی، بدون جزئیات).

## Sentry

### راه‌اندازیِ دستی (باید خودت انجام بدهی)

1. یک حساب/پروژه در [sentry.io](https://sentry.io) بساز — یکی برای بک‌اند (Node/Express)، یکی برای فرانت‌اند (React) *یا* یک پروژه‌ی مشترک با دو DSN.
2. `SENTRY_DSN` (بک‌اند) و `VITE_SENTRY_DSN` (فرانت‌اند) را در متغیرهای محیطیِ Railway بگذار.
3. اختیاری: `SENTRY_ENVIRONMENT`, `SENTRY_TRACES_SAMPLE_RATE`, `VITE_SENTRY_TRACES_SAMPLE_RATE`, `VITE_SENTRY_REPLAY_SAMPLE_RATE`, `VITE_SENTRY_REPLAY_ON_ERROR_SAMPLE_RATE` (پیش‌فرض‌ها در `.env.example`).
4. اختیاری: `VITE_SENTRY_ISSUES_URL` را به لینکِ فهرستِ Issues پروژه‌ات بگذار تا دکمه‌ی «باز کردن در Sentry» در تبِ سلامت سیستم فعال شود.
5. **Source Maps**: بیلد همین حالا sourcemap تولید می‌کند (`vite.config.ts` → `build.sourcemap:'hidden'`, و esbuild سرور با `--sourcemap`). آپلودِ خودکار به Sentry در این فاز پیاده نشده — نیاز به `SENTRY_AUTH_TOKEN` و اسلاگِ org/project دارد که در اختیارِ من نبود. برای اضافه‌کردنش بعداً: `@sentry/vite-plugin` را نصب کن و در `vite.config.ts` با آن سه مقدار پیکربندی کن.
6. بعد از دیپلوی، یک خطای آزمایشی بینداز (مثلاً یک درخواستِ نامعتبر به یک مسیر ۵xx) و مطمئن شو در Sentry ظاهر می‌شود.

### چرا بعضی چیزها دستی مانده

بدون یک پروژه‌ی Sentیِ واقعی نمی‌شد auto-instrumentation (ردیابیِ خودکارِ Express/fetch) را در این محیط تست کرد. به‌جایش، فراخوانی‌های *صریح* (`captureServerError`/`captureClientError`) در نقاطِ باارزش گذاشته شده‌اند: `errorHandler`، `ErrorBoundary`، حلقه‌ی تیکِ بازار، پیام‌های WebSocket، `uncaughtException`/`unhandledRejection`. این‌ها همیشه کار می‌کنند، فارغ از این‌که auto-instrumentation درست وصل شده باشد یا نه.

### حریمِ خصوصی

- `sendDefaultPii: false` هم در بک‌اند هم فرانت‌اند — کوکی/هدر/آی‌پیِ خام خودکار فرستاده نمی‌شود.
- Session Replay با `maskAllText: true` و `blockAllMedia: true` — همه‌ی متن‌ها ماسک، همه‌ی رسانه‌ها مسدود. گلدمی رمزِ عبور ندارد (ورود با کد یک‌بارمصرف)، ولی همین پیش‌فرض کد و شماره‌تلفن را هم می‌پوشاند.
- بافتارِ کاربر که به Sentry می‌رود فقط شناسه‌ی داخلی، نقش، مسیر و شدت است — هرگز توکن، رمز، یا شماره‌کارت.
- نمونه‌برداریِ ردیابی/Replay پیش‌فرض کم است (`SENTRY_TRACES_SAMPLE_RATE=0.1`، `VITE_SENTRY_REPLAY_SAMPLE_RATE=0`) — بدون شلوغ کردنِ فضایِ رایگان یا کند کردنِ سایت.

## هشدار تلگرام (اختیاری)

`TELEGRAM_BOT_TOKEN` + `TELEGRAM_ALERT_CHAT_ID` — کاملاً جدا از `SUPPORT_TELEGRAM_USERNAME` (که فقط یک آیدیِ نمایشی برای کاربر است، نه یک بات). فقط برای **اولین‌بارِ** یک حادثه‌ی `CRITICAL` پیام می‌فرستد — نه هر تکرار، تا کانال با نویز پر نشود. راه‌اندازی در `.env.example` توضیح داده شده. توکن هرگز به فرانت‌اند نمی‌رود.

## دیباگ‌کردنِ یک گزارشِ کاربر

1. در تبِ «پشتیبانی»ِ پنل ادمین، گزارش را باز کن — اگر `correlationId` دارد (گزارش‌های بعد از این سیستم) زیرِ متنِ گزارش دیده می‌شود.
2. همان `correlationId` را در Sentry جست‌وجو کن (تگِ `correlationId`) — همان خطای دقیق، با stack trace کامل.
3. همان شناسه در لاگِ سرور هم هست (`[ERROR] METHOD path (correlationId): پیام`) — اگر به لاگِ Railway دسترسی داری.
4. اگر خطا `CRITICAL`/`HIGH` بوده، در تبِ «سلامت سیستم» هم یک رکوردِ Incident با همان مسیر پیدا می‌شود؛ `sentryEventId`ِ همان رکورد مستقیم به Sentry وصل می‌کند.

## ردیابیِ نسخه (Release)

نسخه از `package.json` خوانده می‌شود (`server/services/release.js` برای بک‌اند، `src/lib/release.ts` برای فرانت‌اند) — یک منبعِ حقیقت، هر دو طرف همیشه هماهنگ. هر خطا و هر Incident با همین نسخه برچسب می‌خورد؛ بعد از یک دیپلویِ تازه، فیلترکردنِ Sentی/Incident بر اساسِ نسخه نشان می‌دهد کدام خطاها از قبل بودند و کدام‌ها تازه‌اند. اگر بعداً خواستید دقیق‌تر شود (کامیتِ گیت هم اضافه شود)، فقط همین دو فایل باید عوض شوند.

## چک‌لیستِ متغیرهای محیطیِ Railway

همه در `.env.example` با توضیح — خلاصه:

| متغیر | لازم؟ | برای |
|---|---|---|
| `SENTRY_DSN` | اختیاری | مانیتورینگِ بک‌اند |
| `SENTRY_ENVIRONMENT`, `SENTRY_TRACES_SAMPLE_RATE` | اختیاری | تنظیمِ Sentریِ بک‌اند |
| `VITE_SENTRY_DSN` | اختیاری | مانیتورینگِ فرانت‌اند (در build جاسازی می‌شود) |
| `VITE_SENTRY_TRACES_SAMPLE_RATE`, `VITE_SENTRY_REPLAY_SAMPLE_RATE`, `VITE_SENTRY_REPLAY_ON_ERROR_SAMPLE_RATE` | اختیاری | نمونه‌برداریِ فرانت‌اند |
| `VITE_SENTRY_ISSUES_URL` | اختیاری | دکمه‌ی «باز کردن در Sentry» |
| `TELEGRAM_BOT_TOKEN`, `TELEGRAM_ALERT_CHAT_ID` | اختیاری | هشدارِ بحرانیِ تلگرام |

## تست

- `tests/severity.test.js` — طبقه‌بندیِ شدت.
- `tests/correlationId.test.js` — میان‌افزارِ شناسه‌ی همبستگی.
- `tests/errorHandler.test.js` — شکلِ استانداردِ پاسخِ خطا، پنهان‌ماندنِ جزئیاتِ داخلی در production.
- `tests/incidents.test.js` — دیدوپلیکیت، بازگشاییِ حادثه‌ی حل‌شده، شمارشِ کاربرانِ درگیر (با دیتابیسِ واقعی).
- `tests/reliability.test.js` — سنجه‌های واقعیِ سلامتِ عمیق (با دیتابیسِ واقعی).
