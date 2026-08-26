/**
 * فاز ۳ — پاک کردنِ ردِ تست از دیتابیسِ واقعی.
 * حذفِ کاربرِ تستی، بقیه‌ی رکوردهایش را cascade می‌برد (schema.prisma).
 */
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();
const PHONE_PREFIX = '0999';

const users = await prisma.user.findMany({
  where: { phone: { startsWith: PHONE_PREFIX }, displayName: 'LOADTEST' },
  select: { id: true },
});
console.log(`${users.length} کاربر تستی پیدا شد.`);

const ids = users.map((u) => u.id);
const trades = await prisma.trade.count({ where: { userId: { in: ids } } });
const attempts = await prisma.attempt.count({ where: { userId: { in: ids } } });
console.log(`  ${trades} معامله · ${attempts} تلاشِ میدان تصمیم`);

const del = await prisma.user.deleteMany({ where: { id: { in: ids } } });
console.log(`✅ ${del.count} کاربر حذف شد.`);
await prisma.$disconnect();
