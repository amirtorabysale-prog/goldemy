/**
 * Goldemy — Portfolio & Order Rules
 *
 * تمام محاسبات مالی اینجا متمرکز شده‌اند تا یک نقطه‌ی حقیقت داشته باشند و قابل تست باشند.
 *
 * ⚠️ قانون بنیادی: هیچ عدد مالی‌ای از کلاینت پذیرفته نمی‌شود.
 *    قیمت اجرا همیشه از اوراکل سرور می‌آید. تنها چیزی که کاربر تعیین می‌کند
 *    نوع سفارش، حجم، و (اختیاری) سقف/کف قیمت قابل قبول است.
 */

/** موجودی اولیه‌ی هر حساب مجازی (تومان). */
export const INITIAL_RIAL_BALANCE = 250_000_000;

/**
 * واحد حجم: مثقال.
 * قیمتی که در محاسبات استفاده می‌شود «مظنه» است، یعنی بهای هر مثقال طلای آبشده.
 * هر مثقال برابر ۴٫۶۰۸۳ گرم است.
 */
export const GRAMS_PER_MESGHAL = 4.6083;

export const MIN_ORDER_AMOUNT = 0.1;
export const MAX_ORDER_AMOUNT = 1_000;

/** حجم سفارش تا دو رقم اعشار گرد می‌شود تا حجم‌های بی‌معنی ثبت نشود. */
export function normalizeAmount(raw) {
  const value = Number(raw);
  if (!Number.isFinite(value)) return null;
  return Math.round(value * 100) / 100;
}

/**
 * اعتبارسنجی سفارش. فقط نوع و حجم بررسی می‌شوند —
 * قیمت اصلاً ورودیِ کاربر نیست.
 */
export function validateOrder({ type, amount }) {
  if (type !== 'BUY' && type !== 'SELL') {
    return { ok: false, error: 'نوع سفارش نامعتبر است!' };
  }
  if (amount === null || !Number.isFinite(amount) || amount < MIN_ORDER_AMOUNT) {
    return { ok: false, error: `حداقل حجم سفارش ${MIN_ORDER_AMOUNT} مثقال است.` };
  }
  if (amount > MAX_ORDER_AMOUNT) {
    return { ok: false, error: 'حجم سفارش بیش از سقف مجاز است!' };
  }
  return { ok: true };
}

/**
 * محافظ لغزش قیمت (slippage).
 * کاربر می‌تواند بدترین قیمت قابل قبولش را اعلام کند؛ اگر بازار از آن بدتر بود،
 * سفارش رد می‌شود. این جایگزین «سفارش شرطی» واقعی نیست — سفارش معلق هنوز ساخته نشده.
 */
export function checkPriceLimit({ type, executionPrice, limitPrice }) {
  if (limitPrice === undefined || limitPrice === null) return { ok: true };

  const limit = Math.round(Number(limitPrice));
  if (!Number.isFinite(limit) || limit <= 0) {
    return { ok: false, error: 'قیمت تعیین‌شده نامعتبر است.' };
  }
  if (type === 'BUY' && executionPrice > limit) {
    return { ok: false, error: `قیمت بازار (${executionPrice.toLocaleString('fa-IR')}) از سقف شما بالاتر است. سفارش ثبت نشد.` };
  }
  if (type === 'SELL' && executionPrice < limit) {
    return { ok: false, error: `قیمت بازار (${executionPrice.toLocaleString('fa-IR')}) از کف شما پایین‌تر است. سفارش ثبت نشد.` };
  }
  return { ok: true };
}

/**
 * سود/زیان تحقق‌نیافته‌ی یک پوزیشن باز.
 * هم ردیف دیتابیس (goldAmount) و هم پوزیشن ارسالی به کلاینت (amount) را می‌پذیرد.
 */
export function unrealizedPnl(position, currentPrice) {
  const quantity = position.goldAmount ?? position.amount ?? 0;
  const diff = position.type === 'BUY'
    ? currentPrice - position.entryPrice
    : position.entryPrice - currentPrice;
  return diff * quantity;
}

/**
 * موجودی ریالی و طلایی از روی معاملات باز و مجموع سود معاملات بسته‌شده.
 *
 * خرید باز:  پول از حساب خارج شده، طلا اضافه شده.
 * فروش باز:  پول به حساب آمده، طلا کم شده.
 */
export function balancesFrom(openTrades, totalClosedPnl) {
  let rialBalance = INITIAL_RIAL_BALANCE + totalClosedPnl;
  let goldBalance = 0;

  for (const trade of openTrades) {
    const notional = trade.goldAmount * trade.entryPrice;
    if (trade.type === 'BUY') {
      rialBalance -= notional;
      goldBalance += trade.goldAmount;
    } else {
      rialBalance += notional;
      goldBalance -= trade.goldAmount;
    }
  }

  return { rialBalance, goldBalance };
}

/** شکل پوزیشن‌های باز برای ارسال به کلاینت. */
export function positionsFrom(openTrades, currentPrice) {
  return openTrades.map((trade) => ({
    id: trade.id,
    type: trade.type,
    amount: trade.goldAmount,
    entryPrice: trade.entryPrice,
    pnl: unrealizedPnl(trade, currentPrice),
  }));
}

/**
 * وضعیت کامل پرتفوی، مستقیم از دیتابیس.
 * با `prisma` و با یک تراکنش (`tx`) هر دو کار می‌کند.
 */
export async function computePortfolio(client, userId, currentPrice) {
  const [openTrades, closedAgg] = await Promise.all([
    client.trade.findMany({ where: { userId, status: 'open' } }),
    client.trade.aggregate({ where: { userId, status: 'closed' }, _sum: { pnl: true } }),
  ]);

  const totalClosedPnl = closedAgg._sum.pnl || 0;
  const { rialBalance, goldBalance } = balancesFrom(openTrades, totalClosedPnl);

  return {
    rialBalance,
    goldBalance,
    positions: positionsFrom(openTrades, currentPrice),
    totalClosedPnl,
  };
}

/** آیا موجودی برای این سفارش کافی است؟ */
export function checkAffordability({ type, amount, executionPrice, rialBalance, goldBalance }) {
  if (type === 'BUY' && amount * executionPrice > rialBalance) {
    return { ok: false, error: 'موجودی ریالی شما کافی نیست!' };
  }
  if (type === 'SELL' && amount > goldBalance) {
    return { ok: false, error: 'موجودی طلای شما کافی نیست!' };
  }
  return { ok: true };
}
