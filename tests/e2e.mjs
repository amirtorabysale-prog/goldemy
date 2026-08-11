/**
 * Goldemy — تست سرتاسری سناریوهای امنیتی
 *
 * به یک سرور در حال اجرا و دیتابیس واقعی نیاز دارد. راهنمای اجرا در tests/README.md.
 * بخشی از `npm test` نیست چون زیرساخت می‌خواهد.
 */

import fs from 'node:fs';
import WebSocket from 'ws';

const BASE = process.env.GOLDEMY_URL || 'http://127.0.0.1:3999';
const LOG = process.env.GOLDEMY_LOG || '/tmp/goldemy-e2e.log';
const PHONE = '0912' + Math.floor(1000000 + Math.random() * 8999999);

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const post = (path, body) =>
  fetch(BASE + path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  }).then((r) => r.json());

const results = [];
const check = (name, pass, detail = '') => {
  results.push({ name, pass });
  console.log(`${pass ? '✅' : '❌'} ${name}${detail ? ' — ' + detail : ''}`);
};

async function login(phone = PHONE, { skipDevOtpCheck = false } = {}) {
  const sendResult = await post('/api/auth/send-otp', { phone });

  // در production کد نباید در پاسخ باشد
  if (!skipDevOtpCheck) check('کد تایید در پاسخ API برنمی‌گردد', sendResult.devOtp === undefined);

  await sleep(300);
  const lines = fs.readFileSync(LOG, 'utf8').split('\n').filter((l) => l.includes(`OTP for ${phone}`));
  if (lines.length === 0) throw new Error('کد تایید در لاگ سرور پیدا نشد — محدودکننده‌ی نرخ فعال شده؟ سرور را ری‌استارت کنید.');

  const code = lines.at(-1).trim().split(' ').at(-1);
  const res = await post('/api/auth/verify-otp', { phone, code });
  if (!res.accessToken) throw new Error('ورود ناموفق: ' + JSON.stringify(res));
  return res.accessToken;
}

/** یک اتصال احراز هویت‌شده باز می‌کند و پیام‌های دریافتی را جمع می‌کند. */
function connect(token, label) {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(`${BASE.replace('http', 'ws')}/ws`);
    const notes = [];
    let state = null;
    let tick = null;
    let authed = false;

    ws.on('open', () => ws.send(JSON.stringify({ type: 'AUTH', data: { token } })));
    ws.on('message', (raw) => {
      const msg = JSON.parse(raw);
      if (msg.type === 'INIT' || msg.type === 'TICK') {
        if (msg.data.tick) tick = msg.data.tick;
      }
      if (msg.type === 'USER_UPDATE') {
        state = msg.data;
        if (!authed) {
          authed = true;
          resolve({ ws, label, notes, get state() { return state; }, get tick() { return tick; } });
        }
      }
      if (msg.type === 'NOTIFICATION') notes.push(msg.data.message);
    });
    ws.on('error', reject);
    setTimeout(() => reject(new Error(`${label}: مهلت احراز هویت تمام شد`)), 10000);
  });
}

// ══════════════════════════════════════════════

const token = await login();
console.log(`ورود موفق با ${PHONE}\n`);

const a = await connect(token, 'tab-A');
const b = await connect(token, 'tab-B');
await sleep(500);

// ── قیمت ورودِ ساختگی از سمت کلاینت ──
a.notes.length = 0;
a.ws.send(JSON.stringify({ type: 'PLACE_ORDER', data: { type: 'BUY', amount: 1, limitPrice: 1 } }));
await sleep(1500);
check(
  'قیمت ورود ساختگی پذیرفته نمی‌شود',
  a.notes.some((n) => n.includes('سقف شما بالاتر')) && !a.notes.some((n) => n.includes('ثبت شد')),
  a.notes[0] || '(بدون پاسخ)'
);

// ── خرج کردن هم‌زمان یک موجودی از دو اتصال ──
a.notes.length = 0;
b.notes.length = 0;
const balance = a.state.rialBalance;
// ⚠️ قیمت از تیک زنده گرفته می‌شود، نه یک عدد ثابت. پیش‌تر عددی از مقیاس قدیم
// (مظنه) اینجا نوشته شده بود؛ با تغییر واحد به گرم، حجمِ محاسبه‌شده آن‌قدر کوچک
// می‌شد که هر دو سفارش جا می‌شدند و تست دیگر چیزی را نمی‌سنجید.
const price = a.state.positions[0]?.entryPrice || a.tick?.price;
if (!price) throw new Error('قیمت زنده در دسترس نبود — تست هم‌زمانی بی‌معنا می‌شود.');
const amount = Math.floor((balance * 0.9) / price * 10) / 10;

