import crypto from 'crypto';
import prisma from '../config/db.js';
import { generateAccessToken, generateRefreshToken } from '../middleware/auth.js';
import { sendOtpViaTelegram, telegramGatewayEnabled } from './notify/telegramGateway.js';

const OTP_EXPIRY_MINUTES = 3;
const OTP_LENGTH = 5;
const OTP_MAX_ATTEMPTS = 5;

// 🛡️ کد یک‌بارمصرف فقط در محیط توسعه به کلاینت برگردانده می‌شود.
// در production هرگز — حتی اگر درگاه پیامک تنظیم نشده باشد.
const IS_DEVELOPMENT = process.env.NODE_ENV === 'development';

// پیام یکسان برای همه‌ی حالت‌های شکست تایید، تا از افشای وجود/عدم وجود کاربر جلوگیری شود
const GENERIC_VERIFY_FAILURE = 'شماره یا کد تایید نامعتبر است.';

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
      return { success: false, message: `کد قبلی هنوز معتبر است. ${waitSeconds} ثانیه دیگر دوباره امتحان کن.` };
    }

    let user = await prisma.user.findUnique({ where: { phone } });
    if (!user) {
      user = await prisma.user.create({ data: { phone } });
    }

    // فضای کامل ۱۰۰٬۰۰۰ حالت (شامل کدهای دارای صفر ابتدایی)
    const code = crypto.randomInt(0, 10 ** OTP_LENGTH).toString().padStart(OTP_LENGTH, '0');

    const record = await prisma.otpRecord.create({
      data: {
        userId: user.id, code, purpose: 'login',
        expiresAt: new Date(Date.now() + OTP_EXPIRY_MINUTES * 60 * 1000),
      },
    });

    /**
     * ⚠️ کدی که به دستِ کاربر نرسیده نباید مسیرِ تلاشِ دوباره را ببندد.
     * بالای همین تابع، وجودِ یک کدِ معتبر باعث می‌شود درخواستِ بعدی با «کد قبلی
     * هنوز معتبر است، ۱۷۰ ثانیه صبر کن» رد شود. اگر رکورد بماند، کاربری که
     * ارسالش شکست خورده سه دقیقه قفل می‌شود — برای خطایی که تقصیرِ او نبوده.
     */
    const discardCode = async () => {
      await prisma.otpRecord.delete({ where: { id: record.id } }).catch(() => {});
    };

    // کد همیشه فقط در لاگ سرور چاپ می‌شود (قابل مشاهده در Railway Logs)
    console.log(`\n🔑 OTP for ${phone}: ${code}\n`);

    if (IS_DEVELOPMENT) {
      return { success: true, message: 'کد تایید ارسال شد.', devOtp: code };
    }

    // ── مسیرِ اول: تلگرام ──
    // ⚠️ ترتیب عمدی است: تلگرام برای کاربرِ ایرانی تقریباً همیشه در دسترس است و
    // برخلافِ پیامک نه فیلترِ اپراتور دارد نه تأخیرِ چنددقیقه‌ای.
    if (telegramGatewayEnabled()) {
      const sent = await sendOtpViaTelegram(phone, code, { ttlSeconds: OTP_EXPIRY_MINUTES * 60 });
      if (sent.ok) {
        return { success: true, message: 'کد تایید در تلگرام برایت فرستاده شد.', channel: 'telegram' };
      }
      console.error('⚠️ ارسالِ کد از تلگرام نشد؛ سراغِ پیامک می‌رویم.', sent.error);
    }

    // ── مسیرِ دوم: پیامک ──
    if (!process.env.SMS_API_KEY) {
      console.error('⚠️ نه تلگرام تنظیم است نه SMS_API_KEY — کد تایید برای کاربر ارسال نشد. فقط در لاگ سرور موجود است.');
      // ⚠️ نباید «ارسال شد» بگوییم وقتی هیچ‌جا نرفته. کاربری که منتظرِ کدی
      // می‌ماند که هرگز نمی‌آید، بدتر از کاربری است که می‌داند چه شده.
      await discardCode();
      return { success: false, message: 'ارسال کد تایید موقتاً ممکن نیست. کمی بعد دوباره امتحان کن.' };
    }

    return { success: true, message: 'کد تایید پیامکی ارسال شد.', channel: 'sms' };
  }

  static async verifyOtp(phone, code) {
    if (!phone || !code) return { success: false, message: GENERIC_VERIFY_FAILURE };

    const user = await prisma.user.findUnique({ where: { phone } });
    if (!user) return { success: false, message: GENERIC_VERIFY_FAILURE };

    // 🛡️ سقف تلاش: کدی که بیش از حد مجاز اشتباه وارد شده باشد دیگر پذیرفته نمی‌شود
    const otpRecord = await prisma.otpRecord.findFirst({
      where: {
        userId: user.id,
        code,
        verified: false,
        expiresAt: { gt: new Date() },
        attempts: { lt: OTP_MAX_ATTEMPTS },
      },
      orderBy: { createdAt: 'desc' },
    });

    if (!otpRecord) {
      await prisma.otpRecord.updateMany({
        where: { userId: user.id, verified: false, expiresAt: { gt: new Date() } },
        data: { attempts: { increment: 1 } },
      });
      return { success: false, message: GENERIC_VERIFY_FAILURE };
    }

    await prisma.otpRecord.update({ where: { id: otpRecord.id }, data: { verified: true } });
    // باطل کردن سایر کدهای فعالِ همین کاربر پس از ورود موفق
    await prisma.otpRecord.updateMany({
      where: { userId: user.id, verified: false },
      data: { attempts: OTP_MAX_ATTEMPTS },
    });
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
