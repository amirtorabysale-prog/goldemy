/**
 * فاز ۲ — شبیه‌سازیِ N کاربرِ همزمانِ واقعی روی سایتِ زنده.
 *
 * هر کاربرِ مجازی: یک اتصالِ WebSocket که تیک‌های هر ثانیه را می‌گیرد، به‌علاوه‌ی
 * یک حلقه‌ی رفتاری با مکثِ انسانی بین کارها (معامله، داشبورد، آموزش، میدان تصمیم).
 *
 * ⚠️ عمداً هیچ‌وقت REPORT_PRICES نمی‌فرستد: آن پیام ورودیِ اجماعِ قیمت است و ۲۰۰
 * گزارش‌دهنده‌ی ساختگی می‌توانست قیمتِ واقعیِ سایت را جابه‌جا کند. تستِ بار حق
 * ندارد بازار را تکان بدهد.
 *
 * ⚠️ هیچ هدرِ جعلی‌ای فرستاده نمی‌شود: کلِ بار از یک آی‌پیِ واقعی می‌آید، دقیقاً
 * مثل کاربرانِ پشتِ NAT یک اپراتور موبایل. اگر سقفِ نرخ هنوز روی آی‌پی بسته بود،
 * همین‌جا معلوم می‌شود.
 *
 * ⚠️ سوئیچِ ایمنی: اگر نرخِ خطا از ABORT_ERROR_RATE بگذرد، تست خودش را متوقف
 * می‌کند تا سایتِ زنده بیشتر از این زیر فشار نماند.
 */
import { readFileSync } from 'fs';
import WebSocket from 'ws';

const BASE_URL = process.env.BASE_URL.replace(/\/$/, '');
const WS_URL = BASE_URL.replace(/^http/, 'ws');
const TOKENS = JSON.parse(readFileSync(process.env.TOKENS || 'tokens.json', 'utf8'));
const USERS = Math.min(Number(process.env.USERS || 200), TOKENS.length);
const RAMP_MS = Number(process.env.RAMP_MS || 120_000);
const HOLD_MS = Number(process.env.HOLD_MS || 180_000);
const ABORT_ERROR_RATE = Number(process.env.ABORT_ERROR_RATE || 0.35);
const WS_ONLY = process.env.WS_ONLY === '1';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const jitter = (ms) => ms * (0.5 + Math.random());

// ── سنجه‌ها ──
const stats = new Map(); // op → {ok, fail, ms:[]}
const errors = new Map(); // "op status message" → count
const ws = { opened: 0, closed: 0, ticks: 0, authFail: 0, closeCodes: new Map(), gaps: [] };
let aborted = false;

function record(op, ok, ms) {
  let s = stats.get(op);
  if (!s) stats.set(op, (s = { ok: 0, fail: 0, ms: [] }));
  ok ? s.ok++ : s.fail++;
  if (ms != null) s.ms.push(ms);
}
function noteError(op, status, message) {
  const key = `${op} · ${status} · ${String(message || '').slice(0, 90)}`;
  errors.set(key, (errors.get(key) || 0) + 1);
}

async function call(user, op, path, { method = 'GET', body } = {}) {
  const t0 = performance.now();
  try {
    const res = await fetch(`${BASE_URL}${path}`, {
      method,
      headers: {
        Authorization: `Bearer ${user.token}`,
        'Content-Type': 'application/json',
      },
      body: body ? JSON.stringify(body) : undefined,
      signal: AbortSignal.timeout(30_000),
    });
    const ms = performance.now() - t0;
    const text = await res.text();
    let data = null;
    try { data = JSON.parse(text); } catch { /* HTML یا پاسخِ خالی */ }
    record(op, res.ok, ms);
    if (!res.ok) noteError(op, res.status, data?.error ?? text.slice(0, 80));
    return { ok: res.ok, status: res.status, data, bytes: text.length, ms };
  } catch (err) {
    record(op, false, performance.now() - t0);
    noteError(op, 'EXCEPTION', err.message);
    return { ok: false, status: 0, data: null, bytes: 0 };
  }
}

