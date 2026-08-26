/**
 * فاز ۱ — ساختِ کاربرانِ تستِ بار و گرفتنِ توکنِ واقعی از سایتِ زنده.
 *
 * چرا این‌طوری: پیامک واقعی فرستاده نمی‌شود و کدِ OTP هم در production به کلاینت
 * برنمی‌گردد. ولی خودِ کد در جدولِ OtpRecord می‌نشیند، پس با دسترسیِ مستقیم به
 * دیتابیس، کد را خودمان می‌گذاریم و بعد از مسیرِ واقعیِ /verify-otp توکن می‌گیریم.
 * یعنی توکن‌ها کاملاً معتبر و از همان مسیرِ کاربرِ واقعی‌اند.
 *
 * X-Forwarded-For برای هر کاربر متفاوت است، چون سقفِ نرخِ ورود (۱۰ در دقیقه روی
 * هر IP) وگرنه ۲۰۰ ورودِ پشت‌سرهم را می‌بندد.
 */
import { PrismaClient } from '@prisma/client';
import { writeFileSync } from 'fs';

const BASE_URL = process.env.BASE_URL?.replace(/\/$/, '');
const USERS = Number(process.env.USERS || 200);
const PHONE_PREFIX = '0999'; // فضای شماره‌ی تستی — با هیچ شماره‌ی واقعی تداخل ندارد
const OUT = process.env.OUT || 'tokens.json';

if (!BASE_URL) throw new Error('BASE_URL لازم است');

const prisma = new PrismaClient();
const phoneFor = (i) => PHONE_PREFIX + String(i).padStart(7, '0');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function main() {
  const phones = Array.from({ length: USERS }, (_, i) => phoneFor(i + 1));

  // ── کاربران ──
  console.log(`ساخت/یافتن ${USERS} کاربر تستی...`);
  for (const phone of phones) {
    await prisma.user.upsert({
      where: { phone },
      create: { phone, displayName: 'LOADTEST', isVerified: true },
      update: { displayName: 'LOADTEST' },
    });
  }

  const users = await prisma.user.findMany({ where: { phone: { in: phones } }, select: { id: true, phone: true } });
  const byPhone = new Map(users.map((u) => [u.phone, u.id]));

  // ── کدهای یک‌بارمصرف ──
  const CODE = '13579';
  await prisma.otpRecord.deleteMany({ where: { userId: { in: users.map((u) => u.id) } } });
  await prisma.otpRecord.createMany({
    data: users.map((u) => ({
      userId: u.id, code: CODE, purpose: 'login',
      expiresAt: new Date(Date.now() + 60 * 60 * 1000),
    })),
  });

  // ── گرفتن توکن از سایت زنده ──
  const tokens = [];
  const failures = [];
  let ip = 0;
  for (const phone of phones) {
    ip += 1;
    const forwarded = `10.${Math.floor(ip / 250) % 250}.${ip % 250}.${(ip * 7) % 250}`;
    try {
      const res = await fetch(`${BASE_URL}/api/auth/verify-otp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Forwarded-For': forwarded },
        body: JSON.stringify({ phone, code: CODE }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.accessToken) {
        tokens.push({ phone, userId: byPhone.get(phone), token: data.accessToken, ip: forwarded });
      } else {
        failures.push({ phone, status: res.status, error: data.error || null });
        if (res.status === 429) await sleep(3000);
      }
    } catch (err) {
      failures.push({ phone, error: String(err.message) });
    }
    if (tokens.length % 25 === 0 && tokens.length) process.stdout.write(`  ${tokens.length} توکن\r`);
  }

  writeFileSync(OUT, JSON.stringify(tokens, null, 1));
  console.log(`\n✅ ${tokens.length} توکن گرفته شد، ${failures.length} شکست.`);
  if (failures.length) console.log(JSON.stringify(failures.slice(0, 5), null, 1));
  await prisma.$disconnect();
}

main().catch(async (e) => { console.error(e); await prisma.$disconnect(); process.exit(1); });
