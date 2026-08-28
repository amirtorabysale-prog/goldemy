import annoyedDistracted from '../../server/assets/hugo/annoyed-distracted.png';
import confusedPuzzled from '../../server/assets/hugo/confused-puzzled.png';
import dejectedSulking from '../../server/assets/hugo/dejected-sulking.png';
import excitedWelcoming from '../../server/assets/hugo/excited-welcoming.png';
import focusedAttentive from '../../server/assets/hugo/focused-attentive.png';
import franticStressed from '../../server/assets/hugo/frantic-stressed.png';
import peacefulRelaxed from '../../server/assets/hugo/peaceful-relaxed.png';
import seriousStern from '../../server/assets/hugo/serious-stern.png';
import smugConfident from '../../server/assets/hugo/smug-confident.png';
import suspiciousSkeptical from '../../server/assets/hugo/suspicious-skeptical.png';
import thinkingPondering from '../../server/assets/hugo/thinking-pondering.png';
import victoriousCelebrating from '../../server/assets/hugo/victorious-celebrating.png';
import wavingGreeting from '../../server/assets/hugo/waving-greeting.png';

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

const MOOD_SRC: Record<HugoMood, string> = {
  'focused-attentive': focusedAttentive,
  'thinking-pondering': thinkingPondering,
  'victorious-celebrating': victoriousCelebrating,
  'dejected-sulking': dejectedSulking,
  'peaceful-relaxed': peacefulRelaxed,
  'suspicious-skeptical': suspiciousSkeptical,
  'confused-puzzled': confusedPuzzled,
  'serious-stern': seriousStern,
  'frantic-stressed': franticStressed,
  'annoyed-distracted': annoyedDistracted,
  'smug-confident': smugConfident,
  'excited-welcoming': excitedWelcoming,
  'waving-greeting': wavingGreeting,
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
      src={MOOD_SRC[mood]}
      width={512}
      height={512}
      alt={alt ?? MOOD_ALT[mood]}
      loading={priority ? 'eager' : 'lazy'}
      decoding="async"
      className={`select-none object-contain ${className}`}
    />
  );
}
