import { FREE_EPISODES } from "@/lib/data";
import { useProgress } from "@/lib/progress";

/** Afiş üstü işaretler: "ücretsiz bölüm" etiketi ya da kaldığın yerin ilerleme çizgisi. */
export function PosterMarks({ slug, compact = false }: { slug: string; compact?: boolean }) {
  const at = useProgress()[slug];
  if (at?.of) {
    return (
      <>
        <span lang="en" className="absolute right-1.5 top-1.5 rounded-full bg-black/75 px-2 py-0.5 text-[9px] font-bold text-gold">Episode {at.n}</span>
        <span className="absolute inset-x-2 bottom-0.5 block h-[3px] overflow-hidden rounded-full bg-white/30">
          <span className="block h-full bg-gold" style={{ width: `${Math.min(100, (at.n / at.of) * 100)}%` }} />
        </span>
      </>
    );
  }
  return (
    <span lang="en" className="absolute right-1.5 top-1.5 rounded-full bg-gold px-2 py-0.5 text-[9px] font-extrabold uppercase text-black">{compact ? `${FREE_EPISODES} free` : `${FREE_EPISODES} episodes free`}</span>
  );
}
