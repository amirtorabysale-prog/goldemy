import prisma from '../config/db.js';

class MemoryEngine {

  static async getUserDNA(userId) {
    // 🐛 در تست ۵۰۰ کاربره این مسیر چند بار ۵۰۰ داد: خواندنِ «نبود» و بعد
    // ساختن، وقتی دو درخواستِ همان کاربر هم‌زمان می‌آیند (سوکت و /api/user/dna
    // در لحظه‌ی باز شدن سایت)، هر دو «نبود» را می‌بینند و دومی با P2002 می‌شکند.
    // همان شکلِ درستی که در hydrate هم نشست: اگر کسِ دیگری زودتر ساخت، همان را بردار.
    let dna = await prisma.userTradingDNA.findUnique({ where: { userId } });
    if (!dna) {
      try {
        dna = await prisma.userTradingDNA.create({ data: { userId } });
      } catch (err) {
        if (err?.code !== 'P2002') throw err;
        dna = await prisma.userTradingDNA.findUnique({ where: { userId } });
      }
    }
    return {
      level: dna.level, daysActive: dna.daysActive, totalTrades: dna.totalTrades,
      winRate: dna.winRate, totalPnl: dna.totalPnl, avgRiskReward: dna.avgRiskReward,
      fomoTrades: dna.fomoTrades, revengeTrades: dna.revengeTrades,
      // 🧬 این‌ها دیگر حدس مدل زبانی نیستند — از server/services/dnaEngine.js و
      // تاریخچه‌ی واقعی معاملات محاسبه می‌شوند (رجوع کنید به CLOSE_POSITION در index.js).
      psychology: { greedLevel: dna.greedLevel, fearLevel: dna.fearLevel, disciplineScore: dna.disciplineScore, dominantTrait: dna.dominantTrait },
      lastChatSummary: dna.lastChatSummary || null,
    };
  }

  /**
   * ⚠️ عمداً فقط lastChatSummary را می‌پذیرد.
   * شاخص‌های روانی (greedLevel/fearLevel/disciplineScore/dominantTrait) از این تابع
   * قابل نوشتن نیستند — تنها منبعشان دیگر computeDnaSnapshot در دنای واقعی معاملات
   * است. پیش‌تر هوش مصنوعی این اعداد را در هر گفتگو حدس می‌زد و بازنویسی می‌کرد.
   */
  static async updateChatSummary(userId, summary) {
    if (!summary) return;
    const lastChatSummary = String(summary).slice(0, 1000);
    await prisma.userTradingDNA.upsert({
      where: { userId },
      create: { userId, lastChatSummary },
      update: { lastChatSummary },
    });
  }

  // ✅ مدل در schema.prisma نامش AiMessage است (نه ChatMessage)
  static async saveMessage(userId, role, content, metadata = null) {
    return prisma.aiMessage.create({
      data: { userId, role, content, metadata: metadata || undefined },
    });
  }

  static async getRecentMessages(userId, limit = 20) {
    return prisma.aiMessage.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      take: limit,
    });
  }

  // 🛑 recordTrade حذف شد: تنها فراخوانی‌کننده‌اش مسیر POST /api/user/trades بود که
  // اجازه می‌داد کاربر status و pnl دلخواه بفرستد و موجودی خودش را جعل کند.
  // ثبت و تسویه‌ی معامله فقط در server/index.js و داخل تراکنش قفل‌شده انجام می‌شود.
}

export { MemoryEngine };
