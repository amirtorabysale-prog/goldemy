# راهنمای استقرار گلدِمی روی پلتفرم ریلوِی (Railway Deployment Guide)

این سند راهنمای گام‌به‌گام برای راه‌اندازی و استقرار سامانه شبیه‌ساز معاملات طلای آبشده (Goldemy) روی پلتفرم ابری **Railway** است.

This document provides a step-by-step guide for deploying and launching the Melted Gold Trading Simulator (Goldemy) on the **Railway** cloud platform.

---

## 🇮🇷 راهنمای استقرار (فارسی)

پروژه برای اجرای مستقیم در محیط‌های ابری تولیدی (Production) بهینه‌سازی شده است. تمام تنظیمات لازم به لطف فایل پیکربندی `railway.json` و اسکریپت‌های توکار `package.json` به صورت کاملاً خودکار شناسایی و اجرا می‌شوند.

### نیازمندی‌ها
1. یک حساب کاربری در پلتفرم [Railway](https://railway.app).
2. یک مخزن (Repository) در گیت‌هاب حاوی کدهای این پروژه.
3. کلید اختصاصی هوش مصنوعی گوگل (اختیاری برای فعال‌سازی مربی معاملاتی هوشمند): `GEMINI_API_KEY`.

### مراحل استقرار گام‌به‌گام

#### ۱. انتقال کدها به گیت‌هاب (Push to GitHub)
کدهای پروژه خود را به یک مخزن گیت‌هاب منتقل کنید:
```bash
git init
git add .
git commit -m "feat: goldemy production-ready configuration for railway"
git remote add origin <your-github-repo-url>
git branch -M main
git push -u origin main
```

#### ۲. ایجاد پروژه جدید در Railway
1. وارد پنل کاربری خود در Railway شوید.
2. روی دکمه **New Project** کلیک کنید.
3. گزینه **Deploy from GitHub repo** را انتخاب کرده و مخزن گیت‌هاب پروژه را متصل کنید.

#### ۳. تعریف متغیرهای محیطی (Environment Variables)
پس از انتخاب مخزن، به تب **Variables** در پنل پروژه خود در Railway رفته و متغیرهای زیر را تعریف کنید:

| متغیر (Variable) | مقدار (Value) | توضیحات (Description) |
| :--- | :--- | :--- |
| `NODE_ENV` | `production` | فعال‌سازی حالت اجرایی توزیع‌شده و بهینه شده |
| `GEMINI_API_KEY` | `کلید_API_شما` | کلید دسترسی به هوش مصنوعی گوگل برای فعال‌سازی بخش تحلیل‌گر و مربی معاملاتی (حاج مرتضی) |
| `SUPPORT_TELEGRAM_USERNAME` | `@your_support_id` | آیدی تلگرامی که کاربران عکس/فیلمِ گزارش مشکل را برایش می‌فرستند |

> 💡 **توجه:** پلتفرم Railway متغیر پورت `PORT` را به طور خودکار به برنامه تزریق می‌کند و سرور Express بومی ما آن را مستقیماً دریافت و روی هاست `0.0.0.0` گوش می‌دهد. نیازی به تعریف دستی آن نیست.

#### ۴. اجرای نهایی و نظارت
Railway به صورت خودکار پروژه را بر اساس ساختار **Nixpacks** بیلد می‌کند:
- اسکریپت بیلد فرانت‌اند و بک‌اند هم‌زمان اجرا می‌شوند (`npm run build`).
- خروجی‌های بهینه‌سازی شده در پوشه `dist` قرار می‌گیرند.
- سرور پرسرعت وب با فرمان `npm start` در بستر امن HTTPS اجرا می‌شود.

پس از پایان فرآیند بیلد، لینک دامنه اختصاصی خود را از تب **Settings** دریافت کنید.

---

## 🇬🇧 English Deployment Guide

The project is fully optimized for production environments. Thanks to `railway.json` and pre-configured production scripts in `package.json`, deployment is completely automated.

### Prerequisites
1. A [Railway](https://railway.app) account.
2. A GitHub repository containing this codebase.
3. A Google AI API key (optional, for activating the AI mentor): `GEMINI_API_KEY`.

### Step-by-Step Deployment Steps

#### 1. Push to GitHub
Initialize your repository and push the codebase to GitHub:
```bash
git init
git add .
git commit -m "feat: goldemy production-ready configuration for railway"
git remote add origin <your-github-repo-url>
git branch -M main
git push -u origin main
```

#### 2. Create a New Railway Project
1. Log in to your Railway dashboard.
2. Click **New Project** and choose **Deploy from GitHub repo**.
3. Select your GitHub repository.

#### 3. Configure Environment Variables
Go to the **Variables** tab of your service in Railway and add the following variables:

| Variable | Value | Description |
| :--- | :--- | :--- |
| `NODE_ENV` | `production` | Activates optimized production builds and static asset serving |
| `GEMINI_API_KEY` | `YOUR_API_KEY` | Required to power Haj Morteza (AI Gold Market Mentor) |
| `SUPPORT_TELEGRAM_USERNAME` | `@your_support_id` | Telegram ID users send issue-report screenshots/videos to |

> 💡 **Note:** The `PORT` variable is automatically assigned and injected by Railway. Our Express server binds dynamically to this port on host `0.0.0.0`. No manual setup is needed for the port.

#### 4. Automatic Build and Launch
Railway will automatically detect the codebase and compile the application:
1. It installs production and development dependencies (`npm install`).
2. It executes the unified build command (`npm run build`), compiling the React SPA into static assets and bundling the server with `esbuild` to CJS.
3. It launches the compiled server using `npm start`.

You can generate a public domain for your application via the **Settings** tab in your Railway service dashboard.
