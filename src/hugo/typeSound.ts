/**
 * Goldemy — صدای نرمِ تایپِ هوگو
 *
 * فایلِ صوتی نمی‌خواهد: هر ضربه با Web Audio API ساخته می‌شود.
 *
 * 🐛 **نسخه‌ی قبل «عجیب» بود و کاربر هم همین را گفت.** دو دلیل داشت:
 *   ۱. صدا یک موجِ مربعیِ ~۶۵۰ هرتز بود — بوقِ الکترونیکی، نه کلید.
 *   ۲. برای *هر حرف* پخش می‌شد. تایپ‌رایتر هر ۲۶ میلی‌ثانیه یک حرف نشان
 *      می‌دهد، یعنی ~۳۸ بوق در ثانیه — یک وزوزِ پیوسته، نه تایپ.
 *
 * حالا هر ضربه دو لایه دارد، مثلِ یک کیبوردِ واقعی:
 *   - **کلیک:** یک انفجارِ خیلی کوتاه از نویزِ فیلترشده (برخوردِ کلید)
 *   - **تاک:** یک سینوسیِ بمِ کوتاه (نشستنِ کلید تهِ مسیرش)
 * بلندی، زیر و بمی و حتی فاصله‌ی ضربه‌ها کمی تصادفی‌اند؛ و ضربه‌ها سقفِ
 * سرعت دارند (~۱۲ در ثانیه، نزدیکِ تایپِ واقعی) — حرف‌ها تندتر آشکار می‌شوند
 * ولی گوش ریتمِ انسانی می‌شنود. فاصله کمی بم‌تر و پُرتر است، مثلِ اسپیس‌بار.
 *
 * ⚠️ محدودیتِ اتوپلیِ مرورگر: AudioContext تا وقتی کاربر یک‌بار با صفحه
 * تعامل نکند (کلیک یا کلید) در حالتِ «معلق» می‌ماند و صدا پخش نمی‌شود. این
 * فایل منتظرِ همان اولین تعامل می‌ماند؛ قبل از آن playTypeTick بی‌صدا و
 * بی‌خطا رد می‌شود — هوگو تایپ می‌کند، فقط بی‌صدا، تا کاربر یک‌بار جایی از
 * صفحه را لمس کند.
 */

let ctx: AudioContext | null = null;

function unlock() {
  const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AC) return;
  if (!ctx) ctx = new AC();
  if (ctx.state === 'suspended') void ctx.resume().catch(() => {});
}

if (typeof window !== 'undefined') {
  window.addEventListener('pointerdown', unlock, { once: true, passive: true });
  window.addEventListener('keydown', unlock, { once: true });
}

/** نویزِ سفیدِ کوتاه — یک‌بار ساخته می‌شود و هر ضربه از جای تصادفیِ آن می‌خواند. */
let noise: AudioBuffer | null = null;
function noiseBuffer(ac: AudioContext): AudioBuffer {
  if (noise && noise.sampleRate === ac.sampleRate) return noise;
  const len = Math.floor(ac.sampleRate * 0.25);
  noise = ac.createBuffer(1, len, ac.sampleRate);
  const data = noise.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
  return noise;
}

/** زمانِ آخرین ضربه‌ی پخش‌شده (ثانیه‌ی AudioContext) و فاصله‌ی بعدی. */
let lastTick = 0;
let nextGap = 0.08;

/**
 * یک ضربه‌ی کلید — کلیکِ نویزی به‌علاوه‌ی تاکِ بم.
 *
 * ⚠️ همه‌ی حرف‌ها صدا نمی‌دهند: اگر از ضربه‌ی قبلی کمتر از `nextGap` گذشته
 * باشد، این یکی بی‌صدا رد می‌شود. همین سقف است که وزوز را به تایپ تبدیل می‌کند.
 */
