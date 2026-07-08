import crypto from 'crypto';
import prisma from '../config/db.js';
import { generateAccessToken, generateRefreshToken } from '../middleware/auth.js';

const OTP_EXPIRY_MINUTES = 3;
const OTP_LENGTH = 5;

class AuthService {

  static async sendOtp(phone) {
    if (!phone || !/^09\d{9}$/.test(phone)) {
      return { success: false, message: 'شماره موبایل نامعتبر است.' };
    }

    const lastOtp = await prisma.otpRecord.findFirst({
      where: { user: { phone }, verified: false, expiresAt: { gt: new Date() } },
      orderBy: { createdAt: 'desc' },
    });
    if (lastOtp) {
      const waitSeconds = Math.ceil((lastOtp.expiresAt.getTime() - Date.now()) / 1000);
      return { success: false, message: `کد قبلی هنوز معتبر است. ${waitSeconds} ثانیه دیگر دوباره تلاش کنید.` };
    }

    let user = await prisma.user.findUnique({ where: { phone } });
    if (!user) {
      user = await prisma.user.create({ data: { phone }, include: { tradingDNA: true } });
    }

    const code = crypto.randomInt(10000, 99999).toString();

    await prisma.otpRecord.create({
      data: {
        userId: user.id, code, purpose: 'login',
        expiresAt: new Date(Date.now() + OTP_EXPIRY_MINUTES * 60 * 1000),
      },
    });

    if (process.env.NODE_ENV === 'development' || !process.env.SMS_API_KEY) {
      console.log(`\n🔑 OTP for ${phone}: ${code}\n`);
      return { success: true, message: 'کد تایید ارسال شد.', devOtp: code };
    }

    return { success: true, message: 'کد تایید پیامکی ارسال شد.' };
  }

  static async verifyOtp(phone, code) {
    if (!phone || !code) return { success: false, message: 'شماره و کد الزامی است.' };

    const user = await prisma.user.findUnique({ where: { phone } });
    if (!user) return { success: false, message: 'کاربر یافت نشد.' };

    const otpRecord = await prisma.otpRecord.findFirst({
      where: { userId: user.id, code, verified: false, expiresAt: { gt: new Date() } },
      orderBy: { createdAt: 'desc' },
    });

    if (!otpRecord) {
      await prisma.otpRecord.updateMany({
        where: { userId: user.id, verified: false },
        data: { attempts: { increment: 1 } },
      });
      return { success: false, message: 'کد تایید نامعتبر یا منقضی شده.' };
    }

    await prisma.otpRecord.update({ where: { id: otpRecord.id }, data: { verified: true } });
    await prisma.user.update({ where: { id: user.id }, data: { isVerified: true } });

    const accessToken = generateAccessToken(user.id, user.phone);
    const refreshToken = generateRefreshToken(user.id);

    return {
      success: true, message: 'ورود موفق.', accessToken, refreshToken,
      user: { id: user.id, phone: user.phone, displayName: user.displayName, isVerified: user.isVerified },
    };
  }
}

export { AuthService };