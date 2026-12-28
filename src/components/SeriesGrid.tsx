import { useState } from "react";
import { PosterMarks } from "@/components/PosterMarks";
import { SeriesPreview, posterOf } from "@/components/SeriesPreview";
import type { SeriesRow } from "@/lib/catalog";
import { seriesNames } from "@/lib/names";

export function SeriesGrid({ series, cols = 3, badge }: { series: SeriesRow[]; cols?: 2 | 3; badge?: string | undefined }) {
  const [peek, setPeek] = useState<SeriesRow | null>(null);
  return (
    <div className={`mt-3 grid gap-x-2.5 gap-y-4 px-4 ${cols === 2 ? "grid-cols-2" : "grid-cols-3"}`}>
      {series.map((g) => (
        <button key={g.slug} onClick={() => setPeek(g)} className="flex min-w-0 flex-col text-center transition-transform active:scale-105">
          <span className="relative block">
            <img src={posterOf(g.slug)} alt="" loading="lazy" className="aspect-[2/3] w-full rounded-xl border border-gold/50 object-cover" />
            <PosterMarks slug={g.slug} />
            {badge && <span className="absolute left-2 top-2 rounded-full bg-[#d85fc0] px-2 py-0.5 text-[10px] font-extrabold uppercase text-black">{badge}</span>}
          </span>
          <span className="mt-1.5 line-clamp-2 block text-xs leading-tight text-epic-soft">{seriesNames(g.slug, g.title).en}</span>
          <span className="mt-0.5 line-clamp-2 block font-display text-[11px] font-bold text-gold">{seriesNames(g.slug, g.title).tr}</span>
        </button>
      ))}
      {peek && <SeriesPreview series={peek} onClose={() => setPeek(null)} />}
    </div>
  );
}
