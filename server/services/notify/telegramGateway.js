/**
 * Goldemy — ارسالِ کدِ ورود از راهِ تلگرام (Telegram Gateway API)
 *
 * ⚠️ چرا این و نه باتِ معمولی: یک باتِ تلگرام *نمی‌تواند* به شماره‌ی موبایل پیام
 * بدهد. بات فقط به کسی می‌تواند پیام بدهد که خودش قبلاً چتِ بات را باز کرده
 * باشد — و کاربری که تازه می‌خواهد ثبت‌نام کند، این کار را نکرده. Gateway API
 * محصولِ جداگانه‌ی خودِ تلگرام دقیقاً برای همین است: کد را به شماره می‌فرستد.
 *
 * ⚠️ رایگان نیست و از موجودیِ حسابِ gateway.telegram.org کم می‌شود.
 *
 * ⚠️ اگر آن شماره اصلاً تلگرام نداشته باشد، ارسال شکست می‌خورد. پس این
 * جایگزینِ پیامک نیست، *مسیرِ اول* است: authService اگر این نشد سراغِ پیامک
 * می‌رود. تا وقتی پیامک تعریف نشده، شکستِ این یعنی کاربر کد را نمی‌گیرد و
 * همان‌جا باید صریح گفته شود، نه اینکه «ارسال شد» بگوییم.
 */

const TOKEN = process.env.TELEGRAM_GATEWAY_TOKEN || '';
const API = 'https://gatewayapi.telegram.org';

export function telegramGatewayEnabled() {
  return Boolean(TOKEN);
}

/** 09123456789 → +989123456789 (E.164؛ Gateway چیزِ دیگری نمی‌پذیرد). */
export function toE164(phone) {
  const digits = String(phone || '').replace(/\D/g, '');
  if (digits.startsWith('98')) return `+${digits}`;
  if (digits.startsWith('0')) return `+98${digits.slice(1)}`;
  return `+98${digits}`;
}

/**
 * @returns {Promise<{ok: boolean, requestId?: string, error?: string}>}
 * هیچ‌وقت throw نمی‌کند — تصمیمِ «حالا چه بگوییم به کاربر» مالِ لایه‌ی بالاست.
 */
export async function sendOtpViaTelegram(phone, code, { ttlSeconds } = {}) {
  if (!telegramGatewayEnabled()) return { ok: false, error: 'not-configured' };

  try {
    const res = await fetch(`${API}/sendVerificationMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${TOKEN}` },
      body: JSON.stringify({
        phone_number: toE164(phone),
        // کد را خودمان می‌دهیم چون همان کدی است که در OtpRecord ذخیره شده؛
        // اگر تلگرام کد بسازد، سرور راهی برای تأییدش ندارد.
        code: String(code),
        ...(ttlSeconds ? { ttl: ttlSeconds } : {}),
      }),
      signal: AbortSignal.timeout(10_000),
    });
    const data = await res.json().catch(() => ({}));

    if (!res.ok || data?.ok === false) {
      const error = data?.error || `HTTP ${res.status}`;
      console.error('[telegram-gateway] ارسالِ کد ناموفق', error);
      return { ok: false, error: String(error) };
    }
    return { ok: true, requestId: data?.result?.request_id };
  } catch (err) {
    console.error('[telegram-gateway] ارسالِ کد ناموفق', err?.message);
    return { ok: false, error: err?.message || 'network' };
  }
}
