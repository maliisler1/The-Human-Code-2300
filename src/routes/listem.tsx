import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { AppShell } from "@/components/AppShell";
import { SeriesGrid } from "@/components/SeriesGrid";
import { seriesListQuery } from "@/lib/catalog";
import { useT } from "@/lib/i18n";
import { useMyList } from "@/lib/mylist";
import { s } from "@/lib/phrases";

export const Route = createFileRoute("/listem")({
  head: () => ({ meta: [{ title: "Listem · AI Multiverse Cinema" }] }),
  component: MyList,
});

function MyList() {
  useT();
  const all = useQuery(seriesListQuery).data ?? [];
  const { list } = useMyList();
  const mine = list.map((slug) => all.find((x) => x.slug === slug)).filter((x) => !!x);
  return (
    <AppShell>
      <h1 className="px-4 pt-5 text-2xl text-epic-soft">{s("Listem", "My list")}</h1>
      {mine.length > 0 ? (
        <SeriesGrid series={mine} />
      ) : (
        <p className="px-4 pt-4 text-sm text-muted-foreground">{s("Henüz dizi eklemedin. Bir dizinin sayfasında “Listeme ekle”ye dokun.", "Nothing here yet. Tap “Add to my list” on a series page.")}</p>
      )}
    </AppShell>
  );
}