export function playTypeTick(ch?: string) {
  if (!ctx || ctx.state !== 'running') return;
  const ac = ctx;
  const t = ac.currentTime;
  const isSpace = ch === ' ';
  // فاصله همیشه صدا می‌دهد (مرزِ کلمه را گوش می‌شنود)، ولی نه دو تا پشتِ‌سرهم.
  if (t - lastTick < (isSpace ? 0.05 : nextGap)) return;
  lastTick = t;
  nextGap = 0.065 + Math.random() * 0.045;

  const velocity = 0.7 + Math.random() * 0.3;

  // ── کلیک: نویزِ باندگذر، حمله‌ی ۱ms، افتِ ۲۰ تا ۳۰ms ──
  const src = ac.createBufferSource();
  src.buffer = noiseBuffer(ac);
  const band = ac.createBiquadFilter();
  band.type = 'bandpass';
  band.frequency.value = (isSpace ? 1300 : 2300) + Math.random() * 900;
  band.Q.value = 0.9;
  const clickGain = ac.createGain();
  const clickDecay = 0.018 + Math.random() * 0.012;
  clickGain.gain.setValueAtTime(0.0001, t);
  clickGain.gain.exponentialRampToValueAtTime(0.09 * velocity, t + 0.001);
  clickGain.gain.exponentialRampToValueAtTime(0.0001, t + clickDecay);
  src.connect(band).connect(clickGain).connect(ac.destination);
  src.start(t, Math.random() * 0.2, clickDecay + 0.01);

  // ── تاک: سینوسیِ بم با افتِ کوتاهِ زیر و بمی ──
  const osc = ac.createOscillator();
  osc.type = 'sine';
  const base = (isSpace ? 120 : 165) + Math.random() * 35;
  osc.frequency.setValueAtTime(base, t);
  osc.frequency.exponentialRampToValueAtTime(base * 0.72, t + 0.04);
  const thockGain = ac.createGain();
  thockGain.gain.setValueAtTime(0.0001, t);
  thockGain.gain.exponentialRampToValueAtTime((isSpace ? 0.05 : 0.032) * velocity, t + 0.002);
  thockGain.gain.exponentialRampToValueAtTime(0.0001, t + (isSpace ? 0.07 : 0.045));
  osc.connect(thockGain).connect(ac.destination);
  osc.start(t);
  osc.stop(t + 0.08);
}

/** یک نُتِ نرمِ کوتاه — کمکیِ داخلی برای صداهای تور. */
function tone(freq: number, start: number, dur: number, peak: number, type: OscillatorType = 'sine') {
  if (!ctx) return;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(peak, start + dur * 0.25);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + dur);
  osc.connect(gain).connect(ctx.destination);
  osc.start(start);
  osc.stop(start + dur + 0.02);
}

/** ورودِ هوگو به یک قدمِ تازه‌ی تور — یک «دینگ» بسیار ملایمِ دو-نتی. */
export function playTourEnter() {
  if (!ctx || ctx.state !== 'running') return;
  const t = ctx.currentTime;
  tone(660, t, 0.12, 0.045);
  tone(880, t + 0.06, 0.14, 0.04);
}

/** قدمِ هشدار/نگران‌کننده‌ی تور — نتِ پایین‌تر و کِشیده‌تر، بدونِ زنگ‌زدگیِ اعلانِ خطا. */
export function playTourWarning() {
  if (!ctx || ctx.state !== 'running') return;
  const t = ctx.currentTime;
  tone(320, t, 0.22, 0.05, 'triangle');
}

/** پایانِ تور — یک آرپژِ کوتاهِ سه‌نتی، جشن‌گونه ولی هنوز «ملایم». */
export function playTourCelebrate() {
  if (!ctx || ctx.state !== 'running') return;
  const t = ctx.currentTime;
  tone(523, t, 0.14, 0.045);
  tone(659, t + 0.09, 0.14, 0.045);
  tone(784, t + 0.18, 0.2, 0.05);
}
