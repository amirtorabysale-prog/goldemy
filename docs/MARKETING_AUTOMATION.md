# مرکز بازاریابی هوشمند (Telegram)

سیستم داخلیِ گلدمی برای تولید، تأیید، زمان‌بندی و انتشارِ محتوای فارسی در چند کانالِ تلگرام. Goldemy مالکِ داده و منطق است؛ n8n فقط orchestration (زمان‌بندیِ اجرا، ارسال به تلگرام، تلاشِ مجدد، گزارشِ تحویل) را انجام می‌دهد.

## ۱. معماری

```
Goldemy Admin
  ↓
Content Database (MarketingChannel / MarketingContent / MarketingPlanItem / MarketingSetting)
  ↓
AI Content Generator (Gemini — server/services/marketing/contentGenerator.js)
  ↓
Approval Queue («صف انتشار» در پنل ادمین)
  ↓
Scheduler (server/services/marketing/scheduler.js — تیکِ ۶۰ثانیه‌ای در server/index.js)
  ↓
n8n Webhook  →  Telegram Bot  →  Telegram Channel
  ↓ (Callback)
Goldemy (POST /api/internal/marketing/publish-result)
```

فایل‌های اصلی:

- **`prisma/schema.prisma`** — مدل‌های `MarketingChannel`, `MarketingContent`, `MarketingPlanItem`, `MarketingSetting`.
- **`server/services/marketing/*`** — تمام منطق: تولید محتوا، بررسیِ کیفیت، اعتبارسنجیِ کانال، فرمتِ تلگرام، UTM، صف/زمان‌بند، برنامه‌ریزِ روزانه.
- **`server/routes/marketing.js`** — API ادمین، زیرِ `/api/admin/marketing/*` (پشتِ همان `requireAdmin` که کلِ پنل ادمین دارد).
- **`server/routes/marketingCallback.js`** — `POST /api/internal/marketing/publish-result`، مسیرِ سرور-به-سرور برای n8n (نه برای مرورگر).
- **`src/pages/admin/MarketingCenter.tsx`** — تبِ «مرکز بازاریابی هوشمند» در پنل ادمین.
- **`automation/n8n/goldemy-telegram-publisher.json`** — ورک‌فلوی قابل‌Import برای n8n.

### چرا توکنِ بات هیچ‌جای Goldemy نیست

Goldemy هرگز مستقیم به Telegram API وصل نمی‌شود — همیشه از طریق n8n. توکنِ باتِ تلگرام فقط داخلِ **Credential Store خودِ n8n** ذخیره می‌شود (رمزگذاری‌شده با `N8N_ENCRYPTION_KEY`). بینِ Goldemy و n8n فقط یک Secretِ اشتراکی (`N8N_WEBHOOK_SECRET`) رد و بدل می‌شود که هویتِ درخواست را تأیید می‌کند، نه هویتِ بات را.

⚠️ این یک بات کاملاً جداست از باتِ هشدارِ حوادثِ بحرانی (`TELEGRAM_BOT_TOKEN`/`TELEGRAM_ALERT_CHAT_ID` در `docs/OBSERVABILITY.md`) — آن‌جا Goldemy مستقیم به تلگرام پیام می‌فرستد چون فقط برای هشدارِ داخلی به یک نفر است؛ اینجا چون قرار است چند کانالِ عمومی مدیریت شود و n8n مسئولِ ارسال/retry/گزارش است، معماری فرق می‌کند.

## ۲. ساختِ بات تلگرام (BotFather)

شما (ادمین) این کار را دستی انجام می‌دهید — هیچ توکنی از قبل در کد نیست:

