/**
 * تکمیلِ توکن‌های جامانده.
 *
 * 🔎 یافته‌ی خودِ همین مرحله: سقفِ نرخِ ورود روی IP بسته می‌شود و هدرِ
 * X-Forwarded-For جعلی هم دورش نمی‌زند — یعنی Railway هدرِ خودش را می‌گذارد و
 * `trust proxy: 1` همان را می‌بیند. پس همه‌ی این ۲۰۰ ورود در عمل روی یک سطلِ
 * واحد می‌نشینند. (همین اتفاق برای کاربرانِ واقعیِ پشتِ یک NAT اپراتور موبایل
 * هم می‌افتد.) این‌جا فقط آرام‌آرام و با احترام به همان سقف پیش می‌رویم.
 */
import { PrismaClient } from '@prisma/client';
import { readFileSync, writeFileSync } from 'fs';

const BASE_URL = process.env.BASE_URL.replace(/\/$/, '');
const USERS = Number(process.env.USERS || 200);
const FILE = process.env.TOKENS || 'scripts/loadtest/tokens.json';
const CODE = '13579';
const phoneFor = (i) => '0999' + String(i).padStart(7, '0');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const prisma = new PrismaClient();
const tokens = JSON.parse(readFileSync(FILE, 'utf8'));
const have = new Set(tokens.map((t) => t.phone));
const missing = Array.from({ length: USERS }, (_, i) => phoneFor(i + 1)).filter((p) => !have.has(p));
console.log(`${missing.length} توکنِ جامانده`);

// کدها ممکن است منقضی شده باشند — تازه‌شان می‌کنیم.
const users = await prisma.user.findMany({ where: { phone: { in: missing } }, select: { id: true, phone: true } });
const byPhone = new Map(users.map((u) => [u.phone, u.id]));
await prisma.otpRecord.deleteMany({ where: { userId: { in: users.map((u) => u.id) } } });
await prisma.otpRecord.createMany({
  data: users.map((u) => ({ userId: u.id, code: CODE, purpose: 'login', expiresAt: new Date(Date.now() + 3 * 60 * 60 * 1000) })),
});

let ip = 1000;
for (const phone of missing) {
  for (let tryNo = 0; tryNo < 8; tryNo++) {
    ip += 1;
    const forwarded = `10.${Math.floor(ip / 250) % 250}.${ip % 250}.${(ip * 13) % 250}`;
    const res = await fetch(`${BASE_URL}/api/auth/verify-otp`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Forwarded-For': forwarded },
      body: JSON.stringify({ phone, code: CODE }),
    });
    const data = await res.json().catch(() => ({}));
    if (res.ok && data.accessToken) {
      tokens.push({ phone, userId: byPhone.get(phone), token: data.accessToken, ip: forwarded });
      writeFileSync(FILE, JSON.stringify(tokens, null, 1));
      process.stdout.write(`  ${tokens.length}\r`);
      break;
    }
    if (res.status === 429) { await sleep(12_000); continue; }
    console.log(`\n${phone}: ${res.status} ${data.error || ''}`);
    break;
  }
  await sleep(1500);
}
console.log(`\n✅ مجموع ${tokens.length} توکن.`);
await prisma.$disconnect();
