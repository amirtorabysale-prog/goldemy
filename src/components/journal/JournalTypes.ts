export interface JournalTrade {
  id: string;
  date: string;
  type: 'BUY' | 'SELL';
  asset: string;
  entryPrice: number;
  exitPrice: number;
  stopLoss: number;
  takeProfit: number;
  amount: number;
  leverage: number;
  riskReward: number;
  duration: string;
  whyEnterTags: string[];
  
  // Psychology
  stressLevel: number; // 1-10
  confidenceLevel: number; // 1-10
  fearLevel: number; // 1-10
  greedLevel: number; // 1-10
  followedPlan: boolean;
  respectedRisk: boolean;
  takeAgain: boolean;
  biggestMistake: string;
  whatLearned: string;
  screenshotUrl?: string;
  pnl: number;
}

export const INITIAL_JOURNAL_TRADES: JournalTrade[] = [
  {
    id: 'jt-1',
    date: '۱۴۰۵/۰۴/۰۷',
    type: 'BUY',
    asset: 'طلای ۱۸ عیار',
    entryPrice: 4500000,
    exitPrice: 4320000,
    stopLoss: 0, // No Stop Loss!
    takeProfit: 4700000,
    amount: 15, // 15 grams
    leverage: 5,
    riskReward: 0,
    duration: '۳ ساعت',
    whyEnterTags: ['News', 'Breakout'],
    stressLevel: 9,
    confidenceLevel: 9,
    fearLevel: 8,
    greedLevel: 10,
    followedPlan: false,
    respectedRisk: false,
    takeAgain: false,
    biggestMistake: 'ورود هیجانی در اوج حباب مثبت طلا بدون تاییدیه و بدون تنظیم حد ضرر.',
    whatLearned: 'هرگز با ذهنیت سود سریع (طمع زرگری) وارد بازار نشوم و قبل از ورود حتما حد ضرر خود را مشخص کنم.',
    screenshotUrl: 'https://images.unsplash.com/photo-1611974789855-9c2a0a7236a3?auto=format&fit=crop&w=300&q=80',
    pnl: -13500000 // Leveraged loss: 15g * (4.32m - 4.5m) * 5
  },
  {
    id: 'jt-2',
    date: '۱۴۰۵/۰۴/۰۶',
    type: 'BUY',
    asset: 'طلای آب‌شده',
    entryPrice: 14100000,
    exitPrice: 14450000,
    stopLoss: 13950000,
    takeProfit: 14500000,
    amount: 8, // 8 grams
    leverage: 2,
    riskReward: 2.6,
    duration: '۱ روز',
    whyEnterTags: ['Support', 'Pullback'],
    stressLevel: 3,
    confidenceLevel: 8,
    fearLevel: 2,
    greedLevel: 3,
    followedPlan: true,
    respectedRisk: true,
    takeAgain: true,
    biggestMistake: 'کمی خروج زودتر از حد انتظار به دلیل ترس کوچک در بازگشت موقت صنف سبزه میدان.',
    whatLearned: 'وقتی بر اساس حمایت معتبر وارد می‌شوم، اجازه دهم معامله به حد سود نهایی خود برسد.',
    screenshotUrl: 'https://images.unsplash.com/photo-1590283603385-17ffb3a7f29f?auto=format&fit=crop&w=300&q=80',
    pnl: 5600000 // Leveraged gain: 8g * (14.45m - 14.1m) * 2
  },
  {
    id: 'jt-3',
    date: '۱۴۰۵/۰۴/۰۵',
    type: 'SELL',
    asset: 'سکه امامی',
    entryPrice: 43200000,
    exitPrice: 42000000,
    stopLoss: 43800000,
    takeProfit: 41400000,
    amount: 2, // 2 coins
    leverage: 1,
    riskReward: 2.0,
    duration: '۴ ساعت',
    whyEnterTags: ['Resistance', 'Price Action'],
    stressLevel: 4,
    confidenceLevel: 8,
    fearLevel: 3,
    greedLevel: 2,
    followedPlan: true,
    respectedRisk: true,
    takeAgain: true,
    biggestMistake: 'نداشتم. معامله کاملاً بر اساس پلن بود.',
    whatLearned: 'انضباط معاملاتی همیشه پاداش خود را در نقاط مقاومت نشان می‌دهد.',
    screenshotUrl: 'https://images.unsplash.com/photo-1642390061910-0f7121461f77?auto=format&fit=crop&w=300&q=80',
    pnl: 2400000 // 2 * (43.2m - 42m)
  },
  {
    id: 'jt-4',
    date: '۱۴۰۵/۰۴/۰۳',
    type: 'BUY',
    asset: 'اونس جهانی',
    entryPrice: 2340,
    exitPrice: 2320,
    stopLoss: 2320,
    takeProfit: 2380,
    amount: 1.5,
    leverage: 20,
    riskReward: 2.0,
    duration: '۴۵ دقیقه',
    whyEnterTags: ['Trend', 'Breakout'],
    stressLevel: 5,
    confidenceLevel: 6,
    fearLevel: 4,
    greedLevel: 3,
    followedPlan: true,
    respectedRisk: true,
    takeAgain: true,
    biggestMistake: 'معامله ضررده کاملاً منطقی بود، بازار از خط روند بازگشت و به آرامی حد ضرر من فعال شد.',
    whatLearned: 'ضررهای کوچک و منظم بخشی از بازی هستند، مهم این است که سرمایه کل به خطر نیفتد.',
    pnl: -2400000 // Equivalent in Tomans
  }
];

export const TAG_TRANSLATION: Record<string, string> = {
  Support: 'حمایت 📉',
  Resistance: 'مقاومت 📈',
  Trend: 'روند 🌊',
  Breakout: 'شکست ⚡',
  Pullback: 'پولبک 🔄',
  'Price Action': 'پرایس اکشن 🎯',
  Liquidity: 'نقدینگی 💵',
  News: 'اخبار 📰',
  Other: 'سایر موارد 🔍'
};
