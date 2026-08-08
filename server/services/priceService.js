/**
 * Goldemy — Price Service (Hardened Oracle)
 *
 * مدل اعتماد:
 *   ۱. منبع اصلی = واکشی سمت سرور (upstreamPrices.js). تا وقتی تازه است، گزارش کلاینت‌ها
 *      کاملاً نادیده گرفته می‌شوند.
 *   ۲. اگر منبع سرور در دسترس نبود، گزارش کلاینت‌ها فقط به‌صورت «اجماع میانه» بین
 *      گزارش‌دهنده‌های مجزا استفاده می‌شود — نه آخرین گزارش (last-writer-wins).
 *   ۳. هر مقدار پذیرفته‌شده باید هم‌زمان از سه فیلتر بگذرد:
 *        الف) کران مطلق  ب) حداکثر گام تغییر در هر به‌روزرسانی  ج) حداکثر انحراف از لنگر
 *      «لنگر» آخرین مقداری است که از منبع مورد اعتماد سرور گرفته شده.
 *
 * نتیجه: یک کاربر مخرب دیگر نمی‌تواند قیمت جهانی پلتفرم را جابه‌جا کند.
 */

const BOUNDS = {
  gold: { min: 500, max: 20000 },      // دلار بر هر اونس
  usd: { min: 20000, max: 5000000 },   // تومان بر هر تتر
};

const UPSTREAM_TRUST_MS = 90 * 1000;       // مقدار سمت سرور تا این مدت معتبر است
const REPORT_TTL_MS = 20 * 1000;           // گزارش کلاینت پس از این مدت از اجماع خارج می‌شود
const ANCHOR_TTL_MS = 30 * 60 * 1000;      // پس از این مدت، قید لنگر برداشته می‌شود
const MAX_STEP_RATIO = 0.005;              // حداکثر ۰٫۵٪ جابه‌جایی در هر به‌روزرسانیِ اجماعی
const MAX_ANCHOR_DRIFT_RATIO = 0.05;       // حداکثر ۵٪ انحراف از آخرین مقدار مورد اعتماد
const MAZNE_DIVISOR = 9.5742;

const clamp = (value, lo, hi) => Math.min(hi, Math.max(lo, value));

const isInBounds = (value, bounds) =>
  Number.isFinite(value) && value >= bounds.min && value <= bounds.max;

function median(values) {
  const sorted = [...values].sort((a, b) => a - b);
  const mid = sorted.length >> 1;
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

const SEED_GOLD = 4121.0;
const SEED_USD = 185000;

class PriceService {
  // مقدار جاری هر فیلد + منبع و زمان آن
  static _gold = { value: SEED_GOLD, source: 'seed', at: 0 };
  static _usd = { value: SEED_USD, source: 'seed', at: 0 };

  // آخرین مقدار مورد اعتماد سرور (لنگر مقاومت در برابر drift)
  static _anchor = { gold: null, usd: null, at: 0 };

  // reporterId → { gold, usd, at }
  static _reports = new Map();

  static _mazne = Math.floor((SEED_GOLD * SEED_USD) / MAZNE_DIVISOR / 1000) * 1000;

  // ─────────────────────────────────────────────
  // منبع مورد اعتماد (واکشی سمت سرور)
  // ─────────────────────────────────────────────
  static setUpstream({ globalGoldSpot, usdIrtPrice }) {
    const now = Date.now();
    let accepted = false;

    if (isInBounds(globalGoldSpot, BOUNDS.gold)) {
      this._gold = { value: Number(globalGoldSpot.toFixed(2)), source: 'upstream', at: now };
      this._anchor.gold = this._gold.value;
      accepted = true;
    }
    if (isInBounds(usdIrtPrice, BOUNDS.usd)) {
      this._usd = { value: Math.floor(usdIrtPrice), source: 'upstream', at: now };
      this._anchor.usd = this._usd.value;
      accepted = true;
    }

    if (accepted) {
      this._anchor.at = now;
      this._recalculateMazne();
    }
    return accepted;
  }

  static _isUpstreamFresh(field) {
    const state = field === 'gold' ? this._gold : this._usd;
    return state.source === 'upstream' && Date.now() - state.at < UPSTREAM_TRUST_MS;
  }

  // ─────────────────────────────────────────────
  // گزارش کلاینت‌ها (غیرقابل‌اعتماد — فقط ورودی اجماع)
  // ─────────────────────────────────────────────
  static ingestClientReport(reporterId, { globalGoldSpot, usdIrtPrice } = {}) {
    if (!reporterId) return false;

    const gold = isInBounds(Number(globalGoldSpot), BOUNDS.gold) ? Number(globalGoldSpot) : null;
    const usd = isInBounds(Number(usdIrtPrice), BOUNDS.usd) ? Number(usdIrtPrice) : null;
    if (gold === null && usd === null) return false;

    this._reports.set(reporterId, { gold, usd, at: Date.now() });
    return true;
  }

  static dropReporter(reporterId) {
    this._reports.delete(reporterId);
  }

  static _pruneReports() {
    const cutoff = Date.now() - REPORT_TTL_MS;
    for (const [id, report] of this._reports) {
      if (report.at < cutoff) this._reports.delete(id);
    }
  }

  /**
   * هر تیک صدا زده می‌شود. اگر منبع سرور تازه باشد کاری نمی‌کند؛
   * در غیر این صورت مقدار جاری را با گام محدود به سمت اجماع کلاینت‌ها می‌برد.
   */
  static reconcile() {
    this._pruneReports();

    for (const field of ['gold', 'usd']) {
      if (this._isUpstreamFresh(field)) continue;

      const samples = [];
      for (const report of this._reports.values()) {
        if (report[field] !== null) samples.push(report[field]);
      }
      if (samples.length === 0) continue;

      const current = field === 'gold' ? this._gold.value : this._usd.value;
      let target = median(samples);

      // قید ۱: انحراف از لنگر (تا وقتی لنگر منقضی نشده)
      const anchor = this._anchor[field];
      if (anchor !== null && Date.now() - this._anchor.at < ANCHOR_TTL_MS) {
        const drift = anchor * MAX_ANCHOR_DRIFT_RATIO;
        target = clamp(target, anchor - drift, anchor + drift);
      }

      // قید ۲: حداکثر گام در هر به‌روزرسانی
      const step = Math.abs(current) * MAX_STEP_RATIO;
      let next = clamp(target, current - step, current + step);

      // قید ۳: کران مطلق
      next = clamp(next, BOUNDS[field].min, BOUNDS[field].max);

      const state = { value: field === 'gold' ? Number(next.toFixed(2)) : Math.floor(next), source: 'consensus', at: Date.now() };
      if (field === 'gold') this._gold = state;
      else this._usd = state;
    }

    this._recalculateMazne();
  }

  // ─────────────────────────────────────────────
  // محاسبه مظنه ۱۷ عیار بازار تهران
  // ─────────────────────────────────────────────
  static _recalculateMazne() {
    const raw = (this._gold.value * this._usd.value) / MAZNE_DIVISOR;
    this._mazne = Math.floor(raw / 1000) * 1000;
  }

  static getLiveTick() {
    return {
      maznePrice: this._mazne,
      globalGoldSpot: this._gold.value,
      usdIrtPrice: this._usd.value,
      lastUpdate: new Date().toISOString(),
    };
  }

  /** برای پایش سلامت اوراکل */
  static getDiagnostics() {
    return {
      gold: { ...this._gold },
      usd: { ...this._usd },
      activeReporters: this._reports.size,
      anchorAgeMs: this._anchor.at ? Date.now() - this._anchor.at : null,
    };
  }
}

export { PriceService };
