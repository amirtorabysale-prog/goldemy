/**
 * Goldemy — صداهای رابط کاربری
 *
 * بدون هیچ فایل صوتی: همه‌ی صداها با Web Audio API ساخته می‌شوند. دلیلش اندازه‌ی
 * باندل نیست، تأخیر است — فایل صوتی باید دانلود و رمزگشایی شود و صدای «سفارش ثبت
 * شد» که یک ثانیه دیر برسد، دیگر بازخورد نیست.
 */

export const playSyntheticSound = (type: 'order' | 'profit' | 'loss' | 'error', isMuted: boolean) => {
  if (isMuted) return;
  try {
    const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();

    const playTone = (freq: number, typeStr: OscillatorType, startTime: number, dur: number, vol = 0.08) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.type = typeStr;
      osc.frequency.setValueAtTime(freq, startTime);
      gain.gain.setValueAtTime(vol, startTime);
      gain.gain.exponentialRampToValueAtTime(0.001, startTime + dur);
      osc.start(startTime);
      osc.stop(startTime + dur);
    };

    const now = ctx.currentTime;
    if (type === 'order') {
      playTone(600, 'sine', now, 0.06, 0.08);
      playTone(1000, 'sine', now + 0.06, 0.08, 0.08);
    } else if (type === 'profit') {
      playTone(523.25, 'sine', now, 0.1, 0.1);       
      playTone(659.25, 'sine', now + 0.08, 0.1, 0.1); 
      playTone(783.99, 'sine', now + 0.16, 0.1, 0.1); 
      playTone(1046.50, 'sine', now + 0.24, 0.35, 0.1);
    } else if (type === 'loss') {
      playTone(320, 'triangle', now, 0.12, 0.1);
      playTone(220, 'triangle', now + 0.12, 0.35, 0.1);
    } else if (type === 'error') {
      playTone(180, 'sawtooth', now, 0.15, 0.08);
    }
  } catch (e) {}
};