a.ws.send(JSON.stringify({ type: 'PLACE_ORDER', data: { type: 'BUY', amount } }));
b.ws.send(JSON.stringify({ type: 'PLACE_ORDER', data: { type: 'BUY', amount } }));
await sleep(2500);

const orderNotes = [...a.notes, ...b.notes];
check(
  'فقط یکی از دو سفارش هم‌زمان پذیرفته می‌شود',
  orderNotes.filter((n) => n.includes('ثبت شد')).length === 1 &&
  orderNotes.filter((n) => n.includes('کافی نیست')).length === 1,
  `پذیرفته=${orderNotes.filter((n) => n.includes('ثبت شد')).length} ردشده=${orderNotes.filter((n) => n.includes('کافی نیست')).length}`
);
check('موجودی ریالی منفی نمی‌شود', a.state.rialBalance >= 0, Math.round(a.state.rialBalance).toLocaleString('fa-IR'));

// ── تسویه‌ی دوباره‌ی یک پوزیشن ──
// فقط یکی از دو تب موفق شده؛ پوزیشن در همان تب است، پس هر دو را بررسی می‌کنیم.
await sleep(1200);
const position = a.state.positions[0] || b.state.positions[0];
if (!position) {
  check('پوزیشن باز برای تست تسویه', false, 'پوزیشنی ساخته نشد');
} else {
  a.notes.length = 0;
  b.notes.length = 0;
  a.ws.send(JSON.stringify({ type: 'CLOSE_POSITION', data: { id: position.id } }));
  b.ws.send(JSON.stringify({ type: 'CLOSE_POSITION', data: { id: position.id } }));
  await sleep(2500);

  const closeNotes = [...a.notes, ...b.notes];
  // دقت: «تسویه شده است» زیررشته‌ی «تسویه شد» را هم دارد — با نشانه‌ی یکتا تفکیک می‌شود
  const settled = closeNotes.filter((n) => n.includes('سود/زیان')).length;
  const blocked = closeNotes.filter((n) => n.includes('پیش‌تر تسویه شده') || n.includes('یافت نشد')).length;
  check('پوزیشن فقط یک‌بار تسویه می‌شود', settled === 1 && blocked === 1, `تسویه=${settled} مسدود=${blocked}`);
}

// ── دستکاری اوراکل قیمت ──
const before = (await fetch(BASE + '/api/health').then((r) => r.json())).oracle;
for (let i = 0; i < 3; i++) {
  a.ws.send(JSON.stringify({ type: 'REPORT_PRICES', data: { usdIrtPrice: 4_000_000, globalGoldSpot: 19_000 } }));
  await sleep(1100);
}
const after = (await fetch(BASE + '/api/health').then((r) => r.json())).oracle;
const goldDrift = Math.abs(after.gold.value - before.gold.value) / before.gold.value;
const usdDrift = Math.abs(after.usd.value - before.usd.value) / before.usd.value;
check(
  'گزارش قیمت جعلی نمی‌تواند قیمت را یک‌باره جابه‌جا کند',
  goldDrift < 0.03 && usdDrift < 0.03,
  `اونس ${(goldDrift * 100).toFixed(2)}% | دلار ${(usdDrift * 100).toFixed(2)}%`
);

// ── حد سود: تسویه‌ی خودکار، مستقل از اتصال کاربر ──
a.notes.length = 0;
b.notes.length = 0;
const tpEntry = a.tick?.price || 79_000_000;
const tpLevel = Math.round(tpEntry * 1.002); // ۰٫۲٪ بالاتر از قیمت ورود
a.ws.send(JSON.stringify({ type: 'PLACE_ORDER', data: { type: 'BUY', amount: 0.1, takeProfit: tpLevel } }));
await sleep(1200);

