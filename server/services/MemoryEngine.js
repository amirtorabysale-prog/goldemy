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
      if (updates.psychology.greedLevel !== undefined) data.greedLevel = Math.max(0, Math.min(100, updates.psychology.greedLevel));
      if (updates.psychology.fearLevel !== undefined) data.fearLevel = Math.max(0, Math.min(100, updates.psychology.fearLevel));
      if (updates.psychology.dominantTrait) data.dominantTrait = updates.psychology.dominantTrait;
    }
    if (updates.lastChatSummary) data.lastChatSummary = updates.lastChatSummary;
    if (Object.keys(data).length === 0) return;
    await prisma.userTradingDNA.upsert({ where: { userId }, create: { userId, ...data }, update: data });
  }

  static async saveMessage(userId, role, content, metadata = null) {
    await prisma.chatMessage.create({ data: { userId, role, content, metadata: metadata || undefined } });
  }

  static async getRecentMessages(userId, limit = 20) {
    return prisma.chatMessage.findMany({ where: { userId }, orderBy: { createdAt: 'desc' }, take: limit });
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
      const closedTrades = await prisma.trade.findMany({ where: { userId, status: 'closed' }, select: { pnl: true } });
      const wins = closedTrades.filter(t => t.pnl > 0).length;
      await prisma.userTradingDNA.update({
        where: { userId },
        data: { winRate: Math.round((wins / closedTrades.length) * 100) },
      });
    }

    return trade;
  }
}

export { MemoryEngine };