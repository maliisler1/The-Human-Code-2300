import { Link } from "@tanstack/react-router";
import { Heart, Play, X } from "lucide-react";
import { seriesTextOf, type SeriesRow } from "@/lib/catalog";
import { useT } from "@/lib/i18n";
import { useMyList } from "@/lib/mylist";
import { seriesNames } from "@/lib/names";
import { useProgress } from "@/lib/progress";
import { s } from "@/lib/phrases";
import { BUNDLED_POSTERS } from "@/lib/posters";
import { trailerUrl } from "@/lib/trailers";

export const posterOf = (slug: string) => BUNDLED_POSTERS[slug] ?? trailerUrl(`${slug}_poster.jpg`);

/** Afişe dokununca öne çıkan büyük kart: İzle ve Listeme ekle. */
export function SeriesPreview({ series, onClose }: { series: SeriesRow; onClose: () => void }) {
  const { lang } = useT();
  const { list, toggle } = useMyList();
  const on = list.includes(series.slug);
  const at = useProgress()[series.slug];
  const name = seriesNames(series.slug, series.title);
  const tagline = seriesTextOf(series, lang).tagline;
  return (
    <div className="fixed inset-0 z-[55] flex items-center justify-center bg-black/80 p-6 backdrop-blur-sm" onClick={onClose}>
      <div role="dialog" aria-label={name.en} onClick={(ev) => ev.stopPropagation()} className="preview-pop relative w-full max-w-[300px] rounded-3xl border border-gold/60 bg-card p-3 text-center shadow-neon">
        <button onClick={onClose} aria-label={s("Kapat", "Close")} className="absolute -right-3 -top-3 grid h-9 w-9 place-items-center rounded-full bg-gold text-black">
          <X className="h-5 w-5" />
        </button>
        <img src={posterOf(series.slug)} alt="" className="mx-auto aspect-[2/3] max-h-[52vh] w-full rounded-2xl object-cover" />
        <p className="mt-3 text-xl leading-tight text-epic-soft">{name.en}</p>
        <p className="mt-0.5 font-display text-sm font-bold text-gold">{name.tr}</p>
        <Link to="/dizi/$slug" params={{ slug: series.slug }} className="mt-2 block text-xs font-bold text-gold underline">{s("Tüm bölümler", "All episodes")}</Link>
        {tagline && <p className="mt-2 line-clamp-2 text-xs text-foreground/85">{tagline}</p>}
        <div className="mt-3 flex gap-2">
          <Link to="/izle/$slug/$n" params={{ slug: series.slug, n: String(at?.n ?? 1) }} className="flex flex-1 items-center justify-center gap-2 rounded-full bg-gold py-2.5 text-sm font-bold text-black">
            <Play className="h-4 w-4 fill-black" /> {at ? s("{n}. bölümden devam et", "Continue episode {n}", { n: at.n }) : s("1. Bölümü İzle", "Watch episode 1")}
          </Link>
          <button onClick={() => toggle(series.slug)} aria-pressed={on} aria-label={on ? s("Listemde", "In my list") : s("Listeme ekle", "Add to my list")} className="grid w-11 place-items-center rounded-full border border-gold/60 text-gold">
            <Heart className={`h-5 w-5 ${on ? "fill-gold" : ""}`} />
          </button>
        </div>
      </div>
    </div>
  );
}
