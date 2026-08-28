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
import { renderCard, CARD_SIZES, hugoImage } from '../services/marketing/cardRenderer.js';
import { CONTENT_TYPE_LABEL } from '../services/marketing/contentTypes.js';
import { marketSnapshot } from '../services/marketing/marketSnapshot.js';
import { priceSeries } from '../services/marketing/priceHistory.js';

/** فقط این نوع‌ها کادرِ قیمت می‌گیرند — «نکته‌ی هوگو» با یک عدد ربطی ندارد. */
const PRICE_TYPES = new Set(['MARKET_NEWS', 'GOLDEMY_STATS']);

/**
 * کدام ژانر با کدام حالتِ هوگو.
 *
 * ⚠️ هوگو همه‌جا نمی‌آید. روی کارتِ خبری که نمودار و قیمت دارد، تصویرِ یک جغد
 * فقط جا را تنگ می‌کند و از عدد می‌دزدد. هوگو جایی می‌آید که *خودش* حرف
 * می‌زند — نکته، ریسک، روانشناسی، آموزش.
 */
/**
 * حالتِ هوگو برای هر ژانر.
 *
 * ⚠️ `hugoImage` نبودِ فایل را تحمل می‌کند و null برمی‌گرداند، پس اسمِ اشتباه
 * کارت را نمی‌شکند — فقط هوگو نمی‌آید. برای همین `tests/hugoMoods.test.js`
 * وجودِ هر فایل را جدا می‌سنجد.
 */
const HUGO_MOOD = {
  HUGO_TIP: 'thinking-pondering',
  RISK_MANAGEMENT: 'serious-stern',
  PSYCHOLOGY: 'suspicious-skeptical',
  EDUCATIONAL: 'focused-attentive',
  PRODUCT_FEATURE: 'excited-welcoming',
  ANNOUNCEMENT: 'waving-greeting',
  RELEASE_NOTE: 'victorious-celebrating',
  QUIZ: 'confused-puzzled',
  POLL: 'chatty',
  ENGAGEMENT: 'playful-wink',
};

/**
 * خبر، حالتش را از *جهتِ بازار* می‌گیرد.
 *
 * ⚠️ این تنها جایی است که تصویر معنیِ داده را می‌گوید، نه فقط تزئین است. و
 * دقیقاً برای همین باید محافظه‌کارانه باشد: حرکتِ کمتر از نیم درصد «خبر» نیست
 * و هوگو نباید برایش ذوق کند یا بترسد.
 */
const NEWS_MOOD = { up: 'joyful-laughing', down: 'melancholy-pitying', flat: 'focused-attentive' };

export function newsMood(changePercent) {
  if (changePercent == null || Math.abs(changePercent) < 0.5) return NEWS_MOOD.flat;
  return changePercent > 0 ? NEWS_MOOD.up : NEWS_MOOD.down;
}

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
      const withPrice = PRICE_TYPES.has(content.type);
      // نمودار فقط وقتی می‌آید که تاریخچه‌ی *واقعی* به اندازه‌ی کافی جمع شده
      // باشد. سریِ دو‌نقطه‌ای، نمودار نیست — یک خطِ گمراه‌کننده است.
      const { points, changePercent } = withPrice
        ? await priceSeries({ hours: 72 })
        : { points: [], changePercent: null };

      const png = renderCard({
        size,
        type: content.type,
        // ⚠️ چیدمان از شناسه می‌آید، پس همان محتوا همیشه همان کارت را می‌دهد —
        // پیش‌نمایشی که ادمین تأیید کرده با چیزی که منتشر می‌شود یکی می‌ماند.
        seedKey: req.params.contentId,
        kicker: CONTENT_TYPE_LABEL[content.type] || null,
        title: content.title || '',
        body: content.body || '',
        price: withPrice ? marketSnapshot().gram : null,
        series: points,
        changePercent,
        // خبر حالتش را از جهتِ بازار می‌گیرد؛ بقیه از ژانرشان.
        hugoDataUri: hugoImage(withPrice ? newsMood(changePercent) : HUGO_MOOD[content.type]),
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
