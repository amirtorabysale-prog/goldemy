/**
 * Goldemy — ابزار رسم روی چارت
 *
 * lightweight-charts فقط خط افقی ساده دارد. بقیه‌ی ابزارها — خط روند، کانال،
 * فیبوناچی، ناحیه، خط‌کش — اینجا با «Series Primitive» ساخته شده‌اند: کتابخانه
 * اجازه می‌دهد یک شیء با متد draw به سری وصل شود و روی همان بوم چارت بکشد، پس
 * رسم‌ها دقیقاً با زوم و اسکرول چارت حرکت می‌کنند — برخلاف کشیدن روی یک لایه‌ی
 * جدا که موقع جابه‌جایی از داده عقب می‌ماند.
 *
 * ⚠️ نقاط با مختصات «منطقی» (logical) ذخیره می‌شوند، نه با زمانِ کندل.
 * دلیلش مهم است: timeToCoordinate فقط برای زمان‌هایی جواب می‌دهد که کندل دارند،
 * پس با آن نمی‌شد در فضای خالیِ سمت راستِ چارت — جایی که هنوز کندلی نیامده —
 * چیزی کشید. مختصات منطقی می‌تواند از آخرین کندل جلوتر (یا از اولی عقب‌تر) برود،
 * دقیقاً مثل ابزارهای حرفه‌ای که اجازه می‌دهند تحلیل را به آینده امتداد بدهی.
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

export type DrawingKind =
  | 'trend'    // خط روند — دو نقطه
  | 'hline'    // خط افقی (حمایت/مقاومت) — یک نقطه
  | 'vline'    // خط عمودی (نشانه‌گذاری زمان) — یک نقطه
  | 'rect'     // ناحیه‌ی عرضه/تقاضا — دو نقطه
  | 'fib'      // اصلاح فیبوناچی — دو نقطه
  | 'channel'  // کانال موازی — سه نقطه
  | 'measure'  // خط‌کش: چقدر حرکت، چند درصد، چند کندل — دو نقطه
  | 'text';    // یادداشت روی چارت — یک نقطه

export interface Drawing {
  id: string;
  kind: DrawingKind;
  points: ChartPoint[];
  /** فقط برای ابزار متن. */
  text?: string;
}

/** چند کلیک لازم است تا هر ابزار کامل شود. */
export const POINTS_NEEDED: Record<DrawingKind, number> = {
  hline: 1, vline: 1, text: 1,
  trend: 2, rect: 2, fib: 2, measure: 2,
  channel: 3,
};

/** سطوح اصلاح فیبوناچی — همان‌هایی که در تحلیل تکنیکال مرسوم‌اند. */
export const FIB_LEVELS = [0, 0.236, 0.382, 0.5, 0.618, 0.786, 1];

/** تا این فاصله (پیکسل) از یک رسم، کلیک روی آن حساب می‌شود. */
export const HIT_TOLERANCE = 7;

const COLOR = '#f59e0b';
const COLOR_SELECTED = '#fbbf24';
const COLOR_PREVIEW = 'rgba(245, 158, 11, 0.55)';
const COLOR_FILL = 'rgba(245, 158, 11, 0.09)';
const COLOR_UP = '#10b981';
const COLOR_DOWN = '#ef4444';
const LABEL_BG = '#0d0f14';
const WIDTH = 1.6;
const WIDTH_SELECTED = 2.6;
const HANDLE_RADIUS = 4;
const HANDLE_RADIUS_SELECTED = 5.5;

type Point = { x: number; y: number };

type Shape = {
  id: string | null;
  kind: DrawingKind;
  pts: Point[];
  /** نقاط اصلیِ چارتی — برای برچسب‌هایی که به قیمت و شماره‌ی کندل نیاز دارند. */
  raw: ChartPoint[];
  selected: boolean;
  preview: boolean;
  text?: string;
};

const fmtPrice = (n: number) => Math.round(n).toLocaleString('en-US');

