/**
 * Goldemy — نمایه‌ی پوزیشن‌های باز (در حافظه)
 *
 * مسئله‌ای که حل می‌کند: حلقه‌ی تیکِ بازار هر ثانیه دو کوئری روی کلِ جدولِ
 * معاملات می‌زد — یکی برای حد سود/ضرر و یکی برای انحلال — یعنی ۱۷۲٬۸۰۰ کوئری
 * در روز که ۹۹٫۹٪ مواقع هیچ نتیجه‌ای ندارند. با ۵۰۰ کاربر همزمان، همین دو کوئری
 * با درخواست‌های خودِ کاربران بر سر استخرِ اتصالِ دیتابیس رقابت می‌کردند.
 *
 * راهکار: سطحِ حد سود/ضرر و مشخصاتِ لازم برای انحلالِ هر پوزیشنِ باز در حافظه
 * نگه داشته می‌شود. هر تیک فقط یک حلقه‌ی ساده روی حافظه اجرا می‌شود؛ دیتابیس
 * تنها وقتی لمس می‌شود که واقعاً چیزی برخورد کرده باشد.
 *
 * ⚠️ حافظه می‌تواند از دیتابیس عقب بیفتد (ری‌استارت، خطای گذرا، تغییر از مسیری
 * که این‌جا خبردار نشده). چون «شلیک نشدنِ حد ضرر» خطای بی‌سروصدا و گرانی است،
 * نمایه هر RESYNC_MS به‌طور کامل از دیتابیس بازسازی می‌شود. یعنی بدترین حالتِ
 * یک ناهماهنگی، تأخیرِ حداکثر یک دوره است — نه از دست رفتنِ همیشگیِ آن پوزیشن.
 */

/** فیلدهایی که برای تصمیمِ حد سود/ضرر و انحلال لازم‌اند — نه بیشتر. */
const project = (trade) => ({
  id: trade.id,
  userId: trade.userId,
  type: trade.type,
  goldAmount: trade.goldAmount,
  entryPrice: trade.entryPrice,
  takeProfit: trade.takeProfit ?? null,
  stopLoss: trade.stopLoss ?? null,
  leverage: trade.leverage ?? 1,
  margin: trade.margin ?? null,
  createdAt: trade.createdAt,
});

export class OpenPositionIndex {
  constructor({ resyncMs = 60_000, minBackoffMs = 5_000, maxBackoffMs = 10 * 60_000 } = {}) {
    this.positions = new Map();
    this.resyncMs = resyncMs;
    // ⚠️ پایه‌ی عقب‌نشینی مستقل از `resyncMs` است. اگر از آن مشتق می‌شد،
    // نمایه‌ای با فاصله‌ی صفر (تست، یا بازسازیِ همیشگی) عقب‌نشینیِ صفر می‌گرفت
    // و دقیقاً همان حلقه‌ی هر-ثانیه‌ای برمی‌گشت.
    this.minBackoffMs = minBackoffMs;
    this.maxBackoffMs = maxBackoffMs;
    /** فاصله‌ی اضافیِ پس از شکست — با هر شکست دو برابر، با اولین موفقیت صفر. */
    this.backoffMs = 0;
    this.lastSyncAt = 0;
    this.ready = false;
  }

  /** بازسازیِ کامل از دیتابیس. تنها منبعِ حقیقت همین‌جاست. */
  async resync(prisma) {
    const rows = await prisma.trade.findMany({
      where: { status: 'open' },
      select: {
        id: true, userId: true, type: true, goldAmount: true, entryPrice: true,
        takeProfit: true, stopLoss: true, leverage: true, margin: true, createdAt: true,
      },
    });

    this.positions = new Map(rows.map((row) => [row.id, project(row)]));
    this.lastSyncAt = Date.now();
    this.ready = true;
    return this.positions.size;
  }

  /**
   * اگر از آخرین بازسازی به‌اندازه‌ی کافی گذشته، دوباره بساز.
   *
   * 🐛 در شکست، `lastSyncAt` جابه‌جا نمی‌شد — یعنی تا وقتی دیتابیس برنگردد،
   * *هر ثانیه* یک `trade.findMany` دیگر روی همان دیتابیسِ زمین‌خورده می‌رفت.
   * یک قطعیِ چندساعته به ۱۹ هزار تلاشِ ناموفق تبدیل شد؛ دقیقاً در لحظه‌ای که
   * دیتابیس کمترین فشار را می‌خواست.
   *
   * حالا بعد از هر شکست، فاصله دو برابر می‌شود تا سقفِ `maxBackoffMs`. اولین
   * موفقیت آن را صفر می‌کند.
   */
  async resyncIfDue(prisma) {
    const now = Date.now();
    if (now - this.lastSyncAt < this.resyncMs + this.backoffMs) return false;

    try {
      await this.resync(prisma);
      this.backoffMs = 0;
      return true;
    } catch (err) {
      // ⚠️ `lastSyncAt` *هم* جلو می‌رود، وگرنه شرطِ بالا بی‌اثر است و عقب‌نشینی
      // هیچ‌وقت اعمال نمی‌شود.
      this.lastSyncAt = now;
      this.backoffMs = Math.min(
        this.maxBackoffMs,
        this.backoffMs ? this.backoffMs * 2 : this.minBackoffMs,
      );
      throw err;
    }
  }

  track(trade) {
    this.positions.set(trade.id, project(trade));
  }

  untrack(tradeId) {
    this.positions.delete(tradeId);
  }

  /** همه‌ی پوزیشن‌های یک کاربر — برای ریست حساب که معاملات را پاک می‌کند. */
  untrackUser(userId) {
    for (const [id, position] of this.positions) {
      if (position.userId === userId) this.positions.delete(id);
    }
  }

  size() {
    return this.positions.size;
  }

  /**
   * پوزیشن‌هایی که در این قیمت باید بسته شوند.
   *
   * ⚠️ ترتیب مهم است و عمدی: حد سود/ضررِ خودِ کاربر همیشه نزدیک‌تر به قیمت ورود
   * از سطح انحلال است، پس اگر هر دو در یک تیک برخورد کنند کاربر باید با حد
   * ضررِ خودش خارج شود، نه با کال مارجین.
   */
  triggered(currentPrice, { checkTpSlTrigger, checkLiquidation }) {
    const hits = [];
    for (const position of this.positions.values()) {
      const tpSl = checkTpSlTrigger({
        type: position.type,
        takeProfit: position.takeProfit,
        stopLoss: position.stopLoss,
        currentPrice,
      });
      if (tpSl) {
        hits.push({ position, kind: tpSl });
        continue;
      }
      if (position.leverage > 1 && checkLiquidation(position, currentPrice)) {
        hits.push({ position, kind: 'liquidation' });
      }
    }
    return hits;
  }
}
