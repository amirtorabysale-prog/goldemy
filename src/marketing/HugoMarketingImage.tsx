export type HugoMood =
  | 'focused-attentive'
  | 'thinking-pondering'
  | 'victorious-celebrating'
  | 'dejected-sulking'
  | 'peaceful-relaxed'
  | 'suspicious-skeptical'
  | 'confused-puzzled'
  | 'serious-stern'
  | 'frantic-stressed'
  | 'annoyed-distracted'
  | 'smug-confident'
  | 'excited-welcoming'
  | 'waving-greeting';

const MOOD_ALT: Record<HugoMood, string> = {
  'focused-attentive': 'هوگو با حالت متمرکز و آماده تحلیل',
  'thinking-pondering': 'هوگو در حال فکر کردن و بررسی تصمیم',
  'victorious-celebrating': 'هوگو خوشحال و در حال جشن گرفتن',
  'dejected-sulking': 'هوگو ناراحت از تصمیم عجولانه',
  'peaceful-relaxed': 'هوگو آرام و صبور',
  'suspicious-skeptical': 'هوگو با حالت پرسشگر و کنجکاو',
  'confused-puzzled': 'هوگو در حال بررسی یک الگوی رفتاری مبهم',
  'serious-stern': 'هوگو جدی و متمرکز بر مدیریت ریسک',
  'frantic-stressed': 'هوگو هیجان‌زده و تحت فشار',
  'annoyed-distracted': 'هوگو حواس‌پرت و بی‌نظم',
  'smug-confident': 'هوگو با اعتمادبه‌نفس',
  'excited-welcoming': 'هوگو با هیجان از کاربر استقبال می‌کند',
  'waving-greeting': 'هوگو در حال خوش‌آمدگویی',
};

type HugoMarketingImageProps = {
  mood: HugoMood;
  className?: string;
  priority?: boolean;
  alt?: string;
};

export function HugoMarketingImage({ mood, className = '', priority = false, alt }: HugoMarketingImageProps) {
  return (
    <img
      src={`/assets/hugo/${mood}.png`}
      width={512}
      height={512}
      alt={alt ?? MOOD_ALT[mood]}
      loading={priority ? 'eager' : 'lazy'}
      decoding="async"
      className={`select-none object-contain ${className}`}
    />
  );
}
