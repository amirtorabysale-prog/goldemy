import { initializeApp } from 'firebase/app';
import { getFirestore, doc, getDoc, setDoc, updateDoc } from 'firebase/firestore';

// ساختار DNA معاملاتی کاربر (پروفایل روانشناسی)
export interface TradingDNA {
  userId: string;
  level: string;
  daysActive: number;
  recentFailures: number;
  psychology: {
    greedLevel: number;
    fearLevel: number;
    dominantTrait: string;
  };
  lastChatSummary: string;
}

// ساختار پیش‌فرض برای کاربران جدید
const DEFAULT_DNA: TradingDNA = {
  userId: 'default',
  level: 'کارآموز سبزه میدان',
  daysActive: 1,
  recentFailures: 0,
  psychology: { greedLevel: 50, fearLevel: 50, dominantTrait: 'در حال ارزیابی' },
  lastChatSummary: 'این اولین گفتگوی کاربر با مربی است.'
};

class MemoryEngineService {
  private db: any = null;
  private isFirebaseActive = false;
  private localFallbackMemory = new Map<string, TradingDNA>();

  constructor() {
    this.initFirebase();
  }

  private initFirebase() {
    try {
      if (process.env.FIREBASE_API_KEY) {
        const firebaseConfig = {
          apiKey: process.env.FIREBASE_API_KEY,
          authDomain: process.env.FIREBASE_AUTH_DOMAIN,
          projectId: process.env.FIREBASE_PROJECT_ID,
        };
        const app = initializeApp(firebaseConfig);
        this.db = getFirestore(app);
        this.isFirebaseActive = true;
        console.log('✅ Memory Engine: Connected to Firebase Cloud Firestore');
      } else {
        console.warn('⚠️ Memory Engine: Firebase keys missing. Running in Local RAM Mode.');
      }
    } catch (error) {
      console.error('❌ Memory Engine: Firebase initialization failed.', error);
    }
  }

  // خواندن حافظه کاربر از دیتابیس
  async getUserDNA(userId: string): Promise<TradingDNA> {
    if (this.isFirebaseActive) {
      try {
        const docRef = doc(this.db, 'users', userId);
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
          return docSnap.data() as TradingDNA;
        } else {
          await setDoc(docRef, { ...DEFAULT_DNA, userId });
          return { ...DEFAULT_DNA, userId };
        }
      } catch (error) {
        console.error('Firebase Get Error, using fallback', error);
      }
    }
    
    // حالت آفلاین (بدون دیتابیس)
    if (!this.localFallbackMemory.has(userId)) {
      this.localFallbackMemory.set(userId, { ...DEFAULT_DNA, userId });
    }
    return this.localFallbackMemory.get(userId)!;
  }

  // آپدیت کردن حافظه کاربر (هوش مصنوعی این را صدا می‌زند)
  async updateUserDNA(userId: string, newMetrics: Partial<TradingDNA>) {
    if (this.isFirebaseActive) {
      try {
        const docRef = doc(this.db, 'users', userId);
        await updateDoc(docRef, newMetrics);
        return;
      } catch (error) {
        console.error('Firebase Update Error', error);
      }
    }

    // آپدیت حالت آفلاین
    const current = await this.getUserDNA(userId);
    const updated = { ...current, ...newMetrics };
    this.localFallbackMemory.set(userId, updated);
  }
}

export const MemoryEngine = new MemoryEngineService();