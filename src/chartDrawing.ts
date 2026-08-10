/**
 * Goldemy — ابزار رسم روی چارت
 *
 * lightweight-charts خط افقی را خودش دارد (createPriceLine) ولی خط روندِ مورب را
 * ندارد. این فایل آن را با «Series Primitive» می‌سازد: کتابخانه اجازه می‌دهد یک
 * شیء با متد draw به سری وصل شود و روی همان بوم چارت بکشد، پس خط روند دقیقاً
 * با زوم و اسکرول چارت حرکت می‌کند — برخلاف کشیدن روی یک لایه‌ی جدا که موقع
 * جابه‌جایی چارت از داده عقب می‌ماند.
 *
 * ⚠️ نقاط با مختصات «منطقی» (logical) ذخیره می‌شوند، نه با زمانِ کندل.
 * دلیلش مهم است: timeToCoordinate فقط برای زمان‌هایی جواب می‌دهد که کندل دارند،
 * پس با آن نمی‌شد در فضای خالیِ سمت راستِ چارت — جایی که هنوز کندلی نیامده —
 * خط کشید. مختصات منطقی می‌تواند از آخرین کندل جلوتر (یا از اولی عقب‌تر) برود،
 * دقیقاً مثل ابزارهای حرفه‌ای که اجازه می‌دهند خط روند را به آینده امتداد بدهی.
 */

import type {
  ISeriesPrimitive, IPrimitivePaneView, IPrimitivePaneRenderer,
  SeriesAttachedParameter, Time, ISeriesApi, SeriesType, IChartApi, Logical,
} from 'lightweight-charts';

/** یک نقطه روی چارت: جای افقی به‌صورت منطقی، جای عمودی به‌صورت قیمت. */
export interface ChartPoint {
  logical: number;
  price: number;
}

export interface TrendLine {
  id: string;
  from: ChartPoint;
  to: ChartPoint;
}

const COLOR = '#f59e0b';
const COLOR_SELECTED = '#fbbf24';
const COLOR_PREVIEW = 'rgba(245, 158, 11, 0.55)';
const WIDTH = 1.6;
const WIDTH_SELECTED = 2.6;
const HANDLE_RADIUS = 4;
const HANDLE_RADIUS_SELECTED = 5.5;
/** تا این فاصله (پیکسل) از خط، کلیک روی خط حساب می‌شود. */
export const HIT_TOLERANCE = 7;

type Point = { x: number; y: number };
type Segment = { id: string | null; a: Point; b: Point; preview: boolean; selected: boolean };

/** فاصله‌ی یک نقطه تا پاره‌خط — پایه‌ی تشخیص «روی کدام خط کلیک شد». */
function distanceToSegment(px: number, py: number, a: Point, b: Point): number {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const lenSq = dx * dx + dy * dy;
  if (lenSq === 0) return Math.hypot(px - a.x, py - a.y);
  const t = Math.max(0, Math.min(1, ((px - a.x) * dx + (py - a.y) * dy) / lenSq));
  return Math.hypot(px - (a.x + t * dx), py - (a.y + t * dy));
}

class TrendLineRenderer implements IPrimitivePaneRenderer {
  constructor(private readonly segments: Segment[]) {}

  draw(target: any) {
    target.useBitmapCoordinateSpace((scope: any) => {
      const ctx = scope.context as CanvasRenderingContext2D;
      const hr = scope.horizontalPixelRatio;
      const vr = scope.verticalPixelRatio;

      ctx.save();
      ctx.lineCap = 'round';

      for (const { a, b, preview, selected } of this.segments) {
        const color = preview ? COLOR_PREVIEW : selected ? COLOR_SELECTED : COLOR;
        ctx.strokeStyle = color;
        ctx.fillStyle = color;
        ctx.lineWidth = (selected ? WIDTH_SELECTED : WIDTH) * hr;
        // خط پیش‌نمایش خط‌چین است تا کاربر بفهمد هنوز نهایی نشده
        ctx.setLineDash(preview ? [6 * hr, 5 * hr] : []);

        ctx.beginPath();
        ctx.moveTo(a.x * hr, a.y * vr);
        ctx.lineTo(b.x * hr, b.y * vr);
        ctx.stroke();
        ctx.setLineDash([]);

        // دستگیره‌ها فقط روی خط نهایی — روی پیش‌نمایش فقط نقطه‌ی شروع
        const handles = preview ? [a] : [a, b];
        const radius = (selected ? HANDLE_RADIUS_SELECTED : HANDLE_RADIUS) * hr;
        for (const p of handles) {
          ctx.beginPath();
          ctx.arc(p.x * hr, p.y * vr, radius, 0, Math.PI * 2);
          ctx.fill();
          // حلقه‌ی تیره دور دستگیره تا روی کندل‌ها گم نشود
          ctx.strokeStyle = '#171d2b';
          ctx.lineWidth = 1.5 * hr;
          ctx.stroke();
        }
      }
      ctx.restore();
    });
  }
}

