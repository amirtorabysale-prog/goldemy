# سند جامع پروژه‌ی گلدمی (Goldemy) — مرجع اصلی و مستقل

> **آخرین به‌روزرسانی:** ۲۰ آبان ۱۴۰۵ — ۱۱ نوامبر ۲۰۲۶
> **بر پایه‌ی کامیت:** `94d84c3` روی `main` (آخرین کامیتِ کد: ۲۳ سپتامبر ۲۰۲۶)
> **مخزن:** `https://github.com/amirtorabysale-prog/goldemy`
>
> این سند از روی کدِ واقعی، تاریخچه‌ی git، اجرای تست‌ها، بررسیِ سایت زنده و
> یادداشت‌های نشست‌های قبلی ساخته شده. هر جا چیزی صحت‌سنجی نشده، صریحاً با
> **«نامشخص»** یا **«بررسی نشد»** علامت خورده است.

### نشانه‌های وضعیت در این سند

| نشانه | معنی |
|---|---|
| ✅ | پیاده‌سازی شده، تست دارد، روی `main` است (و پیش از قطعیِ فعلی دیپلوی می‌شد) |
| 🟡 | پیاده‌سازی شده ولی ناقص، یا وابسته به تنظیمی که کامل نیست |
| ⛔ | عمداً غیرفعال یا معوق |
| 💡 | فقط ایده/طرح — هیچ کدی ندارد |

---

## فهرست مطالب