// ══════════════════════════════════════════════
// هندسه
// ══════════════════════════════════════════════

/** فاصله‌ی یک نقطه تا پاره‌خط — پایه‌ی تشخیص «روی کدام رسم کلیک شد». */
export function distanceToSegment(px: number, py: number, a: Point, b: Point): number {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const lenSq = dx * dx + dy * dy;
  if (lenSq === 0) return Math.hypot(px - a.x, py - a.y);
  const t = Math.max(0, Math.min(1, ((px - a.x) * dx + (py - a.y) * dy) / lenSq));
  return Math.hypot(px - (a.x + t * dx), py - (a.y + t * dy));
}

/** نزدیک‌ترین فاصله تا مرزهای یک مستطیل (نه داخلش). */
function distanceToRectEdges(px: number, py: number, a: Point, b: Point): number {
  const c1 = { x: a.x, y: a.y }, c2 = { x: b.x, y: a.y };
  const c3 = { x: b.x, y: b.y }, c4 = { x: a.x, y: b.y };
  return Math.min(
    distanceToSegment(px, py, c1, c2),
    distanceToSegment(px, py, c2, c3),
    distanceToSegment(px, py, c3, c4),
    distanceToSegment(px, py, c4, c1),
  );
}

/**
 * فاصله تا یک رسم، بر حسب نوعش.
 *
 * روی مختصات پیکسلیِ همین لحظه کار می‌کند نه مختصات منطقی، چون آنچه کاربر
 * می‌بیند و رویش کلیک می‌کند همین است — با هر زوم فاصله‌ی منطقی عوض می‌شود
 * ولی «هفت پیکسل از خط» همیشه همان حسِ دقتِ انگشت و موس را می‌دهد.
 */
export function distanceToShape(px: number, py: number, kind: DrawingKind, pts: Point[]): number {
  if (pts.length === 0) return Infinity;

  switch (kind) {
    case 'hline':
      return Math.abs(py - pts[0].y);
    case 'vline':
      return Math.abs(px - pts[0].x);
    case 'text':
      // کادر تقریبیِ متن؛ دقت پیکسلی لازم نیست، فقط باید قابل گرفتن باشد
      return px >= pts[0].x - 6 && px <= pts[0].x + 90 && Math.abs(py - pts[0].y) <= 10
        ? 0 : Math.hypot(px - pts[0].x, py - pts[0].y);
    case 'trend':
      return pts.length < 2 ? Infinity : distanceToSegment(px, py, pts[0], pts[1]);
    case 'rect':
    case 'measure':
      return pts.length < 2 ? Infinity : distanceToRectEdges(px, py, pts[0], pts[1]);
    case 'fib': {
      if (pts.length < 2) return Infinity;
      // نزدیک‌ترین سطح فیبوناچی
      let best = Infinity;
      for (const level of FIB_LEVELS) {
        const y = pts[0].y + (pts[1].y - pts[0].y) * level;
        best = Math.min(best, Math.abs(py - y));
      }
      return best;
    }
    case 'channel': {
      if (pts.length < 3) return Infinity;
      const offset = channelOffset(pts);
      const base = distanceToSegment(px, py, pts[0], pts[1]);
      const parallel = distanceToSegment(
        px, py,
        { x: pts[0].x, y: pts[0].y + offset },
        { x: pts[1].x, y: pts[1].y + offset },
      );
      return Math.min(base, parallel);
    }
    default:
      return Infinity;
  }
}

/** جابه‌جایی عمودیِ خط دومِ کانال، از روی نقطه‌ی سوم. */
function channelOffset(pts: Point[]): number {
  const [a, b, c] = pts;
  if (Math.abs(b.x - a.x) < 0.001) return c.y - a.y;
  const slope = (b.y - a.y) / (b.x - a.x);
  const yOnBase = a.y + slope * (c.x - a.x);
  return c.y - yOnBase;
}

