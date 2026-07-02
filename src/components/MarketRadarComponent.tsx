import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Flame, 
  Newspaper, 
  Activity, 
  TrendingUp, 
  TrendingDown, 
  TrendingUpDown,
  Zap, 
  Sparkles, 
  Check, 
  Smile, 
  Frown, 
  BookOpen, 
  Compass, 
  Award,
  RefreshCw,
  Terminal,
  Globe,
  Cpu,
  Database,
  CheckCircle2,
  AlertCircle,
  ChevronDown,
  ChevronUp,
  Lock,
  Unlock,
  Play,
  Pause,
  Video,
  Users,
  CreditCard,
  Volume2,
  Bookmark
} from 'lucide-react';
import { UserState } from '../types.js';
import InteractiveAcademyComponent from './InteractiveAcademyComponent.js';

// Farsi Digit/Price Formatter
const formatPersianNumber = (num: number | string, decimals = 0): string => {
  if (num === null || num === undefined) return '';
  const parsed = typeof num === 'string' ? parseFloat(num) : num;
  return parsed.toLocaleString('fa-IR', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
};

interface NewsItem {
  id: string;
  category: 'high' | 'medium' | 'noise';
  time: string;
  source: string;
  title: string;
  summary: string;
  impactType: 'bullish' | 'bearish' | 'volatile' | 'bubble';
  impactLabel: string;
  satiricalAnalysis: string;
  marketHypeLevel: number; // 1-100%
  views: number;
}

const INITIAL_NEWS: NewsItem[] = [
  {
    id: 'n1',
    category: 'high',
    time: '۲ ساعت پیش (بروزرسانی شده)',
    source: 'بلومبرگ + کیتکو + سبزه میدان',
    title: 'کاهش ناگهانی نرخ بهره فدرال رزرو و پرواز تاریخی انس جهانی طلا به سقف مقاومتی جدید',
    summary: 'فدرال رزرو طبق گزارش بلومبرگ نرخ بهره را ۰.۵ درصد کاهش داد که منجر به افزایش سریع انس به محدوده تاریخی شد. همزمان تقاضای سنگین فیزیکی حواله طلا در سبزه میدان تهران ثبت شده است.',
    impactType: 'bullish',
    impactLabel: '🟢 صعودی شدید مظنه آبشده',
    satiricalAnalysis: 'تحلیل کنایه‌آمیز استاد طلاچی: آقای جرمی پاول در واشنگتن دهن باز می‌کنه و چهار کلمه حرف می‌زنه، دلال‌های سبزه میدان ما بلافاصله دیسک کمر می‌گیرن از بس که باید کیسه‌های ریال رو واسه پله‌های بالاتر جابجا کنن! تماشا کنید آماتورهای همیشه در صحنه رو که جوری هجوم آوردن برای خرید آبشده در سقف کانال، انگار انس طلا رو فردا قراره تحریم کنن! داداش من، این سود انس مال بانک‌های سوئیسیه، واسه تو فقط حباب ۱۷ درصدی می‌مونه که پس‌فردا با یک اصلاح کوچک جیبت رو سوراخ می‌کنه. امروز کرکره طمع رو بکش پایین و تماشاچی باش!',
    marketHypeLevel: 94,
    views: 2450
  },
  {
    id: 'n2',
    category: 'high',
    time: '۴ ساعت پیش',
    source: 'بانک مرکزی (CBI.ir) + کدال (Codal.ir)',
    title: 'اعلام رسمی ضرب و عرضه گسترده سکه‌های جدید بدون تاریخ ۸۶ به همراه شفاف‌سازی صندوق‌های طلا',
    summary: 'بانک مرکزی اعلام کرد تمامی سکه‌های ضرب جدید بدون قید تاریخ سال ۱۳۸۶ و با تاریخ روز عرضه خواهند شد. همچنین ترازهای مالی صندوق‌های طلا در سامانه کدال بارگذاری شد.',
    impactType: 'bearish',
    impactLabel: '🔴 نزولی شدید حباب قیمتی',
    satiricalAnalysis: 'تحلیل کنایه‌آمیز استاد طلاچی: سال‌هاست ملت باهوش ما دارن پول خون پدرشون رو بابت حباب سکه ضرب ۸۶ می‌دن، چون خیال می‌کردن فرمول ساختش عتیقه‌ست یا طلای متفاوتی داره! حالا بانک مرکزی دکمه جادویی رو زده و گفته سکه جدید با تاریخ روز می‌زنیم. یعنی تماشای قیافه دلال‌های کله‌گنده‌ای که انبارهاشون پر از سکه ۸۶ بود دیدن داره! حباب‌ها مثل بستنی یخی زیر آفتاب مرداد داره آب میشه و آماتورها بدو بدو دارن سکه‌هاشون رو حراج می‌کنن. قانون طلایی طلاچی: حباب که از حد گذشت، سوزن بانک مرکزی نزدیکه!',
    marketHypeLevel: 89,
    views: 3120
  },
  {
    id: 'n3',
    category: 'medium',
    time: '۶ ساعت پیش',
    source: 'دنیای اقتصاد + تجارت‌نیوز (TejaratNews)',
    title: 'ابهام در آیین‌نامه ثبت کدملی خریداران طلای آبشده بالای ۱۵ گرم در سامانه جامع تجارت',
    summary: 'سازمان امور مالیاتی بخشنامه جدیدی صادر کرده که بر اساس آن معاملات طلا باید با هویت کامل خریدار در سامانه ثبت شود. این بخشنامه موجب سردرگمی شدید و فریز موقت معاملات بنکداری شد.',
    impactType: 'volatile',
    impactLabel: '🟡 نوسان هیجانی و فریز بازار فیزیکی',
    satiricalAnalysis: 'تحلیل کنایه‌آمیز استاد طلاچی: یعنی عاشق این شگردهای بازار طلای تهرانم! تا یه بخشنامه مالیاتی میاد، بلافاصله کل کامپیوترها و کارتخوان‌های پاساژهای طلا دچار سکته مغزی میشن و میرن تو کما! دلال‌ها میگن سیستم قطعه، آماتور بخت‌برگشته هم خیال می‌کنه قحطی طلا اومده و از ترسش میره از دلال‌های گذری طلای بدون فاکتور با عیار مشکوک می‌خره. مالیات رو که باید بدی جگرگوشه، ولی کارهای عجیب نکن که تهش بفهمی مس ذوب‌شده خریدی بجای طلای ۱۷ عیار!',
    marketHypeLevel: 68,
    views: 1560
  },
  {
    id: 'n4',
    category: 'medium',
    time: '۸ ساعت پیش',
    source: 'ایرنا (IRNA) + تسنیم (Tasnim)',
    title: 'سیگنال‌های متناقض سیاسی در خصوص توافقات فنی و نوسان محدود دلار در کانال ثبات',
    summary: 'رسانه‌های رسمی خبر از سفر هیئت‌های کارشناسی دیپلماتیک دادند. دلار بازار آزاد واکنش سردی نشان داده و در محدوده‌ای باریک نوسان می‌کند.',
    impactType: 'volatile',
    impactLabel: '🟡 رنج موقت و بی‌تصمیمی توده',
    satiricalAnalysis: 'تحلیل کنایه‌آمیز استاد طلاچی: اخبار سیاسی باز اومد و دلال‌های پیاده‌رو چهارراه استانبول جوری ژست دیپلماتیک گرفتن که انگار خودشون پشت میز مذاکره بودن! هر شایعه بی‌پایه‌ای رو جوری باد می‌کنند که دلار رو چند صد تومن جابجا کنن و کارمزد معامله رو بکشن بالا. آماتور ساده‌لوح هم طلاهاش رو حراج می‌کنه که بره دلار کاغذی بخره. معامله‌گر باهوش می‌دونه نوسان بازار آزاد دست سه تا کانال تلگرامیه که از استانبول دارن رنج می‌کشن؛ بیانیه‌ها بهانه‌ست واسه خالی کردن جیب تو!',
    marketHypeLevel: 45,
    views: 1890
  },
  {
    id: 'n5',
    category: 'noise',
    time: '۱۰ ساعت پیش',
    source: 'پیج‌های اینستاگرامی + سیگنال‌فروشان فردایی',
    title: 'شایعات سقف‌شکنی مجدد مظنه طلا و تحلیل‌های فضایی بر اساس فال قهوه و پکیج‌های نوسان‌گیری',
    summary: 'برخی کانال‌های غیررسمی با ایجاد جو روانی اصرار بر پرواز مظنه آبشده به پله‌های رویایی دارند و کاربران را تشویق به خریدهای اهرمی سنگین شبانه می‌کنند.',
    impactType: 'bubble',
    impactLabel: '🤡 حباب کاذب تلگرامی / فاقد ارزش معاملاتی',
    satiricalAnalysis: 'تحلیل کنایه‌آمیز استاد طلاچی: باز این نابغه‌های پکیج‌فروش که تا دیروز فوت‌وفن مخ‌زنی یا ریاضی کنکور درس می‌دادن، یه شبه کت‌شلوار پوشیدن و شدن تئوریسین ارشد صنف بنکداران طلا! جالب اینجاست که ۵۰ هزار نفر هم زیر پستش نوشتن «استاد دمت گرم، پراید رو فروختم رفتم طلای تعهدی فردایی خریدم». آخه مومن، کسی که تحلیلش بر اساس فال قهوه و فاز سیاره‌ها در آسمانه، جاش تو بازار سبزه میدان نیست، جاش تو بخش فوریت‌های روان‌پزشکیه! معاملات فردایی ساعت ۱ نصف شب یعنی قمار روی هوای تاریک!',
    marketHypeLevel: 98,
    views: 4120
  },
  {
    id: 'n6',
    category: 'noise',
    time: '۱۲ ساعت پیش',
    source: 'کانال‌های فرعی تلگرام + لیدرهای غیررسمی',
    title: 'شایعه انسداد گسترده کارت‌های بانکی معامله‌گران تعهدی طلا و هراس آماتورها',
    summary: 'شایعات تایید نشده‌ای در فضای مجازی مبنی بر انسداد حساب‌های فعالان طلا به دلیل تراکنش‌های بالا پخش شده که ترس مقطعی ایجاد کرده است.',
    impactType: 'bearish',
    impactLabel: '🔴 نزولی کاذب ناشی از هراس ساختگی',
    satiricalAnalysis: 'تحلیل کنایه‌آمیز استاد طلاچی: هر وقت دلال‌های کله‌گنده بازار می‌خوان قیمت طلا رو بیارن پایین تا خودشون تو کف مفت‌خری کنند، یه شایعه انسداد حساب می‌فرستن تو بازار. آماتورها هم مثل برگ بید می‌لرزند و طلاهاشون رو تقدیم همون دلال‌ها می‌کنند. سه روز بعد که قیمت کشید بالا، تازه می‌فهمند بازیچه سناریوی تکراری شدند. حساب اونی مسدود میشه که روزی ۱۰ میلیارد تومن گردش بدون مبنا داره، نه تو با ۵ گرم طلا آب‌شده دمو، نترس بابا سفت بچسب به دارایی‌ت!',
    marketHypeLevel: 75,
    views: 2950
  }
];

// 10 Core reference sources details
const REFERENCE_SOURCES = [
  { name: 'TGJU.org', label: 'نرخ لحظه‌ای مظنه', origin: 'داخلی (Domestic)' },
  { name: 'Subzeh Meydan', label: 'فیزیکی سبزه میدان', origin: 'داخلی (Domestic)' },
  { name: 'CBI.ir', label: 'سیاست‌های بانک مرکزی', origin: 'حاکمیتی (Policy)' },
  { name: 'Codal.ir', label: 'شفاف‌سازی بورس طلا', origin: 'حاکمیتی (Policy)' },
  { name: 'Donya-e-Eqtesad', label: 'تحلیل اقتصاد کلان', origin: 'رسانه‌ای (Media)' },
  { name: 'TejaratNews / EcoIran', label: 'مانیتورینگ تحولات طلا', origin: 'رسانه‌ای (Media)' },
  { name: 'IRNA / Tasnim', label: 'اخبار ژئوپلیتیک و سیاسی', origin: 'سیاسی (Geopolitical)' },
  { name: 'Bloomberg Gold', label: 'انس جهانی و بازارهای مالی', origin: 'بین‌المللی (Global)' },
  { name: 'Investing.com', label: 'شاخص دلار و تقویم اقتصادی', origin: 'بین‌المللی (Global)' },
  { name: 'Kitco Gold', label: 'اسپات زنده طلا جهانی', origin: 'بین‌المللی (Global)' }
];

interface MarketRadarProps {
  userState?: UserState | null;
  sendAction?: (action: any) => Promise<any>;
}

// 4 high-quality educational courses
interface Course {
  id: string;
  title: string;
  desc: string;
  tutor: string;
  duration: string;
  levelRequired: number;
  xpRequired: number;
  costTomans: number;
  isVip: boolean;
  videoUrl: string;
  lessons: string[];
}

const COURSES: Course[] = [
  {
    id: 'c1',
    title: 'آموزش مقدماتی محاسبات سنتی مظنه تهران (۱۷ عیار)',
    desc: 'در این دوره با بنیان‌های سنتی بازار بزرگ تهران آشنا می‌شوید. نحوه استخراج نرخ گرم طلای ۱۸ عیار از مظنه خام و فرمول‌های تبدیل سنتی بنکداران را گام‌به‌گام فرا می‌گیرید.',
    tutor: 'استاد طلاچی',
    duration: '۴۵ دقیقه',
    levelRequired: 1,
    xpRequired: 0,
    costTomans: 0,
    isVip: false,
    videoUrl: 'https://assets.mixkit.co/videos/preview/mixkit-gold-bars-stacked-on-each-other-41484-large.mp4',
    lessons: [
      'مقدمه: مفهوم مظنه و مثقال طلا در تجارت سنتی',
      'فرمول ریاضی صنف: تبدیل مظنه تهران به طلای ۱۸ عیار استاندارد',
      'چگونه سود واقعی و حباب مظنه آبشده را کشف کنیم؟'
    ]
  },
  {
    id: 'c2',
    title: 'فرمول حباب‌سنجی طلا و سکه (سکه امامی ضرب ۸۶)',
    desc: 'چگونه حباب واقعی انواع سکه بهار آزادی را بر اساس بهای انس جهانی طلا و دلار آزاد محاسبه کنیم و فریب فضاسازی کانال‌های سیگنال‌فروشی را نخوریم.',
    tutor: 'حاج مرتضی (پیر بازار)',
    duration: '۷۵ دقیقه',
    levelRequired: 2,
    xpRequired: 1500,
    costTomans: 0,
    isVip: false,
    videoUrl: 'https://assets.mixkit.co/videos/preview/mixkit-gold-bullions-glowing-in-the-dark-41483-large.mp4',
    lessons: [
      'حباب طلا چیست و چگونه پمپ یا تخلیه می‌شود؟',
      'فرمولاسیون ریاضی محاسبه ارزش واقعی سکه طلا',
      'نقش حباب در روانشناسی هیجانی خریداران خرد'
    ]
  },
  {
    id: 'c3',
    title: 'تکنیک‌های ترید نوسانی در زون مظنه فردایی [VIP]',
    desc: 'آموزش استراتژی‌های معاملاتی کوتاه‌مدت، پله‌بندی خرید تعهدی در نوسانات شدید، و بکارگیری حد ضرر پویا جهت محافظت از بیعانه.',
    tutor: 'حاج مرتضی (پیر بازار)',
    duration: '۱۲۰ دقیقه',
    levelRequired: 3,
    xpRequired: 2200,
    costTomans: 15000000,
    isVip: true,
    videoUrl: 'https://assets.mixkit.co/videos/preview/mixkit-hands-holding-and-investigating-gold-bullions-41485-large.mp4',
    lessons: [
      'معاملات فردایی و تعهدی چیست و بازیگران اصلی آن چه کسانی هستند؟',
      'مدیریت سرمایه با روش پله‌بندی معکوس در کف‌های حمایتی',
      'فرمولاسیون محاسباتی حد ضرر و حد سود زنده (Stop Loss)'
    ]
  },
  {
    id: 'c4',
    title: 'سرفصل‌های پیشرفته بنکداری و مدیریت خزانه‌داری [VIP]',
    desc: 'آموزش تهاتر شمش طلا، مدیریت نقدینگی حجره‌های بزرگ، محاسبات کسری ذوب طلا و فوت‌های کوزه‌گری موازنه دفاتر بنکداری بزرگ.',
    tutor: 'استاد طلاچی و کاتب حجره',
    duration: '۱۸۰ دقیقه',
    levelRequired: 4,
    xpRequired: 3000,
    costTomans: 30000000,
    isVip: true,
    videoUrl: 'https://assets.mixkit.co/videos/preview/mixkit-liquid-gold-poured-into-a-mold-41486-large.mp4',
    lessons: [
      'مکانیسم تهاتر شمش طلا عیار بالا با آبشده سنتی',
      'محاسبه اجرت ذوب، کسر آزمایشگاه ریگیری و عیاردهی طلا',
      'اسرار حسابداری و ثبت سنتی دفاتر حجره بدون واسطه'
    ]
  },
  {
    id: 'c5',
    title: 'کلاس فوق‌تخصصی تعاملی [VIP]: شبیه‌ساز رسم خطوط روند و اندیکاتور نوسان‌گیری با استاد طلاچی',
    desc: 'این دوره به صورت کاملاً تعاملی به سبک صوتی و دیالوگ با استاد طلاچی پیش می‌رود. پس از اتمام دوره، وارد شبیه‌ساز کوییز چارت زنده طلا می‌شوید تا آینده چارت طلا را با رسم خطوط تحلیل کنید.',
    tutor: 'استاد طلاچی و تریدر طلایی',
    duration: '۴۰ دقیقه',
    levelRequired: 3,
    xpRequired: 2500,
    costTomans: 40000000,
    isVip: true,
    videoUrl: '',
    lessons: [
      'مفاهیم پیشرفته خطوط روند صعودی و نزولی',
      'بکارگیری اندیکاتور میانگین متحرک طلایی روی چارت',
      'نوسان‌گیری تعهدی مظنه و فرار از دام‌های نقدینگی'
    ]
  }
];

interface QuizQuestion {
  courseId: string;
  question: string;
  options: string[];
  correctIdx: number;
}

const QUIZZES: Record<string, QuizQuestion> = {
  c1: {
    courseId: 'c1',
    question: 'مبنای استخراج قیمت ۱ گرم طلای ۱۸ عیار از مظنه تهران کدام فرمول است؟',
    options: [
      'مظنه تقسیم بر عدد ثابت ۴.۳۳۱۸',
      'مظنه ضرب در ۴.۶۰۸',
      'مظنه تقسیم بر عدد ثابت ۴.۶۰۸'
    ],
    correctIdx: 0
  },
  c2: {
    courseId: 'c2',
    question: 'سکه تمام بهار آزادی طرح جدید ضرب ۸۶ از نظر مشخصات فیزیکی طلا چه تفاوتی با سکه ضرب روز (مثلا ۱۴۰۳) دارد؟',
    options: [
      'هیچ تفاوتی از نظر وزن و عیار ندارد، صرفاً حباب قیمتی کاذب در بازار دارد',
      'سکه ۸۶ طلای سنگین‌تر و خالص‌تری دارد',
      'سکه روز عیار ۲۴ دارد ولی سکه ۸۶ عیار ۲۲ است'
    ],
    correctIdx: 0
  },
  c3: {
    courseId: 'c3',
    question: 'مهم‌ترین قانون مدیریت سرمایه در پله‌بندی خرید طلا هنگام نزول شدید مظنه چیست؟',
    options: [
      'تمام سرمایه را در پله اول وارد کنیم تا جا نمانیم',
      'هرگز کل نقدینگی را در پله اول خرید نکنیم و خرید را در سطوح حمایتی توزیع کنیم',
      'به سرعت موقعیت را ببندیم و طلا را حراج کنیم'
    ],
    correctIdx: 1
  },
  c4: {
    courseId: 'c4',
    question: 'یک مثقال طلای ۱۷ عیار (مظنه) دقیقاً چند گرم است؟',
    options: [
      '۴.۶۰۸ گرم',
      '۵.۰۰۰ گرم',
      '۴.۲۵۰ گرم'
    ],
    correctIdx: 0
  }
};

export default function MarketRadarComponent({ userState, sendAction }: MarketRadarProps) {
  const [activeCategory, setActiveCategory] = useState<'all' | 'high' | 'medium' | 'noise'>('all');
  const [news, setNews] = useState<NewsItem[]>(INITIAL_NEWS);
  const [reviewedIds, setReviewedIds] = useState<Set<string>>(new Set());
  const [xpPoints, setXpPoints] = useState(1950);
  
  // Interactive Sub-tabs: 'radar' is live news, 'academy' is video courses
  const [subTab, setSubTab] = useState<'radar' | 'academy'>('radar');
  
  // Persistence states for educational courses & access levels
  const [unlockedCourses, setUnlockedCourses] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('goldemy_unlocked_courses');
      return saved ? JSON.parse(saved) : ['c1', 'c2'];
    } catch {
      return ['c1', 'c2'];
    }
  });
  
  const [pendingRequests, setPendingRequests] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('goldemy_pending_requests');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  // Active video player states
  const [activeCourseId, setActiveCourseId] = useState<string | null>('c1');
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [videoSpeed, setVideoSpeed] = useState<'1x' | '1.5x' | '2x'>('1x');
  const videoRef = useRef<HTMLVideoElement | null>(null);

  // Quiz states
  const [selectedQuizOption, setSelectedQuizOption] = useState<number | null>(null);
  const [quizStatuses, setQuizStatuses] = useState<Record<string, 'unanswered' | 'correct' | 'incorrect'>>(() => {
    try {
      const saved = localStorage.getItem('goldemy_quiz_statuses');
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });

  // Admin section state
  const [adminPanelOpen, setAdminPanelOpen] = useState(true);

  // Save changes to localStorage helper
  const saveUnlockedCourses = (coursesList: string[]) => {
    setUnlockedCourses(coursesList);
    localStorage.setItem('goldemy_unlocked_courses', JSON.stringify(coursesList));
  };

  const savePendingRequests = (reqList: string[]) => {
    setPendingRequests(reqList);
    localStorage.setItem('goldemy_pending_requests', JSON.stringify(reqList));
  };

  const saveQuizStatuses = (statuses: Record<string, 'unanswered' | 'correct' | 'incorrect'>) => {
    setQuizStatuses(statuses);
    localStorage.setItem('goldemy_quiz_statuses', JSON.stringify(statuses));
  };

  // Simulated video playback progress timer
  useEffect(() => {
    let interval: NodeJS.Timeout | null = null;
    if (isPlaying) {
      interval = setInterval(() => {
        setCurrentTime(prev => {
          const course = COURSES.find(c => c.id === activeCourseId);
          const maxSec = course ? (course.id === 'c1' ? 270 : course.id === 'c2' ? 450 : course.id === 'c3' ? 720 : 1080) : 300;
          if (prev >= maxSec) {
            setIsPlaying(false);
            return 0;
          }
          return prev + 1;
        });
      }, 1000);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [isPlaying, activeCourseId]);

  // Buy course with simulated Rial balance
  const handleBuyCourse = async (courseId: string, cost: number) => {
    const currentBalance = userState?.rialBalance ?? 50000000; // fallback
    if (currentBalance < cost) {
      alert(`⚠️ موجودی ریالی شما کافی نیست!\nشهریه دوره: ${formatPersianNumber(cost)} تومان\nموجودی شما: ${formatPersianNumber(currentBalance)} تومان\n\nمی‌توانید از پنل ادمین زیر حساب خود را شارژ کرده یا مستقیماً قفل دوره را باز کنید.`);
      return;
    }

    if (sendAction) {
      try {
        await sendAction({ type: 'DEPOSIT', data: { amount: -cost } });
      } catch (err) {
        console.error("Failed to deduct balance:", err);
      }
    }

    const updated = [...unlockedCourses, courseId];
    saveUnlockedCourses(updated);
    setActiveCourseId(courseId);
    setCurrentTime(0);
    setIsPlaying(false);
  };

  // Submit free request to administrator
  const handleRequestAccess = (courseId: string) => {
    if (pendingRequests.includes(courseId)) return;
    const updated = [...pendingRequests, courseId];
    savePendingRequests(updated);
  };

  // Admin approves pending request
  const handleAdminApprove = (courseId: string) => {
    const newPending = pendingRequests.filter(id => id !== courseId);
    savePendingRequests(newPending);

    if (!unlockedCourses.includes(courseId)) {
      const newUnlocked = [...unlockedCourses, courseId];
      saveUnlockedCourses(newUnlocked);
    }
  };

  // Admin manual grant override
  const handleAdminGrantManual = (courseId: string) => {
    if (!unlockedCourses.includes(courseId)) {
      const newUnlocked = [...unlockedCourses, courseId];
      saveUnlockedCourses(newUnlocked);
    }
    const newPending = pendingRequests.filter(id => id !== courseId);
    savePendingRequests(newPending);
  };

  // Admin revoke manual
  const handleAdminRevokeManual = (courseId: string) => {
    if (courseId === 'c1') return; // keep first always free
    const newUnlocked = unlockedCourses.filter(id => id !== courseId);
    saveUnlockedCourses(newUnlocked);
  };

  // Admin cheat charging
  const handleAdminChargeRial = async () => {
    if (sendAction) {
      await sendAction({ type: 'DEPOSIT', data: { amount: 50000000 } });
    }
  };

  // Admin cheat XP
  const handleAdminAddXP = () => {
    setXpPoints(prev => prev + 500);
  };

  // Admin reset all
  const handleAdminReset = () => {
    saveUnlockedCourses(['c1', 'c2']);
    savePendingRequests([]);
    saveQuizStatuses({});
    setActiveCourseId('c1');
    setIsPlaying(false);
    setCurrentTime(0);
  };

  // Admin unlock all
  const handleAdminUnlockAll = () => {
    saveUnlockedCourses(['c1', 'c2', 'c3', 'c4']);
    savePendingRequests([]);
  };

  // Quiz submission
  const handleSubmitQuiz = (courseId: string) => {
    const quiz = QUIZZES[courseId];
    if (!quiz || selectedQuizOption === null) return;

    if (selectedQuizOption === quiz.correctIdx) {
      const updatedStatuses = { ...quizStatuses, [courseId]: 'correct' as const };
      saveQuizStatuses(updatedStatuses);
      setXpPoints(prev => prev + 150); // reward XP!
    } else {
      const updatedStatuses = { ...quizStatuses, [courseId]: 'incorrect' as const };
      saveQuizStatuses(updatedStatuses);
    }
    setSelectedQuizOption(null);
  };
  
  // Collapsible text states for summaries and satirical analyses
  const [expandedSummaries, setExpandedSummaries] = useState<Record<string, boolean>>({});
  const [expandedAnalyses, setExpandedAnalyses] = useState<Record<string, boolean>>({});
  
  // Interactive sentiment state
  const [greedLevel, setGreedLevel] = useState(70);
  const [fomoLevel, setFomoLevel] = useState(85);
  const [panicLevel, setPanicLevel] = useState(25);

  // Scraper status simulation state
  const [isScraping, setIsScraping] = useState(false);
  const [scrapingProgress, setScrapingProgress] = useState(0);
  const [scraperLogs, setScraperLogs] = useState<string[]>([]);
  const [lastSyncTime, setLastSyncTime] = useState('۲ ساعت پیش');

  // Reaction counters
  const [reactions, setReactions] = useState<Record<string, { amateurCry: number; dealerLaugh: number; userVote: string | null }>>({
    n1: { amateurCry: 350, dealerLaugh: 410, userVote: null },
    n2: { amateurCry: 720, dealerLaugh: 910, userVote: null },
    n3: { amateurCry: 195, dealerLaugh: 210, userVote: null },
    n4: { amateurCry: 120, dealerLaugh: 230, userVote: null },
    n5: { amateurCry: 940, dealerLaugh: 1420, userVote: null },
    n6: { amateurCry: 510, dealerLaugh: 380, userVote: null },
  });

  // Dynamic calculation based on sentiment sliders
  const calculatedJoyFactor = Math.round((greedLevel + fomoLevel) / 2 - (panicLevel * 0.4));
  
  const getHajiAdviceForSentiment = () => {
    if (calculatedJoyFactor > 80) {
      return 'حاجی طلاچی می‌گه: بازار الان تو درجه ذوب طمعه! همه آماتورها با کله دارن می‌رن تو دیواره مقاومت و متوجه حباب‌ها نیستن. امروز اگر خرید تعهدی یا فیزیکی عجولانه بزنی، درست مثل اینه که وسط سبزه میدان بنزین بریزی روی اسکناس‌هات و فندک بکشی!';
    }
    if (calculatedJoyFactor < 30) {
      return 'حاجی طلاچی می‌گه: وحشت توده رو فلج کرده! دلال‌ها دارن بزخری می‌کنن و مردم دارن با تخفیف طلاشون رو حراج می‌کنن. معامله‌گر کارکشته الان پله‌ای و بی‌صدا خرید می‌کنه، نه اینکه همرنگ جماعت هراسان فرار کنه. شجاعت عقلانی داشته باش پسر جون!';
    }
    return 'حاجی طلاچی می‌گه: بازار نوسان فرعی داره و دلال‌ها دارن رنج می‌کشن تا خسته‌ت کنن. نه فاز قهرمانی بگیر و نه بترس. آرامش خودت رو حفظ کن و فقط به حمایت‌ها و مقاومت‌های کف مثقال طلا وفادار باش.';
  };

  const handleReviewClick = (id: string) => {
    if (reviewedIds.has(id)) return;
    
    setReviewedIds(prev => {
      const next = new Set(prev);
      next.add(id);
      return next;
    });
    setXpPoints(prev => prev + 25);
  };

  const handleReaction = (newsId: string, type: 'amateurCry' | 'dealerLaugh') => {
    const current = reactions[newsId];
    if (current.userVote) return;

    setReactions(prev => ({
      ...prev,
      [newsId]: {
        ...prev[newsId],
        [type]: prev[newsId][type] + 1,
        userVote: type
      }
    }));
  };

  // Automated 12-Hour Scraping Simulation Trigger
  const triggerLiveScraper = () => {
    if (isScraping) return;
    setIsScraping(true);
    setScrapingProgress(5);
    setScraperLogs([]);
    
    const logsSequence = [
      { t: 300, msg: '🛰️ در حال اتصال به وب‌سرویس‌های مرجع طلا و بورس تهران...' },
      { t: 800, msg: '🟢 اتصال با موفقیت برقرار شد. مانیتورینگ زنده فعال گردید.' },
      { t: 1400, msg: '🔍 در حال اسکرپ و استخراج از شبکه TGJU و نرخ فرضی سبزه میدان...' },
      { t: 2000, msg: '📥 دریافت بخشنامه‌های جدید بانکی از وبسایت رسمی بانک مرکزی (CBI.ir)...' },
      { t: 2600, msg: '📊 بازخوانی صورت‌های مالی صندوق‌های سرمایه‌گذاری طلا از پایگاه کدال (Codal.ir)...' },
      { t: 3200, msg: '📈 تحلیل اخبار کلان اقتصادی بین‌المللی از سرورهای Bloomberg و Investing.com...' },
      { t: 3800, msg: '🌍 رصد اسپات زنده انس طلا از وب‌سایت کیتکو (Kitco)...' },
      { t: 4400, msg: '🤡 ردگیری و جمع‌آوری نویزهای زرد و شایعات معاملاتی کانال‌های تلگرام فردایی...' },
      { t: 5000, msg: '🤖 فیلتر کردن اطلاعات تکراری و خوشه‌بندی اخبار در ۳ سطح اولویت...' },
      { t: 5600, msg: '🧙‍♂️ ارسال داده‌ها به موتور هوش مصنوعی استاد طلاچی جهت تحلیل کنایه‌آمیز...' },
      { t: 6200, msg: '🎉 تحلیل عمیق و طنز با موفقیت تولید شد! بروزرسانی کاتالوگ اخبار...' }
    ];

    logsSequence.forEach((item, index) => {
      setTimeout(() => {
        setScraperLogs(prev => [...prev, item.msg]);
        setScrapingProgress(Math.min(Math.round(((index + 1) / logsSequence.length) * 100), 100));
        
        if (index === logsSequence.length - 1) {
          setTimeout(() => {
            setIsScraping(false);
            setLastSyncTime('هم‌اکنون');
            // Give bonus XP
            setXpPoints(prev => prev + 50);
            
            // Randomly reshuffle views to simulate updated news
            setNews(prev => prev.map(n => ({
              ...n,
              views: n.views + Math.floor(Math.random() * 80) + 20
            })));
          }, 600);
        }
      }, item.t);
    });
  };

  const filteredNews = news.filter(item => {
    if (activeCategory === 'all') return true;
    return item.category === activeCategory;
  });

  return (
    <div id="market-radar-container" className="space-y-6" dir="rtl">
      
      {/* Dynamic Animated Radar Scanner Header */}
      <div className="bg-[#171d2b] border border-[#2a2e39] rounded-2xl overflow-hidden relative p-6 shadow-xl">
        {/* Radar scanner graphics */}
        <div className="absolute left-6 top-1/2 -translate-y-1/2 w-44 h-44 hidden md:block">
          <div className="absolute inset-0 rounded-full border border-emerald-500/10 animate-ping duration-[3500ms]" />
          <div className="absolute inset-3 rounded-full border border-emerald-500/20" />
          <div className="absolute inset-8 rounded-full border border-[#ffd700]/10" />
          <div className="absolute left-1/2 top-0 bottom-1/2 w-px bg-gradient-to-t from-emerald-500/40 to-transparent origin-bottom animate-spin duration-[4500ms]" />
          <div className="absolute inset-0 flex items-center justify-center">
            <Compass className="h-7 w-7 text-[#ffd700] animate-pulse" />
          </div>
        </div>

        <div className="md:ml-52 space-y-3 relative z-10">
          <div className="flex flex-wrap items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-ping" />
            <span className="bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-[10px] px-2 py-0.5 rounded-full font-bold">
              موتور اسکرپ هوشمند فعال است (دوره ۱۲ ساعته)
            </span>
            <span className="bg-[#1e222d] text-gray-400 border border-[#2a2e39] text-[10px] px-2.5 py-0.5 rounded-full">
              آخرین آنالیز هوش مصنوعی: <strong className="text-amber-400 font-sans">{lastSyncTime}</strong> - بر اساس ۱۰ منبع مرجع
            </span>
          </div>
          
          <h2 className="text-lg md:text-xl font-black text-white">رادار بازار و تحلیل عمیق هوش مصنوعی (Market Radar)</h2>
          <p className="text-xs text-gray-400 leading-relaxed max-w-2xl">
            شایعات تلگرامی، بخشنامه‌های ناگهانی صنف و جوگیری‌های دسته‌جمعی آماتورها را فیلتر کنید. این موتور هر ۱۲ ساعت یک‌بار ۱۰ منبع کلیدی داخلی و جهانی را اسکرپ، تجمیع و تحلیل می‌کند تا پشت پرده هیجانات بازار طلا را با طنز تلخ و کنایه‌آمیز استاد طلاچی فاش کند.
          </p>
          
          <div className="flex flex-wrap items-center gap-6 pt-1 text-[11px] text-gray-500">
            <div className="flex items-center gap-1.5">
              <Activity className="h-3.5 w-3.5 text-emerald-400" />
              <span>پروتکل: خودکار هر ۱۲ ساعت</span>
            </div>
            <div className="flex items-center gap-1.5">
              <Flame className="h-3.5 w-3.5 text-amber-500" />
              <span>دقت تحلیل: کنایه‌آمیز و تخصصی</span>
            </div>
            <div className="flex items-center gap-1.5">
              <Award className="h-3.5 w-3.5 text-purple-400" />
              <span>امتیاز فیلتر طلایی شما: {formatPersianNumber(xpPoints)} XP</span>
            </div>
          </div>
        </div>
      </div>

      {/* Interactive Sub-tabs */}
      <div className="flex bg-[#121620] p-1 rounded-xl border border-[#2a2e39] max-w-md mr-auto ml-0">
        <button
          onClick={() => setSubTab('radar')}
          className={`flex-1 py-2 px-3 rounded-lg text-xs font-black transition-all duration-200 cursor-pointer ${
            subTab === 'radar'
              ? 'bg-gradient-to-r from-amber-500 to-amber-600 text-slate-950 shadow-md font-extrabold'
              : 'text-gray-400 hover:text-white'
          }`}
        >
          رادار اخبار زنده و شاخص جوگیری
        </button>
        <button
          onClick={() => setSubTab('academy')}
          className={`flex-1 py-2 px-3 rounded-lg text-xs font-black transition-all duration-200 cursor-pointer relative ${
            subTab === 'academy'
              ? 'bg-gradient-to-r from-amber-500 to-amber-600 text-slate-950 shadow-md font-extrabold'
              : 'text-gray-400 hover:text-white'
          }`}
        >
          کلاس درس VIP بنکداری
          <span className="absolute -top-1 -left-1 bg-red-500 text-white text-[8px] font-bold px-1.5 py-0.5 rounded-full animate-bounce">
            VIP
          </span>
        </button>
      </div>

      {subTab === 'radar' ? (
        <>
          {/* 10 CORE REFERENCE SOURCES STATUS PANEL */}
      <div className="bg-[#131722] border border-[#2a2e39] rounded-2xl p-5 space-y-4">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 border-b border-[#2a2e39]/80 pb-3">
          <div className="flex items-center gap-2">
            <Globe className="h-4 w-4 text-[#ffd700]" />
            <h3 className="text-xs font-black text-white">نمای پایش و وضعیت اتصال منابع ده‌گانه مرجع (Scraping Coverage)</h3>
          </div>
          
          {/* Manual scraper trigger button */}
          <button
            onClick={triggerLiveScraper}
            disabled={isScraping}
            className={`px-3 py-1.5 rounded-lg text-[10px] font-black flex items-center gap-2 transition-all cursor-pointer ${
              isScraping 
                ? 'bg-[#1e222d] text-gray-500 border border-[#2a2e39]' 
                : 'bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 shadow-md shadow-amber-500/10'
            }`}
          >
            <RefreshCw className={`h-3 w-3 ${isScraping ? 'animate-spin' : ''}`} />
            <span>{isScraping ? 'در حال اسکرپ و فیلتر...' : 'اسکرپ زنده و آنالیز مجدد مراجع'}</span>
          </button>
        </div>

        {/* 10 Sources badge grid */}
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
          {REFERENCE_SOURCES.map((src, i) => (
            <div 
              key={i} 
              className="bg-[#171d2b] border border-[#2a2e39]/60 hover:border-emerald-500/30 p-2.5 rounded-xl transition-all flex flex-col justify-between"
            >
              <div className="flex items-center justify-between">
                <span className="font-mono text-[10px] text-white font-extrabold">{src.name}</span>
                <span className="relative flex h-1.5 w-1.5">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-emerald-500"></span>
                </span>
              </div>
              <div className="flex justify-between items-center mt-1 text-[8px] text-gray-400 font-sans">
                <span>{src.label}</span>
                <span className="text-[7px] bg-[#1e222d] px-1 rounded text-gray-500">{src.origin}</span>
              </div>
            </div>
          ))}
        </div>

        {/* Scraper Terminal Output simulation */}
        <AnimatePresence>
          {isScraping && (
            <motion.div 
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="bg-[#0b0e14] border border-[#2a2e39] rounded-xl overflow-hidden shadow-inner"
            >
              <div className="bg-[#121620] px-3 py-1.5 border-b border-[#2a2e39] flex justify-between items-center text-[10px] text-gray-400">
                <div className="flex items-center gap-1.5 font-mono text-emerald-400">
                  <Terminal className="h-3.5 w-3.5" />
                  <span>AI_SCRAPER_ENGINE://output_log</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="font-mono">{scrapingProgress}٪</span>
                  <div className="w-16 bg-slate-800 h-1 rounded-full overflow-hidden">
                    <div className="h-full bg-emerald-400" style={{ width: `${scrapingProgress}%` }} />
                  </div>
                </div>
              </div>
              
              <div className="p-3 font-mono text-[9px] text-gray-300 space-y-1.5 max-h-36 overflow-y-auto text-right leading-relaxed">
                {scraperLogs.map((log, i) => (
                  <motion.div 
                    initial={{ opacity: 0, x: 10 }}
                    animate={{ opacity: 1, x: 0 }}
                    key={i} 
                    className="flex items-start gap-1"
                  >
                    <span className="text-emerald-500 select-none">&gt;</span>
                    <span>{log}</span>
                  </motion.div>
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* GAMIFIED SENTIMENT CALCULATOR: Interactive "جوگیری‌سنج" */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Control Box: 2 Columns */}
        <div className="lg:col-span-2 bg-[#171d2b] border border-[#2a2e39] p-5 rounded-2xl space-y-4">
          <div className="flex items-center gap-2 border-b border-[#2a2e39] pb-3">
            <Cpu className="h-4 w-4 text-[#ffd700]" />
            <h3 className="text-xs font-black text-white">شبیه‌ساز احساسات توده بازار (تست جوگیری صنف آماتورها)</h3>
          </div>
          
          <p className="text-[11px] text-gray-400 leading-relaxed">
            با تنظیم اسلایدرهای زیر بر اساس وضعیت روانی پیج‌های زرد اینستاگرام و شلوغی سبزه میدان، میزان جوگیری توده مردم را شبیه‌سازی کنید تا تاثیر آن را روی تصمیمات عاقلانه طلا تماشا کنید.
          </p>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
            
            {/* Greed */}
            <div className="bg-[#121620] p-3 rounded-xl border border-[#2a2e39] space-y-2">
              <div className="flex justify-between items-center text-[10px]">
                <span className="text-gray-400 font-semibold">طمع خریداران (Greed)</span>
                <span className="font-mono text-amber-500 font-black">{formatPersianNumber(greedLevel)}٪</span>
              </div>
              <input 
                type="range" 
                min="0" 
                max="100" 
                value={greedLevel} 
                onChange={(e) => setGreedLevel(parseInt(e.target.value))}
                className="w-full accent-amber-500 bg-[#1e222d] h-1 rounded-lg appearance-none cursor-pointer" 
              />
            </div>

            {/* FOMO */}
            <div className="bg-[#121620] p-3 rounded-xl border border-[#2a2e39] space-y-2">
              <div className="flex justify-between items-center text-[10px]">
                <span className="text-gray-400 font-semibold">ترس از جاماندن (FOMO)</span>
                <span className="font-mono text-red-400 font-black">{formatPersianNumber(fomoLevel)}٪</span>
              </div>
              <input 
                type="range" 
                min="0" 
                max="100" 
                value={fomoLevel} 
                onChange={(e) => setFomoLevel(parseInt(e.target.value))}
                className="w-full accent-red-500 bg-[#1e222d] h-1 rounded-lg appearance-none cursor-pointer" 
              />
            </div>

            {/* Panic */}
            <div className="bg-[#121620] p-3 rounded-xl border border-[#2a2e39] space-y-2">
              <div className="flex justify-between items-center text-[10px]">
                <span className="text-gray-400 font-semibold">وحشت فروشندگان (Panic)</span>
                <span className="font-mono text-blue-400 font-black">{formatPersianNumber(panicLevel)}٪</span>
              </div>
              <input 
                type="range" 
                min="0" 
                max="100" 
                value={panicLevel} 
                onChange={(e) => setPanicLevel(parseInt(e.target.value))}
                className="w-full accent-blue-500 bg-[#1e222d] h-1 rounded-lg appearance-none cursor-pointer" 
              />
            </div>

          </div>
        </div>

        {/* Haji Advice box based on Sentiment */}
        <div className="bg-[#1e222d] border border-amber-500/20 rounded-2xl p-5 flex flex-col justify-between shadow-xl relative overflow-hidden">
          <div className="absolute top-0 left-0 w-20 h-20 bg-amber-500/5 rounded-full blur-2xl" />
          
          <div className="space-y-2 relative z-10">
            <div className="flex justify-between items-center">
              <span className="text-[10px] text-gray-400 font-medium">شاخص کل جوگیری بازار (FOMO-Index):</span>
              <span className={`px-2 py-0.5 rounded-full font-mono text-[10px] font-black ${
                calculatedJoyFactor > 75 
                  ? 'bg-red-500/15 text-red-400 animate-pulse' 
                  : calculatedJoyFactor < 40 
                  ? 'bg-blue-500/15 text-blue-400' 
                  : 'bg-emerald-500/15 text-emerald-400'
              }`}>
                {formatPersianNumber(calculatedJoyFactor)}٪
              </span>
            </div>
            
            {/* Progress bar of Hype */}
            <div className="h-1.5 w-full bg-[#121620] rounded-full overflow-hidden">
              <div 
                className={`h-full rounded-full transition-all duration-300 ${
                  calculatedJoyFactor > 75 
                    ? 'bg-gradient-to-l from-red-500 to-orange-500' 
                    : calculatedJoyFactor < 40 
                    ? 'bg-gradient-to-l from-blue-500 to-teal-500' 
                    : 'bg-gradient-to-l from-emerald-500 to-amber-500'
                }`}
                style={{ width: `${Math.min(calculatedJoyFactor, 100)}%` }}
              />
            </div>

            <div className="pt-2 text-right">
              <p className="text-xs text-gray-200 leading-relaxed font-semibold italic">
                {getHajiAdviceForSentiment()}
              </p>
            </div>
          </div>

          <div className="border-t border-[#2a2e39] pt-3 mt-3 flex justify-between items-center text-[10px] text-gray-500">
            <span>سیگنال استاد طلاچی:</span>
            <span className="text-amber-500 font-bold font-sans">
              {calculatedJoyFactor > 80 ? '⚠️ فقط تماشا / صبر جمیل' : calculatedJoyFactor < 30 ? '🛒 خرید پله‌ای آهسته' : '⚖️ رنج‌کشی دلال‌ها'}
            </span>
          </div>
        </div>

      </div>

      {/* PRIORITY FILTERS (Tab System) */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-[#171d2b] p-4 rounded-xl border border-[#2a2e39]">
        <div className="flex items-center gap-2">
          <Newspaper className="h-4.5 w-4.5 text-[#ffd700]" />
          <span className="text-xs font-black text-white">فیلترهای اولویت اخبار:</span>
        </div>
        
        <div className="flex flex-wrap gap-2">
          {[
            { id: 'all', label: '🎛️ همه جریانات بازار', color: 'text-gray-300 hover:bg-white/5 border-transparent' },
            { id: 'high', label: '🔥 اخبار حیاتی و جهت‌دهنده (High)', color: 'text-red-400 bg-red-500/5 hover:bg-red-500/10 border-red-500/20' },
            { id: 'medium', label: '📰 اخبار روزمره و فاندامنتال (Medium)', color: 'text-blue-400 bg-blue-500/5 hover:bg-blue-500/10 border-blue-500/20' },
            { id: 'noise', label: '🤡 سیگنال‌های زرد و هیجانات (Noise)', color: 'text-yellow-500 bg-yellow-500/5 hover:bg-yellow-500/10 border-yellow-500/20' },
          ].map((btn) => (
            <button
              key={btn.id}
              onClick={() => setActiveCategory(btn.id as any)}
              className={`px-3 py-1.5 rounded-lg text-[11px] font-bold border transition-all duration-200 cursor-pointer ${
                activeCategory === btn.id 
                  ? 'bg-amber-500 text-slate-950 border-amber-400 font-black shadow-lg shadow-amber-500/10' 
                  : btn.color
              }`}
            >
              {btn.label}
            </button>
          ))}
        </div>
      </div>

      {/* SATIRICAL NEWS CARDS GRID */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 relative">
        {/* Loading overlay during live scraping */}
        {isScraping && (
          <div className="absolute inset-0 bg-[#131722]/70 backdrop-blur-sm z-30 rounded-2xl flex flex-col items-center justify-center space-y-4">
            <div className="relative">
              <div className="w-12 h-12 rounded-full border-4 border-amber-500/20 border-t-amber-500 animate-spin" />
              <div className="absolute inset-0 flex items-center justify-center">
                <Sparkles className="h-5 w-5 text-amber-500 animate-pulse" />
              </div>
            </div>
            <div className="text-center space-y-1">
              <p className="text-xs font-black text-white">هوش مصنوعی استاد طلاچی در حال تحلیل عمیق است...</p>
              <p className="text-[10px] text-gray-500">حذف نویزهای تکراری و محاسبه احساسات مظنه</p>
            </div>
          </div>
        )}

        <AnimatePresence mode="popLayout">
          {filteredNews.map((item, index) => {
            const isHigh = item.category === 'high';
            const isNoise = item.category === 'noise';
            const isReviewed = reviewedIds.has(item.id);
            const userReaction = reactions[item.id].userVote;

            return (
              <motion.div
                key={item.id}
                layout
                initial={{ opacity: 0, y: 30, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95, y: -20 }}
                transition={{ duration: 0.35, delay: index * 0.05 }}
                className={`bg-[#171d2b] border rounded-2xl overflow-hidden shadow-lg hover:shadow-xl transition-all duration-300 flex flex-col justify-between ${
                  isHigh 
                    ? 'border-red-500/30 ring-1 ring-red-500/15' 
                    : isNoise 
                    ? 'border-yellow-500/20' 
                    : 'border-[#2a2e39]'
                }`}
              >
                
                {/* Card Header */}
                <div className="p-4 bg-[#1e222d] border-b border-[#2a2e39]/50 flex justify-between items-center text-[10px] text-gray-400 font-sans">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-gray-500">{item.time}</span>
                    <span className="h-3 w-px bg-gray-700" />
                    <span className="font-semibold text-gray-300">{item.source}</span>
                  </div>
                  
                  {isHigh && (
                    <span className="bg-red-500/10 text-red-400 border border-red-500/20 text-[8px] px-1.5 py-0.5 rounded font-black animate-pulse">
                      🔥 حیاتی و جهت‌دهنده
                    </span>
                  )}
                  {isNoise && (
                    <span className="bg-yellow-500/10 text-[#ffd700] border border-yellow-500/20 text-[8px] px-1.5 py-0.5 rounded font-black">
                      🤡 حواشی زرد بازار
                    </span>
                  )}
                  {!isHigh && !isNoise && (
                    <span className="bg-blue-500/10 text-blue-400 border border-blue-500/20 text-[8px] px-1.5 py-0.5 rounded font-black">
                      📰 روزمره و فنی
                    </span>
                  )}
                </div>

                {/* Main Content Area */}
                <div className="p-4 md:p-5 space-y-4 flex-1">
                  
                  {/* News Title */}
                  <h3 className="text-sm font-extrabold text-white leading-relaxed">
                    {item.title}
                  </h3>

                  {/* Core News Summary (چکیده و ظریف - Max 2 lines with expand toggle) */}
                  <div className="space-y-1">
                    <p className={`text-xs text-gray-400 leading-relaxed text-right border-r-2 border-[#2a2e39] pr-2 transition-all duration-300 ${
                      expandedSummaries[item.id] ? '' : 'line-clamp-2'
                    }`}>
                      {item.summary}
                    </p>
                    {item.summary.length > 80 && (
                      <button
                        onClick={() => setExpandedSummaries(prev => ({ ...prev, [item.id]: !prev[item.id] }))}
                        className="text-[10px] text-gray-500 hover:text-gray-300 transition-colors font-semibold flex items-center gap-1 cursor-pointer bg-transparent border-none p-0"
                      >
                        {expandedSummaries[item.id] ? (
                          <>
                            <span>بستن خلاصه</span>
                            <ChevronUp className="h-3 w-3" />
                          </>
                        ) : (
                          <>
                            <span>بیشتر بخوانید...</span>
                            <ChevronDown className="h-3 w-3" />
                          </>
                        )}
                      </button>
                    )}
                  </div>

                  {/* AI Metadata Tags */}
                  <div className="flex flex-wrap gap-2 select-none">
                    <span className="flex items-center gap-1 bg-blue-500/10 border border-blue-500/20 text-blue-400 text-[9px] px-2 py-1 rounded-lg font-bold">
                      <Cpu className="h-3 w-3" />
                      <span>اطمینان هوش مصنوعی: {isHigh ? '۹۶٪ (حیاتی)' : isNoise ? '۳۵٪ (کم‌رنگ)' : '۸۲٪ (بالا)'}</span>
                    </span>
                    <span className="flex items-center gap-1 bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 text-[9px] px-2 py-1 rounded-lg font-bold">
                      <Sparkles className="h-3 w-3" />
                      <span>نوع اثرگذاری: {isHigh ? 'بنیادی جهانی' : isNoise ? 'نویز کاذب' : 'فنی صنف'}</span>
                    </span>
                  </div>

                  {/* Market Impact Gauge */}
                  <div className="flex justify-between items-center bg-[#121620] px-3 py-2 rounded-xl border border-[#2a2e39]/60">
                    <span className="text-[10px] text-gray-400 font-semibold">تاثیر احتمالی بر مظنه آبشده:</span>
                    <span className="text-[11px] font-bold text-right">
                      {item.impactLabel}
                    </span>
                  </div>

                  {/* AI Satirical Deep-Dive Box (Subtle dark red/purple gradient border with collapse/expand) */}
                  <div className={`p-4 rounded-xl border relative overflow-hidden transition-all duration-300 ${
                    isHigh 
                      ? 'bg-rose-500/5 border-red-500/15 text-red-100' 
                      : isNoise 
                      ? 'bg-purple-500/5 border-purple-500/15 text-purple-100' 
                      : 'bg-blue-500/5 border-blue-500/15 text-blue-100'
                  }`}>
                    {/* Tiny decorative elements */}
                    <div className="absolute left-2 bottom-2 opacity-[0.03] pointer-events-none">
                      <Sparkles className="h-16 w-16" />
                    </div>

                    <div className="flex items-center justify-between mb-2 border-b border-white/5 pb-1.5">
                      <div className="flex items-center gap-1.5">
                        <Zap className="h-4 w-4 text-amber-500" />
                        <span className="text-[11px] font-black text-amber-400">تحلیل کنایه‌آمیز هوش مصنوعی (استاد طلاچی):</span>
                      </div>
                      <span className="text-[9px] text-amber-400 bg-amber-400/10 px-2 py-0.5 rounded font-mono">طنز کنایه‌آمیز</span>
                    </div>

                    {/* Monospace font style for punchy take with custom line clamp & fade */}
                    <div className="relative">
                      <p className={`text-xs text-gray-200 leading-relaxed text-right font-medium font-mono transition-all duration-300 ${
                        expandedAnalyses[item.id] ? '' : 'line-clamp-2'
                      }`}>
                        {item.satiricalAnalysis}
                      </p>
                      
                      {/* Smooth fading mask overlay when collapsed */}
                      {!expandedAnalyses[item.id] && item.satiricalAnalysis.length > 100 && (
                        <div className="absolute bottom-0 inset-x-0 h-4 bg-gradient-to-t from-slate-950/80 to-transparent pointer-events-none" />
                      )}
                    </div>

                    {item.satiricalAnalysis.length > 100 && (
                      <button
                        onClick={() => setExpandedAnalyses(prev => ({ ...prev, [item.id]: !prev[item.id] }))}
                        className="mt-2 text-[10px] text-slate-400 hover:text-slate-200 transition-colors font-semibold flex items-center gap-1 cursor-pointer bg-transparent border-none p-0"
                      >
                        {expandedAnalyses[item.id] ? (
                          <>
                            <span>بستن تحلیل</span>
                            <ChevronUp className="h-3 w-3" />
                          </>
                        ) : (
                          <>
                            <span>بیشتر بخوانید...</span>
                            <ChevronDown className="h-3 w-3" />
                          </>
                        )}
                      </button>
                    )}
                  </div>

                  {/* Meter of Hype level */}
                  <div className="space-y-1">
                    <div className="flex justify-between text-[9px] text-gray-500">
                      <span>درجه جوگیری و التهاب توده بازار:</span>
                      <span className="font-mono text-gray-400 font-bold">{formatPersianNumber(item.marketHypeLevel)}٪</span>
                    </div>
                    <div className="h-1 bg-[#121620] rounded-full overflow-hidden">
                      <div 
                        className={`h-full rounded-full ${
                          item.marketHypeLevel > 80 ? 'bg-red-500' : 'bg-amber-500'
                        }`}
                        style={{ width: `${item.marketHypeLevel}%` }}
                      />
                    </div>
                  </div>

                </div>

                {/* Card Action Row & Reactions */}
                <div className="p-4 bg-[#121620]/60 border-t border-[#2a2e39]/50 flex justify-between items-center gap-3">
                  
                  {/* Read and Verify Button (Duolingo style gamification) */}
                  <button
                    onClick={() => handleReviewClick(item.id)}
                    disabled={isReviewed}
                    className={`px-3 py-1.5 rounded-lg text-[10px] font-bold flex items-center gap-1.5 transition-all ${
                      isReviewed 
                        ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' 
                        : 'bg-amber-500 hover:bg-amber-400 text-slate-950 font-black cursor-pointer shadow-md'
                    }`}
                  >
                    {isReviewed ? (
                      <>
                        <Check className="h-3 w-3 stroke-[3]" />
                        <span>تحلیل رو فهمیدم (+۲۵ XP)</span>
                      </>
                    ) : (
                      <>
                        <BookOpen className="h-3 w-3" />
                        <span>تایید و کسب ۲۵ XP</span>
                      </>
                    )}
                  </button>

                  {/* Amateur Cry vs Dealer Laugh Reactions */}
                  <div className="flex items-center gap-2">
                    {/* Cry */}
                    <button
                      onClick={() => handleReaction(item.id, 'amateurCry')}
                      className={`px-2 py-1 rounded-md border text-[10px] flex items-center gap-1 transition-all ${
                        userReaction === 'amateurCry'
                          ? 'bg-blue-500/20 border-blue-500/40 text-blue-300 font-bold'
                          : 'bg-[#171d2b] border-[#2a2e39] text-gray-400 hover:text-white'
                      }`}
                    >
                      <Frown className="h-3 w-3 text-blue-400" />
                      <span>{formatPersianNumber(reactions[item.id].amateurCry)} گریه آماتور</span>
                    </button>

                    {/* Laugh */}
                    <button
                      onClick={() => handleReaction(item.id, 'dealerLaugh')}
                      className={`px-2 py-1 rounded-md border text-[10px] flex items-center gap-1 transition-all ${
                        userReaction === 'dealerLaugh'
                          ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-300 font-bold'
                          : 'bg-[#171d2b] border-[#2a2e39] text-gray-400 hover:text-white'
                      }`}
                    >
                      <Smile className="h-3 w-3 text-emerald-400" />
                      <span>{formatPersianNumber(reactions[item.id].dealerLaugh)} خنده دلال</span>
                    </button>
                  </div>

                </div>

              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>

      {/* Dynamic educational widget footer */}
      <div className="bg-gradient-to-r from-purple-500/10 to-transparent border border-purple-500/20 p-5 rounded-2xl flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-3 bg-purple-500/10 rounded-xl border border-purple-500/20 text-purple-400">
            <Award className="h-5 w-5" />
          </div>
          <div className="space-y-1">
            <h4 className="text-xs font-black text-white">دوره فیلتر احساسات نوسان‌گیری با موفقیت آپدیت شد</h4>
            <p className="text-[11px] text-gray-400 leading-relaxed">
              با مطالعه تحلیل‌های طنز و کنایه‌آمیز اخبار فوق، قدرت تشخیص حباب‌های تلگرامی و اینستاگرامی شما ارتقا می‌یابد. همواره ریاضیات را مبنا قرار دهید.
            </p>
          </div>
        </div>
        
        <div className="flex items-center gap-2 bg-[#121620] px-4 py-2 rounded-xl border border-[#2a2e39]">
          <span className="text-[11px] text-gray-500">مجموع امتیاز رادار شما:</span>
          <span className="font-mono text-amber-500 font-bold text-xs">{formatPersianNumber(reviewedIds.size * 25 + 1820)} XP</span>
        </div>
      </div>
        </>
      ) : (
        /* VIP ACADEMY VIDEO SECTION */
        <div className="space-y-6">
          {/* Academy Header Summary Panel */}
          <div className="bg-gradient-to-r from-purple-500/10 via-slate-950 to-slate-950 border border-purple-500/20 p-5 rounded-2xl flex flex-col md:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="p-3 bg-purple-500/10 rounded-xl border border-purple-500/20 text-purple-400">
                <Award className="h-6 w-6" />
              </div>
              <div className="space-y-1">
                <h4 className="text-sm font-black text-white">دانشکده سنتی بنکداری و صنف طلا</h4>
                <p className="text-xs text-gray-400 leading-relaxed">
                  سطح آکادمیک فعلی شما بر اساس امتیاز: <strong className="text-purple-400">سطح {xpPoints >= 3000 ? '۴ (امیر بازار)' : xpPoints >= 2200 ? '۳ (معامله‌گر مجرب)' : xpPoints >= 1500 ? '۲ (کارآموز بازار)' : '۱ (نوپا)'}</strong> با مجموع <strong className="text-amber-500 font-mono">{formatPersianNumber(xpPoints)} XP</strong>
                </p>
              </div>
            </div>
            
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-2 bg-[#121620] px-4 py-2 rounded-xl border border-[#2a2e39]">
                <span className="text-[11px] text-gray-500">حساب مجازی (مظنه ریالی):</span>
                <span className="font-mono text-emerald-400 font-bold text-xs">{formatPersianNumber(userState?.rialBalance ?? 50000000)} تومان</span>
              </div>
              <div className="flex items-center gap-2 bg-[#121620] px-4 py-2 rounded-xl border border-[#2a2e39]">
                <span className="text-[11px] text-gray-500">دوره‌های باز شده:</span>
                <span className="font-mono text-[#ffd700] font-bold text-xs">{formatPersianNumber(unlockedCourses.length)} از {formatPersianNumber(COURSES.length)}</span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Left: Video Player and Quiz (7 cols) */}
            <div className="lg:col-span-7 space-y-6">
              {activeCourseId ? (() => {
                const course = COURSES.find(c => c.id === activeCourseId);
                if (!course) return null;
                const isUnlocked = unlockedCourses.includes(course.id);
                const isPending = pendingRequests.includes(course.id);
                const quiz = QUIZZES[course.id];
                const quizStatus = quizStatuses[course.id] || 'unanswered';

                return (
                  <div className="bg-[#131722] border border-[#2a2e39] rounded-2xl overflow-hidden space-y-4 p-5">
                    <div className="flex items-center justify-between border-b border-[#2a2e39]/60 pb-3">
                      <div className="flex items-center gap-2">
                        <Video className="h-4.5 w-4.5 text-amber-500 animate-pulse" />
                        <h3 className="text-xs font-black text-white leading-tight">
                          {course.title}
                        </h3>
                      </div>
                      <span className="text-[10px] text-gray-400 bg-[#171d2b] px-2.5 py-1 rounded-full font-mono border border-[#2a2e39]">
                        مدت: {course.duration}
                      </span>
                    </div>

                    {isUnlocked ? (
                      course.id === 'c5' ? (
                        <InteractiveAcademyComponent
                          xpPoints={xpPoints}
                          setXpPoints={setXpPoints}
                          onQuizComplete={(cid) => {
                            const updated = { ...quizStatuses, [cid]: 'correct' };
                            saveQuizStatuses(updated);
                            setXpPoints(prev => prev + 150); // General reward bonus
                          }}
                           userPhone={localStorage.getItem('goldemy_user_phone') || ''}
                           userEmail={localStorage.getItem('goldemy_user_email') || ''}
                        />
                      ) : (
                        /* HIGH FIDELITY VIDEO PLAYER */
                        <div className="space-y-4">
                        <div className="relative aspect-video bg-black rounded-xl overflow-hidden border border-[#2a2e39] flex flex-col justify-between">
                          <video
                            ref={videoRef}
                            src={course.videoUrl}
                            className="w-full h-full object-cover"
                            referrerPolicy="no-referrer"
                            onTimeUpdate={(e) => {
                              setCurrentTime(Math.round(e.currentTarget.currentTime));
                            }}
                            onEnded={() => setIsPlaying(false)}
                          />

                          {/* Elegant Custom Overlays */}
                          {!isPlaying && currentTime === 0 && (
                            <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/40 to-transparent flex flex-col justify-between p-4 pointer-events-none">
                              <span className="self-end bg-amber-500/10 text-amber-400 border border-amber-500/20 text-[9px] font-bold px-2 py-0.5 rounded font-mono">
                                مدرس: {course.tutor}
                              </span>
                              <div className="self-center pointer-events-auto">
                                <button
                                  onClick={() => {
                                    setIsPlaying(true);
                                    if (videoRef.current) videoRef.current.play();
                                  }}
                                  className="w-14 h-14 bg-amber-500 hover:bg-amber-400 text-slate-950 rounded-full flex items-center justify-center cursor-pointer shadow-lg hover:scale-105 transition-all"
                                >
                                  <Play className="h-6 w-6 fill-current pr-0.5" />
                                </button>
                              </div>
                              <span className="text-[11px] text-gray-300 font-medium text-right leading-relaxed bg-slate-900/80 p-2 rounded-lg">
                                {course.desc}
                              </span>
                            </div>
                          )}

                          {/* Control Bar */}
                          <div className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-slate-950 to-slate-950/10 p-3 flex items-center justify-between gap-4">
                            <button
                              onClick={() => {
                                if (isPlaying) {
                                  setIsPlaying(false);
                                  if (videoRef.current) videoRef.current.pause();
                                } else {
                                  setIsPlaying(true);
                                  if (videoRef.current) videoRef.current.play();
                                }
                              }}
                              className="p-1.5 rounded-lg bg-white/10 text-white hover:bg-white/20 transition-all cursor-pointer"
                            >
                              {isPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4 fill-current" />}
                            </button>

                            {/* Timeline Slider */}
                            <div className="flex-1 flex items-center gap-2 font-mono text-[10px] text-gray-400">
                              <span>
                                {Math.floor(currentTime / 60).toString().padStart(2, '0')}:{(currentTime % 60).toString().padStart(2, '0')}
                              </span>
                              <div className="flex-1 h-1.5 bg-gray-800 rounded-full relative overflow-hidden group cursor-pointer">
                                <div 
                                  className="h-full bg-amber-500 rounded-full"
                                  style={{ width: `${(currentTime / (course.id === 'c1' ? 270 : course.id === 'c2' ? 450 : course.id === 'c3' ? 720 : 1080)) * 100}%` }}
                                />
                              </div>
                              <span>
                                {course.id === 'c1' ? '04:30' : course.id === 'c2' ? '07:30' : course.id === 'c3' ? '12:00' : '18:00'}
                              </span>
                            </div>

                            {/* Speed Control */}
                            <div className="flex items-center gap-1.5">
                              <Volume2 className="h-4 w-4 text-gray-400" />
                              <select
                                value={videoSpeed}
                                onChange={(e) => {
                                  const speedVal = e.target.value as any;
                                  setVideoSpeed(speedVal);
                                  if (videoRef.current) {
                                    videoRef.current.playbackRate = parseFloat(speedVal);
                                  }
                                }}
                                className="bg-[#171d2b] border border-[#2a2e39] text-white text-[10px] rounded px-1.5 py-0.5 font-bold font-mono outline-none cursor-pointer"
                              >
                                <option value="1x">1.0x</option>
                                <option value="1.5x">1.5x</option>
                                <option value="2x">2.0x</option>
                              </select>
                            </div>
                          </div>
                        </div>

                        {/* Quiz & Understanding check */}
                        {quiz && (
                          <div className="bg-[#171d2b] border border-[#2a2e39] p-4 rounded-xl space-y-3 relative overflow-hidden">
                            <div className="absolute right-0 top-0 w-24 h-24 bg-purple-500/5 rounded-full filter blur-xl pointer-events-none" />
                            <div className="flex items-center gap-2 border-b border-white/5 pb-2">
                              <Bookmark className="h-4 w-4 text-[#ffd700]" />
                              <span className="text-xs font-black text-[#ffd700]">کارگاه فهم کنایه‌آمیز استاد طلاچی (+۱۵۰ XP):</span>
                            </div>

                            <p className="text-xs text-gray-200 leading-relaxed font-bold">
                              {quiz.question}
                            </p>

                            {quizStatus === 'unanswered' ? (
                              <div className="space-y-2 pt-1">
                                {quiz.options.map((opt, idx) => (
                                  <button
                                    key={idx}
                                    onClick={() => setSelectedQuizOption(idx)}
                                    className={`w-full text-right p-2.5 rounded-lg text-xs font-semibold border transition-all cursor-pointer ${
                                      selectedQuizOption === idx 
                                        ? 'bg-amber-500/10 border-amber-500/40 text-amber-300' 
                                        : 'bg-[#121620] border-[#2a2e39] text-gray-400 hover:border-gray-700 hover:text-gray-300'
                                    }`}
                                  >
                                    <div className="flex items-center gap-2">
                                      <span className="w-5 h-5 rounded-full bg-slate-900 border border-[#2a2e39] flex items-center justify-center font-mono text-[10px] text-gray-500">
                                        {formatPersianNumber(idx + 1)}
                                      </span>
                                      <span>{opt}</span>
                                    </div>
                                  </button>
                                ))}

                                <div className="pt-2 flex justify-end">
                                  <button
                                    onClick={() => handleSubmitQuiz(course.id)}
                                    disabled={selectedQuizOption === null}
                                    className="px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:opacity-40 text-slate-950 text-[11px] font-black cursor-pointer shadow-md"
                                  >
                                    ثبت جواب حجره
                                  </button>
                                </div>
                              </div>
                            ) : quizStatus === 'correct' ? (
                              <div className="bg-emerald-500/10 border border-emerald-500/20 p-3 rounded-xl flex items-center gap-2.5 text-emerald-400">
                                <CheckCircle2 className="h-5 w-5 shrink-0" />
                                <div className="space-y-0.5">
                                  <span className="text-xs font-black block">احسنت جوان! جواب کاملاً صحیح بود.</span>
                                  <span className="text-[10px] text-emerald-500 font-semibold font-mono">+۱۵۰ امتیاز طلایی (XP) به شما پاداش داده شد.</span>
                                </div>
                              </div>
                            ) : (
                              <div className="bg-red-500/10 border border-red-500/20 p-3 rounded-xl space-y-2">
                                <div className="flex items-center gap-2.5 text-red-400">
                                  <AlertCircle className="h-5 w-5 shrink-0" />
                                  <span className="text-xs font-black">غلطه پسر جون! حواست پرت کدوم کانال نوسان‌گیری بود؟</span>
                                </div>
                                <p className="text-[10px] text-gray-400 leading-relaxed pr-7">
                                  دوباره ویدیو را مرور کن و تلاش کن. ریاضی صنف با فال قهوه فرق می‌کنه!
                                </p>
                                <button
                                  onClick={() => {
                                    const updated = { ...quizStatuses };
                                    delete updated[course.id];
                                    saveQuizStatuses(updated);
                                  }}
                                  className="mr-7 px-3 py-1 bg-red-500/20 hover:bg-red-500/30 text-red-300 text-[10px] font-bold rounded-md border border-red-500/30 cursor-pointer"
                                >
                                  تلاش مجدد در آزمون
                                </button>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    )
                  ) : (
                      /* LOCKED SCREEN WITH MULTIPLE INTERACTIVE ACQUISITIONS */
                      <div className="relative aspect-video bg-slate-950 rounded-xl overflow-hidden border border-[#2a2e39] flex flex-col items-center justify-center p-6 text-center space-y-4">
                        <div className="absolute inset-0 bg-[#0d1017]/80 backdrop-blur-md z-0" />
                        
                        <div className="relative z-10 w-14 h-14 bg-red-500/10 rounded-full border border-red-500/20 flex items-center justify-center text-red-400 animate-pulse">
                          <Lock className="h-6 w-6" />
                        </div>

                        <div className="relative z-10 space-y-1 max-w-md">
                          <h4 className="text-xs font-black text-white">دسترسی به این دوره مسدود است</h4>
                          <p className="text-[11px] text-gray-400 leading-relaxed">
                            این دوره فوق‌تخصصی VIP صنف است. برای تماشا یا باید امتیاز فیلتر شما به سطح لازم برسد، یا شهریه آن را پرداخت کنید، یا مدیر کل حجره دسترسی شما را تایید کند.
                          </p>
                        </div>

                        <div className="relative z-10 grid grid-cols-1 sm:grid-cols-2 gap-3 w-full max-w-md pt-2">
                          {/* Payment option */}
                          <button
                            onClick={() => handleBuyCourse(course.id, course.costTomans)}
                            className="bg-emerald-500 hover:bg-emerald-400 text-slate-950 p-2.5 rounded-xl flex flex-col items-center justify-center gap-1 cursor-pointer shadow-md transition-all group"
                          >
                            <CreditCard className="h-4 w-4" />
                            <span className="text-[11px] font-black leading-none">پرداخت با موجودی شبیه‌ساز</span>
                            <span className="text-[9px] font-mono opacity-80">{formatPersianNumber(course.costTomans)} تومان</span>
                          </button>

                          {/* Ask Admin option */}
                          <button
                            onClick={() => handleRequestAccess(course.id)}
                            disabled={isPending}
                            className={`p-2.5 rounded-xl flex flex-col items-center justify-center gap-1 border transition-all ${
                              isPending 
                                ? 'bg-amber-500/10 border-amber-500/20 text-amber-400'
                                : 'bg-[#171d2b] border-[#2a2e39] text-gray-300 hover:border-gray-700 cursor-pointer'
                            }`}
                          >
                            <Users className="h-4 w-4" />
                            <span className="text-[11px] font-black leading-none">
                              {isPending ? 'در انتظار تایید ادمین...' : 'ارسال درخواست به مدیر سایت'}
                            </span>
                            <span className="text-[9px] opacity-70">
                              {isPending ? 'از پنل ادمین زیر تایید کنید' : 'آزمایشی و رایگان'}
                            </span>
                          </button>
                        </div>

                        <div className="relative z-10 text-[9px] text-gray-500">
                          حداقل امتیاز برای باز شدن رایگان: <span className="font-mono text-purple-400 font-bold">{formatPersianNumber(course.xpRequired)} XP</span> (امتیاز فعلی شما: {formatPersianNumber(xpPoints)} XP)
                        </div>
                      </div>
                    )}
                  </div>
                );
              })() : (
                <div className="bg-[#131722] border border-[#2a2e39] rounded-2xl p-12 text-center text-gray-500">
                  یکی از دوره‌های آموزشی منوی سمت راست را جهت پخش و آزمون انتخاب نمایید.
                </div>
              )}
            </div>

            {/* Right: Courses Selector List (5 cols) */}
            <div className="lg:col-span-5 space-y-4">
              <div className="bg-[#131722] border border-[#2a2e39] rounded-2xl p-5 space-y-3">
                <h3 className="text-xs font-black text-white border-b border-[#2a2e39] pb-2 flex items-center gap-2">
                  <BookOpen className="h-4 w-4 text-purple-400" />
                  <span>برنامه درسی و کاتالوگ دوره‌ها</span>
                </h3>

                <div className="space-y-3 max-h-[460px] overflow-y-auto pr-1">
                  {COURSES.map((course) => {
                    const isUnlocked = unlockedCourses.includes(course.id);
                    const isPending = pendingRequests.includes(course.id);
                    const isActive = activeCourseId === course.id;
                    const quizStatus = quizStatuses[course.id];

                    return (
                      <button
                        key={course.id}
                        onClick={() => {
                          setActiveCourseId(course.id);
                          setIsPlaying(false);
                          setCurrentTime(0);
                        }}
                        className={`w-full text-right p-3.5 rounded-xl border transition-all duration-300 relative overflow-hidden flex flex-col gap-2 cursor-pointer ${
                          isActive
                            ? 'bg-gradient-to-l from-slate-900 to-[#171d2b] border-amber-500/50 shadow-md shadow-amber-500/5'
                            : 'bg-[#171d2b]/60 border-[#2a2e39]/80 hover:border-gray-700 hover:bg-[#171d2b]'
                        }`}
                      >
                        <div className="flex justify-between items-start gap-2">
                          <span className="text-[10px] font-sans text-gray-500 font-bold font-mono">دوره {formatPersianNumber(course.id.replace('c',''))}</span>
                          
                          {/* Locked/Unlocked indicators */}
                          {isUnlocked ? (
                            <span className="bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-[9px] font-bold px-2 py-0.5 rounded-full flex items-center gap-1">
                              <Unlock className="h-2.5 w-2.5" />
                              <span>مفتوح</span>
                            </span>
                          ) : isPending ? (
                            <span className="bg-amber-500/10 text-amber-400 border border-amber-500/20 text-[9px] font-bold px-2 py-0.5 rounded-full flex items-center gap-1">
                              <Activity className="h-2.5 w-2.5 animate-spin" />
                              <span>در انتظار تایید ادمین</span>
                            </span>
                          ) : (
                            <span className="bg-red-500/10 text-red-400 border border-red-500/20 text-[9px] font-bold px-2 py-0.5 rounded-full flex items-center gap-1">
                              <Lock className="h-2.5 w-2.5" />
                              <span>قفل</span>
                            </span>
                          )}
                        </div>

                        <h4 className="text-xs font-black text-white group-hover:text-amber-400 transition-colors">
                          {course.title}
                        </h4>

                        <p className="text-[10px] text-gray-400 leading-relaxed line-clamp-2">
                          {course.desc}
                        </p>

                        <div className="flex justify-between items-center text-[9px] text-gray-500 pt-1 border-t border-white/5 mt-1">
                          <span>مدرس: <strong className="text-gray-400">{course.tutor}</strong></span>
                          <span>مدت: <strong className="text-gray-400 font-mono">{course.duration}</strong></span>
                        </div>

                        {/* Quiz badge info */}
                        {quizStatus === 'correct' && (
                          <div className="absolute left-2 top-8 rotate-[12deg] bg-emerald-500 text-slate-950 font-black text-[7px] px-1.5 py-0.5 rounded shadow-sm border border-emerald-400">
                            آزمون قبول
                          </div>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* SIMULATED SITE ADMINISTRATOR CONTROL PANEL */}
      <div className="bg-gradient-to-b from-amber-500/5 to-[#131722] border border-amber-500/15 p-5 rounded-2xl space-y-4">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 border-b border-white/5 pb-3">
          <div className="flex items-center gap-2">
            <Terminal className="h-4.5 w-4.5 text-amber-500" />
            <div className="space-y-0.5">
              <h3 className="text-xs font-black text-amber-400">🔑 دپارتمان نظارت و مدیریت دسترسی‌ها (مخصوص مدیر کل حجره - ادمین)</h3>
              <p className="text-[10px] text-gray-500">به عنوان ناظر و ادمین ارشد، در این بخش به راحتی می‌توانید سناریوهای دسترسی کاربران را تایید، موجودی را هک و شارژ، یا کل قفل‌ها را باز کنید.</p>
            </div>
          </div>

          <button
            onClick={() => setAdminPanelOpen(!adminPanelOpen)}
            className="text-[10px] text-amber-500 hover:text-amber-400 border border-amber-500/20 px-3 py-1.5 rounded-lg font-bold bg-amber-500/5 cursor-pointer"
          >
            {adminPanelOpen ? '🙈 مخفی کردن پنل ادمین آزمایشی' : '👁️ نمایش پنل ادمین آزمایشی'}
          </button>
        </div>

        {adminPanelOpen && (
          <div className="grid grid-cols-1 md:grid-cols-12 gap-5 pt-1">
            {/* Pending Requests Column */}
            <div className="md:col-span-8 bg-[#171d2b] border border-[#2a2e39] p-4 rounded-xl space-y-3">
              <h4 className="text-[11px] font-black text-white flex items-center gap-1.5">
                <Users className="h-3.5 w-3.5 text-blue-400" />
                <span>لیست درخواست‌های معلق کاربران (Pending Requests)</span>
              </h4>

              {pendingRequests.length === 0 ? (
                <p className="text-[10px] text-gray-500 py-4 text-center">
                  هیچ درخواست معلقی ثبت نشده است. روی یکی از دوره‌های قفل کلیک کرده و «ارسال درخواست به مدیر سایت» را بزنید.
                </p>
              ) : (
                <div className="space-y-2">
                  {pendingRequests.map(courseId => {
                    const course = COURSES.find(c => c.id === courseId);
                    if (!course) return null;
                    return (
                      <div key={courseId} className="flex justify-between items-center bg-[#121620] p-3 rounded-lg border border-[#2a2e39] gap-3">
                        <div className="space-y-1">
                          <span className="text-[11px] font-black text-white">{course.title}</span>
                          <div className="flex gap-4 text-[9px] text-gray-500">
                            <span>کاربر: <strong className="text-gray-400 font-sans">تریدر طلایی (امیر)</strong></span>
                            <span>هزینه شهریه: <strong className="text-gray-400 font-mono">{formatPersianNumber(course.costTomans)} تومان</strong></span>
                          </div>
                        </div>

                        <button
                          onClick={() => handleAdminApprove(courseId)}
                          className="px-3 py-1.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-[10px] font-black rounded-lg cursor-pointer flex items-center gap-1 shrink-0"
                        >
                          <Check className="h-3 w-3 stroke-[3]" />
                          <span>تایید و فعالسازی دسترسی</span>
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Direct Control Room Column */}
            <div className="md:col-span-4 bg-[#171d2b] border border-[#2a2e39] p-4 rounded-xl space-y-3">
              <h4 className="text-[11px] font-black text-white">ابزارهای شبیه‌ساز ادمین حجره</h4>
              
              <div className="grid grid-cols-2 gap-2 pt-1">
                <button
                  onClick={handleAdminChargeRial}
                  className="p-2 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border border-emerald-500/20 rounded-lg text-[10px] font-bold cursor-pointer"
                >
                  💵 شارژ ۵۰ م. تومان
                </button>
                
                <button
                  onClick={handleAdminAddXP}
                  className="p-2 bg-purple-500/10 hover:bg-purple-500/20 text-purple-400 border border-purple-500/20 rounded-lg text-[10px] font-bold cursor-pointer"
                >
                  ✨ تزریق ۵۰۰ امتیاز XP
                </button>

                <button
                  onClick={handleAdminUnlockAll}
                  className="p-2 bg-amber-500/10 hover:bg-amber-500/20 text-amber-400 border border-amber-500/20 rounded-lg text-[10px] font-bold cursor-pointer"
                >
                  🔓 باز کردن کل دوره‌ها
                </button>

                <button
                  onClick={handleAdminReset}
                  className="p-2 bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/20 rounded-lg text-[10px] font-bold cursor-pointer"
                >
                  🔄 ریست کامل قفل‌ها
                </button>
              </div>

              <div className="border-t border-white/5 pt-2 space-y-1.5">
                <span className="text-[9px] text-gray-500 block">تغییر دستی تک‌تک دوره‌ها:</span>
                <div className="space-y-1">
                  {COURSES.map(c => {
                    const isUnlocked = unlockedCourses.includes(c.id);
                    return (
                      <div key={c.id} className="flex justify-between items-center bg-[#121620] px-2 py-1 rounded text-[9px]">
                        <span className="text-gray-300 truncate max-w-[120px]">{c.title}</span>
                        {isUnlocked ? (
                          <button
                            onClick={() => handleAdminRevokeManual(c.id)}
                            disabled={c.id === 'c1'}
                            className="text-red-400 hover:text-red-300 disabled:opacity-30 cursor-pointer"
                          >
                            قفل مجدد
                          </button>
                        ) : (
                          <button
                            onClick={() => handleAdminGrantManual(c.id)}
                            className="text-emerald-400 hover:text-emerald-300 cursor-pointer"
                          >
                            باز کردن
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

    </div>
  );
}
