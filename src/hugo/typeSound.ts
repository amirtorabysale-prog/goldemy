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