0. [خلاصه‌ی یک‌صفحه‌ای و هشدار فوری](#0-خلاصهی-یکصفحهای-و-هشدار-فوری)
1. [معرفی و اهداف پروژه](#1-معرفی-و-اهداف-پروژه)
2. [وضعیت فعلی پروژه](#2-وضعیت-فعلی-پروژه)
3. [معماری و ساختار فنی](#3-معماری-و-ساختار-فنی)
4. [ساختار کدها](#4-ساختار-کدها)
5. [تغییرات و سوابق توسعه](#5-تغییرات-و-سوابق-توسعه)
6. [ابزارها و سرویس‌های مورد استفاده](#6-ابزارها-و-سرویسهای-مورد-استفاده)
7. [نحوه‌ی اجرا و توسعه](#7-نحوهی-اجرا-و-توسعه)
8. [استقرار و انتشار](#8-استقرار-و-انتشار)
9. [مشکلات و چالش‌ها](#9-مشکلات-و-چالشها)
10. [تصمیمات و محدودیت‌ها](#10-تصمیمات-و-محدودیتها)
11. [امنیت و اطلاعات حساس](#11-امنیت-و-اطلاعات-حساس)
12. [برنامه‌ی ادامه‌ی توسعه](#12-برنامهی-ادامهی-توسعه)
13. [نکات مهم برای جانشین](#13-نکات-مهم-برای-جانشین)
14. [راهنمای تحویل پروژه به توسعه‌دهنده یا هوش مصنوعی جدید](#14-راهنمای-تحویل-پروژه-به-توسعهدهنده-یا-هوش-مصنوعی-جدید)
- [پیوست الف — شاخه‌ها](#پیوست-الف--شاخهها)
- [پیوست ب — فایل‌هایی که عمداً در گیت‌هاب نیستند](#پیوست-ب--فایلهایی-که-عمداً-در-گیتهاب-نیستند)
- [پیوست ج — اسنادِ دیگرِ مخزن و میزانِ اعتبارشان](#پیوست-ج--اسنادِ-دیگرِ-مخزن-و-میزانِ-اعتبارشان)

---

## 0. خلاصه‌ی یک‌صفحه‌ای و هشدار فوری

**گلدمی** یک آکادمی و شبیه‌سازِ معامله‌ی **طلای آبشده‌ی بازار تهران (مظنه)** است.
کاربر با سرمایه‌ی تمرینی روی قیمتِ واقعی معامله می‌کند، مربیِ مجازی به نام
**هوگو** (یک جغد) رفتارش را تحلیل می‌کند، و مسیر آموزشی (آکادمی، میدان تصمیم،
آزمون‌ها) او را جلو می‌برد. یک‌نفره توسعه داده شده (مالک + چند دستیار هوش مصنوعی).

- **استک:** React 19 + TypeScript + Vite 6 + Tailwind v4 (فرانت) · Node 20 + Express 4 + Prisma 6 + PostgreSQL (بک) · WebSocket (`ws`) برای قیمت زنده · Google Gemini برای مربی هوش مصنوعی.
- **میزبانی:** Railway (اپ + Postgres) پشتِ Cloudflare، دامنه‌ی `goldemy.org`.
- **کیفیت فعلی کد:** `npm test` → **۱۱۵۲ تست، ۱۱۲۳ موفق، ۲۹ ردشده (نیازمندِ دیتابیسِ محلی)، ۰ شکست**؛ `npx tsc --noEmit` بدون خطا (هر دو در ۱۱ نوامبر ۲۰۲۶ اجرا شدند).

> ### ⚠️ هشدار فوری — سایت زنده در دسترس نیست (۱۱ نوامبر ۲۰۲۶)
>
> `https://goldemy.org/` و `https://goldemy.org/api/health` هر دو **HTTP 404** با
> بدنه‌ی `{"status":"error","code":404,"message":"Application not found"}` و هدرِ
> `x-railway-fallback: true` برمی‌گردانند. یعنی Cloudflare درست به Railway
> می‌رسد، ولی Railway **هیچ سرویسی متصل به این دامنه پیدا نمی‌کند**.
>
> علت‌های محتمل (هیچ‌کدام تأیید نشده — دسترسی به داشبورد Railway نبود):
> ۱. پلن/اعتبارِ Railway تمام شده و پروژه متوقف یا حذف شده؛
> ۲. سرویس یا دامنه‌ی سفارشی از پروژه جدا شده؛
> ۳. پروژه دستی پاک شده.
>
> **وضعیتِ دیتابیسِ تولید نامشخص است** (تلاش برای یک کوئریِ فقط‌خواندنی از این
> ماشین مجاز نشد). پیش از هر کار دیگری، صاحب پروژه باید وارد داشبورد Railway
> شود و ببیند (الف) سرویسِ اپ هست یا نه، (ب) سرویسِ Postgres و داده‌هایش هست
> یا نه، (ج) دامنه‌ی `goldemy.org` به کدام سرویس وصل است. → جزئیات در [بخش ۸](#8-استقرار-و-انتشار) و [بخش ۱۲](#12-برنامهی-ادامهی-توسعه).
>
> یادآوری: مالک قبلاً عمداً می‌خواست سایت «فعلاً بسته بماند تا کامل شود»
> (ورودِ عمومی هنوز کدِ ورود را از راهِ قابل‌اعتماد نمی‌فرستد). پس ممکن است
> این قطعی خودِ تصمیمِ مالک باشد — باید از او پرسید.

---

## 1. معرفی و اهداف پروژه

### ۱.۱ فلسفه

بازار طلای آبشده‌ی تهران با «مظنه» (قیمتِ هر مثقالِ ۱۷ عیار، حدود ۴٫۳۳ گرم)
معامله می‌شود و بیشتر تازه‌واردها پولشان را با معامله‌ی هیجانی، بدونِ حد ضرر و
بدونِ برنامه از دست می‌دهند. گلدمی می‌خواهد:

1. **محیطِ بی‌خطرِ تمرین** بدهد: قیمتِ واقعی، پولِ تمرینی.
2. **رفتار** را آموزش بدهد، نه فقط تحلیل تکنیکال: پیمانِ روزانه، حد ضرر، تعهد، ثبتِ احساس.
3. **مربی‌ای شخصی** داشته باشد که هر معامله را نگاه می‌کند و بازخورد می‌دهد (هوگو).
4. یک **مسیر آموزشی** مرحله‌به‌مرحله با آزمون و تمرینِ واقعی روی چارت بدهد.

### ۱.۲ هدف تجاری

- محصولِ اصلیِ آینده: **دوره‌ی ویدئوییِ «استاد مهدی»** (دوستِ مالک) با چهار فصل:
  ۱) الگوهای کندلی، ۲) حمایت/مقاومت، پولبک، روند، ۳) تله‌ی گاوی/خرسی و کانال، ۴) الگوهای کلاسیک.
  ⚠️ ممکن است ترتیبِ فصل ۱ و ۲ عوض شود — ترتیب باید بدونِ بازسازیِ محتوا قابل تغییر بماند.
- مدلِ درآمد: سه پلن **رایگان / نقره‌ای / طلایی** (`server/services/plans.js`). **درگاه پرداخت وجود ندارد**؛
  خرید یعنی کاربر درخواست می‌فرستد و ادمین پس از تأییدِ پرداختِ بیرونی، پلن را دستی فعال می‌کند.
- جذب کاربر: صفحه‌های سئو (سرور-رندر)، دو تجربه‌ی عمومیِ بدونِ ورود، و کانالِ تلگرام `@goldemy_org` با اتوماسیونِ محتوا.

### ۱.۳ امکانات اصلی (دیدِ کاربر)

| بخش | مسیر | چه می‌کند |
|---|---|---|
| داشبورد | `/` | آمار حساب، نمودار سود و زیان، مأموریت‌ها، پیامِ هوگو |
| ترمینال | `/terminal` | چارتِ زنده‌ی مظنه (lightweight-charts) با ابزارهای رسم، پنل سفارش (خرید/فروش، حد سود/ضرر، اهرم)، دفتر سفارش، پوزیشن‌ها |
| مربی | `/mentor` | گفت‌وگو با هوگو (Gemini)، پیمانِ روز، گزارشِ هفتگی، الگوهای رفتاری، دقت |
| Trade DNA | `/dna` | پروفایلِ معاملاتیِ کاربر (رادار، سبک، نقاط ضعف) |
| آکادمی | `/academy` | مسیر یادگیری: دوره ← درس ← آزمون ← تمرین، با پیش‌نیاز و پیشرفت |
| میدان تصمیم | `/arena` | سناریوهای تاریخیِ واقعی: کاربر پیش از دیدنِ ادامه‌ی چارت برنامه می‌نویسد و تصمیم می‌گیرد؛ نمره‌دهی + «دوقلوی معاملاتی» |
| اشتراک | `/pricing` | مقایسه‌ی پلن‌ها و درخواست خرید |
| حساب | `/account` | پروفایل، آواتار، تنظیمات |
| پنل مدیریت | `/admin` | ۱۳ بخش با دسترسیِ سطح‌بندی‌شده (پایین‌تر) |
| عمومی (بی‌ورود) | `/gold-trading-decision-arena` · `/trade-dna-test` | دو تجربه‌ی تعاملیِ بازاریابی |
| سئو (سرور-رندر) | `/gold-price` · `/learn` · `/learn/:slug` · `/course/...` · `/sitemap.xml` | HTMLِ بدونِ JS برای خزنده |

### ۱.۴ چشم‌انداز نهایی

- دوره‌ی استاد مهدی به‌عنوان محصولِ پولی، با ادمینِ سطح‌بندی‌شده برای خودِ مهدی (ساخت درس، چسباندنِ سؤال، ساخت تمرین با یک دکمه).
- **نمره‌دهیِ دقیق و مستدل** برای هر عمل کاربر — پایه‌ی بقیه‌ی قابلیت‌ها (مالک گفته بعداً با هم کاملش می‌کنند).
- ورودِ عمومی با کدِ تلگرام/پیامکِ واقعی، درگاه پرداخت، و اتوماسیونِ کاملِ تولید محتوا (تلگرام ✅، اینستاگرام دستی، ویدئو 💡).

---

## 2. وضعیت فعلی پروژه

### ۲.۱ جمع‌بندی

| حوزه | وضعیت |
|---|---|
| کد روی `main` | پایدار؛ همه‌ی تست‌ها سبز؛ آخرین تغییر ۲۳ سپتامبر ۲۰۲۶ |
| سایت زنده | ⚠️ **پایین** (Railway: Application not found) |
| ورودِ کاربرِ عمومی | ⛔ عملاً بسته — کد ورود فقط در لاگِ سرور چاپ می‌شود (بخش ۹) |
| پرداخت | ⛔ وجود ندارد (فعال‌سازیِ دستی) |
| پنل مدیریت | ✅ کارکردی، ولی از نظر ظاهری بازطراحی نشده (عمداً) |

### ۲.۲ جدولِ قابلیت‌ها

| قابلیت | پیاده‌سازی | تست خودکار | دیپلوی‌شده (پیش از قطعی) | توضیح |
|---|---|---|---|---|
| ورود با شماره + OTP | ✅ | ✅ | ✅ | تحویلِ کد ناقص است؛ بخش ۹ |
| کدِ ورود از Telegram Gateway | 🟡 | ✅ | 🟡 | فقط برای شماره‌ی صاحبِ حساب Gateway کار کرد (`BALANCE_NOT_ENOUGH`) |
| ارسال پیامک | ⛔ | — | — | **هیچ کدی ندارد**؛ `SMS_API_KEY` فقط یک پرچم است |
| قیمت زنده‌ی مظنه (اوراکل) | ✅ | ✅ | ✅ | `priceService.js` + `upstreamPrices.js` |
| موتور بازار (تیک، کندل، دفتر سفارش) | ✅ | ✅ | ✅ | `marketEngine.js` — کندل‌ها و دفتر سفارش **شبیه‌سازی‌شده** روی قیمتِ واقعی |
| معامله‌ی تمرینی، اهرم، TP/SL | ✅ | ✅ | ✅ | از راه WebSocket |
| ابزارهای رسم چارت (ذخیره در سرور) | ✅ | ✅ | ✅ | ناحیه‌ی حساس |
| مربی هوش مصنوعی (Gemini) | ✅ | 🟡 | ✅ | بدونِ `GEMINI_API_KEY` غیرفعال می‌شود |
| پیمانِ روزانه، تعهد، گزارش هفتگی، الگوها | ✅ | ✅ | ✅ | |
| Trade DNA | ✅ | ✅ | ✅ | |
| آکادمی، آزمون تطبیقی، بانک سؤال | ✅ | ✅ (+E2E در CI) | ✅ | |
| ویرایشگر محتوای درس | ✅ | ✅ | ✅ | PR #115 |
| دوره‌ی آزمایشیِ استاد مهدی (۴ فصل روی PAXG واقعی) | 🟡 | ✅ | نامشخص | `seedMehdiCourse.js`، با دکمه‌ی ادمین ساخته می‌شود، پیش‌فرض `published: false` |
| میدان تصمیم (سناریو، نسخه‌بندی، استودیو) | ✅ | ✅ | ✅ | |
| دوقلوی معاملاتی (Trading Twin) | ✅ | ✅ | ✅ | `tradingTwin.js` |
| تور راهنمای هوگو (یک تور به‌ازای هر بخش) | ✅ | ✅ | ✅ | ناحیه‌ی حساس |
| هوگوی زنده (SVG مفصل‌دار) | ✅ | ✅ | ✅ | `HugoLive.tsx` |
| پنل مدیریتِ سطح‌بندی‌شده (scopes) | ✅ | ✅ | ✅ | PR #108 |
| مدیریت محتوا و ظاهر (CMS) | ✅ | ✅ | ✅ | `docs/CONTENT_MANAGEMENT.md` |
| مرکز سلامت سیستم (Sentry، حوادث، هشدار تلگرام) | ✅ | ✅ | 🟡 | Sentry فقط اگر DSN تنظیم شده باشد — نامشخص |
| بات ادمین تلگرام `@goldemy_admin_bot` | ✅ | ✅ | ✅ | اعلان‌ها + دستورها + کل گردش مارکتینگ |
| مارکتینگ تلگرام (برنامه‌ی هفتگی، تولید با AI، کارت تصویری، اخبار واقعی) | ✅ | ✅ | ✅ | انتشار مستقیم، بدون n8n |
| نسخه‌ی اینستاگرام | 🟡 | ✅ | ✅ | فقط کارت + کپشن برای پستِ **دستی** |
| ویدئوی اینستاگرام | 💡 | — | — | معوق؛ بخش ۱۲ |
| صفحه‌های سئو + sitemap | ✅ | ✅ | ✅ | |
| تجربه‌های عمومی (arena/DNA) | ✅ | ✅ | ✅ | PR #100–#101 |
| پرداخت آنلاین | 💡 | — | — | |
| نسخه‌ی انگلیسی / hreflang | 💡 | — | — | |
| حالت روشن (light mode) | 💡 | — | — | سایت فقط تیره است |

### ۲.۳ معیارهای کیفی (اندازه‌گیری‌شده)

| معیار | مقدار | منبع |
|---|---|---|
| تست‌ها | ۱۱۵۲ (۱۱۲۳ ✔ · ۲۹ skip · ۰ ✘) | `npm test`، ۱۱ نوامبر ۲۰۲۶ |
| بررسی تایپ | بدون خطا | `npx tsc --noEmit` |
| باندل اولیه JS (gzip) | ~۱۸۳ kB (هدف: زیر ۱۸۰) | CLAUDE.md، ۱۳ سپتامبر |
| رنگ خام در سایت اصلی | ۰ (فقط پنل ادمین مانده) | CLAUDE.md فاز ۴ |
| بزرگ‌ترین کامپوننت‌ها | `AdminPanel.tsx` ۳۲۶۹ خط · `App.tsx` ۱۵۱۷ · `Arena.tsx` ۱۰۶۹ | `wc -l` |
| کامیت‌ها روی main | ۴۸۶ (ژوئیه ۱۰۶ · اوت ۳۳۲ · سپتامبر ۴۸) | `git log` |

> ⚠️ عددهای `CLAUDE.md` درباره‌ی تعداد تست (۸۷۴/۹۰۱) و خطوط `App.tsx` (۱۶۳۵) **کهنه‌اند**؛ عددهای بالا تازه‌اند.

---

## 3. معماری و ساختار فنی

### ۳.۱ نمای کلی

```
                         ┌──────────────── Cloudflare (DNS + پروکسی + Web Analytics) ───────────────┐
 مرورگر کاربر ─HTTPS──►  │  goldemy.org                                                              │
                         └──────────────────────────────────┬────────────────────────────────────────┘
                                                            ▼
┌──────────────────────────────── Railway: سرویس اپ (Nixpacks, Node 20) ───────────────────────────────┐
│  npm start = prisma db push --skip-generate && node dist/server.cjs                                  │
│                                                                                                      │
│  Express (server/index.js)                                                                           │
│   ├─ helmet(CSP) · cors(ALLOWED_ORIGINS) · rate-limit · correlationId · cookie-parser                │
│   ├─ /api/*  ── routes/*.js ── services/*.js ── Prisma ──────────────┐                               │
│   ├─ /ws     ── WebSocketServer: TICK · CANDLE_UPDATE · USER_UPDATE · POSITIONS_PNL · NOTIFICATION   │
│   ├─ /sitemap.xml · /gold-price · /learn · /course  (HTML سرور-رندر، بدون JS)                        │
│   ├─ express.static(dist)  → SPA ری‌اکت                                                              │
│   └─ تایمرها: قیمت طلا، دلار (هر ۸ ساعت)، تیک بازار، زمان‌بند/برنامه‌ریز مارکتینگ، هرس، heartbeat   │
└───────────┬───────────────────────────┬───────────────────────────┬──────────────────────────────────┘
            ▼                           ▼                           ▼
   Railway PostgreSQL         منابع قیمت بیرونی            سرویس‌های بیرونی
   (DATABASE_URL)             TradingView scanner (اونس)   Google Gemini (مربی، محتوا)
                              Nobitex → Wallex → TGJU →    Telegram Bot API (ادمین/کانال)
                              Navasan (دلار/تومان)         Telegram Gateway (کد ورود)
                              Yahoo/Coinbase/Binance/OKX/  Sentry (اختیاری)
                              KuCoin/Gate (تاریخچه)        ۱۰ فید RSS خبری
```

### ۳.۲ زبان‌ها و کتابخانه‌ها

| لایه | فناوری | نسخه (package.json) |
|---|---|---|
| زبان | TypeScript (فرانت)، JavaScript ESM (سرور) | TS ^5.7 |
| UI | React + react-dom | ^19.0 |
| بیلد فرانت | Vite + `@vitejs/plugin-react` | ^6.4 / ^5.2 |
| استایل | Tailwind CSS v4 با `@tailwindcss/vite` — **بدون `tailwind.config`** | ^4.1 |
| انیمیشن | `motion` | ^12.4 |
| چارت | `lightweight-charts` (+ `react-ts-tradingview-widgets` برای یک ویجت) | ^5.2 |
| آیکون | `lucide-react` | ^0.469 |
| فونت | Vazirmatn (متغیر)، JetBrains Mono — از `@fontsource`، سلف‌هاست | |
| سرور | Express 4، `ws` 8، helmet، cors، express-rate-limit، cookie-parser، jsonwebtoken | |
| ORM | Prisma + `@prisma/client` | ^6.5 |
| دیتابیس | PostgreSQL (CI: نسخه‌ی ۱۶) | |
| AI | `@google/generative-ai` + فراخوانی مستقیم REST | ^0.21 |
| تصویر سرور | `@resvg/resvg-js` (SVG→PNG برای کارت تلگرام) | ^2.6 |
| مانیتورینگ | `@sentry/node`، `@sentry/react` | ^10.70 |
| باندل سرور | esbuild → `dist/server.cjs` (CJS) | ^0.25 |
| تست | `node --test` (بدونِ Jest/Vitest) | Node ≥ 20 |

**بدون** متافریمورک (Next و…)، **بدون** کتابخانه‌ی مسیریابی (`src/router.ts` دست‌ساز روی History API)، **بدون** state manager (state در `App.tsx`).

### ۳.۳ جریان قیمت (قلبِ محصول)

```
اونس جهانی (USD)  ── TradingView scanner ─┐
دلار/تومان (USDT) ── Nobitex → Wallex → TGJU → Navasan ─┤   (هر ۸ ساعت؛ سهمیه‌ی Navasan ۱۲۰/ماه)
                                          ▼
                       PriceService (اوراکلِ سخت‌شده)
                         · کرانِ مطلق، گامِ حداکثر، انحرافِ حداکثر ۵٪ از «لنگر»
                         · اگر منبعِ سرور نبود → اجماعِ میانه‌ی گزارشِ کلاینت‌ها (priceReporter.ts)
                         · مظنه = floor((اونس × دلار) / 9.5742 / 1000) × 1000
                                          ▼
                       MarketEngine — تیک، کندلِ زنده، دفتر سفارشِ ساختگی
                         · تا isReal() نشده هیچ کندلی نمی‌سازد
                         · ساعت بازار: XAUUSD نیویورک (یکشنبه ۱۸:۰۰ تا جمعه ۱۷:۰۰)
                                          ▼
                       WebSocket → همه‌ی کلاینت‌ها
```

⚠️ `MarketCandle` خروجیِ **شبیه‌ساز** است؛ برای هر چیزِ عمومی (کارت تلگرام، صفحه‌ی `/gold-price`) از `PriceHistoryPoint` (نقاطِ واقعیِ ثبت‌شده) استفاده کن.
⚠️ `PriceService.getDiagnostics().gold.value` **دلار بر اونس** است نه تومان. قیمت تومانی را از `marketSnapshot()` بگیر.

### ۳.۴ احراز هویت

1. `POST /api/auth/send-otp` — شماره باید `^09\d{9}$` باشد؛ کاربر در صورت نبود ساخته می‌شود؛ کد ۵ رقمی، اعتبار ۳ دقیقه، ۵ تلاش.
2. کد **همیشه** در لاگ سرور چاپ می‌شود (`🔑 OTP for ...`). در `NODE_ENV=development` در پاسخ هم برمی‌گردد (`devOtp`).
3. مسیر تحویل: اول Telegram Gateway (اگر `TELEGRAM_GATEWAY_TOKEN` باشد)، بعد «پیامک» که **پیاده‌سازی نشده**.
4. تأیید → JWT دسترسی (۷ روز) در کوکیِ `httpOnly`، `sameSite: strict` + توکن refresh (۳۰ روز). امضا با `JWT_SECRET`.
5. ادمین: نقشِ `admin` در دیتابیس **یا** شماره در `ADMIN_PHONES` (ادمینِ ارشد، از API قابل تنزل نیست). هر ادمینِ غیرارشد برای هر بخش سطحِ `none/view/edit` دارد (`server/services/adminScopes.js`).

### ۳.۵ مدل داده (Prisma — `prisma/schema.prisma`، ۱۳۳۳ خط)

| گروه | مدل‌ها |
|---|---|
| کاربر و حساب | `User` · `OtpRecord` · `UserAchievement` · `AuditLog` · `AppMeta` |
| معامله و رفتار | `Trade` · `TradeAnalysis` · `DailyPlan` · `Commitment` · `UserTradingDNA` · `ProfileAnswer` · `AiMessage` · `ChartDrawing` |
| بازار | `MarketCandle` (شبیه‌ساز) · `MarketHistoryCandle` · `PriceHistoryPoint` (واقعی) |
| آموزش | `Course` · `Lesson` · `QuizQuestion` · `LessonQuestion` · `QuestionExposure` · `QuestionReport` · `QuestionVersion` · `Exercise` · `QuizAttempt` · `QuizSession` · `ExerciseProgress` · `LessonProgress` · `SkillProgress` |
| میدان تصمیم | `ScenarioDataset` · `Scenario` (+enum `ScenarioStatus`) · `Attempt` · `AttemptEvent` · `ScenarioTrade` |
| محتوا و سایت | `SiteContent` · `SiteContentHistory` · `Announcement` |
| پشتیبانی و پایداری | `IssueReport` · `Incident` · `HugoTourEvent` |
| مارکتینگ | `MarketingChannel` · `MarketingContent` · `MarketingPlanItem` · `MarketingSetting` · `MarketingTopic` |

⚠️ **مهاجرت (migration) زنده نیست.** `prisma/migrations/` (۱۱ پوشه، مرداد ۱۴۰۵) فقط تاریخی است؛ تولید با `prisma db push` در **هر استارت** همگام می‌شود. تغییرهای غیرافزایشی با SQL دستی در `prisma/manual/` انجام شده‌اند. → بخش ۸.۴.

---

## 4. ساختار کدها

```
goldemy/
├─ server.ts                 ورودیِ نازک برای esbuild؛ فقط import './server/index.js'
├─ server/
│  ├─ index.js     (1387)    راه‌اندازی Express، WebSocket، تایمرها، ثبت مسیرها، seed هنگام بوت
│  ├─ config/db.js           PrismaClient مشترک
│  ├─ middleware/            auth (JWT) · requireAdmin (scopes) · rateLimiter · errorHandler · correlationId
│  ├─ routes/      (14 فایل) admin (1798) · arena (866) · user (565) · education (493) · marketing (468)
│  │                         · telegramWebhook · ai · marketingCard · onboarding · support · profile · auth · content · market
│  ├─ services/    (109 فایل) منطق دامنه — تقریباً همه‌ی تست‌ها اینجا را هدف می‌گیرند
│  │   ├─ priceService · upstreamPrices · marketEngine · marketSchedule · goldHistory · marketHistory · candleStore
│  │   ├─ portfolio · openPositionIndex · tradeAnalysis · patterns · accuracy · commitments · dailyPlan · weeklyReport
│  │   ├─ dnaEngine · dnaProfile · dnaInsights · userDna · tradingTwin · levels · plans
│  │   ├─ aiMentor · aiModel · coachContext · MemoryEngine
│  │   ├─ education: seedEducation · seedCurriculum · seedMehdiCourse · curriculum/* (بانک سؤال ۵ موضوع)
│  │   │              lessonQuiz · quizSession · questionParser · questionBank · lessonBlocks · exerciseScore · spacedReview
│  │   ├─ arena: scenarioAttempt · scenarioScore · scenarioRules · scenarioVersion · arenaAnalysis · analysisScore · replayTrading
│  │   ├─ marketing/  (19 فایل) contentGenerator · newsFeeds · cardRenderer · plan · planner · scheduler · telegramPublisher · brand …
│  │   ├─ notify/     telegramBot · telegramCommands · telegramMarketing (1115) · telegramGateway · adminNotify
│  │   ├─ seo/        articles · coursePages · goldPricePage · learnPages · pageShell · sitemap · site
│  │   └─ reliability · incidents · incidentReporter · incidentPlain · severity · sentry · runtimeHealth · telegramAlert
│  └─ assets/      (58 فایل) فونت‌های وزیرمتن برای resvg، PNGهای هوگو برای کارت تلگرام
├─ src/
│  ├─ main.tsx · App.tsx (1517 — فقط state و منطق) · router.ts · types.ts · index.css (توکن‌های @theme)
│  ├─ pages/       Dashboard · Terminal · Mentor · Dna · SkillPath · Arena · Pricing · AccountPage · AdminPanel (3269)
│  │               LandingPage · DecisionArenaLanding · TradeDnaLanding · admin/* (AdminAccess, ContentManager,
│  │               LessonContentEditor, MarketingCenter, ReliabilityCenter, HugoTourAnalytics)
│  ├─ chart/       MazneChart (چارت اصلی) · drawings · useDrawings · persistence · geometry · timeIndex · PnlChart
│  ├─ hugo/        HugoLive (SVG مفصل‌دار) · HugoAvatar (فقط صورت) · HugoPortrait · HugoProvider · reactions · moods
│  │               presence (پلک/نگاه سراسری) · tour/* (موتور تور)
│  ├─ arena/ coach/ dna/ trading/ practice/ onboarding/ marketing/ shell/ ui/
│  └─ lib/         format.ts (num() — تنها راهِ فرمت عدد) · theme.ts (رنگ چارت) · constants · sentry · seo …
├─ prisma/         schema.prisma · migrations/ (تاریخی) · manual/*.sql (DDL دستیِ اجراشده)
├─ tests/          98 فایل؛ README.md · localTestDb.js (دروازه‌ی دیتابیس) · *.e2e.mjs
├─ scripts/        loadtest/ (seed, load, topup, cleanup) · marketing/ (برش تصویر هوگو) · telegram/setup-webhook.mjs
├─ automation/n8n/ ورک‌فلوی قدیمی — ⛔ دیگر استفاده نمی‌شود
├─ docs/           CONTENT_MANAGEMENT · MARKETING_AUTOMATION (بخش‌های ۵ به بعد کهنه) · OBSERVABILITY · question-bank
├─ public/         favicon، manifest، robots.txt، public/hugo/ (رندرهای قدیمی، سایت دیگر نمی‌خواند)
├─ .github/workflows/education-e2e.yml   تنها CI
├─ railway.json · vite.config.ts · tsconfig.json · postcss.config.cjs
└─ CLAUDE.md       قوانین الزامیِ سیستم طراحی و سوابق فازها — حتماً بخوان
```

### ۴.۱ ارتباط اجزا

- `App.tsx` همه‌ی state سراسری را دارد (کاربر، قیمت، پوزیشن‌ها، رسم‌های چارت)، به WebSocket وصل است و صفحه‌ها را به‌صورت **prop-محور** رندر می‌کند. صفحه‌ها state سراسری ندارند.
- صفحه‌های ثانویه با `lazy()` بارگذاری می‌شوند (Terminal، Admin، Account، SkillPath، Arena، Pricing، دو صفحه‌ی عمومی). داشبورد صفحه‌ی فرود است.
- `src/shell/AppShell.tsx` هدر و سایدبار؛ `GlobalOverlays.tsx` مودال‌ها؛ همراهِ هوگو روی دسکتاپ پایینِ سایدبار است.
- سرور: route فقط ورودی را اعتبارسنجی می‌کند و سرویس را صدا می‌زند؛ منطق در `services/`.
- ترتیبِ ثبت مسیرها در `server/index.js` **معنا دارد**: `/sitemap.xml` باید پیش از `express.static` بماند؛ `latinDigitsJson` پیش از روترهای محتوا؛ catch-all ‏`/api` با ۴۰۴ پیش از SPA fallback.

---

## 5. تغییرات و سوابق توسعه

### ۵.۱ خط زمانی

| دوره | چه شد |
|---|---|
| **۱ ژوئیه ۲۰۲۶** | شروع از یک اپ **Google AI Studio** (`metadata.json` و `README.md` هنوز از آن زمان‌اند). Railway؛ مربی اولیه «حاج مرتضی» (بعداً هوگو) |
| ژوئیه (۱۰۶ کامیت) | PR #2 تا ~#48: بازبینیِ معماری با Claude (`claude/goldemy-architecture-review-*`)، اوراکل قیمت، WebSocket، امنیت پایه |
| اوایل اوت | PR #49–#72: آکادمی، بانک سؤال، آزمون تطبیقی، میدان تصمیم، نسخه‌بندیِ سناریو، استودیوی سناریو (عمدتاً با **OpenAI Codex**، شاخه‌های `codex/*`) |
| ۱۵–۱۶ اوت | PR #73–#82 (شاخه‌های `agent/*`): تایم‌فریم چارت، قفلِ برنامه در میدان، پاک‌سازیِ پیش از انتشار |
| ۱۷–۲۴ اوت | PR #83–#96: مسیر شروع (onboarding)، تور هوگو روی موبایل، Trading Twin و ثبت احساس، **فازهای ۰ تا ۵ج سیستم طراحی** (`claude/project-review-phasing-*`) |
| ۲۴–۲۵ اوت | PR #98–#99: رفع قفل‌شدن نرخ دلار؛ **ظرفیت ۵۰۰ کاربر همزمان** (رفع طوفانِ ورود، N+1، رقابت)؛ فاز ۶ دسترس‌پذیری |
| ۲۵–۲۷ اوت | بات تلگرام ادمین، Telegram Gateway، **حذفِ n8n**، اخبار واقعی، کارت تصویری، سئو گام ۱–۸ |
| ۲۸ اوت | PR #100–#105: تجربه‌های عمومی (arena/DNA)، بازطراحی صفحه‌ی ورود، تورِ یکی-به‌ازای-هر-بخش، نازک‌زدایی سئو |
| ۲۹ اوت–۲ سپتامبر | PR #106–#108: اسلات‌های چندگانه‌ی مارکتینگ، متنِ سرور-رندرِ صفحه‌ی اصلی، **ادمینِ سطح‌بندی‌شده** |
| ۸–۱۲ سپتامبر | PR #109–#114: **بازطراحیِ «کم‌کارت»** همه‌ی صفحه‌ها (به‌جز ادمین) |
| ۱۳–۱۴ سپتامبر | PR #115–#117: ویرایشگر درس، باندل اولیه ۲۴۲→۱۸۳ kB، **هوگوی زنده‌ی SVG** جایگزینِ رندر سه‌بعدی، بانک سؤال تصویری، دوره‌ی آزمایشیِ مهدی، **رفعِ نوشتنِ تست‌ها روی دیتابیس تولید** (`f2b726e`)، شاخه‌ی `polish/live-site` |
| ۲۳ سپتامبر | PR #118: پس‌زمینه‌ی «صورت فلکی» (canvas) در صفحه‌ی ورود — **آخرین تغییرِ کد** |
| ۲۷ اکتبر به بعد | تمرکزِ مالک روی پروژه‌ی جدا (بات سیگنال `newmecapital`)؛ گلدمی دست نخورد |
| ۱۱ نوامبر | همگام‌سازی همه‌ی شاخه‌ها با گیت‌هاب + همین سند |

### ۵.۲ کامیت‌های کلیدی که باید بشناسی

| کامیت | چرا مهم است |
|---|---|
| `a2f3a70` | توکنی کردنِ چارت — ناخواسته کل `lightweight-charts` را به باندل اولیه کشید |
| `fc23995` | رفعِ بالا با `import type` (+ تستِ `initialBundle.test.js`) |
| `342f33e` | `color-scheme: dark` — چرا کروم اندروید رنگ‌ها را عوض می‌کرد |
| `52ec047` | مسیر فایل از `process.cwd()` نه `import.meta` — وگرنه سرور روی Railway بالا نمی‌آمد |
| `609dbcd` | حذفِ n8n، انتشار مستقیم با بات |
| `ea15d90` | برنامه‌ی هفتگیِ مارکتینگ از بات |
| `34b7fe7` | ادمینِ سطح‌بندی‌شده |
| `cc3c5ef` | HugoLive (SVG) جایگزینِ رندر سه‌بعدی |
| `f2b726e` | ⚠️ تست‌های دیتابیسی دیگر به تولید وصل نمی‌شوند (پیش از آن هر `npm test` دوره‌ی `trend-basics` تولید را پاک/بازسازی می‌کرد) |
| `86c2892` | بانک سؤال تصویری/جای خالی/درست-نادرست + دوره‌ی آزمایشیِ مهدی روی PAXG |
| `ee3281b` | CSP اجازه‌ی Cloudflare Web Analytics |
| `fdbe600` | فاز ۰ «layout.tsx» — روی هیچ شاخه‌ای نیست و **نباید برگردد** |

### ۵.۳ قرارداد شاخه و کامیت

- `main` = تولید (Railway از آن دیپلوی می‌کند).
- شاخه‌ی ویژگی → PR در گیت‌هاب → merge. پیشوندها: `feat/` `fix/` `perf/` `seo/` `design/` `ui/` `polish/` `docs/`؛ شاخه‌های `claude/*` `codex/*` `agent/*` `sandbox/*` را ابزارهای هوش مصنوعی ساخته‌اند.
- پیام کامیت معمولاً **فارسی**، توصیفی، با «چرا» در بدنه. `🐛` برای باگ.
- هیچ تگ یا release وجود ندارد. نسخه‌ی `package.json` = `2.0.0` (به‌روز نمی‌شود)؛ ردیابیِ نسخه برای Sentry از `src/lib/release.ts` / `server/services/release.js`.

فهرست کامل شاخه‌ها در [پیوست الف](#پیوست-الف--شاخهها).

---

## 6. ابزارها و سرویس‌های مورد استفاده

### ۶.۱ زیرساخت و سرویس‌ها

| سرویس | نقش | تنظیم کجاست | وضعیت |
|---|---|---|---|
| **GitHub** `amirtorabysale-prog/goldemy` | مخزن، PR، CI | — | ✅ |
| **GitHub Actions** | `education-e2e.yml`: Postgres 16 + build + E2E آموزش، روی هر PR و push به main | `.github/workflows/` | ✅ |
| **Railway** | میزبانی اپ (Nixpacks) + PostgreSQL | داشبورد Railway + `railway.json` | ⚠️ اپ پایین است |
| **Cloudflare** | DNS، پروکسی، HTTPS، Web Analytics | داشبورد Cloudflare | ✅ (به Railway می‌رسد) |
| **Google Search Console** | property نوع Domain: `sc-domain:goldemy.org` (تأیید با DNS) | — | ✅ تا ۲ سپتامبر بررسی شد |
| **Google Gemini API** | مربی هوگو، تولید محتوای مارکتینگ، ترجمه‌ی خبر | `GEMINI_API_KEY` | مدل خودکار کشف می‌شود؛ ترجیح `gemini-1.5-flash` ← `gemini-1.5-pro` ← اولین مدلِ در دسترس (`aiModel.js`) |
| **Telegram Bot API** — `@goldemy_admin_bot` | اعلان ادمین، دستورها، مرکز مارکتینگ، انتشار | `TELEGRAM_BOT_TOKEN` · `TELEGRAM_ALERT_CHAT_ID` · `TELEGRAM_WEBHOOK_SECRET` | ✅ |
| بات کانال (اختیاری) | انتشار در کانال با باتِ جدا | `TELEGRAM_CHANNEL_BOT_TOKEN` | نامشخص |
| کانال تلگرام **`@goldemy_org`** | کانال عمومی (⚠️ `@goldemy` مال ما **نیست**) | `server/services/marketing/brand.js` | ✅ |
| **Telegram Gateway** | ارسال کد ورود به شماره | `TELEGRAM_GATEWAY_TOKEN` | 🟡 موجودی |
| **Navasan** | نرخ دلار (۱۲۰ درخواست/ماه رایگان) | `NAVASAN_API_KEY` | اختیاری |
| TradingView scanner · Nobitex · Wallex · TGJU | قیمت اونس و دلار | بدون کلید | Nobitex/Wallex از سرورِ خارج ایران معمولاً در دسترس نیستند |
| Yahoo · Coinbase · Binance · OKX · KuCoin · Gate.io | تاریخچه‌ی قیمت (PAXG/XAU) | بدون کلید | |
| ۱۰ فید RSS | اخبار واقعی (اقتصادآنلاین، تجارت‌نیوز، دنیای‌اقتصاد، ایسنا، مهر، Investing، WSJ، CNBC، MarketWatch، Fed) | `marketing/newsFeeds.js` | ✅ تست ۲۶ اوت |
| **Sentry** | خطای فرانت و بک | `SENTRY_DSN`, `VITE_SENTRY_*` | اختیاری؛ وضعیت تنظیم نامشخص |
| n8n | ⛔ حذف‌شده (۲۶ اوت) | `automation/n8n/` فقط آرشیو | — |

### ۶.۲ ابزارهای هوش مصنوعیِ توسعه

| ابزار | کجا دیده می‌شود |
|---|---|
| Google AI Studio | نقطه‌ی شروع پروژه (`metadata.json`، `README.md`، متغیر `DISABLE_HMR` در `vite.config.ts`) |
| Claude Code (Anthropic) | شاخه‌های `claude/*`، بیشترِ کارهای اوت–سپتامبر، `CLAUDE.md`، حافظه‌ی نشست‌ها |
| OpenAI Codex | شاخه‌های `codex/*` (آکادمی، آزمون، سناریو) |
| عامل‌های دیگر | شاخه‌های `agent/*` و `sandbox/*` (احتمالاً Codex/عامل‌های ابری — دقیقاً نامشخص) |
| graphify | ابزار گراف دانش؛ خروجی در `graphify-out/` (در `.gitignore`) |

---

## 7. نحوه‌ی اجرا و توسعه

### ۷.۱ پیش‌نیازها

- **Node.js ≥ 20** (CI با ۲۰) و npm.
- PostgreSQL (محلی، Docker، یا جایگزینِ PGlite — پایین‌تر).
- روی ویندوز: Git Bash. ⚠️ در این ماشین `$TMPDIR` در Git Bash به پوشه‌ی نصبِ Git اشاره می‌کند؛ فایل موقت را جای دیگری بنویس.

### ۷.۲ راه‌اندازی از صفر

```bash
git clone https://github.com/amirtorabysale-prog/goldemy.git
cd goldemy
npm install                      # postinstall خودش prisma generate می‌زند
cp .env.example .env             # و مقدارها را پر کن (بخش ۱۱)
```

حداقلِ `.env` برای توسعه‌ی محلی:

```dotenv
DATABASE_URL="postgresql://USER:PASS@127.0.0.1:5432/goldemy_dev"
NODE_ENV="development"           # کد OTP در پاسخِ API برمی‌گردد (devOtp)
JWT_SECRET="<یک رشته‌ی تصادفی بلند>"
ADMIN_PHONES="09990000001"       # یک شماره‌ی ساختگی برای ادمینِ ارشدِ محلی
PORT=3000
```

> ⚠️ **هرگز `.env` محلی را به دیتابیس تولید نشانه نگیر.** روی ماشینِ مالک، `.env`
> فعلاً فقط `DATABASE_URL` ِ **تولید** (پروکسی Railway) را دارد. هر اسکریپتی که
> بدونِ `DATABASE_URL` صریح اجرا شود، روی تولید می‌نویسد.

```bash
npx prisma db push               # ساختِ جدول‌ها روی دیتابیسِ محلی
npm run build                    # prisma generate + vite build + esbuild سرور
node dist/server.cjs             # یا: node server/index.js  (seedEducation/seedCurriculum خودکار اجرا می‌شوند)
# → http://localhost:3000
```

**توسعه با HMR:** `npm run dev` فقط Vite را بالا می‌آورد و `vite.config.ts` **پروکسی `/api` ندارد**.
برای کار با سرورِ واقعی، یک کانفیگِ محلی بساز (نمونه در [پیوست ب](#پیوست-ب--فایلهایی-که-عمداً-در-گیتهاب-نیستند)) که `/api` و `/ws` را به پورت ۳۰۰۰ بفرستد:

```bash
node server/index.js &                              # سرور روی ۳۰۰۰
npx vite --config vite.devproxy.local.config.ts     # فرانت روی ۵۱۷۴
```

ورود: شماره‌ی `ADMIN_PHONES` را بزن؛ کد در پاسخِ `send-otp` (فیلد `devOtp`) و در لاگ سرور هست.

### ۷.۳ بدونِ Postgres: PGlite (روشی که روی ویندوزِ مالک کار کرد)

```bash
# بیرون از پوشه‌ی پروژه نصب کن
npm i @electric-sql/pglite @electric-sql/pglite-socket
npx pglite-server --db=./pgdata --port=55432 --max-connections=1
DATABASE_URL="postgresql://postgres@127.0.0.1:55432/postgres" npx prisma db push
```

⚠️ `--max-connections=1` **اجباری** است (با بیشتر، Prisma اتصال دوم باز می‌کند و PGlite قطع می‌کند). نتیجه: هم‌زمان فقط یک فرایند (اول سرور را ببند بعد seed/studio)، اتصال بی‌کار می‌میرد (هر ۲۰ ثانیه `/api/announcement` را بزن)، و پس از کشتنِ سرور PGlite را هم ری‌استارت کن.

### ۷.۴ تست

```bash
npm test                 # node --test — همه‌ی tests/*.test.{js,ts}
npx tsc --noEmit         # فقط تایپ
```

- تست‌های دیتابیسی (seedEducation، incidents، reliability، scenarioIsolation، scenarioVersion، siteContent و…) **فقط** وقتی اجرا می‌شوند که `DATABASE_URL` صریحاً در محیطِ فرایند ست شده و به `localhost`/`127.0.0.1` اشاره کند (`tests/localTestDb.js`). در غیر این صورت skip می‌شوند (همان ۲۹ تا). **این دروازه را هرگز سست نکن.**
- E2E آموزش: `node tests/educationJourney.e2e.mjs` روی سرورِ بالا (همان کاری که CI می‌کند).
- تست‌های نگهبانِ مهم: `chartTokens` (رنگ چارت = توکن CSS)، `initialBundle` (کتابخانه‌ی lazy در باندل اولیه نیاید)، `hugoTourState` (قدمِ تور `route` نداشته باشد)، `telegramCommands` (دستورهای خطرناک اضافه نشوند)، `latinDigits*` (رقم فارسی نباشد)، `seoRoutes`.
- آزمون بار: `scripts/loadtest/{seed,load,topup,cleanup}.mjs` (متغیرهای `USERS`, `RAMP_MS`, `HOLD_MS`, `BASE_URL`, `WS_ONLY`, `ABORT_ERROR_RATE`). ⚠️ فقط روی محیط غیرتولیدی.

### ۷.۵ بعد از هر تغییر بصری

بیلدِ سبز ≠ رابطِ سالم. سایت را باز کن و ببین. برای اسکرین‌شات خودکار: `puppeteer-core` با کرومِ نصب‌شده، headless، با `--lang=fa` (دو باگِ رقم فارسی فقط این‌طور دیده شدند). viewport ِ واقعیِ مالک **1536×647** است.

⚠️ اگر سرورِ محلی (`dist/server.cjs`) بالاست، `npm run build` روی ویندوز سرِ `prisma generate` با `EPERM` می‌افتد و **`dist` قدیمی می‌ماند**. اول سرور را ببند. و اگر خروجی را پایپ کرده‌ای (`| tail`) شکست را نمی‌بینی.

---

## 8. استقرار و انتشار

### ۸.۱ چرخه‌ی انتشار

1. کار روی شاخه → PR → merge به `main` در گیت‌هاب.
2. Railway با push به `main` خودکار بیلد می‌کند (`railway.json`):
   - build: `npm run build` (Nixpacks)
   - start: `npm start` = `prisma db push --skip-generate && node dist/server.cjs`
   - healthcheck: `GET /api/health`، مهلت ۱۲۰ ثانیه
   - `restartOnPullRequest: true`
3. پس از دیپلوی: `https://goldemy.org/api/health` را چک کن (`status`, `delivery`, `adminAlerts`, `channelBotToken`, `publicUrl` …).

### ۸.۲ دامنه و شبکه

- `goldemy.org` → Cloudflare (پروکسی) → Railway. `http://` با ۳۰۱ به `https://` می‌رود.
- `www.goldemy.org` **رکورد DNS ندارد** (یک CNAME پنج‌دقیقه‌ای در Cloudflare؛ اولویت پایین).
- CSP در `helmet` (`server/index.js`) تعریف شده؛ اسکریپتِ Cloudflare Web Analytics صریحاً مجاز شده (`ee3281b`). هر سرویسِ بیرونیِ تازه در فرانت باید به CSP اضافه شود.

### ۸.۳ متغیرهای محیطیِ Railway (فقط نام — مقدارها در داشبورد Railway)

| متغیر | لازم؟ | کاربرد |
|---|---|---|
| `DATABASE_URL` | **بله** | Postgres ِ Railway |
| `NODE_ENV` | **بله** = `production` | ⚠️ اگر `development` باشد کد ورود در پاسخ API برمی‌گردد |
| `JWT_SECRET` | **بله** | امضای توکن |
| `ALLOWED_ORIGINS` | بله | CORS |
| `ADMIN_PHONES` | بله | ادمین‌های ارشد (با کاما) |
| `PUBLIC_URL` | برای تلگرام | بدون آن تلگرام تصویر کارت را نمی‌گیرد |
| `GEMINI_API_KEY` | برای AI | |
| `NAVASAN_API_KEY` | اختیاری | نرخ دلار |
| `SUPPORT_TELEGRAM_USERNAME` | اختیاری | آیدی پشتیبانی برای ارسال عکس/فیلم |
| `TELEGRAM_BOT_TOKEN` · `TELEGRAM_ALERT_CHAT_ID` · `TELEGRAM_WEBHOOK_SECRET` | اختیاری (تنظیم شده بود) | بات ادمین |
| `TELEGRAM_CHANNEL_BOT_TOKEN` | اختیاری | بات جدای کانال |
| `TELEGRAM_GATEWAY_TOKEN` | اختیاری (تنظیم شده بود) | کد ورود از تلگرام |
| `SMS_API_KEY` | ⚠️ موقت | در تولید `temp` بود: فقط پرچمی است که ورود را باز نگه می‌دارد؛ کدی پشتش نیست |
| `SENTRY_DSN` · `SENTRY_ENVIRONMENT` · `SENTRY_TRACES_SAMPLE_RATE` | اختیاری | Sentry سرور |
| `VITE_SENTRY_DSN` · `VITE_SENTRY_TRACES_SAMPLE_RATE` · `VITE_SENTRY_REPLAY_SAMPLE_RATE` · `VITE_SENTRY_REPLAY_ON_ERROR_SAMPLE_RATE` · `VITE_SENTRY_ISSUES_URL` | اختیاری | **هنگام build** جاسازی می‌شوند |
| `PORT` | خودکار | Railway تزریق می‌کند |
| ~~`N8N_TELEGRAM_WEBHOOK_URL`~~ ~~`N8N_WEBHOOK_SECRET`~~ | ⛔ | دیگر خوانده نمی‌شوند؛ هنوز در `.env.example` هستند |
| ~~`ADMIN_TEST_CLEANUP`~~ | ⛔ | در `.env.example` هست ولی کدِ فعلی آن را نمی‌خواند |

### ۸.۴ ⚠️ دامِ `db push` در دیپلوی

`npm start` پیش از بالا آمدنِ سرور `prisma db push` می‌زند. اگر تغییرِ اسکیما فقط **افزودن** نباشد (عوض کردن `@@unique`، تغییر نوع، حذف ستون)، prisma در محیطِ بی‌ترمینال با کد ۱ خارج می‌شود، `node` اجرا نمی‌شود و:

- **Build Logs سبز است**، فقط `Healthcheck failed` دیده می‌شود. پیام واقعی در **Deploy Logs** است.
- `--accept-data-loss` **عمداً** روی start نیست — تنها ترمزی است که جلوی حذفِ سهوی ستون در تولید را می‌گیرد.

روش درست برای تغییرِ غیرافزایشی:

```bash
git show <commit>^:prisma/schema.prisma > old.prisma
npx prisma migrate diff --from-schema-datamodel old.prisma \
  --to-schema-datamodel prisma/schema.prisma --script > prisma/manual/YYYYMMDD_name.sql
# SQL را بازبینی کن و پیش از merge، دستی روی دیتابیس تولید اجرا کن (کارِ مالک)
```

نمونه‌ها: `prisma/manual/20260902_marketing_slots.sql`، `20260902_admin_scopes.sql`.

### ۸.۵ بازگرداندنِ سایت (وضعیت فعلی)

چون اپ «not found» است، احتمالاً باید یکی از این‌ها انجام شود (پس از بررسیِ داشبورد):

1. اگر پروژه‌ی Railway هست ولی متوقف است: اعتبار/پلن را تمدید و redeploy کن.
2. اگر سرویس اپ نیست ولی Postgres هست: سرویسِ جدید از ریپوی گیت‌هاب (شاخه‌ی `main`) بساز، همه‌ی متغیرهای ۸.۳ را دوباره ست کن، دامنه‌ی سفارشی `goldemy.org` را به آن وصل کن، و رکورد DNS در Cloudflare را با مقداری که Railway می‌دهد به‌روز کن.
3. اگر Postgres هم رفته: دیتابیس تازه بساز؛ `db push` در اولین استارت جدول‌ها را می‌سازد و `seedEducation`/`seedCurriculum` دوره‌های پایه را می‌کارند. داده‌ی کاربران و محتوای ساخته‌شده در پنل از دست رفته است (بکاپی در این مخزن نیست).
4. بعد از بالا آمدن: `scripts/telegram/setup-webhook.mjs` را دوباره اجرا کن (آدرس وب‌هوک تلگرام به دامنه بسته است).

---

## 9. مشکلات و چالش‌ها

### ۹.۱ حل‌شده (و درسی که دارند)

| مشکل | علت | راه‌حل |
|---|---|---|
| ستون `avgRiskReward` در تولید نبود (P2022) | اسکیما و دیتابیس همگام نبودند | `db push` در هر استارت (`.migration-info.md`) |
| نرخ دلار روی مقدار موقت قفل می‌شد | صرافی‌های ایرانی از سرورِ خارج در دسترس نیستند | زنجیره‌ی Nobitex→Wallex→TGJU→Navasan + اجماع کلاینت با گام کاهش‌یافته (PR #98) |
| شمعِ غول‌پیکرِ ساختگی روی چارت | کندل روی قیمتِ seed باز می‌شد | موتور تا `isReal()` کندل نمی‌سازد |
| سقف ~۱۰۰ کاربر همزمان | گلوگاه حلقه‌ی رویداد، طوفانِ ورود، N+1، رقابت | PR #99 و `perf/loadtest-round3`؛ تست ۵۰۰ نفره |
| سرور روی Railway بالا نمی‌آمد | `import.meta.url` در بیلد CJS برابر `{}` است | هر مسیر فایل در `server/` از `process.cwd()` |
| «نرخ طلا ۴۶۱۴ تومان» در پست | اونسِ دلاری به‌جای مظنه‌ی تومانی | `marketSnapshot()` |
| کلمات اشتباه در فیلترِ موضوع خبر | «اطلاعات» ⊃ «طلا»، «انسداد» ⊃ «انس» | مرزِ کلمه با نیم‌فاصله و ≤۲ حرف پسوند |
| رنگ‌های عجیب روی موبایل | `color-scheme` اعلام نشده بود؛ کروم اندروید بازنویسی می‌کرد | `color-scheme: dark` در CSS، قالب سئو و meta (`342f33e`) |
| `text-base` متن تیره روی زمینه‌ی تیره | توکن `--color-base` کلاسِ داخلیِ تیلویند را بلعید | فهرست نام‌های رزرو در CLAUDE.md |
| باندل اولیه ۲۴۲ kB | import مقداریِ `lightweight-charts` در `theme.ts` | `import type` + تست |
| کرش میدان تصمیم | `undefined !== null` در الگوی «null یعنی هنوز نیامده» | `Array.isArray(x) ? x : []` |
| تور کاربر را جابه‌جا می‌کرد و بستنش کل تور را دفن می‌کرد | تورهای سراسری با `navigate()` | یک تور به‌ازای هر مسیر، بدون navigate |
| `PUT` تور وضعیت بقیه‌ی تورها را پاک می‌کرد | یک ستون JSON، نوشتن بدون خواندن | read-modify-write + تست |
| رگبار تبریکِ نابه‌جا برای کاربر قدیمی | مقایسه‌ی داده بدون پایه | الگوی «اولین مشاهده فقط پایه است» با ref |
| فرم سفارش اسکرول داخلی داشت | ارتفاع ثابت `xl:h-[550px]` | ارتفاع ثابت ممنوع |
| نوار عمق دفتر سفارش همیشه ۱۰۰٪ | مقیاس ثابت ۵۰ برابر کمترین حجم | مقیاس از داده |
| متن فارسی روی چارت برعکس خوانده می‌شد | canvas دوجهته‌سازی ندارد | برچسب‌های لاتین (BUY/SELL/TP/SL/ENTRY) |
| `num()` روی canvas مربع خالی می‌کشید | LRM نامرئی در عدد منفی | روی canvas متن نکش؛ HTML |
| بال هوگو از روی صورت رد می‌شد | `motion.g` مرکز چرخش را درصدی می‌سازد | rAF + `rotate(angle cx cy)` |
| ⚠️ **`npm test` روی تولید می‌نوشت** | تست‌های DB از `.env` تولید را می‌خواندند؛ `seedEducation.test` دوره‌ی `trend-basics` را پاک و بازسازی می‌کرد (cascade پیشرفت کاربران) | دروازه‌ی `tests/localTestDb.js` (`f2b726e`). **پیشرفتِ ازدست‌رفته قابل بازیابی نیست.** |
| دستورهای تلگرام بی‌صدا بی‌جواب | `allowed_updates` وب‌هوک به‌روز نشده بود | پس از هر تغییر، `setup-webhook.mjs` |
| «صف تأیید» خالی | `call()` در `telegramBot.js` خطا را **برمی‌گرداند** نه پرت | همیشه نتیجه را چک کن |
| تست «هر PNG یک منبع دارد» روی لینوکس قرمز | حساسیت به حروف نام فایل | PR #117 |

### ۹.۲ باز

| مشکل | جزئیات | اولویت |
|---|---|---|
| ⚠️ **سایت پایین است** | بخش ۰ و ۸.۵ | بحرانی |
| **ورودِ عمومی** | پیامک پیاده‌سازی نشده؛ Gateway فقط برای شماره‌ی صاحب حساب کار کرد (`BALANCE_NOT_ENOUGH` — موجودیِ پیش‌پرداخت لازم است). کد در لاگ چاپ می‌شود → هرکس به لاگ Railway دسترسی دارد می‌تواند وارد هر حسابی شود | بالا، پیش از عمومی شدن |
| `SMS_API_KEY=temp` | تخته‌ی موقت؛ بعد از راه افتادن تحویلِ واقعی باید پاک شود | همراه بالا |
| باندل اولیه ۱۸۳ kB | ۳ kB بالای هدف ۱۸۰؛ Sentry ~۴ kB است؛ بقیه بررسی نشده | پایین |
| چهار کامپوننت بالای ۴۰۰ خط | `MazneChart`، `ArenaChart`، `OrderEntry`، `Terminal` — **عمداً** دست نخوردند (بخش ۱۰) | پایین |
| پنل ادمین | ۳۲۶۹ خط، رنگ خام، طراحیِ کارتی | متوسط |
| سئو | ۸ صفحه‌ی سطح دوم تا ۲ سپتامبر ایندکس نشده بودند (`Discovered – currently not indexed` = ۰، یعنی مشکل کیفیت نیست). وضعیت بعد از آن بررسی نشده | متوسط |
| Vite dev روی `0.0.0.0` | سرور توسعه روی کل شبکه‌ی محلی در دسترس است (PR #112) | پایین؛ به مالک گفته شده |
| اسناد کهنه | `README.md` (AI Studio)، `DEPLOY.md` («حاج مرتضی»، فقط ۳ متغیر)، `docs/MARKETING_AUTOMATION.md` بخش ۵ به بعد (n8n)، `.env.example` (متغیرهای n8n) | پایین |
| `journey_idle` · `idle_nudge` (واکنش هوگو) | به تایمر بی‌فعالیتیِ عمومی نیاز دارند که وجود ندارد | پایین |

---

## 10. تصمیمات و محدودیت‌ها

### ۱۰.۱ تصمیم‌هایی که نباید بدون بررسی عوض شوند

| تصمیم | دلیل |
|---|---|
| رسم‌های چارت در `App.tsx` با ref ِ `drawingsLoaded` | باید بالاتر از چیزی زندگی کنند که با جابه‌جایی صفحه unmount می‌شود؛ جابه‌جایی اشتباه = پاک شدن رسم‌ها. `Terminal.tsx` فقط prop می‌گیرد |
| هیچ توری `navigate` نمی‌کند؛ `route` روی تور است نه قدم | بخش ۹.۱؛ تست نگهبان دارد |
| خروج از مسیر وسط تور = مکث، نه رد کردن | |
| `eligible` فقط تور داشبورد را گیت می‌کند | وگرنه کاربرِ قدیمی معرفیِ بخش‌های دیگر را نمی‌بیند |
| ۴ ستون قدیمیِ تور (`hugoQuickTourStatus` و…) فقط خوانده می‌شوند؛ `in_progress` آن‌ها ترجمه نمی‌شود | تا کاربر قدیمی دوباره تور نبیند و گیر نکند |
| اولویت واکنش‌های هوگو | واکنش کم‌اهمیت نباید هشدار «حد ضرر نگذاشتی» را پاک کند |
| `--accept-data-loss` روی `start` نیست | بخش ۸.۴ |
| سبز/قرمز فقط برای جهت بازار | قانون سیستم طراحی |
| در چارت فقط سبز، قرمز، خاکستری — طلایی ممنوع | با کندل اشتباه گرفته می‌شود. استثنا: رنگ ابزارهای رسم کاربر (`DRAWING_COLORS`) |
| رنگ چارت در `theme.ts` جدا از `index.css` | `lightweight-charts` کلاس CSS نمی‌بیند؛ تست `chartTokens` همگامی را تضمین می‌کند |
| همه‌ی ارقام لاتین، `num()` تنها راه فرمت، همیشه «تومان» (نه «ت»)، همیشه «تو» (نه «شما») | قانون محصول |
| `HugoAvatar` زیر ۳۶px، `HugoPortrait`→`HugoLive` از ۳۶px به بالا | خوانایی |
| HugoLive بدون `motion` روی SVG؛ بال هرگز بیش از ~۴۵° به داخل نمی‌چرخد | بخش ۹.۱ و بازخورد مالک |
| پلک/نگاهِ هوگو در سطح ماژول (`presence.ts`) | یک تایمر و یک `pointermove` برای همه — هماهنگی و کارایی کنار چارت زنده |
| دستورهای تلگرام **عمداً** حذف کاربر، تغییر نقش، تغییر پلن و جست‌وجو با شماره ندارند | برگشت‌ناپذیرند و تلگرام لایه‌ی احراز دوم ندارد؛ تست نگهبان |
| اینستاگرام خودکار منتشر **نمی‌شود** | خواست مالک؛ فقط نسخه‌ی آماده برای پست دستی |
| n8n حذف شد | فقط `sendMessage` می‌زد؛ دلیلش (توکن بیرون بماند) با بات خودی از بین رفت |
| رویدادهای `welcome` و `overtrading` هوگو حذف شدند؛ `error` دست نخورد | همپوشانی با WelcomeGate / plan_breach / toast |
| `layout.tsx` (فاز ۰ بازطراحی) برنگردد | بازطراحی با کلاس‌های `workspace-*`، `dashboard-*`، `landing-*` در `index.css` انجام شد؛ دو سیستم موازی نساز. درس: «جعبه را بردار، بزرگش نکن» |
| فرم سفارش ارتفاع ثابت نمی‌گیرد | بخش ۹.۱ |
| آدرس درس با `skill` نه `id` | `id` یک cuid است و با هر seed عوض می‌شود |
| `sitemap.xml` پیش از `express.static` | وگرنه فایل بیاتِ `dist` برنده می‌شود |
| صفحه‌های سئو سرور-رندر و بیرون از SPA | خزنده در SPA فقط صفحه‌ی فرود را می‌بیند |
| پیشرفتِ هر نوار از **راست** پر می‌شود؛ داده‌ی بازار و محور زمان LTR | RTL |
| `--color-info` نگه داشته شد | سیگنالِ «نه سود نه خطر» |
| سه چیز عمداً توکنی نشدند: `HugoAvatar.tsx`، `ui/Avatar.tsx`، گرادیان `LogoTransition.tsx` | رنگشان «تصویر» است |
| چهار تابع بزرگ (MazneChart، ArenaChart، OrderEntry، Terminal) نشکستند | راه‌اندازیِ امریِ چارت؛ شکستن، ترتیب ساخت/پاک‌سازی را شکننده می‌کند |
| `@goldemy` مال ما نیست؛ کانال `@goldemy_org` | همه در `brand.js`؛ تست جلوی هاردکد را می‌گیرد |
| بات ادمین و بات مارکتینگ جدا | هر بات فقط یک وب‌هوک دارد |

### ۱۰.۲ قابلیت‌های عمداً غیرفعال/محدود

- ورود عمومی (عملاً بسته تا تحویل کد درست شود) — **خواست مالک: سایت تا کامل شدن بسته بماند.**
- پرداخت آنلاین؛ «تمرین آزاد» سقفِ کلِ عمر دارد (چون هر بار یک سرویس بیرونی صدا می‌زند).
- پنل ادمین از بازطراحی و توکنی‌سازی معاف شد.
- دوره‌ی آزمایشیِ مهدی با `published: false` ساخته می‌شود.
- ویدئوی اینستاگرام معوق.

---

## 11. امنیت و اطلاعات حساس

> این سند هیچ رمز، کلید یا توکنی ندارد و نباید داشته باشد.

| موضوع | کجا | نکته |
|---|---|---|
| اسرار تولید | تب **Variables** سرویس در Railway | تنها منبعِ معتبر. نسخه‌ی پشتیبان از نام‌ها در `.env.example` |
| `.env` محلی | ریشه‌ی پروژه، در `.gitignore` (`.env*` به‌جز `.env.example`) | ⚠️ روی ماشین مالک به **دیتابیس تولید** اشاره می‌کند |
| توکن بات‌های تلگرام | `@BotFather` + Railway | با افشا، فوراً revoke |
| کلید Gemini | Google AI Studio / Cloud Console | |
| Telegram Gateway | `gateway.telegram.org` (پیش‌پرداخت) | |
| Navasan | ربات `@navasan_contact_bot` | |
| Sentry DSN فرانت | در باندل عمومی جاسازی می‌شود — طبیعتاً عمومی است؛ **هیچ** توکن خصوصی Sentry با پیشوند `VITE_` نگذار | |
| Cloudflare / Railway / GitHub / Search Console | حساب‌های مالک | دسترسی‌ها را مالک باید منتقل کند |

ملاحظات امنیتیِ کد:

- JWT در کوکی `httpOnly` + `sameSite: strict`؛ rate limit عمومی و اختصاصی (`rateLimiter.js`)؛ `express.json` با سقف ۱۰۰kb؛ helmet با CSP؛ پیام خطای یکسان برای OTP (افشا نکردن وجود کاربر).
- sourcemap فرانت `hidden` است (برای آپلود دستی به Sentry، بدون لینک در باندل).
- وب‌هوک تلگرام با `TELEGRAM_WEBHOOK_SECRET` احراز می‌شود.
- ادمین ارشد فقط از `ADMIN_PHONES`؛ تغییر نقش و حذف کاربر فقط دستِ ارشد؛ همه‌ی اقدام‌های ادمین در `AuditLog`.
- ⚠️ **ریسک فعلی:** کد OTP در لاگ چاپ می‌شود → دسترسی به لاگ Railway = دسترسی به هر حساب.
- ⚠️ هرگز جزئیات فنی، مسیر فایل یا نام مدل دیتابیس به کاربر نشان داده نشود (حالت خطا).
- ⚠️ هوش مصنوعیِ کمکی (Claude) در این محیط اجازه‌ی خواندن/نوشتن روی دیتابیس تولید را ندارد؛ هر DDL روی تولید را مالک دستی اجرا می‌کند.

---

## 12. برنامه‌ی ادامه‌ی توسعه

### اولویت ۰ — همین حالا

| # | کار | وابستگی | چه کسی |
|---|---|---|---|
| 0.1 | بررسی داشبورد Railway: اپ، Postgres، دامنه، صورت‌حساب | دسترسی حساب | مالک |
| 0.2 | بازگرداندن سایت طبق ۸.۵ (یا تصمیم آگاهانه به خاموش ماندن) | 0.1 | مالک + توسعه‌دهنده |
| 0.3 | گرفتنِ بکاپ از Postgres (`pg_dump`) و نگهداری بیرون از Railway — تا حالا هیچ بکاپی در مخزن یا روی ماشین نیست | 0.1 | مالک |
| 0.4 | `setup-webhook.mjs` و چک `/api/health` | 0.2 | توسعه‌دهنده |

### اولویت ۱ — پیش از باز کردن سایت به عموم

1. **تحویل کد ورود:** یا موجودیِ Telegram Gateway شارژ شود (`checkSendAbility` برای تست)، یا یک درگاه پیامک ایرانی واقعاً پیاده‌سازی شود (جایش در `authService.sendOtp` بعد از مسیر تلگرام است). سپس `SMS_API_KEY=temp` حذف و **چاپِ کد در لاگ در تولید برداشته شود**.
2. به‌روزرسانی `README.md`، `DEPLOY.md`، `.env.example` (حذف n8n و `ADMIN_TEST_CLEANUP`) و اعداد کهنه‌ی `CLAUDE.md`.
3. سیاست بکاپ خودکار دیتابیس.

### اولویت ۲ — محصول

4. **دوره‌ی استاد مهدی:** محتوای واقعی، ادمینِ سطح‌بندی‌شده برای مهدی (زیرساخت scopes آماده است)، ساخت تمرین با یک دکمه در سه حالت (از عکس چارت، از بازه‌ی واقعی، از توضیح)، و **نمره‌دهیِ دقیق و مستدل** (مالک می‌خواهد با هم طراحی شود — اول بپرس).
5. درگاه پرداخت (اکنون فعال‌سازی دستی؛ محدودیت‌ها یک‌جا در `plans.js`).

### اولویت ۳ — رشد

6. سئو: بررسی Search Console برای ۸ صفحه‌ی سطح دوم؛ بعد بلندتر کردن صفحه‌ی فرود (۶۷ کلمه‌ی بدون JS) و دو صفحه‌ی تعاملی؛ CNAME برای `www`؛ سپس نسخه‌ی انگلیسی/hreflang، بک‌لینک، اندازه‌گیری رتبه.
7. **ویدئوی اینستاگرام** (طرح چهارگامی توافق‌شده): ۱) فقط متن و کپشن ۲) FFmpeg + صدای فارسی بدون Veo ۳) Veo فقط برای پس‌زمینه ۴) انتشار خودکار.
   تصمیم‌های باز مالک: سقف بودجه‌ی Veo، صدا (Azure fa-IR یا ElevenLabs)، تصویر ثابت هوگو.
   ⚠️ هوگو به Veo سپرده نشود (چهره ثابت نمی‌ماند) — لایه‌ی PNG در FFmpeg.
   ⚠️ دسترسی `instagram_business_content_publish` نیاز به App Review دارد؛ طولانی‌ترین مسیر — زودتر شروع شود.
   ~۶۰٪ خط لوله در `server/services/marketing/*` آماده است: پلتفرم دوم اضافه شود، نه سیستم جدید.

### اولویت ۴ — بدهی فنی

8. بازطراحی پنل ادمین (نیاز به دیتابیس محلی + ورود برای دیدن؛ طراحی کور نکن).
9. باندل اولیه زیر ۱۸۰ kB.
10. تایمر بی‌فعالیتی برای `journey_idle`/`idle_nudge`.
11. شاخه‌های قدیمیِ ادغام‌شده را مرتب کن (پیوست الف) — فقط با هماهنگی مالک.

### پروژه‌های جانبی (نه بخشی از گلدمی)

- بات سیگنال `newmecapital` (مخزن جدا، کد محلی در `Desktop/newcapital`). **گلدمی برای آن فقط‌خواندنی است**؛ کد را می‌شود کپی کرد ولی گلدمی نباید به خاطر آن تغییر کند مگر با اجازه‌ی صریح مالک.

---

## 13. نکات مهم برای جانشین

### فنی

1. **تیلویند ۴ است، `tailwind.config` ندارد.** توکن‌ها در `@theme` داخل `src/index.css`؛ هر `--color-X` کلاس `text-X/bg-X/border-X` می‌سازد. نام‌های رزرو (`xs sm base lg xl…`, `left right center…`, `wrap nowrap…`) را هرگز توکن رنگ نکن. بعد از افزودن توکن، دستور چک در CLAUDE.md را اجرا کن.
2. `text-gray-500` کنتراست ۳.۷ دارد؛ `text-muted` بزن. روی دکمه‌ی پرِ طلایی متن **تیره**.
3. کامنت JSX (`{/* */}`) درست بعد از `return (` یا `&& (` دو فرزند می‌سازد و بیلد را می‌شکند (پنج بار در یک نشست اتفاق افتاد).
4. `lazy()` فقط صفحه را عقب می‌اندازد نه کتابخانه‌اش را؛ برای ثابت‌ها از کتابخانه‌های سنگین `import type` یا مقدار خام.
5. در `server/` هیچ‌وقت `import.meta.url` یا `__dirname` برای مسیر فایل؛ همیشه `process.cwd()`.
6. تطبیق زیررشته در فارسی خطرناک است؛ مرز کلمه.
7. `wc -w` متن فارسی را در Git Bash غلط می‌شمارد؛ `awk '{n+=NF} END{print n}'`.
8. checkout به کامیت قدیمی روی ویندوز حروف نام فایل را عوض می‌کند (فایل‌سیستم غیرحساس به حروف).
9. یک `postcss.config.js` سرگردان روی Desktop مالک هست؛ کامیت‌های پیش از `postcss.config.cjs` با آن بیلد نمی‌شوند.
10. افزونه‌ی کروم وقتی پنجره پشت است rAF را متوقف می‌کند → انیمیشن‌ها وسط راه یخ می‌زنند؛ این باگ سایت نیست.
11. `TaskStop`/kill روی دستورِ پایپ‌شده فقط wrapper را می‌کشد؛ node زنده می‌ماند.
12. تلگرام فقط یک `reply_markup` می‌پذیرد (کیبورد دائمی **یا** دکمه‌ی شیشه‌ای).
13. هر کامپوننت داده‌محور چهار حالت دارد: پر، خالی (دعوت به اقدام)، بارگذاری (`src/ui/Loading.tsx`)، خطا (چه شد + تقصیر که + حالا چه کند).
14. هر نوار نسبت، مقیاسش را از داده می‌گیرد، نه از عدد ثابت.
15. جشنی که از مقایسه‌ی داده تشخیص داده می‌شود: اولین مشاهده فقط پایه است (ref، نه state).

### فرایندی

16. **بیلد سبز ≠ رابط سالم.** بعد از هر تغییر بصری سایت را باز کن.
17. اگر رسم‌های چارت پاک شدند یا تور از اول شروع شد، یک ref اشتباه جابه‌جا شده — برگرد و با احتیاط دوباره.
18. نواحی حساس (رسم چارت، onboarding/`journeyDoneRef`، تور، WebSocket/`userState`، اولویت واکنش هوگو): **همیشه اول برنامه بده.**
19. هرگز `npm test` یا اسکریپت seed را با `DATABASE_URL` تولید اجرا نکن.
20. مالک فارسی حرف می‌زند و صراحت می‌خواهد: مخالفتت را بگو، تعریفِ بی‌جا نکن، وقتی مطمئن نیستی بگو.
21. بازخوردهای تکراری مالک درباره‌ی طراحی: «خیلی کارتیه» (جعبه را بردار)، «معنی نمی‌ده» (حرکتی که پیام ندارد حذف شود)، «تغییری حس نکردم» (تغییر باید دیده شود).

---

## 14. راهنمای تحویل پروژه به توسعه‌دهنده یا هوش مصنوعی جدید

### گام ۱ — بخوان (به این ترتیب)

1. **همین سند** — کامل.
2. **`CLAUDE.md`** — قوانین الزامی سیستم طراحی، نواحی حساس و سوابق فازها. برای هر هوش مصنوعیِ دیگر هم معتبر است (اگر ابزارت فایل دیگری می‌خواند، مثلاً `AGENTS.md` یا `.cursorrules`، محتوای CLAUDE.md را آنجا ارجاع بده).
3. `tests/README.md` و `tests/localTestDb.js` — قبل از اجرای هر تستی.
4. `railway.json`، `package.json`، `.env.example`.
5. `server/index.js` (ترتیب middleware و route، تایمرها، WebSocket).
6. `src/App.tsx` و `src/router.ts`.
7. `prisma/schema.prisma`.
8. بر حسب کار: `docs/OBSERVABILITY.md`، `docs/CONTENT_MANAGEMENT.md`، `docs/MARKETING_AUTOMATION.md` (فقط بخش ۱ تا ۴ و ۱۰ به بعد معتبر).

### گام ۲ — بررسی کن

```bash
git fetch --all --prune && git status -sb && git log --oneline -10 origin/main
npm ci
npm test               # انتظار: 0 fail (تست‌های DB بدون دیتابیس محلی skip می‌شوند)
npx tsc --noEmit       # انتظار: بدون خروجی
npm run build
curl -s https://goldemy.org/api/health    # آیا سایت برگشته؟
```

اگر هر کدام با این سند نخواند، اول ببین چه چیزی بعد از ۱۱ نوامبر ۲۰۲۶ عوض شده (`git log --since=2026-11-11`).

### گام ۳ — محیط امن بساز

دیتابیس محلی (Postgres یا PGlite، بخش ۷.۳) با `DATABASE_URL` ِ localhost، `NODE_ENV=development`، و یک `ADMIN_PHONES` ساختگی. با DB محلی تست‌ها کامل اجرا می‌شوند.

### گام ۴ — هرگز بدون هماهنگی با مالک

- ❌ push مستقیم به `main` (هر push دیپلوی تولید است) — همیشه شاخه + PR.
- ❌ اجرای هر چیزی روی دیتابیس تولید، تغییر غیرافزایشی اسکیما بدون SQL دستی، افزودن `--accept-data-loss`.
- ❌ تغییر/حذف متغیرهای Railway، تنظیمات DNS/Cloudflare، وب‌هوک تلگرام.
- ❌ حذف شاخه‌ها، `push --force`، بازنویسی تاریخچه.
- ❌ باز کردن سایت به عموم یا برداشتن `SMS_API_KEY=temp` (مالک عمداً سایت را بسته نگه داشته).
- ❌ افزودن دستورهای برگشت‌ناپذیر به بات تلگرام، انتشار خودکار اینستاگرام.
- ❌ تغییر ساختار رسم‌های چارت، تور، onboarding، WebSocket بدون برنامه‌ی مکتوب.
- ❌ برگرداندن `layout.tsx`، رنگ `#ffd700`، رقم فارسی، «ت» مخفف، «شما».
- ❌ سست کردن هر تست نگهبان (localTestDb، initialBundle، chartTokens، hugoTourState، telegramCommands).
- ❌ تغییر گلدمی به خاطر بات سیگنال.

### گام ۵ — چطور بدون آسیب جلو بروی

1. برای هر کار، شاخه‌ی تازه از `origin/main`.
2. پیش از کد، اگر به ناحیه‌ی حساس می‌خورد، برنامه را بنویس و تأیید بگیر.
3. تغییرِ کوچک و قابل‌برگشت؛ برای هر باگ اول تستی بنویس که قرمز شود.
4. `npm test` + `tsc` + `build` + **باز کردن صفحه** (با `--lang=fa`، viewport ‏1536×647 و موبایل).
5. در PR بنویس چه شد، چرا، و چطور دیدی که کار می‌کند.
6. اگر درسِ تازه‌ای یاد گرفتی که نفر بعد نباید دوباره کشفش کند، آن را به `CLAUDE.md` و همین سند اضافه کن و تاریخ بالای این سند را عوض کن.

---

## پیوست الف — شاخه‌ها

وضعیت در ۱۱ نوامبر ۲۰۲۶: **همه‌ی ۷۷ شاخه هم محلی و هم در گیت‌هاب‌اند و با هم یکسان‌اند** (هیچ شاخه‌ای جلو یا عقب نیست).

| شاخه | وضعیت |
|---|---|
| `main` | تولید؛ `94d84c3` |
| `docs/master-documentation` | همین سند |
| `polish/live-site` | در main ادغام شده (`a1dbe86`)؛ هم‌تراز با `ee3281b` |
| `feat/admin-roles` | یک کامیت (`f583e9a`) که محتوایش با نامِ دیگری (`f81961e`، PR #115) در main هست |
| `feature/ghost-trade-emotion-checkin` | یک کامیت اضافه: `DESIGN-AUDIT.md` (ممیزی طراحی ۲۳ اوت) — **در main نیست**؛ ارزش تاریخی دارد |
| `design/layout-flat` · `feat/marketing-direct-publish` · `feat/telegram-admin-commands` · `feat/telegram-notify` · `feat/telegram-otp` · `perf/loadtest-round3` · `ui/a11y-floor` | کاملاً در main؛ ۱۱ نوامبر برای کامل بودن آرشیو به گیت‌هاب push شدند |
| `claude/*` · `codex/*` · `agent/*` · `sandbox/*` · `design/*` · `seo/*` · `fix/*` · `perf/*` · `feature/*` · `railway/fix-deploy-f11613` | شاخه‌های PRهای ادغام‌شده یا رهاشده؛ نگه داشته شده‌اند |

کامیت `fdbe600` (فاز ۰ `layout.tsx`) روی هیچ شاخه‌ای نیست و ممکن است با `git gc` از بین برود — عمداً.

## پیوست ب — فایل‌هایی که عمداً در گیت‌هاب نیستند

| فایل/پوشه | چرا نیست | چه کنی |
|---|---|---|
| `.env` | اسرار | از Railway / `.env.example` بازسازی کن |
| `node_modules/` · `dist/` · `graphify-out/` | تولیدی | `npm ci` · `npm run build` · `graphify` |
| `vite.devproxy.local.config.ts` | در `.git/info/exclude` | محتوایش پایین آمده |
| `hugo-lab.html` · `src/hugo-lab.tsx` · `pattern-preview.html` · `canvas-test.html` | آزمایشگاه‌های محلیِ طراحی (در `.git/info/exclude`) | لازم نیستند |
| `c56676fc-…webp` در ریشه | اسکرین‌شاتِ یک واچ‌لیستِ کریپتو، بی‌ربط به گلدمی (احتمالاً برای بات سیگنال) | commit نشد |
| حافظه‌ی نشست‌های Claude (`~/.claude/projects/.../memory/`) | بیرون از مخزن | **همه‌ی محتوای مهمش در همین سند آمده** |

`vite.devproxy.local.config.ts` (برای اجرای Vite جلوی سرور واقعی):

```ts
import base from './vite.config';
import { mergeConfig, type Plugin } from 'vite';

// وقتی پنجره‌ی مرورگرِ خودکار پنهان است rAF اجرا نمی‌شود؛ این‌جا با تایمر جایگزین می‌شود.
const unfreezeAnimations: Plugin = {
  name: 'local-unfreeze-raf',
  transformIndexHtml(html) {
    return html.replace('<head>', `<head><script>
      (function () {
        var raf = window.requestAnimationFrame.bind(window);
        var caf = window.cancelAnimationFrame.bind(window);
        window.requestAnimationFrame = function (cb) {
          if (document.visibilityState !== 'hidden') return raf(cb);
          return -setTimeout(function () { cb(performance.now()); }, 16);
        };
        window.cancelAnimationFrame = function (id) { id < 0 ? clearTimeout(-id) : caf(id); };
      })();
    </script>`);
  },
};

export default mergeConfig((base as any)({ mode: 'development', command: 'serve' }), {
  plugins: [unfreezeAnimations],
  server: {
    host: '127.0.0.1', port: 5174, strictPort: true,
    proxy: {
      '/api': { target: 'http://127.0.0.1:3000', changeOrigin: false },
      '/ws': { target: 'ws://127.0.0.1:3000', ws: true },
    },
  },
});
```

## پیوست ج — اسنادِ دیگرِ مخزن و میزانِ اعتبارشان

| فایل | اعتبار |
|---|---|
| `CLAUDE.md` | ✅ معتبر و الزامی (فقط چند عدد کهنه: تعداد تست، خطوط App.tsx) |
| `docs/OBSERVABILITY.md` | ✅ |
| `docs/CONTENT_MANAGEMENT.md` | ✅ |
| `docs/MARKETING_AUTOMATION.md` | 🟡 بخش‌های ۱–۴ و «تأیید از داخل تلگرام» درست؛ بخش‌های n8n کهنه |
| `docs/question-bank.md` · `tests/README.md` | ✅ |
| `DEPLOY.md` | 🟡 روال کلی درست، ولی فهرست متغیرها ناقص و «حاج مرتضی» قدیمی است — از بخش ۸ همین سند استفاده کن |
| `.migration-info.md` | تاریخی |
| `README.md` · `metadata.json` | ❌ باقی‌مانده‌ی Google AI Studio |
