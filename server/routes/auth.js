import { Router } from 'express';
import { AuthService } from '../services/authService.js';
import { otpLimiter, otpVerifyLimiter } from '../middleware/rateLimiter.js';
import { authMiddleware } from '../middleware/auth.js';
import prisma from '../config/db.js';

const router = Router();

router.post('/send-otp', otpLimiter, async (req, res) => {
  try {
    const { phone } = req.body;
    const result = await AuthService.sendOtp(phone);

    if (!result.success) {
      return res.status(400).json({ error: result.message });
    }

    res.json(result);
  } catch (err) {
    console.error('Error in send-otp:', err);
    res.status(500).json({ error: 'خطای سرور.' });
  }
});

router.post('/verify-otp', otpVerifyLimiter, async (req, res) => {
  try {
    const { phone, code } = req.body;
    const result = await AuthService.verifyOtp(phone, code);

    if (!result.success) {
      return res.status(401).json({ error: result.message });
    }

    res.cookie('accessToken', result.accessToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });

    res.json({
      message: result.message,
      user: result.user,
      accessToken: result.accessToken,
    });
  } catch (err) {
    console.error('Error in verify-otp:', err);
    res.status(500).json({ error: 'خطای سرور.' });
  }
});

router.get('/me', authMiddleware, async (req, res) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user.userId },
      select: {
        id: true, phone: true, email: true, displayName: true,
        avatarUrl: true, isVerified: true, createdAt: true,
        tradingDNA: {
          select: { level: true, daysActive: true, totalTrades: true, winRate: true, totalPnl: true },
        },
      },
    });

    if (!user) return res.status(404).json({ error: 'کاربر یافت نشد.' });
    res.json({ user });
  } catch (err) {
    console.error('Error in /me:', err);
    res.status(500).json({ error: 'خطای سرور.' });
  }
});

router.post('/logout', (req, res) => {
  res.clearCookie('accessToken');
  res.json({ message: 'با موفقیت خارج شدید.' });
});

export default router;