// ══════════════════════════════════════════════
// رسم
// ══════════════════════════════════════════════

class DrawingsRenderer implements IPrimitivePaneRenderer {
  constructor(private readonly shapes: Shape[]) {}

  draw(target: any) {
    target.useBitmapCoordinateSpace((scope: any) => {
      const ctx = scope.context as CanvasRenderingContext2D;
      const hr = scope.horizontalPixelRatio;
      const vr = scope.verticalPixelRatio;
      const size = scope.mediaSize as { width: number; height: number };

      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      for (const shape of this.shapes) {
        const color = shape.preview ? COLOR_PREVIEW : shape.selected ? COLOR_SELECTED : COLOR;
        const lineWidth = (shape.selected ? WIDTH_SELECTED : WIDTH) * hr;

        ctx.strokeStyle = color;
        ctx.fillStyle = color;
        ctx.lineWidth = lineWidth;
        ctx.setLineDash(shape.preview ? [6 * hr, 5 * hr] : []);

        this.drawShape(ctx, shape, { hr, vr, size, color });

        ctx.setLineDash([]);
        if (!shape.preview || shape.pts.length > 1) this.drawHandles(ctx, shape, hr, vr, color);
      }

      ctx.restore();
    });
  }

  private drawShape(
    ctx: CanvasRenderingContext2D,
    shape: Shape,
    env: { hr: number; vr: number; size: { width: number; height: number }; color: string },
  ) {
    const { hr, vr, size, color } = env;
    const { kind, pts, raw } = shape;
    const line = (a: Point, b: Point) => {
      ctx.beginPath();
      ctx.moveTo(a.x * hr, a.y * vr);
      ctx.lineTo(b.x * hr, b.y * vr);
      ctx.stroke();
    };

    switch (kind) {
      case 'hline': {
        line({ x: 0, y: pts[0].y }, { x: size.width, y: pts[0].y });
        label(ctx, fmtPrice(raw[0].price), size.width - 6, pts[0].y, hr, vr, color, 'right');
        break;
      }

      case 'vline': {
        line({ x: pts[0].x, y: 0 }, { x: pts[0].x, y: size.height });
        break;
      }

      case 'text': {
        label(ctx, shape.text || '...', pts[0].x, pts[0].y, hr, vr, color, 'left');
        break;
      }

      case 'trend': {
        if (pts.length < 2) break;
        line(pts[0], pts[1]);
        break;
      }

      case 'rect': {
        if (pts.length < 2) break;
        const x = Math.min(pts[0].x, pts[1].x);
        const y = Math.min(pts[0].y, pts[1].y);
        const w = Math.abs(pts[1].x - pts[0].x);
        const h = Math.abs(pts[1].y - pts[0].y);
        ctx.fillStyle = COLOR_FILL;
        ctx.fillRect(x * hr, y * vr, w * hr, h * vr);
        ctx.fillStyle = color;
        ctx.strokeRect(x * hr, y * vr, w * hr, h * vr);
        break;
      }

      case 'fib': {
        if (pts.length < 2) break;
        const [a, b] = pts;
        const x1 = Math.min(a.x, b.x);
        const x2 = Math.max(a.x, b.x);
        // امتداد تا لبه‌ی راست: سطوح فیبوناچی برای آینده کشیده می‌شوند، نه گذشته
        const right = Math.max(x2, size.width);
        for (const level of FIB_LEVELS) {
          const y = a.y + (b.y - a.y) * level;
          const price = raw[0].price + (raw[1].price - raw[0].price) * level;
          ctx.globalAlpha = level === 0 || level === 1 ? 1 : 0.7;
          line({ x: x1, y }, { x: right, y });
          ctx.globalAlpha = 1;
          label(ctx, `${(level * 100).toFixed(1)}٪ · ${fmtPrice(price)}`, x1 + 6, y, hr, vr, color, 'left');
        }
        break;
      }

      case 'channel': {
        if (pts.length < 2) break;
        line(pts[0], pts[1]);
        if (pts.length < 3) break;
        const offset = channelOffset(pts);
        const p0 = { x: pts[0].x, y: pts[0].y + offset };
        const p1 = { x: pts[1].x, y: pts[1].y + offset };
        line(p0, p1);
        // بدنه‌ی کانال، تا مسیر حرکت قیمت داخلش دیده شود
        ctx.fillStyle = COLOR_FILL;
        ctx.beginPath();
        ctx.moveTo(pts[0].x * hr, pts[0].y * vr);
        ctx.lineTo(pts[1].x * hr, pts[1].y * vr);
        ctx.lineTo(p1.x * hr, p1.y * vr);
        ctx.lineTo(p0.x * hr, p0.y * vr);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = color;
        break;
      }

      case 'measure': {
        if (pts.length < 2) break;
        const [a, b] = pts;
        const rising = raw[1].price >= raw[0].price;
        const tone = rising ? COLOR_UP : COLOR_DOWN;
        ctx.strokeStyle = tone;
        ctx.fillStyle = rising ? 'rgba(16, 185, 129, 0.10)' : 'rgba(239, 68, 68, 0.10)';

        const x = Math.min(a.x, b.x);
        const y = Math.min(a.y, b.y);
        ctx.fillRect(x * hr, y * vr, Math.abs(b.x - a.x) * hr, Math.abs(b.y - a.y) * vr);
        ctx.strokeRect(x * hr, y * vr, Math.abs(b.x - a.x) * hr, Math.abs(b.y - a.y) * vr);

        // پیکان جهت حرکت
        ctx.beginPath();
        ctx.moveTo(a.x * hr, a.y * vr);
        ctx.lineTo(b.x * hr, b.y * vr);
        ctx.stroke();

        const delta = raw[1].price - raw[0].price;
        const percent = raw[0].price ? (delta / raw[0].price) * 100 : 0;
        const bars = Math.abs(Math.round(raw[1].logical - raw[0].logical));
        const text = `${delta >= 0 ? '+' : '−'}${fmtPrice(Math.abs(delta))} · ${percent >= 0 ? '+' : '−'}${Math.abs(percent).toFixed(2)}٪ · ${bars} کندل`;
        label(ctx, text, (a.x + b.x) / 2, Math.min(a.y, b.y) - 12, hr, vr, tone, 'center');
        break;
      }
    }
  }

