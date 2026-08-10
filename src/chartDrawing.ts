/**
 * Goldemy — ابزار رسم روی چارت
 *
 * lightweight-charts خط افقی را خودش دارد (createPriceLine) ولی خط روندِ مورب را
 * ندارد. این فایل آن را با «Series Primitive» می‌سازد: کتابخانه اجازه می‌دهد یک
 * شیء با متد draw به سری وصل شود و روی همان بوم چارت بکشد، پس خط روند دقیقاً
 * با زوم و اسکرول چارت حرکت می‌کند — برخلاف کشیدن روی یک لایه‌ی جدا که موقع
 * جابه‌جایی چارت از داده عقب می‌ماند.
 */

import type {
  ISeriesPrimitive, IPrimitivePaneView, IPrimitivePaneRenderer,
  SeriesAttachedParameter, Time, ISeriesApi, SeriesType, IChartApi,
} from 'lightweight-charts';

/** یک خط روند، ذخیره‌شده با مختصات داده (زمان و قیمت) نه پیکسل. */
export interface TrendLine {
  id: string;
  from: { time: number; price: number };
  to: { time: number; price: number };
}

const LINE_COLOR = '#f59e0b';
const LINE_WIDTH = 1.6;
const HANDLE_RADIUS = 3.5;

class TrendLineRenderer implements IPrimitivePaneRenderer {
  constructor(
    private readonly points: { x: number; y: number }[][],
  ) {}

  draw(target: any) {
    target.useBitmapCoordinateSpace((scope: any) => {
      const ctx = scope.context as CanvasRenderingContext2D;
      const ratio = scope.horizontalPixelRatio;
      const vRatio = scope.verticalPixelRatio;

      ctx.save();
      ctx.lineCap = 'round';
      ctx.strokeStyle = LINE_COLOR;
      ctx.fillStyle = LINE_COLOR;
      ctx.lineWidth = LINE_WIDTH * ratio;

      for (const [a, b] of this.points) {
        if (!a || !b) continue;
        ctx.beginPath();
        ctx.moveTo(a.x * ratio, a.y * vRatio);
        ctx.lineTo(b.x * ratio, b.y * vRatio);
        ctx.stroke();

        // دستگیره‌های دو سر، تا معلوم باشد خط را کاربر کشیده نه کتابخانه
        for (const p of [a, b]) {
          ctx.beginPath();
          ctx.arc(p.x * ratio, p.y * vRatio, HANDLE_RADIUS * ratio, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();
    });
  }
}

class TrendLinePaneView implements IPrimitivePaneView {
  private points: { x: number; y: number }[][] = [];

  constructor(private readonly source: TrendLinePrimitive) {}

  update() {
    const series = this.source.series;
    const chart = this.source.chart;
    if (!series || !chart) { this.points = []; return; }

    const timeScale = chart.timeScale();
    this.points = this.source.lines.map((line) => {
      const ax = timeScale.timeToCoordinate(line.from.time as Time);
      const ay = series.priceToCoordinate(line.from.price);
      const bx = timeScale.timeToCoordinate(line.to.time as Time);
      const by = series.priceToCoordinate(line.to.price);
      if (ax === null || ay === null || bx === null || by === null) return [];
      return [{ x: ax, y: ay }, { x: bx, y: by }];
    }).filter((p) => p.length === 2);
  }

  renderer(): IPrimitivePaneRenderer | null {
    if (this.points.length === 0) return null;
    return new TrendLineRenderer(this.points);
  }
}

/**
 * مجموعه‌ی خط‌های روند به‌عنوان یک primitive.
 * خطوط با مختصات داده نگه داشته می‌شوند تا با زوم و اسکرول درست جابه‌جا شوند.
 */
export class TrendLinePrimitive implements ISeriesPrimitive<Time> {
  lines: TrendLine[] = [];
  series: ISeriesApi<SeriesType> | null = null;
  chart: IChartApi | null = null;
  private readonly view = new TrendLinePaneView(this);
  /**
   * کتابخانه فقط وقتی داده یا نمای چارت عوض شود دوباره رسم می‌کند. تغییر خطوطِ
   * این primitive هیچ‌کدام از آن دو نیست، پس بدون صدا زدن این، خط تازه کشیده‌شده
   * تا اولین زوم یا تیک بعدی نامرئی می‌ماند.
   */
  private requestUpdate: (() => void) | null = null;

  attached(param: SeriesAttachedParameter<Time, SeriesType>) {
    this.series = param.series;
    this.chart = param.chart;
    this.requestUpdate = param.requestUpdate;
  }

  detached() {
    this.series = null;
    this.chart = null;
    this.requestUpdate = null;
  }

  updateAllViews() { this.view.update(); }
  paneViews() { return [this.view]; }

  setLines(lines: TrendLine[]) {
    this.lines = lines;
    this.view.update();
    this.requestUpdate?.();
  }
}