// ── یک کاربرِ مجازی ──
async function virtualUser(user, endAt) {
  const socket = new WebSocket(`${WS_URL}/ws`);
  let lastTick = 0;
  const openPositions = [];

  // زمانِ «تا آماده شدنِ حساب» — از لحظه‌ی باز شدن سوکت تا رسیدنِ اولین وضعیتِ
  // کاربر. این همان چیزی است که کاربر به‌عنوان «سایت بالا آمد» حس می‌کند.
  let authSentAt = 0;
  let firstStateSeen = false;

  socket.on('open', () => {
    ws.opened++;
    authSentAt = performance.now();
    socket.send(JSON.stringify({ type: 'AUTH', data: { token: user.token } }));
  });
  socket.on('message', (raw) => {
    let msg; try { msg = JSON.parse(raw); } catch { return; }
    if (msg.type === 'TICK') {
      ws.ticks++;
      const now = Date.now();
      if (lastTick) ws.gaps.push(now - lastTick);
      lastTick = now;
    }
    if (msg.type === 'USER_UPDATE') {
      if (!firstStateSeen && authSentAt) {
        firstStateSeen = true;
        record('ws:AUTH→آماده شدن حساب', true, performance.now() - authSentAt);
      }
      const positions = msg.data?.positions || [];
      openPositions.length = 0;
      for (const p of positions) openPositions.push(p.id);
    }
    // به‌روزرسانیِ سبکِ جدید — فقط سود/زیانِ پوزیشن‌ها. شمرده می‌شود تا مطمئن
    // شویم سرور واقعاً از این مسیر استفاده می‌کند و نه از USER_UPDATE کامل.
    if (msg.type === 'POSITIONS_PNL') ws.pnlUpdates = (ws.pnlUpdates || 0) + 1;
    // 🐛 قبلاً این‌جا دنبالِ msg.data.variant می‌گشتیم ولی سرور فیلد را `type`
    // می‌فرستد (notify() در server/index.js). یعنی همه‌ی خطاهای سمتِ سوکت بی‌صدا
    // رد می‌شدند و تست به‌غلط «بدون خطا» گزارش می‌داد.
    if (msg.type === 'NOTIFICATION' && msg.data?.type === 'error') {
      noteError('ws:notification', 'error', msg.data?.message);
      record('ws:notification-error', false, null);
    }
  });
  socket.on('close', (code) => {
    ws.closed++;
    ws.closeCodes.set(code, (ws.closeCodes.get(code) || 0) + 1);
  });
  socket.on('error', (err) => noteError('ws:error', 'EXCEPTION', err.message));

  // ورودِ اول: همان چیزی که مرورگر هنگام باز شدن سایت می‌گیرد
  if (!WS_ONLY) {
    await call(user, 'GET /user/profile', '/api/user/profile');
    await call(user, 'GET /user/dna', '/api/user/dna');
    await call(user, 'GET /education/path', '/api/education/path');
  }

  let attempt = null;
  while (Date.now() < endAt && !aborted) {
    // در حالتِ WS_ONLY فقط از مسیرِ سوکت کار می‌کنیم. دلیلش: سقفِ نرخِ HTTP روی
    // IP بسته می‌شود و چون کلِ بار از یک IP می‌آید، ۴۲۹ همه‌چیز را می‌پوشاند و
    // ظرفیتِ واقعیِ سرور دیده نمی‌شود. پیام‌های WebSocket سقفِ جدا و per-socket
    // دارند، پس این حالت ظرفیتِ حقیقیِ حلقه‌ی تیک و دیتابیس را نشان می‌دهد.
    const dice = WS_ONLY ? Math.random() * 0.3 : Math.random();

    if (dice < 0.3) {
      // ── معامله ──
      if (socket.readyState === WebSocket.OPEN) {
        socket.send(JSON.stringify({
          type: 'PLACE_ORDER',
          data: { type: Math.random() < 0.5 ? 'BUY' : 'SELL', amount: 0.1, leverage: 1 },
        }));
        record('ws:PLACE_ORDER', true, null);
      }
      await sleep(jitter(4000));
      if (openPositions.length && socket.readyState === WebSocket.OPEN) {
        socket.send(JSON.stringify({ type: 'CLOSE_POSITION', data: { id: openPositions[0] } }));
        record('ws:CLOSE_POSITION', true, null);
      }
    } else if (dice < 0.5) {
      await call(user, 'GET /user/trades', '/api/user/trades?limit=20');
    } else if (dice < 0.65) {
      await call(user, 'GET /user/dna-profile', '/api/user/dna-profile');
    } else if (dice < 0.8) {
      // ── میدان تصمیم ──
      const list = await call(user, 'GET /arena/scenarios', '/api/arena/scenarios');
      const scenarios = list.data?.scenarios || list.data || [];
      const pick = Array.isArray(scenarios) && scenarios.length
        ? scenarios[Math.floor(Math.random() * scenarios.length)] : null;
      if (pick?.id && !attempt) {
        const made = await call(user, 'POST /arena/attempts', '/api/arena/attempts', {
          method: 'POST', body: { scenarioId: pick.id },
        });
        attempt = made.data?.attemptId || null;
        if (attempt) {
          await call(user, 'POST /arena/attempts/:id/plan', `/api/arena/attempts/${attempt}/plan`, {
            method: 'POST',
            body: { plan: {
              bias: 'up', maxRiskPercent: 2, maxTrades: 3,
              entryConditions: 'شکست سقف قبلی با حجم',
              invalidationConditions: 'بسته شدن زیر کف روز',
            } },
          });
        }
      } else if (attempt) {
        await call(user, 'POST /arena/attempts/:id/advance', `/api/arena/attempts/${attempt}/advance`, {
          method: 'POST', body: { by: 5 },
        });
      }
    } else {
      await call(user, 'GET /education/reviews/today', '/api/education/reviews/today');
    }

    await sleep(jitter(5000)); // مکثِ انسانی
  }

  socket.close();
}

