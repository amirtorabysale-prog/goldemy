/**
 * Goldemy — مرکز بازاریابی هوشمند: فراخوانِ Webhook تلگرامِ n8n
 *
 * ⚠️ اینجا هیچ توکنِ تلگرامی نیست — n8n خودش با Credential Storeِ داخلی‌اش به
 * تلگرام وصل می‌شود. Goldemy فقط payload را با یک Secretِ مشترک امضا می‌کند.
 */

const WEBHOOK_TIMEOUT_MS = 10000;

export async function sendToN8n(payload) {
  const url = process.env.N8N_TELEGRAM_WEBHOOK_URL;
  const secret = process.env.N8N_WEBHOOK_SECRET;
  if (!url || !secret) {
    throw new Error('N8N_TELEGRAM_WEBHOOK_URL یا N8N_WEBHOOK_SECRET روی سرور تنظیم نشده است.');
  }

  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Goldemy-Automation-Secret': secret },
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(WEBHOOK_TIMEOUT_MS),
  });

  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(`n8n webhook با کدِ ${res.status} پاسخ داد. ${text.slice(0, 200)}`);
  }
}
