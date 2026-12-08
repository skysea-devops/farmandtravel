import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { GraduationCap } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { academy } from "@/lib/api";
import type { AcademyVideo } from "@/lib/types";
import { Button } from "@/components/ui/Button";
import { YouTubeLite } from "./YouTubeLite";
import { AcademyCard } from "./AcademyCard";

// Akademi kütüphanesi: öne çıkan video + konu filtresi + ızgara.
// base: "/akademi" (web) ya da "/app/akademi" (uygulama).
export function AcademyBrowse({ base }: { base: string }) {
  const { t } = useI18n();
  const [videos, setVideos] = useState<AcademyVideo[]>([]);
  const [loading, setLoading] = useState(true);
  const [topic, setTopic] = useState<string | null>(null);

  useEffect(() => {
    academy.list<{ items: AcademyVideo[] }>()
      .then((r) => setVideos(r.items))
      .catch(() => setVideos([]))
      .finally(() => setLoading(false));
  }, []);

  const topics = useMemo(() => [...new Set(videos.map((v) => v.topic).filter(Boolean))] as string[], [videos]);
  const featured = videos[0];
  const rest = useMemo(() => {
    const list = topic ? videos.filter((v) => v.topic === topic) : videos.slice(1);
    return list;
  }, [videos, topic]);

  return (
    <div className="mx-auto max-w-[1200px] px-5 py-8 md:px-6">
      <div className="mb-6 flex items-center gap-3">
        <span className="grid size-11 shrink-0 place-items-center rounded-full bg-forest-600/10 text-forest-600"><GraduationCap className="size-6" strokeWidth={1.75} /></span>
        <div>
          <h1 className="font-display text-[30px] font-semibold leading-none">{t("Akademi", "Academy")}</h1>
          <p className="mt-1.5 text-sm text-ink-500">{t("Toprakla uğraşanların bilgisini paylaştığı eğitim videoları. Komposttan doğal yapıya, sebze yetiştiriciliğinden kendine yeterli yaşama.", "Educational videos where people who work the land share their knowledge. From composting to natural building, growing vegetables to self-sufficient living.")}</p>
        </div>
      </div>

      {loading ? (
        <div className="h-72 animate-pulse rounded-[var(--radius-lg)] border border-border bg-surface" />
      ) : videos.length === 0 ? (
        <div className="rounded-[var(--radius-lg)] border border-dashed border-border-strong p-12 text-center text-ink-500">
          {t("Yakında eğitim videoları burada olacak.", "Educational videos are coming here soon.")}
        </div>
      ) : (
        <>
          {/* Öne çıkan — inline oynatılır */}
          {featured && !topic && (
            <div className="mb-10 grid gap-5 overflow-hidden rounded-[var(--radius-lg)] border border-border bg-surface md:grid-cols-[1.4fr_1fr]">
              <YouTubeLite id={featured.youtubeId} title={featured.title} poster={featured.cover} />
              <div className="flex flex-col justify-center gap-2 p-6">
                <span className="text-xs font-semibold uppercase tracking-wide text-clay-600">{t("Öne çıkan", "Featured")}{featured.topic ? ` · ${featured.topic}` : ""}</span>
                <h2 className="font-display text-2xl font-semibold leading-tight">{featured.title}</h2>
                {featured.description && <p className="line-clamp-4 text-[15px] text-ink-600">{featured.description}</p>}
                <div className="mt-1 flex items-center gap-3 text-[13px] text-ink-500">
                  {featured.presenter && <span>{featured.presenter}</span>}
                  {featured.duration && <span>· {featured.duration}</span>}
                </div>
                <Link to={`${base}/${featured.slug}`} className="mt-2"><Button size="sm" variant="outline">{t("İzleme sayfası", "Open watch page")}</Button></Link>
              </div>
            </div>
          )}

          {/* Konu filtresi */}
          {topics.length > 0 && (
            <div className="mb-5 flex flex-wrap gap-2">
              <Chip active={topic === null} onClick={() => setTopic(null)}>{t("Tümü", "All")}</Chip>
              {topics.map((tp) => <Chip key={tp} active={topic === tp} onClick={() => setTopic(tp)}>{tp}</Chip>)}
            </div>
          )}

          {rest.length > 0 ? (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {rest.map((v) => <AcademyCard key={v.id} v={v} base={base} />)}
            </div>
          ) : (
            <p className="py-10 text-center text-sm text-ink-500">{t("Bu konuda henüz video yok.", "No videos in this topic yet.")}</p>
          )}
        </>
      )}
    </div>
  );
}

function Chip({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      onClick={onClick}
      className={`rounded-full border px-4 py-1.5 text-[13px] font-medium transition ${active ? "border-forest-600 bg-forest-600 text-white" : "border-border-strong bg-surface text-ink-700 hover:border-forest-500"}`}
    >
      {children}
    </button>
  );
}
