import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { AppShell } from "@/components/AppShell";
import { SeriesGrid } from "@/components/SeriesGrid";
import { SOLO_SLUG } from "@/lib/data";
import { seriesListQuery } from "@/lib/catalog";
import { useSeriesLists } from "@/lib/series-lists";
import { GENRES } from "@/lib/genres";
import { useT } from "@/lib/i18n";
import { useMyList } from "@/lib/mylist";
import { s } from "@/lib/phrases";

export const Route = createFileRoute("/senin-icin")({
  head: () => ({ meta: [{ title: "Senin İçin · AI Multiverse Cinema" }] }),
  component: ForYou,
});

function ForYou() {
  useT();
  useSeriesLists();
  const all = useQuery(seriesListQuery).data ?? [];
  const { list } = useMyList();
  // Listedeki dizilerle aynı türde olanlar öne gelir; liste boşsa en yeniler.
  const liked = GENRES.filter((g) => list.some((slug) => (g.slugs as readonly string[]).includes(slug)));
  const score = (slug: string) => liked.filter((g) => (g.slugs as readonly string[]).includes(slug)).length;
  const picks = all
    .filter((x) => x.status === "published" && x.slug !== SOLO_SLUG && !list.includes(x.slug))
    .sort((a, b) => score(b.slug) - score(a.slug) || b.sort - a.sort);
  return (
    <AppShell>
      <h1 className="px-4 pt-5 text-2xl text-epic-soft">{s("Senin İçin", "For you")}</h1>
      <SeriesGrid series={picks} />
    </AppShell>
  );
}
