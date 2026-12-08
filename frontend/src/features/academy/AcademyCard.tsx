import { useState } from "react";
import { Link } from "react-router-dom";
import { Play, Clock } from "lucide-react";
import type { AcademyVideo } from "@/lib/types";

// Izgarada tek bir eğitim videosu kartı. Kapak + oynat kaplaması + süre rozeti.
// Tıklayınca izleme sayfasına gider (base: "/akademi" ya da "/app/akademi").
export function AcademyCard({ v, base }: { v: AcademyVideo; base: string }) {
  const [src, setSrc] = useState(v.cover || `https://i.ytimg.com/vi/${v.youtubeId}/maxresdefault.jpg`);
  return (
    <Link to={`${base}/${v.slug}`} className="group flex flex-col overflow-hidden rounded-[var(--radius-lg)] border border-border bg-surface transition hover:border-forest-500 hover:shadow-sm">
      <div className="relative aspect-video overflow-hidden bg-forest-900">
        <img
          src={src}
          onError={() => setSrc(`https://i.ytimg.com/vi/${v.youtubeId}/hqdefault.jpg`)}
          alt=""
          loading="lazy"
          className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.04]"
        />
        <span className="absolute inset-0 bg-forest-900/10 transition group-hover:bg-forest-900/0" />
        <span className="absolute left-1/2 top-1/2 grid size-12 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-white/90 text-forest-700 shadow-md transition group-hover:scale-110">
          <Play className="size-5 translate-x-0.5 fill-current" strokeWidth={1} />
        </span>
        {v.duration && (
          <span className="absolute bottom-2 right-2 inline-flex items-center gap-1 rounded bg-forest-900/80 px-1.5 py-0.5 text-[11px] font-medium text-white">
            <Clock className="size-3" /> {v.duration}
          </span>
        )}
      </div>
      <div className="flex flex-1 flex-col p-4">
        {v.topic && <span className="mb-1 text-[11px] font-semibold uppercase tracking-wide text-clay-600">{v.topic}</span>}
        <h3 className="font-display line-clamp-2 text-[17px] font-semibold leading-snug">{v.title}</h3>
        {v.presenter && <p className="mt-1 text-[13px] text-ink-500">{v.presenter}</p>}
      </div>
    </Link>
  );
}
