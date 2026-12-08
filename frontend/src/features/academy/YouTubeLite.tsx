import { useState } from "react";
import { Play } from "lucide-react";
import { cn } from "@/lib/cn";
import { useI18n } from "@/lib/i18n";

// Hafif YouTube gömme: önce kapak + oynat düğmesi; tıklanınca iframe yüklenir.
// Izgarada ham iframe kalabalığını önler, sayfa hızlı açılır.
export function YouTubeLite({ id, title, poster, className }: { id: string; title?: string | null; poster?: string | null; className?: string }) {
  const { lang } = useI18n();
  const [play, setPlay] = useState(false);
  const [src, setSrc] = useState(poster || `https://i.ytimg.com/vi/${id}/maxresdefault.jpg`);

  if (play) {
    return (
      <div className={cn("relative aspect-video overflow-hidden bg-black", className)}>
        <iframe
          className="absolute inset-0 h-full w-full"
          // hl: oynatıcı arayüz dili. cc_lang_pref: altyazı dil tercihi — YouTube'da o dilde
          // altyazı varsa onu gösterir (yoksa videonun kendi altyazısı kalır).
          src={`https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0&modestbranding=1&hl=${lang}&cc_lang_pref=${lang}`}
          title={title ?? "video"}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          allowFullScreen
        />
      </div>
    );
  }
  return (
    <button
      type="button"
      onClick={() => setPlay(true)}
      aria-label={title ? `${title} — oynat` : "Oynat"}
      className={cn("group relative block aspect-video w-full overflow-hidden bg-forest-900", className)}
    >
      <img
        src={src}
        onError={() => setSrc(`https://i.ytimg.com/vi/${id}/hqdefault.jpg`)}
        alt=""
        loading="lazy"
        className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.03]"
      />
      <span className="absolute inset-0 bg-forest-900/15 transition group-hover:bg-forest-900/5" />
      <span className="absolute left-1/2 top-1/2 grid size-16 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-white/92 text-forest-700 shadow-lg transition group-hover:scale-105">
        <Play className="size-7 translate-x-0.5 fill-current" strokeWidth={1} />
      </span>
    </button>
  );
}