class TrendLinePaneView implements IPrimitivePaneView {
  private segments: Segment[] = [];

  constructor(private readonly source: TrendLinePrimitive) {}

  /** مختصات پیکسلیِ همین لحظه — تشخیصِ کلیک روی خط از روی همین‌ها انجام می‌شود. */
  get current(): Segment[] { return this.segments; }

  update() {
    const series = this.source.series;
    const chart = this.source.chart;
    if (!series || !chart) { this.segments = []; return; }

    const ts = chart.timeScale();
    const toPixel = (p: ChartPoint) => {
      const x = ts.logicalToCoordinate(p.logical as Logical);
      const y = series.priceToCoordinate(p.price);
      return x === null || y === null ? null : { x, y };
    };

    const out: Segment[] = [];

    for (const line of this.source.lines) {
      const a = toPixel(line.from);
      const b = toPixel(line.to);
      if (a && b) out.push({ id: line.id, a, b, preview: false, selected: line.id === this.source.selectedId });
    }

    // خطی که در حال کشیدن است: از نقطه‌ی اول تا جای فعلی نشانگر
    const p = this.source.preview;
    if (p) {
      const a = toPixel(p.from);
      const b = toPixel(p.to);
      if (a && b) out.push({ id: null, a, b, preview: true, selected: false });
    }

    this.segments = out;
  }

  renderer(): IPrimitivePaneRenderer | null {
    return this.segments.length === 0 ? null : new TrendLineRenderer(this.segments);
  }
}

export class TrendLinePrimitive implements ISeriesPrimitive<Time> {
  lines: TrendLine[] = [];
  /** خطی که هنوز نقطه‌ی دومش زده نشده — با حرکت موس به‌روز می‌شود. */
  preview: { from: ChartPoint; to: ChartPoint } | null = null;
  /** خط انتخاب‌شده — پررنگ‌تر کشیده می‌شود و با Delete پاک می‌شود. */
  selectedId: string | null = null;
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

  private refresh() {
    this.view.update();
    this.requestUpdate?.();
  }

  setLines(lines: TrendLine[]) {
    this.lines = lines;
    this.refresh();
  }

  setPreview(preview: { from: ChartPoint; to: ChartPoint } | null) {
    this.preview = preview;
    this.refresh();
  }

  setSelected(id: string | null) {
    if (this.selectedId === id) return;
    this.selectedId = id;
    this.refresh();
  }

  /**
   * کدام خط زیر این نقطه‌ی صفحه است؟
   *
   * روی مختصات پیکسلیِ همین لحظه کار می‌کند نه روی مختصات منطقی، چون آنچه کاربر
   * می‌بیند و رویش کلیک می‌کند همین است — با هر زوم، فاصله‌ی منطقی عوض می‌شود
   * ولی «هفت پیکسل از خط» همیشه همان حسِ دقتِ انگشت و موس را می‌دهد.
   */
  lineAt(x: number, y: number): string | null {
    let best: { id: string; d: number } | null = null;
    for (const s of this.view.current) {
      if (s.preview || !s.id) continue;
      const d = distanceToSegment(x, y, s.a, s.b);
      if (d <= HIT_TOLERANCE && (!best || d < best.d)) best = { id: s.id, d };
    }
    return best?.id ?? null;
  }
}
