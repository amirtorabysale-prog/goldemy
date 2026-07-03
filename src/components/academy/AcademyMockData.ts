import { LearningModule, LearningNode } from './AcademyTypes';

export const INITIAL_MODULES: LearningModule[] = [
  {
    id: 'm1',
    title: 'Gold Trading Fundamentals',
    persianTitle: 'فصل اول: آموزش جامع ترید و مفاهیم بازار طلای تهران',
    description: 'Learn the core market mechanics, terminology, and risk rules of the gold market.',
    persianDescription: 'آموزش ترید طلای آبشده از صفر. آشنایی با اصطلاحات بنکداران، محاسبه مظنه، حباب‌سنجی و مدیریت ریسک در بازار تهران.',
    orderIndex: 1
  }
];

export const INITIAL_NODES: LearningNode[] = [
  {
    id: 'n1',
    moduleId: 'm1',
    title: 'Market Terminology & Gold Bubble',
    persianTitle: 'درس اول: مظنه طلای آبشده چیست و چگونه محاسبه می‌شود؟',
    description: 'Understand how melted gold is priced and how to calculate the gold bubble.',
    persianDescription: 'در این درس از آموزش ترید طلا، با فرمول تبدیل مظنه به گرم ۱۸ عیار و محاسبه دقیق حباب طلا برای ورود ایمن آشنا می‌شوید.',
    type: 'LESSON',
    xpReward: 30,
    durationMinutes: 8,
    gridX: 0,
    orderIndex: 1,
    content: {
      lectureText: `در بازار سنتی طلای ایران (پله‌های سبزه میدان و بنکداران بزرگ)، قیمت‌ها بر اساس **مظنه** اعلام می‌شود. مظنه یعنی قیمت یک مثقال طلای ۱۷ عیار (معادل ۴.۶۰۸ گرم).

### فرمول طلایی طلاچی:
برای تبدیل مظنه به قیمت یک گرم طلای ۱۸ عیار، کافیست عدد مظنه را تقسیم بر **۴.۳۳۱۵** کنید.

**مثال:** اگر مظنه طلا در بازار ۱۷,۵۰۰,۰۰۰ تومان باشد:
۱۷,۵۰۰,۰۰۰ تقسیم بر ۴.۳۳۱۵۲ برابر است با ۴,۰۴۰,۱۵۰ تومان برای هر گرم طلای ۱۸ عیار.

### حباب طلا چیست؟
تفاوت قیمت معاملاتی طلا در بازار داخلی با ارزش واقعی آن (بر اساس قیمت اونس جهانی طلا و نرخ دلار بازار آزاد) را **حباب طلا** می‌گویند. خرید طلا زمانی که حباب مثبت بالای ۴۰٪ است، ریسک بسیار بالایی دارد زیرا قیمت‌ها در وضعیت حباب هیجانی هستند و احتمال سقوط ناگهانی بالاست.`
    }
  },
  {
    id: 'n2',
    moduleId: 'm1',
    title: 'Bubble Calculation Quiz',
    persianTitle: 'کوییز اول: سنجش حباب و تحلیل هوشمندانه نقاط ورود',
    description: 'Test your understanding of gold calculations and bubble risks.',
    persianDescription: 'آزمون تئوری محاسبات ریاضی طلا. در آموزش معامله‌گری، تشخیص حباب برای جلوگیری از ضررهای سنگین حیاتی است.',
    type: 'QUIZ',
    xpReward: 50,
    durationMinutes: 5,
    gridX: 1, // shift right
    orderIndex: 2,
    content: {
      quizQuestions: [
        {
          question: 'اگر مظنه طلا در بازار ۱۸,۲۰۰,۰۰۰ تومان باشد، قیمت تقریبی یک گرم طلای ۱۸ عیار چقدر است؟',
          options: [
            '۳,۸۰۰,۰۰۰ تومان',
            '۴,۲۰۰,۰۰۰ تومان',
            '۴,۵۰۰,۰۰۰ تومان',
            '۵,۰۰۰,۰۰۰ تومان'
          ],
          correctIndex: 1,
          explanation: 'با تقسیم ۱۸,۲۰۰,۰۰۰ بر فرمول طلایی ۴.۳۳۱۵۲، قیمت تقریبی هر گرم طلای ۱۸ عیار معادل ۴,۲۰۰,۰۰۰ تومان به دست می‌آید.'
        },
        {
          question: 'کدام حالت نشان‌دهنده بیشترین ریسک خرید طلا به عنوان یک نوسان‌گیر باانضباط است؟',
          options: [
            'قیمت طلا منطبق بر اونس جهانی و بدون حباب است.',
            'حباب طلا منفی است و قیمت بازار کمتر از قیمت واقعی است.',
            'حباب طلا به بیش از ۴۵٪ رسیده و بازار در سقف کانال قرار دارد.',
            'بازار پس از اصلاح شدید، به روی خط روند EMA20 بازگشته است.'
          ],
          correctIndex: 2,
          explanation: 'وقتی حباب مثبت به بالای ۴۰٪ الی ۴۵٪ می‌رسد، نشان‌دهنده تله نقدینگی بنکداران و خرید احساسی مردم عادی است. در این سقف‌ها معامله خرید ریسک شدیدی دارد.'
        }
      ]
    }
  },
  {
    id: 'n3',
    moduleId: 'm1',
    title: 'First Demo Trade Placement',
    persianTitle: 'پله سوم: تمرین عملی در شبیه‌ساز معاملات طلا',
    description: 'Execute a paper trade on gold based on bubble levels.',
    persianDescription: 'شبیه‌سازی عملی خرید پله‌ای در ناحیه حمایتی با تنظیم دقیق حد ضرر در محیط شبیه‌ساز معاملات گلدِمی.',
    type: 'DEMO_TRADE',
    xpReward: 80,
    durationMinutes: 10,
    gridX: 0, // center
    orderIndex: 3,
    content: {
      demoTradeSpec: {
        targetSymbol: 'آبشده طلا (مثقال)',
        direction: 'BUY',
        entryZone: '۱۷,۲۰۰,۰۰۰ تا ۱۷,۳۰۰,۰۰۰',
        targetPips: 150000 // Target profit
      }
    }
  },
  {
    id: 'n4',
    moduleId: 'm1',
    title: 'Psychological AI Trade Review',
    persianTitle: 'تحلیل روانشناسی: بازخورد هوشمند مربی هوش مصنوعی',
    description: 'Submit your trade history to the AI for a rule violation scan.',
    persianDescription: 'کالبدشکافی رفتاری اولین معامله شما توسط هوش مصنوعی برای کشف فومو (FOMO) یا طمع. روانشناسی، بخش کلیدی ترید طلا است.',
    type: 'AI_REVIEW',
    xpReward: 100,
    durationMinutes: 12,
    gridX: -1, // shift left
    orderIndex: 4,
    content: {
      aiReviewPrompt: 'آیا در هنگام ثبت اولین معامله خود، ترس از جا ماندن از بازار (FOMO) داشتید؟ بنویسید چه حسی داشتید تا هوش مصنوعی آن را تحلیل کند.'
    }
  },
  {
    id: 'n5',
    moduleId: 'm1',
    title: 'Dynamic Trendlines & EMA 20',
    persianTitle: 'درس دوم: آموزش تحلیل تکنیکال طلا و میانگین متحرک نمایی',
    description: 'Learn how to identify dynamic support using EMA 20 and trend lines.',
    persianDescription: 'رسم علمی خطوط حمایت با اتصال شدوها و استفاده کاربردی از میانگین متحرک (EMA 20) در چارت جهانی و داخلی طلا.',
    type: 'LESSON',
    xpReward: 30,
    durationMinutes: 10,
    gridX: 0,
    orderIndex: 5,
    content: {
      lectureText: `در معاملات طلا، روند دوست همیشگی شماست. خط روند صعودی با متصل کردن کف‌های قیمتی کشیده می‌شود. اما چطور بفهمیم یک خط روند معتبر است؟

۱. **حداقل دو برخورد معتبر:** خط روند باید حداقل دو نقطه حمایتی را مماس کند.
۲. **اتصال شدوها:** در بازارهای پرنوسان، اتصال شدوهای پایینی مرز نهایی دفاع خریداران را مشخص می‌کند.

### میانگین متحرک نمایی (EMA 20):
این اندیکاتور به عنوان یک خط حمایت متحرک عمل می‌کند. قیمت طلا وقتی به خط صعودی EMA 20 واکنش نشان می‌دهد، سیگنال خرید پله‌ای صادر می‌شود. تا زمانی که قیمت در چارت ۴ ساعته بالای EMA 20 تثبیت شده باشد، روند کلی صعودی است و نباید پوزیشن‌های معکوس بگیرید.`
    }
  },
  {
    id: 'n6',
    moduleId: 'm1',
    title: 'Trendline Drawing Assessment',
    persianTitle: 'کوییز دوم: آزمون تشخیص پوزیشن در خط حمایت',
    description: 'Analyze chart setups and choose the safest reaction.',
    persianDescription: 'تحلیل کندل‌های فعال چارت و انتخاب آگاهانه ترین عکس‌العمل معاملاتی برای کسب سود در بازار طلای تهران.',
    type: 'QUIZ',
    xpReward: 50,
    durationMinutes: 5,
    gridX: 1,
    orderIndex: 6,
    content: {
      quizQuestions: [
        {
          question: 'وقتی قیمت طلا پس از یک رالی صعودی به میانگین متحرک EMA 20 در چارت ۴ ساعته برخورد می‌کند و یک کندل چکش سبز (Hammer) ثبت می‌کند، عاقلانه‌ترین کار چیست؟',
          options: [
            'فروش فوری کل دارایی به دلیل ترس از ریزش',
            'خرید پله‌ای با رعایت حد ضرر کمی پایین‌تر از شدوی چکش',
            'پوزیشن فروش تعهدی سنگین بدون حد ضرر',
            'صبر کردن تا قیمت کل روند را بشکند و به سقف قبلی برسد'
          ],
          correctIndex: 1,
          explanation: 'واکنش مثبت قیمت به EMA 20 همراه با کندل بازگشتی چکش، یک موقعیت کم‌ریسک برای خرید پله‌ای (Buy) با قرار دادن حد ضرر زیر شدو ایجاد می‌کند.'
        }
      ]
    }
  }
];