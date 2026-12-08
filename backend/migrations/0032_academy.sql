-- 0032_academy.sql
-- Akademi — topluluğun eğitim videoları (YouTube). Tek dilde girilir; public uçlar
-- görüntüleyenin diline (reqLang) göre translateFields ile otomatik çevrilir.
CREATE TABLE IF NOT EXISTS academy_videos (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug         text UNIQUE NOT NULL,
  title        text NOT NULL,
  description  text,                 -- kısa açıklama (liste + izleme sayfası)
  youtube_id   text NOT NULL,        -- 11 karakter YouTube video id
  topic        text,                 -- konu/kategori (taksonomi value ya da serbest)
  duration     text,                 -- "12:30" gibi süre etiketi (admin girer)
  presenter    text,                 -- anlatan kişi
  cover_key    text,                 -- özel kapak (opsiyonel); yoksa YouTube küçük resmi
  status       text NOT NULL DEFAULT 'draft',  -- draft | published
  published_at timestamptz,
  created_at   timestamptz NOT NULL DEFAULT now(),
  updated_at   timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS academy_published_idx ON academy_videos(status, published_at DESC);
