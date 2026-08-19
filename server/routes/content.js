/**
 * Goldemy — محتوای عمومیِ ادمین‌قابل‌ویرایش
 *
 * بدون احراز هویت و فقط‌خواندنی — دقیقاً مثل /api/announcement، چون صفحاتی
 * مثل پابرگ و هدر پیش از ورود هم دیده می‌شوند. فقط namespaceهای رجیستری‌شده
 * پاسخ می‌گیرند؛ بقیه ۴۰۴.
 */

import { Router } from 'express';
import { resolvePublicContent } from '../services/siteContent.js';
import { NAMESPACES } from '../services/siteContentRegistry.js';

const router = Router();

router.get('/:namespace', async (req, res) => {
  const { namespace } = req.params;
  if (!NAMESPACES.includes(namespace)) {
    return res.status(404).json({ error: 'یافت نشد.' });
  }
  try {
    const items = await resolvePublicContent(namespace);
    res.json({ namespace, items });
  } catch {
    // این مسیر هیچ‌وقت نباید صفحه‌ی کاربر را بشکند؛ خالی یعنی «همه‌چیز پیش‌فرض».
    res.json({ namespace, items: {} });
  }
});

export default router;
