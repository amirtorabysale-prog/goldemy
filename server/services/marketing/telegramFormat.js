/**
 * Goldemy — مرکز بازاریابی هوشمند: فرمتِ امنِ پیامِ تلگرام (HTML)
 *
 * ⚠️ Telegram با parse_mode=HTML فقط تگ‌های محدودی را می‌فهمد (b, i, a, code, …)
 * و هر `<`/`>`/`&` خارج از آن‌ها باید escape شود، وگرنه ارسال با خطای «entity
 * parsing» رد می‌شود یا HTML خام دیده می‌شود. اینجا فقط escape می‌کنیم و خودمان
 * تگی تولید نمی‌کنیم — ورودیِ AI را متنِ ساده فرض می‌کنیم، نه HTML امن.
 */

export function escapeTelegramHtml(text) {
  return String(text ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

/**
 * پیامِ نهاییِ تلگرام را از اجزای محتوا می‌سازد. همه‌ی بخش‌ها escape می‌شوند؛
 * فقط لینکِ CTA (اگر باشد) با تگِ `<a>` واقعی درج می‌شود.
 */
export function buildTelegramMessage({ title, body, cta, ctaUrl }) {
  const parts = [];
  if (title) parts.push(`<b>${escapeTelegramHtml(title)}</b>`);
  if (body) parts.push(escapeTelegramHtml(body).trim());
  if (cta && ctaUrl) {
    parts.push(`🔗 <a href="${escapeTelegramHtml(ctaUrl)}">${escapeTelegramHtml(cta)}</a>`);
  } else if (cta) {
    parts.push(escapeTelegramHtml(cta));
  }
  return parts.filter(Boolean).join('\n\n');
}