  private drawHandles(ctx: CanvasRenderingContext2D, shape: Shape, hr: number, vr: number, color: string) {
    if (shape.kind === 'text') return;
    const radius = (shape.selected ? HANDLE_RADIUS_SELECTED : HANDLE_RADIUS) * hr;
    ctx.fillStyle = color;
    for (const p of shape.pts) {
      ctx.beginPath();
      ctx.arc(p.x * hr, p.y * vr, radius, 0, Math.PI * 2);
      ctx.fill();
      // حلقه‌ی تیره دور دستگیره تا روی کندل‌ها گم نشود
      ctx.strokeStyle = '#171d2b';
      ctx.lineWidth = 1.5 * hr;
      ctx.stroke();
    }
    ctx.strokeStyle = color;
  }
}

/** برچسب کوچک با پس‌زمینه — بدون آن، عدد روی کندل‌ها خوانده نمی‌شود. */
function label(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number, y: number,
  hr: number, vr: number,
  color: string,
  align: 'left' | 'right' | 'center',
) {
  const fontSize = 10;
  ctx.font = `${fontSize * hr}px -apple-system, system-ui, sans-serif`;
  ctx.textBaseline = 'middle';
  const width = ctx.measureText(text).width;
  const padX = 4 * hr;
  const padY = 3 * vr;

  let left = x * hr;
  if (align === 'right') left = x * hr - width - padX * 2;
  else if (align === 'center') left = x * hr - width / 2 - padX;

  ctx.fillStyle = LABEL_BG;
  ctx.globalAlpha = 0.85;
  ctx.fillRect(left, y * vr - fontSize * vr / 2 - padY, width + padX * 2, fontSize * vr + padY * 2);
  ctx.globalAlpha = 1;

  ctx.fillStyle = color;
  ctx.textAlign = 'left';
  ctx.fillText(text, left + padX, y * vr);
}

