/**
 * Goldemy — شناسه‌ی نسخه‌ی فرانت‌اند
 *
 * از package.json خوانده می‌شود (Vite وارد کردنِ JSON را بومی پشتیبانی می‌کند)
 * تا با نسخه‌ی سرور (server/services/release.js) همیشه یکی بماند — یک منبع
 * حقیقت برای شماره‌ی نسخه، نه دو جای جداگانه که می‌توانند از هم عقب بیفتند.
 */
import pkg from '../../package.json';

export const APP_RELEASE = `goldemy@${pkg.version}`;
