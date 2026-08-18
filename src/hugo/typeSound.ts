/**
 * Goldemy — صدای نرمِ تایپِ هوگو
 *
 * فایلِ صوتی نمی‌خواهد: هر تیک با Web Audio API ساخته می‌شود — یک بوقِ
 * بسیار کوتاه با فرکانسِ کمی تصادفی، نه یک کلیکِ یکنواختِ ماشینی.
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

/** یک تیکِ کوتاهِ کلیک‌مانند — صدای ماشین‌تحریر، نه بوقِ اعلان. */
export function playTypeTick() {
  if (!ctx || ctx.state !== 'running') return;
  const t = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'square';
  osc.frequency.value = 580 + Math.random() * 160;
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.exponentialRampToValueAtTime(0.05, t + 0.003);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.032);
  osc.connect(gain).connect(ctx.destination);
  osc.start(t);
  osc.stop(t + 0.04);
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