// ══════════════════════════════════════════════
// اتصال به چارت
// ══════════════════════════════════════════════

class DrawingsPaneView implements IPrimitivePaneView {
  private shapes: Shape[] = [];

  constructor(private readonly source: DrawingsPrimitive) {}

  /** شکل‌های پیکسلیِ همین لحظه — تشخیصِ کلیک از روی همین‌ها انجام می‌شود. */
  get current(): Shape[] { return this.shapes; }

  update() {
    const series = this.source.series;
    const chart = this.source.chart;
    if (!series || !chart) { this.shapes = []; return; }

    const ts = chart.timeScale();

    const toPixel = (p: ChartPoint): Point | null => {
      const x = ts.logicalToCoordinate(p.logical as Logical);
      const y = series.priceToCoordinate(p.price);
      return x === null || y === null ? null : { x, y };
    };

    const build = (d: Drawing, preview: boolean): Shape | null => {
      const pts: Point[] = [];
      for (const p of d.points) {
        const px = toPixel(p);
        if (!px) return null;
        pts.push(px);
      }
      if (pts.length === 0) return null;
      return {
        id: preview ? null : d.id,
        kind: d.kind,
        pts,
        raw: d.points,
        selected: !preview && d.id === this.source.selectedId,
        preview,
        text: d.text,
      };
    };

    const out: Shape[] = [];
    for (const d of this.source.drawings) {
      const shape = build(d, false);
      if (shape) out.push(shape);
    }
    if (this.source.preview) {
      const shape = build(this.source.preview, true);
      if (shape) out.push(shape);
    }
    this.shapes = out;
  }

  renderer(): IPrimitivePaneRenderer | null {
    return this.shapes.length === 0 ? null : new DrawingsRenderer(this.shapes);
  }
}

export class DrawingsPrimitive implements ISeriesPrimitive<Time> {
  drawings: Drawing[] = [];
  /** رسمی که هنوز کامل نشده — با حرکت موس به‌روز می‌شود. */
  preview: Drawing | null = null;
  /** رسم انتخاب‌شده — پررنگ‌تر کشیده می‌شود و با Delete پاک می‌شود. */
  selectedId: string | null = null;
  series: ISeriesApi<SeriesType> | null = null;
  chart: IChartApi | null = null;
  private readonly view = new DrawingsPaneView(this);
  /**
   * کتابخانه فقط وقتی داده یا نمای چارت عوض شود دوباره رسم می‌کند. تغییر رسم‌های
   * این primitive هیچ‌کدام از آن دو نیست، پس بدون صدا زدن این، رسمِ تازه کشیده‌شده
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

  setDrawings(drawings: Drawing[]) {
    this.drawings = drawings;
    this.refresh();
  }

  setPreview(preview: Drawing | null) {
    this.preview = preview;
    this.refresh();
  }

  setSelected(id: string | null) {
    if (this.selectedId === id) return;
    this.selectedId = id;
    this.refresh();
  }

  /** کدام رسم زیر این نقطه‌ی صفحه است؟ نزدیک‌ترین برنده است. */
  drawingAt(x: number, y: number): string | null {
    let best: { id: string; d: number } | null = null;
    for (const s of this.view.current) {
      if (s.preview || !s.id) continue;
      const d = distanceToShape(x, y, s.kind, s.pts);
      if (d <= HIT_TOLERANCE && (!best || d < best.d)) best = { id: s.id, d };
    }
    return best?.id ?? null;
  }
}
