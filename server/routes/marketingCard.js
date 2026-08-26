/**
 * Goldemy — تصویرِ کارتِ یک پستِ مارکتینگ
 *
 * ⚠️ عمداً عمومی و بدونِ احراز هویت: تلگرام خودش این آدرس را باز می‌کند تا
 * عکس را بگیرد و هیچ کوکی یا هدری از ما ندارد. محتوایش هم چیزی است که قرار
 * است همین حالا در یک کانالِ عمومی منتشر شود — پس رازی در کار نیست.
 *
 * ⚠️ ولی *فهرست* نمی‌دهد: فقط با شناسه‌ی دقیقِ یک محتوا کار می‌کند. حدس زدنِ
 * cuid عملاً ممکن نیست، پس این آدرس راهی برای مرور کردنِ پیش‌نویس‌ها نیست.
 *
 * ⚠️ ذخیره نمی‌شود. رندر حدودِ ۳۰ میلی‌ثانیه است و کارت باید همیشه با متنِ
 * فعلیِ محتوا بخواند — اگر ادمین متن را ویرایش کند و تصویرِ قدیمی کش شده باشد،
 * پستی منتشر می‌شود که عکس و متنش دو چیزِ متفاوت می‌گویند.
 */

import express from 'express';
import prisma from '../config/db.js';
import { renderCard, CARD_SIZES } from '../services/marketing/cardRenderer.js';
import { CONTENT_TYPE_LABEL } from '../services/marketing/contentTypes.js';
import { marketSnapshot } from '../services/marketing/marketSnapshot.js';

/** فقط این نوع‌ها کادرِ قیمت می‌گیرند — «نکته‌ی هوگو» با یک عدد ربطی ندارد. */
const PRICE_TYPES = new Set(['MARKET_NEWS', 'GOLDEMY_STATS']);

export default function createMarketingCardRoutes() {
  const router = express.Router();

  router.get('/:contentId.png', async (req, res) => {
    try {
      const size = req.query.size === 'instagram' ? 'instagram' : 'telegram';
      const content = await prisma.marketingContent.findUnique({
        where: { id: req.params.contentId },
        select: { title: true, body: true, type: true },
      });
      if (!content) return res.status(404).end();

      // ⚠️ `gram`، نه `oracle.gold.value`. آن یکی دلار بر اونس است و کارت
      // زیرش نوشته بود «تومان بر گرم» — چهار مرتبه‌ی بزرگی خطا، روی تصویری
      // که قرار بود در کانالِ عمومی منتشر شود.
      const png = renderCard({
        size,
        kicker: CONTENT_TYPE_LABEL[content.type] || null,
        title: content.title || '',
        body: content.body || '',
        price: PRICE_TYPES.has(content.type) ? marketSnapshot().gram : null,
      });

      res.set('Content-Type', 'image/png');
      // ⚠️ کشِ کوتاه، نه بلند: تلگرام تصویر را یک بار می‌گیرد و خودش نگه می‌دارد،
      // ولی اگر ادمین متن را عوض کند نباید ساعت‌ها تصویرِ قدیمی سرو شود.
      res.set('Cache-Control', 'public, max-age=60');
      return res.send(png);
    } catch (err) {
      console.error('[card] رندر ناموفق', err?.message);
      return res.status(500).end();
    }
  });

  return router;
}

/** آدرسِ مطلقِ کارت — تلگرام آدرسِ نسبی را نمی‌فهمد. */
export function cardUrl(contentId, size = 'telegram') {
  const base = (process.env.PUBLIC_URL || '').replace(/\/$/, '');
  if (!base) return null; // بدونِ دامنه‌ی عمومی، تلگرام نمی‌تواند تصویر را بگیرد.
  const suffix = size === 'instagram' ? '?size=instagram' : '';
  return `${base}/api/card/${contentId}.png${suffix}`;
}

export { CARD_SIZES };