1. در تلگرام به [@BotFather](https://t.me/BotFather) پیام بده.
2. دستورِ `/newbot` را بزن، یک نام و یک یوزرنیمِ منحصربه‌فرد (باید به `bot` ختم شود) بده.
3. BotFather یک توکن می‌دهد — مثل `123456789:AAExampleTokenDoNotUseThisOne`. **این توکن را جایی جز n8n وارد نکن.**

## ۳. ادمین‌کردنِ بات روی هر کانال

برای هر کانالی که می‌خواهی گلدمی در آن منتشر کند:

1. وارد کانال شو → تنظیمات → مدیران (Administrators) → افزودنِ مدیر.
2. باتی را که ساختی جست‌وجو و اضافه کن.
3. حداقل اجازه‌ی **ارسالِ پیام (Post Messages)** را فعال کن.

## ۴. پیدا کردنِ Chat ID هر کانال

چند روش:

- ساده‌ترین: پیامی در کانال بفرست، سپس این آدرس را باز کن (به‌جای `<TOKEN>` توکنِ باتت را بگذار):
  `https://api.telegram.org/bot<TOKEN>/getUpdates`
  در پاسخِ JSON دنبالِ `"chat":{"id": -100XXXXXXXXXX, ...}` بگرد. کانال‌های عمومی معمولاً با `-100` شروع می‌شوند.
- اگر کانال یوزرنیمِ عمومی دارد (`@your_channel`)، بعضی وقت‌ها همان `@your_channel` هم به‌عنوانِ chat id در Telegram Bot API کار می‌کند — ولی عددِ عددی (`-100...`) همیشه مطمئن‌تر است.

این عدد را در فرمِ «کانال تازه» در پنل ادمین (`telegramChatId`) وارد کن.

## ۵. دیپلویِ n8n روی Railway

n8n هنوز روی زیرساختِ فعلی نصب نیست. یک سرویسِ **جدا** بساز (نه داخلِ همین سرویسِ Goldemy):

1. در همان پروژه‌ی Railway، **New Service → Deploy from Docker Image** بزن و `n8nio/n8n:latest` را وارد کن (یا از Railway Template Store اگر «n8n» موجود بود استفاده کن).
2. یک **Postgres** جدا برای n8n اضافه کن (پلاگینِ Postgres در Railway) — n8n با SQLite هم کار می‌کند ولی روی یک پلتفرمِ Ephemeral مثلِ Railway، دیتای workflow را بدونِ دیسکِ پایدار از دست می‌دهی؛ Postgres را پیکربندی کن تا state واقعاً پایدار بماند.
3. متغیرهای محیطیِ n8n (نمونه):
   ```
   N8N_ENCRYPTION_KEY=<یک رشته‌ی تصادفیِ بلند — این تنها بار تولید می‌شود و هرگز عوض نشود>
   N8N_HOST=<دامنه‌ی عمومیِ سرویسِ n8n روی Railway>
   N8N_PROTOCOL=https
   WEBHOOK_URL=https://<دامنه‌ی n8n>/
   GENERIC_TIMEZONE=Asia/Tehran
   TZ=Asia/Tehran
   DB_TYPE=postgresdb
   DB_POSTGRESDB_HOST=<از پلاگین Postgres>
   DB_POSTGRESDB_PORT=<...>
   DB_POSTGRESDB_DATABASE=<...>
   DB_POSTGRESDB_USER=<...>
   DB_POSTGRESDB_PASSWORD=<...>
   N8N_WEBHOOK_SECRET=<همان مقداری که در Goldemy هم گذاشتی>
   GOLDEMY_CALLBACK_URL=https://<دامنه‌ی عمومیِ Goldemy روی Railway>
   ```
   ⚠️ `N8N_WEBHOOK_SECRET` و `GOLDEMY_CALLBACK_URL` متغیرهای استانداردِ خودِ n8n نیستند — این‌ها را ورک‌فلو (بخشِ بعد) با `$env.N8N_WEBHOOK_SECRET` و `$env.GOLDEMY_CALLBACK_URL` می‌خواند، پس باید دقیقاً با همین نام در Variables سرویسِ n8n تعریف شوند.
4. Railway یک دامنه‌ی عمومی برای سرویسِ n8n می‌سازد (تبِ Settings → Generate Domain) — همان را در `N8N_HOST`/`WEBHOOK_URL` استفاده کن.
5. بعد از بالا آمدنِ n8n، وارد UI آن شو، یک حسابِ ادمین بساز (n8n اولین بار همین را می‌خواهد).

## ۶. Import کردنِ ورک‌فلو

1. در n8n → Workflows → Import from File → فایلِ `automation/n8n/goldemy-telegram-publisher.json` را انتخاب کن.
2. روی نودِ **«Telegram — Send Message»** کلیک کن → یک Credential تازه از نوع Telegram بساز → توکنی که از BotFather گرفتی را همان‌جا وارد کن (نه جای دیگری).
3. چون n8n بعد از Import گاهی نسخه‌ی نودها را با نسخه‌ی نصب‌شده‌ی خودت هماهنگ می‌کند، هر نود را یک‌بار باز/بسته کن تا مطمئن شوی خطای «unrecognized node version» نیست.
4. ورک‌فلو را **Activate** کن (کلیدِ بالای صفحه).
5. آدرسِ Webhook نهایی چیزی شبیهِ این خواهد بود:
   `https://<دامنه‌ی n8n>/webhook/goldemy-telegram-publish`
   همین را در Goldemy به‌عنوانِ `N8N_TELEGRAM_WEBHOOK_URL` بگذار.

## ۷. متغیرهای محیطی (سمتِ Goldemy)

در `.env.example` (بخشِ «مرکز بازاریابی هوشمند»):

```
N8N_TELEGRAM_WEBHOOK_URL="https://<دامنه‌ی n8n>/webhook/goldemy-telegram-publish"
N8N_WEBHOOK_SECRET="<همان مقداری که در n8n هم گذاشتی>"
```

یک Secretِ تصادفیِ بلند بساز (مثلاً `openssl rand -hex 32`) و **دقیقاً همان مقدار** را هم در Variablesِ Goldemy روی Railway و هم در Variablesِ سرویسِ n8n بگذار — این دو باید همیشه یکی باشند، وگرنه هم فراخوانیِ Goldemy→n8n و هم Callbackِ n8n→Goldemy رد می‌شوند.

## ۸. تست اتصال

بعد از ساختِ یک کانال در پنل ادمین (تبِ «کانال‌ها»):

1. دکمه‌ی «تست اتصال» را بزن.
2. Goldemy بلافاصله «پیامِ تست فرستاده شد» می‌گوید — این فقط یعنی درخواست به n8n قبول شد، نه اینکه پیام حتماً رسیده.
3. چند ثانیه بعد، n8n نتیجه‌ی واقعی را به Callback گزارش می‌کند و وضعیتِ «اتصال» روی همان کانال به‌روز می‌شود (موفق/ناموفق + زمان). صفحه را رفرش کن یا دوباره وارد تبِ کانال‌ها شو تا وضعیتِ تازه را ببینی.
4. اگر ناموفق بود: اول چک کن باتْ ادمینِ کانال هست، سپس Executionsِ ورک‌فلو در n8n را باز کن تا خطای دقیق را ببینی.

## ۹. جریانِ انتشار

- **Manual**: AI فقط Draft می‌سازد؛ ادمین باید از صفِ انتشار دستی «انتشار الآن» بزند.
- **Approval** (پیش‌فرض): AI/برنامه‌ریز Draft می‌سازد → ادمین تأیید می‌کند → ادمین زمان‌بندی می‌کند (یا بلافاصله منتشر می‌کند) → در زمانِ تعیین‌شده، اسکجولرِ Goldemy (هر ۶۰ ثانیه) آن را claim کرده و به n8n می‌فرستد.
- **Full-Auto**: فقط برای `HUGO_TIP`, `PRODUCT_FEATURE`, `EDUCATIONAL` و فقط اگر امتیازِ کیفیت ≥ آستانه (۷۰) باشد؛ `MARKET_NEWS` **هرگز** خودکار منتشر نمی‌شود، صرف‌نظر از تنظیمِ کانال — این یک قفلِ کدی در `server/services/marketing/contentTypes.js` است.
- در همه‌ی حالت‌ها، اتوماسیون (زمان‌بندی/برنامه‌ریزِ خودکار) پشتِ کلیدِ سراسری **Marketing Automation ON/OFF** است؛ وقتی خاموش است، فقط اقدامِ دستیِ ادمین (با تأییدِ صریح در UI) می‌تواند چیزی منتشر کند.

## ۱۰. بازیابیِ خطا (Failure Recovery)

- اگر ارسال به n8n خودش شکست بخورد (شبکه/۵xx)، محتوا بلافاصله `FAILED` می‌شود.
- اگر تلگرام خودش شکست بخورد، n8n تا ۳ بار (با فاصله) دوباره امتحان می‌کند؛ اگر باز هم شکست خورد، Callbackِ شکست را به Goldemy می‌زند و محتوا `FAILED` می‌شود با `failureCode`/`failureMessage`.
- اگر Callback هیچ‌وقت نرسد (مثلاً n8n قطع بود)، هر محتوایی که بیش از ۵ دقیقه در `PUBLISHING` مانده باشد خودکار `FAILED (TIMEOUT)` می‌شود — تا برای همیشه در حالتِ معلق نماند.
- در تبِ «ناموفق» صفِ انتشار، دکمه‌ی «تلاشِ مجدد» محتوا را دوباره در صفِ زمان‌بندی‌شده (اکنون) می‌گذارد.

## ۱۱. امنیت

- توکنِ بات هیچ‌جای Goldemy (نه دیتابیس، نه env، نه فرانت‌اند) نیست — فقط در n8n.
- بینِ Goldemy و n8n یک Secretِ مشترک (`N8N_WEBHOOK_SECRET`) هم برای Goldemy→n8n (هدرِ `X-Goldemy-Automation-Secret`) و هم n8n→Goldemy (همان هدر روی Callback) بررسی می‌شود.
- `POST /api/internal/marketing/publish-result` idempotent است — اگر n8n به هر دلیلی Callback را دوبار بفرستد، پیامِ تلگرام دوبار ارسال نمی‌شود (کلید یکتایی، `contentId`، هرگز دوبار پردازش نمی‌شود).
- انتشار همیشه با یک claim اتمیک (`updateMany` روی status) قفل می‌شود — دو تیکِ هم‌زمانِ اسکجولر یا یک اقدامِ دستیِ هم‌زمان نمی‌تواند یک محتوا را دوبار بفرستد.
- همه‌ی مسیرهای ادمینِ مارکتینگ پشتِ همان `requireAdmin` (نقش از دیتابیس، نه از توکن) هستند که کلِ پنل ادمین دارد؛ هر عملیاتِ تغییردهنده در `AuditLog` ثبت می‌شود.
- کلیدِ سراسریِ Marketing Automation پیش‌فرض **خاموش** است — تا وقتی ادمین صریحاً روشنش نکند، هیچ پستِ زمان‌بندی‌شده یا خودکاری منتشر نمی‌شود.

## ۱۲. افزودنِ کانالِ تازه

1. در پنل ادمین → مرکز بازاریابی هوشمند → کانال‌ها → «کانال تازه».
2. باتِ گلدمی را به کانالِ تازه هم ادمین کن (بخشِ ۳) و Chat ID آن را پیدا کن (بخشِ ۴).
3. فرم را پر کن: نام، شناسه، Chat ID، موضوعِ اصلی، حالتِ انتشار (پیش‌فرض «تأییدی»)، حداکثر پست در روز، کلمات/موضوعاتِ ممنوع، CTA پیش‌فرض و غیره.
4. «تست اتصال» بزن تا مطمئن شوی درست وصل است.
5. اگر می‌خواهی این کانال در «برنامه‌ریزیِ محتوا» خودکار Draft بسازد، در تبِ «برنامه‌ریزی محتوا» برایش یک نوع‌محتوا به‌ازای هر روزِ هفته تعیین کن.

هیچ محدودیتی روی تعدادِ کانال نیست — معماری از ابتدا چندکاناله است.