const tpPosition = a.state.positions.find((p) => p.takeProfit === tpLevel);
check('سفارش با حد سود ثبت و روی پوزیشن ذخیره می‌شود', !!tpPosition, JSON.stringify(a.state.positions));

// آپستریمِ واقعی در این محیطِ تست در دسترس نیست (شبکه‌ی sandbox)، پس تنها راه حرکت دادن
// قیمت، اجماع گزارش‌های کلاینت است. هر دو اتصال هم‌رأی گزارش می‌دهند تا با حداقل دو
// گزارش‌دهنده‌ی مستقل، گام کامل (نه گام محافظه‌کارانه‌ی تک‌گزارش‌دهنده) اعمال شود.
const highGold = 19000 * 1.08;
const highUsd = Math.round((a.tick?.usdIrtPrice || 185000) * 1.08);
let autoSettled = false;
for (let i = 0; i < 8 && !autoSettled; i++) {
  a.ws.send(JSON.stringify({ type: 'REPORT_PRICES', data: { globalGoldSpot: highGold, usdIrtPrice: highUsd } }));
  b.ws.send(JSON.stringify({ type: 'REPORT_PRICES', data: { globalGoldSpot: highGold, usdIrtPrice: highUsd } }));
  await sleep(1100);
  autoSettled = a.notes.some((n) => n.includes('حد سود') && n.includes('تسویه شد'));
}

check('حد سود به‌طور خودکار (بدون هیچ دستوری از کلاینت) پوزیشن را تسویه می‌کند', autoSettled, a.notes.join(' | '));
check('پوزیشنِ تسویه‌شده دیگر در فهرست پوزیشن‌های باز نیست', !a.state.positions.some((p) => p.id === tpPosition?.id));

// ── Trading DNA واقعاً از تاریخچه‌ی معاملات محاسبه می‌شود ──
const dnaAfter = await fetch(BASE + '/api/user/dna', { headers: { Authorization: `Bearer ${token}` } }).then((r) => r.json());
check(
  'مسیر DNA بعد از معامله، totalTrades واقعی برمی‌گرداند',
  dnaAfter.totalTrades >= 1 && typeof dnaAfter.psychology?.greedLevel === 'number' && typeof dnaAfter.avgRiskReward === 'number',
  JSON.stringify(dnaAfter)
);

