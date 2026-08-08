import prisma from '../config/db.js';

class MemoryEngine {

  static async getUserDNA(userId) {
    let dna = await prisma.userTradingDNA.findUnique({ where: { userId } });
    if (!dna) {
      dna = await prisma.userTradingDNA.create({ data: { userId } });
    }
    return {
      level: dna.level, daysActive: dna.daysActive, totalTrades: dna.totalTrades,
      winRate: dna.winRate, totalPnl: dna.totalPnl,
      psychology: { greedLevel: dna.greedLevel, fearLevel: dna.fearLevel, disciplineScore: dna.disciplineScore, dominantTrait: dna.dominantTrait },
      lastChatSummary: dna.lastChatSummary || null,
    };
  }

  static async updateUserDNA(userId, updates) {
    const data = {};
    if (updates.psychology) {
      if (updates.psychology.greedLevel !== undefined) data.greedLevel = Math.max(0, Math.min(100, Math.round(updates.psychology.greedLevel)));
      if (updates.psychology.fearLevel !== undefined) data.fearLevel = Math.max(0, Math.min(100, Math.round(updates.psychology.fearLevel)));
      if (updates.psychology.dominantTrait) data.dominantTrait = String(updates.psychology.dominantTrait).slice(0, 120);
    }
    if (updates.lastChatSummary) data.lastChatSummary = String(updates.lastChatSummary).slice(0, 1000);
    if (Object.keys(data).length === 0) return;
    await prisma.userTradingDNA.upsert({ where: { userId }, create: { userId, ...data }, update: data });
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

  static async recordTrade(userId, tradeData) {
    const trade = await prisma.trade.create({
      data: {
        userId, type: tradeData.type, goldAmount: tradeData.amount,
        entryPrice: tradeData.entryPrice, exitPrice: tradeData.exitPrice,
        pnl: tradeData.pnl, status: tradeData.status || 'open',
        emotion: tradeData.emotion, notes: tradeData.notes,
      },
    });

    if (tradeData.status === 'closed') {
      await prisma.userTradingDNA.upsert({
        where: { userId },
        create: { userId, totalTrades: 1, totalPnl: tradeData.pnl || 0 },
        update: { totalTrades: { increment: 1 }, totalPnl: { increment: tradeData.pnl || 0 } },
      });
      const [closedCount, winCount] = await Promise.all([
        prisma.trade.count({ where: { userId, status: 'closed' } }),
        prisma.trade.count({ where: { userId, status: 'closed', pnl: { gt: 0 } } }),
      ]);
      await prisma.userTradingDNA.update({
        where: { userId },
        data: { winRate: closedCount > 0 ? Math.round((winCount / closedCount) * 100) : 0 },
      });
    }

    return trade;
  }
}

export { MemoryEngine };
