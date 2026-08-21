-- چک‌این احساسیِ اختیاری روی هر معامله: ۱ (آروم) تا ۵ (مضطرب/هیجانی). فیلدِ
-- قبلاً بلااستفاده‌ی "emotion" (TEXT، هیچ‌جا نوشته نمی‌شد) به‌جایش استفاده
-- می‌شود، نه اضافه‌کردنِ یک ستونِ کاملاً تازه.
DO $$
BEGIN
    IF EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name = 'Trade' AND column_name = 'emotion'
    ) THEN
        ALTER TABLE "Trade" RENAME COLUMN "emotion" TO "emotionScore";
        ALTER TABLE "Trade" ALTER COLUMN "emotionScore" TYPE INTEGER
            USING (CASE WHEN "emotionScore" ~ '^[0-9]+$' THEN "emotionScore"::integer ELSE NULL END);
    ELSIF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name = 'Trade' AND column_name = 'emotionScore'
    ) THEN
        ALTER TABLE "Trade" ADD COLUMN "emotionScore" INTEGER;
    END IF;
END $$;