// ── ژورنال معاملاتی: یادداشت/احساس روی معامله‌ی خودِ کاربر ──
const journalTargetId = a.state.completedTrades?.[0]?.id;
if (!journalTargetId) {
  check('معامله‌ی بسته‌شده برای تست ژورنال', false, 'معامله‌ی بسته‌شده‌ای پیدا نشد');
} else {
  const patchRes = await fetch(`${BASE}/api/user/trades/${journalTargetId}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({ notes: 'زود وارد شدم، طبق پلن نبود.', emotion: 'fomo' }),
  });
  const patchBody = await patchRes.json();
  check(
    'یادداشت و احساس روی معامله ذخیره می‌شود',
    patchRes.status === 200 && patchBody.trade?.notes === 'زود وارد شدم، طبق پلن نبود.' && patchBody.trade?.emotion === 'fomo',
    JSON.stringify(patchBody)
  );

  const badEmotion = await fetch(`${BASE}/api/user/trades/${journalTargetId}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({ emotion: 'not-a-real-emotion' }),
  });
  check('احساس نامعتبر رد می‌شود', badEmotion.status === 400);

  const otherPhone = '0913' + Math.floor(1000000 + Math.random() * 8999999);
  const otherToken = await login(otherPhone, { skipDevOtpCheck: true });
  const foreignPatch = await fetch(`${BASE}/api/user/trades/${journalTargetId}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${otherToken}` },
    body: JSON.stringify({ notes: 'نباید این کار ممکن باشد' }),
  });
  check('کاربر دیگر نمی‌تواند ژورنال معامله‌ی این کاربر را ویرایش کند', foreignPatch.status === 404);

  // ── تحلیل معامله توسط مربی ──
  // خودِ تولید متن به سرویس مدل زبانی وابسته است و اینجا تست نمی‌شود؛ چیزی که
  // اینجا اهمیت دارد مرز مالکیت و اعتبارسنجی است — یعنی همان چیزی که اگر بشکند،
  // کاربر می‌تواند معامله‌ی دیگری را بخواند.
  const analyze = (body, bearer = token) => fetch(`${BASE}/api/ai-mentor/analyze-trade`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${bearer}` },
    body: JSON.stringify(body),
  });

  const noAuth = await fetch(`${BASE}/api/ai-mentor/analyze-trade`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ tradeId: journalTargetId }),
  });
  check('تحلیل معامله بدون توکن ممکن نیست', noAuth.status === 401, `status=${noAuth.status}`);

  const noId = await analyze({});
  check('تحلیل بدون شناسه‌ی معامله رد می‌شود', noId.status === 400, `status=${noId.status}`);

  const ghost = await analyze({ tradeId: 'trade-that-does-not-exist' });
  check('تحلیل معامله‌ی ناموجود ۴۰۴ می‌دهد', ghost.status === 404, `status=${ghost.status}`);

  const foreignAnalyze = await analyze({ tradeId: journalTargetId }, otherToken);
  check('کاربر دیگر نمی‌تواند معامله‌ی این کاربر را تحلیل کند', foreignAnalyze.status === 404, `status=${foreignAnalyze.status}`);
}

// ── سطح و آواتار ──
{
  const profile = await fetch(BASE + '/api/user/profile', { headers: { Authorization: `Bearer ${token}` } }).then((r) => r.json());
  check(
    'پروفایل سطح و مأموریت‌ها را برمی‌گرداند',
    profile.progress?.level >= 1 && Array.isArray(profile.progress?.missions) && profile.progress.missions.length > 0,
    JSON.stringify(profile.progress?.level)
  );
  check(
    'امتیاز از معامله‌های واقعی حساب شده، نه صفر',
    profile.progress?.xp > 0,
    `xp=${profile.progress?.xp}`
  );
  check(
    'هیچ مأموریتی بدون هدفِ بعدی نمانده (بن‌بست نمی‌شود)',
    profile.progress.missions.every((m) => m.done || m.target !== null)
  );
  check('فهرست آواتارها با وضعیت قفل می‌آید', Array.isArray(profile.avatars) && profile.avatars.some((a) => a.unlocked));

  const setAvatar = (avatarId) => fetch(`${BASE}/api/user/profile`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({ avatarId }),
  });

  const okAvatar = await setAvatar('coin');
  check('آواتارِ باز قابل انتخاب است', okAvatar.status === 200, `status=${okAvatar.status}`);

  const badAvatar = await setAvatar('یک-چیز-جعلی');
  check('آواتار نامعتبر رد می‌شود', badAvatar.status === 400, `status=${badAvatar.status}`);

  // 🛡️ مهم‌ترین بررسی این بخش: قفلِ سطح فقط ظاهری نباشد
  const lockedAvatar = await setAvatar('crown');
  check('آواتار قفل‌شده با درخواست مستقیم هم باز نمی‌شود', lockedAvatar.status === 403, `status=${lockedAvatar.status}`);

  const after = await fetch(BASE + '/api/user/profile', { headers: { Authorization: `Bearer ${token}` } }).then((r) => r.json());
  check('آواتار انتخاب‌شده ذخیره شده و آواتار قفل‌شده جایگزینش نشده', after.avatarId === 'coin', after.avatarId);
}

// ── مسیر حذف‌شده‌ی جعل موجودی ──
const forged = await fetch(BASE + '/api/user/trades', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
  body: JSON.stringify({ type: 'BUY', amount: 1, entryPrice: 1, status: 'closed', pnl: 1e9 }),
});
check('مسیر جعل موجودی دیگر وجود ندارد', forged.status === 404, `status=${forged.status}`);

// ── تاریخچه‌ی چت هوش مصنوعی ──
const history = await fetch(BASE + '/api/ai-mentor/history', { headers: { Authorization: `Bearer ${token}` } });
const historyBody = await history.json();
check('مسیر تاریخچه‌ی چت JSON معتبر می‌دهد', history.status === 200 && Array.isArray(historyBody.history));

a.ws.close();
b.ws.close();
await sleep(300);

const failed = results.filter((r) => !r.pass).length;
console.log(`\n${failed === 0 ? '🎉 همه‌ی تست‌ها موفق' : `⚠️ ${failed} تست ناموفق`} (${results.length - failed}/${results.length})`);
process.exit(failed === 0 ? 0 : 1);
