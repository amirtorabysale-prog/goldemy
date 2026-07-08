import { Router } from 'express';
import { authMiddleware } from '../middleware/auth.js';
import { MemoryEngine } from '../services/MemoryEngine.js';
import prisma from '../config/db.js';

const router = Router();

router.use(authMiddleware);

router.get('/profile', async (req, res) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user.userId },
      include: { tradingDNA: true },
    });
    if (!user) return res.status(404).json({ error: 'کاربر یافت نشد.' });
    res.json({ id: user.id, phone: user.phone, email: user.email, displayName: user.displayName, tradingDNA: user.tradingDNA });
  } catch (err) {
    res.status(500).json({ error: 'خطای سرور.' });
  }
});

router.put('/profile', async (req, res) => {
  try {
    const { displayName, email } = req.body;
    const data = {};
    if (displayName) data.displayName = displayName;
    if (email) data.email = email;
    const user = await prisma.user.update({
      where: { id: req.user.userId }, data,
      select: { id: true, phone: true, email: true, displayName: true },
    });
    res.json({ message: 'پروفایل آپدیت شد.', user });
  } catch (err) {
    res.status(500).json({ error: 'خطای سرور.' });
  }
});

router.get('/trades', async (req, res) => {
  try {
    const { status, limit = 50, offset = 0 } = req.query;
    const where = { userId: req.user.userId };
    if (status) where.status = status;
    const [trades, total] = await Promise.all([
      prisma.trade.findMany({ where, orderBy: { createdAt: 'desc' }, take: parseInt(limit), skip: parseInt(offset) }),
      prisma.trade.count({ where }),
    ]);
    res.json({ trades, total });
  } catch (err) {
    res.status(500).json({ error: 'خطای سرور.' });
  }
});

router.post('/trades', async (req, res) => {
  try {
    const { type, amount, entryPrice, exitPrice, pnl, status, emotion, notes } = req.body;
    if (!type || !amount || !entryPrice) {
      return res.status(400).json({ error: 'نوع، مقدار و قیمت ورودی الزامی هستند.' });
    }
    const trade = await MemoryEngine.recordTrade(req.user.userId, { type, amount, entryPrice, exitPrice, pnl, status, emotion, notes });
    res.json({ message: 'معامله ثبت شد.', trade });
  } catch (err) {
    res.status(500).json({ error: 'خطای سرور.' });
  }
});

router.get('/dna', async (req, res) => {
  try {
    const dna = await MemoryEngine.getUserDNA(req.user.userId);
    res.json(dna);
  } catch (err) {
    res.status(500).json({ error: 'خطای سرور.' });
  }
});

export default router;