// ── نظارت بر سلامت در حین بار ──
async function healthProbe(endAt) {
  while (Date.now() < endAt && !aborted) {
    const t0 = performance.now();
    try {
      const res = await fetch(`${BASE_URL}/api/health`, { signal: AbortSignal.timeout(20_000) });
      record('GET /health', res.ok, performance.now() - t0);
      if (!res.ok) noteError('GET /health', res.status, '');
    } catch (err) {
      record('GET /health', false, performance.now() - t0);
      noteError('GET /health', 'EXCEPTION', err.message);
    }
    await sleep(5000);
  }
}

function pct(arr, p) {
  if (!arr.length) return null;
  const s = [...arr].sort((a, b) => a - b);
  return Math.round(s[Math.min(s.length - 1, Math.floor((p / 100) * s.length))]);
}

function report(label) {
  const rows = [];
  let totalOk = 0, totalFail = 0;
  for (const [op, s] of [...stats.entries()].sort()) {
    totalOk += s.ok; totalFail += s.fail;
    rows.push({
      op, ok: s.ok, fail: s.fail,
      p50: pct(s.ms, 50), p95: pct(s.ms, 95), p99: pct(s.ms, 99),
      max: s.ms.length ? Math.round(Math.max(...s.ms)) : null,
    });
  }
  console.log(`\n───── ${label} ─────`);
  console.table(rows);
  console.log('WS:', {
    opened: ws.opened, closed: ws.closed, ticks: ws.ticks,
    closeCodes: Object.fromEntries(ws.closeCodes),
    pnlUpdates: ws.pnlUpdates || 0,
    tickGap_p50: pct(ws.gaps, 50), tickGap_p95: pct(ws.gaps, 95), tickGap_max: pct(ws.gaps, 100),
  });
  if (errors.size) {
    console.log('\nخطاها:');
    for (const [k, v] of [...errors.entries()].sort((a, b) => b[1] - a[1]).slice(0, 25)) {
      console.log(`  ${String(v).padStart(6)} × ${k}`);
    }
  }
  const rate = totalFail / Math.max(1, totalOk + totalFail);
  console.log(`\nنرخ خطا: ${(rate * 100).toFixed(1)}%  (${totalFail} از ${totalOk + totalFail})`);
  return rate;
}

async function main() {
  console.log(`هدف: ${BASE_URL}\nکاربران: ${USERS} · ramp ${RAMP_MS / 1000}s · hold ${HOLD_MS / 1000}s`);
  const endAt = Date.now() + RAMP_MS + HOLD_MS;

  const watchdog = setInterval(() => {
    let ok = 0, fail = 0;
    for (const s of stats.values()) { ok += s.ok; fail += s.fail; }
    const total = ok + fail;
    if (total > 200 && fail / total > ABORT_ERROR_RATE) {
      console.error(`\n🛑 نرخ خطا از ${ABORT_ERROR_RATE * 100}% گذشت — توقفِ ایمنی.`);
      aborted = true;
    }
  }, 5000);

  const runners = [healthProbe(endAt)];
  for (let i = 0; i < USERS; i++) {
    runners.push(virtualUser(TOKENS[i], endAt));
    await sleep(RAMP_MS / USERS);
    if (aborted) break;
    if ((i + 1) % 25 === 0) console.log(`  ${i + 1} کاربر فعال · ${Math.round((Date.now() - (endAt - RAMP_MS - HOLD_MS)) / 1000)}s`);
  }
  console.log('✅ همه‌ی کاربران فعال — نگه‌داشتنِ بار...');

  await Promise.allSettled(runners);
  clearInterval(watchdog);
  report(aborted ? 'گزارش نهایی (متوقف‌شده)' : 'گزارش نهایی');
  process.exit(0);
}

main();
