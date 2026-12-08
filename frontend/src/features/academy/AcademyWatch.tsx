import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ChevronLeft } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { academy } from "@/lib/api";
import type { AcademyVideo } from "@/lib/types";
import { YouTubeLite } from "./YouTubeLite";
import { AcademyCard } from "./AcademyCard";

// Tek bir eğitim videosunun izleme sayfası: oynatıcı + açıklama + ilgili videolar.
export function AcademyWatch({ base }: { base: string }) {
  const { slug } = useParams();
  const { t } = useI18n();
  const [v, setV] = useState<AcademyVideo | null>(null);
  const [related, setRelated] = useState<AcademyVideo[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!slug) return;
    setLoading(true);
    academy.detail<AcademyVideo>(slug).then(setV).catch(() => setV(null)).finally(() => setLoading(false));
    academy.list<{ items: AcademyVideo[] }>().then((r) => setRelated(r.items)).catch(() => {});
  }, [slug]);

  if (loading) return <div className="mx-auto max-w-[900px] px-5 py-10"><div className="aspect-video animate-pulse rounded-[var(--radius-lg)] bg-surface" /></div>;
  if (!v) return (
    <div className="mx-auto max-w-[900px] px-5 py-16 text-center">
      <p className="text-ink-500">{t("Video bulunamadı.", "Video not found.")}</p>
      <Link to={base} className="mt-3 inline-block text-sm font-semibold text-forest-600 hover:underline">{t("Akademi'ye dön", "Back to Academy")}</Link>
    </div>
  );

  const more = related.filter((r) => r.id !== v.id && (!v.topic || r.topic === v.topic)).slice(0, 3);

  return (
    <div className="mx-auto max-w-[1000px] px-5 py-8 md:px-6">
      <Link to={base} className="mb-4 inline-flex items-center gap-1 text-sm font-semibold text-forest-600 hover:underline">
        <ChevronLeft className="size-4" /> {t("Akademi", "Academy")}
      </Link>

      <div className="overflow-hidden rounded-[var(--radius-lg)] border border-border bg-forest-900">
        <YouTubeLite id={v.youtubeId} title={v.title} poster={v.cover} />
      </div>

      <div className="mt-5">
        {v.topic && <span className="text-xs font-semibold uppercase tracking-wide text-clay-600">{v.topic}</span>}
        <h1 className="font-display mt-1 text-[26px] font-semibold leading-tight">{v.title}</h1>
        <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[13.5px] text-ink-500">
          {v.presenter && <span>{v.presenter}</span>}
          {v.duration && <span>· {v.duration}</span>}
        </div>
        {v.description && <p className="mt-4 whitespace-pre-line text-[15px] leading-relaxed text-ink-700">{v.description}</p>}
      </div>

      {more.length > 0 && (
        <div className="mt-12">
          <h2 className="font-display mb-4 text-xl font-semibold">{t("İlgili videolar", "Related videos")}</h2>
          <div className="grid gap-5 sm:grid-cols-3">
            {more.map((r) => <AcademyCard key={r.id} v={r} base={base} />)}
          </div>
        </div>
      )}
    </div>
  );
}
