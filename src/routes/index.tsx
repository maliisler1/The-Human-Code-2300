import { seriesNames } from "@/lib/names";
import type { SubTrack } from "@/lib/characters";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery, useSuspenseQuery } from "@tanstack/react-query";
import { Sparkles, Orbit, Play, Film, CalendarDays } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { AutoStrip } from "@/components/AutoStrip";
import { Bi } from "@/components/Bi";
import { SeriesGrid } from "@/components/SeriesGrid";
import { SeriesPreview } from "@/components/SeriesPreview";
import { PosterMarks } from "@/components/PosterMarks";
import { episodeListQuery, episodeTitle, seriesListQuery, seriesTextOf, type SeriesRow } from "@/lib/catalog";
import { useCharacters, useNextMonth, useSpotlight, type UpcomingCharacter } from "@/lib/characters";
import { FeaturedCharacters } from "@/components/FeaturedCharacters";
import { FEATURED_SLUG, SOLO_SLUG } from "@/lib/data";
import { BUNDLED_POSTERS } from "@/lib/posters";
import { useT } from "@/lib/i18n";
import { useSeriesLists } from "@/lib/series-lists";
import { GENRES, NEW_DRAMA_SLUGS, CINEMA_SLUGS, mixRows } from "@/lib/genres";
import { SERIES_TRAILERS, UPCOMING, trailerUrl } from "@/lib/trailers";
import { TrailerModal } from "@/components/TrailerModal";
import { useState, type ReactNode } from "react";
import { toast } from "sonner";
import { loc, s } from "@/lib/phrases";

/**
 * Tek dizi modunun dizisi. Bölümleri ve afişi uygulamayla birlikte geldiği için
 * veritabanında kaydı olması yeterlidir; taslak olsa da ana ekranı o alır.
 */
export function pickSolo(all: SeriesRow[]): SeriesRow | undefined {
  return all.find((s) => s.slug === SOLO_SLUG);
}

/** Ana dizi: önce tek dizi, sonra sabit slug, yoksa ilk yayımlanmış dizi, yoksa listedeki ilk dizi. */
export function pickFeatured(all: SeriesRow[]): SeriesRow | undefined {
  return pickSolo(all) ?? all.find((s) => s.slug === FEATURED_SLUG) ?? all.find((s) => s.status === "published") ?? all[0];
}

/** Ana dizi dışında yalnızca yayımlanmış diziler gösterilir; yeni dizi yayımlanınca kendiliğinden belirir. */
export function otherPublished(all: SeriesRow[], featured: SeriesRow | undefined): SeriesRow[] {
  return all.filter((s) => s.id !== featured?.id && s.status === "published");
}

export const Route = createFileRoute("/")({
  loader: async ({ context }) => {
    const all = await context.queryClient.ensureQueryData(seriesListQuery);
    const f = pickFeatured(all);
    if (f) await context.queryClient.ensureQueryData(episodeListQuery(f.id, f.slug));
    return null;
  },
  head: () => ({
    meta: [
      { title: "AI Multiverse Cinema" },
      { name: "description", content: "AI Multiverse Cinema: The Human Code: 2300 ve diğer yapay zekâ dizilerinin tüm bölümlerini izle." },
      { property: "og:title", content: "AI Multiverse Cinema" },
      { property: "og:description", content: "İnsanlığın kurtuluşu DNA'nda yazılı." },
      { property: "og:type", content: "video.tv_show" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});


function monthName(d: Date, lang: string) {
  try {
    return d.toLocaleDateString(lang, { month: "long", year: "numeric" });
  } catch {
    return d.toISOString().slice(0, 7);
  }
}

function Index() {
  const { data: all } = useSuspenseQuery(seriesListQuery);
  useSeriesLists();
  const { t, lang } = useT();
  const featured = pickFeatured(all);
  const { soon: SOON_CHARACTERS } = useCharacters();
  const navigate = useNavigate();
  const [peek, setPeek] = useState<SeriesRow | null>(null);
  const [play, setPlay] = useState<{ src: string; title: string; poster?: string | undefined; subsKey?: string | undefined; subs?: SubTrack | undefined; vertical?: boolean; next?: (() => void) | undefined } | null>(null);
  const eps = useQuery({ ...episodeListQuery(featured?.id ?? "", featured?.slug ?? ""), enabled: !!featured }).data ?? [];
  const epCount = eps.length;
  if (!featured) return <AppShell><p className="px-5 pt-10 text-sm text-muted-foreground">{t("loading")}</p></AppShell>;
  const solo = featured.slug === SOLO_SLUG;
  const tr = lang === "tr";
  const nextMonthAll = useNextMonth();
  // Devam edenler: bölümü yayında olan diziler. Bunlar "Vizyona girecekler"den düşer.
  const going = solo ? all.filter((x) => x.status === "published" && x.slug !== SOLO_SLUG) : [];
  const nextMonth = solo ? nextMonthAll.filter((u) => !going.some((g) => g.slug === u.key)) : [];
  // Devam edenler: en yeni dizi (en yüksek sıra) en başta. Şeritte en çok 20 dizi durur.
  const SERIT_SINIRI = 20;
  const goingSorted = [...going].sort((x, y) => y.sort - x.sort);
  const older = goingSorted.filter((g) => !NEW_DRAMA_SLUGS.includes(g.slug));
  const goingNewestFirst = older.slice(0, SERIT_SINIRI);
  const offline = () => toast.info(s("Video şu an yüklenemedi. İnternet bağlantını kontrol edip tekrar dene.", "The video could not be loaded. Check your connection and try again."));
  // Oyun kartları "Büyümeyen Çocuklar" sekmesinde görünür.
  const games = (<>
      {/* Elira: ana ekranda büyük oyun kartı, doğrudan oyunu açar. */}
      <Link to="/oyun" hash="elira" className="relative mx-3 mt-4 block h-52 overflow-hidden rounded-3xl border border-gold/60 shadow-neon">
        <img src="/oyunlar/elira/cover.webp" alt="" className="absolute inset-0 h-full w-full object-cover" />
        <span className="absolute inset-0 bg-gradient-to-t from-black/95 via-black/40 to-transparent" />
        <span className="absolute left-3 top-3 rounded-full bg-gold px-2.5 py-0.5 text-[11px] font-bold uppercase text-black">{s("Yeni oyun", "New game")}</span>
        <span className="absolute inset-x-4 bottom-3 flex items-end justify-between gap-3">
          <span>
            <span className="block font-display text-3xl font-bold tracking-[0.2em] text-gold">ELIRA</span>
            <span className="block text-sm font-bold text-white">{s("60 saniyede sırrı bulabilir misin?", "Can you find the secret in 60 seconds?")}</span>
          </span>
          <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-gold text-black"><Play className="h-6 w-6 fill-black" /></span>
        </span>
      </Link>
      {/* Oyunlar: kayan vitrinin hemen altında. */}
      <Link to="/oyun" className="mx-3 mt-2 flex items-center justify-between rounded-3xl border border-gold/40 bg-gradient-to-r from-primary/25 via-card to-gold/20 p-4">
        <span>
          <span className="block text-xs font-semibold uppercase tracking-wide text-gold">{s("Oyunlar", "Games")}</span>
          <span className="text-lg font-extrabold">✨ Dream Wing · Echo Loop · Dream Catcher</span>
          <span className="block text-xs text-muted-foreground">{s("Rüya Arşivi oyunları ve daha fazlası.", "Dream Archive games and more.")}</span>
        </span>
        <span className="grid h-12 w-12 place-items-center rounded-full bg-neon text-primary-foreground shadow-neon"><Play className="h-6 w-6" /></span>
      </Link>
  </>);
  // Şeritteki tek kart: İngilizce ad üstte, Türkçesi altta.
  const stripCard = (g: SeriesRow, width: string) => {
    const nm = nextMonthAll.find((u) => u.key === g.slug);
    return (
      <button key={g.slug} onClick={() => setPeek(g)} className={`relative flex shrink-0 snap-start flex-col text-center transition-transform active:scale-105 ${width}`}>
        <span className="relative block"><img src={BUNDLED_POSTERS[g.slug] ?? trailerUrl(`${g.slug}_poster.jpg`)} alt="" loading="lazy" className="aspect-[2/3] w-full rounded-xl border border-gold/50 shadow-neon bg-gradient-to-br from-primary/30 via-card to-accent/20 object-cover" /><PosterMarks slug={g.slug} compact /></span>
        <p className="mt-1 line-clamp-2 text-center text-[10px] leading-tight text-epic-soft">{seriesNames(g.slug, nm?.titleEn ?? g.title).en}</p>
        <p className="mt-0.5 line-clamp-2 text-center font-display text-[9px] font-bold leading-tight text-gold">{seriesNames(g.slug, g.title).tr}</p>
      </button>
    );
  };
  // Büyümeyen Çocuklar sekmesinin en üstündeki kayan şerit.
  const ongoing = (title: string) => older.length > 0 && (
        <section id="yeni" className="mt-1 scroll-mt-4 px-4">
          <h2 className="text-xl text-epic-soft">{title}</h2>
          <AutoStrip className="mt-2 gap-1.5 pb-1">
            {goingNewestFirst.map((g) => stripCard(g, "w-[calc((100%-18px)/4)]"))}
          </AutoStrip>
        </section>
  );
  // Sinema Dizileri: gerçek film görünümlü diziler, en yenisi başta.
  const cinema = goingSorted.filter((g) => CINEMA_SLUGS.includes(g.slug));
  const cinemaTitle = s("Sinema Dizileri", "Cinema Series");
  const cinemaNote = <p className="text-xs text-muted-foreground">{s("Film tadında, duygu dolu diziler.", "Heartfelt series that feel like films.")}</p>;
  const grownUps = (<>
    <section className="mt-1 px-4">
      <h2 className="text-xl text-epic-soft">{cinemaTitle}</h2>
      {cinemaNote}
    </section>
    {cinema.length > 0 && <SeriesGrid series={cinema} cols={2} />}
  </>);
  // Kategoriler: en yeni dizi her zaman başta.
  const inCategory = (key: string) => {
    if (key === "new") return goingSorted.slice(0, 12);
    const slugs: readonly string[] = GENRES.find((g) => g.key === key)?.slugs ?? [];
    return goingSorted.filter((g) => slugs.includes(g.slug));
  };
  const row = (key: string, title: string, list: SeriesRow[], go: (tab: string) => void) => {
    if (list.length === 0) return null;
    const cards = list.slice(0, SERIT_SINIRI).map((g) => stripCard(g, "w-[29%]"));
    return (
      <section key={key} className="mt-5 px-4">
        <div className="flex items-end justify-between gap-2">
          <h2 className="text-lg text-epic-soft">{title}</h2>
          <button onClick={() => go(key)} className="shrink-0 py-1 text-xs font-bold text-gold">{s("Tümü", "See all")} ›</button>
        </div>
        {key === "new"
          ? <AutoStrip className="mt-2 gap-2 pb-1">{cards}</AutoStrip>
          : <div className="mt-2 flex snap-x gap-2 overflow-x-auto pb-1">{cards}</div>}
      </section>
    );
  };
  const titles: Record<string, string> = { new: s("Yeni", "New"), fantasy: s("Fantastik", "Fantasy"), drama: s("Drama", "Drama"), comedy: s("Komedi", "Comedy"), scifi: s("Bilim Kurgu", "Sci-Fi") };
  // Ana sayfada alt alta aynı afişler dizilmesin: her sıra farklı dizilerle başlar, sıralama her gün değişir.
  const mixed = mixRows(cinema, [
    ...Object.keys(titles).map((key) => ({ key, list: inCategory(key) })),
    { key: "kids", list: older.filter((g) => !CINEMA_SLUGS.includes(g.slug)) },
  ], Math.floor(Date.now() / 86_400_000));
  const browse = (tab: string, go: (tab: string) => void, minis?: ReactNode) => {
    if (tab === "adults") return grownUps;
    if (tab === "popular")
      return (<>
        {/* Kapak: tek dizi değil, birçok diziden oluşan resim. */}
        <button onClick={() => go("new")} className="relative mx-3 mt-1 block aspect-[20/11] w-[calc(100%-24px)] overflow-hidden rounded-3xl border border-gold/50 shadow-neon">
          <img src="/kapak/anasayfa.webp" alt="" className="absolute inset-0 h-full w-full object-cover" />
          <span className="absolute inset-0 bg-gradient-to-t from-black/95 via-black/30 to-transparent" />
          <span className="absolute inset-x-3 bottom-2.5 block text-center">
            <span className="block text-balance text-[21px] leading-tight text-epic">{s("Başka Bir Dünyaya Adım At", "Step Into Another World")}</span>
            <span className="mt-0.5 block text-xs font-bold text-white/90">{s("Film gibi kısa diziler", "Cinematic short series")}</span>
          </span>
        </button>
        {cinema.length > 0 && (
          <section className="mt-5 px-4">
            <div className="flex items-end justify-between gap-2">
              <h2 className="text-xl text-epic-soft">{cinemaTitle}</h2>
              <button onClick={() => go("adults")} className="shrink-0 py-1 text-xs font-bold text-gold">{s("Tümü", "See all")} ›</button>
            </div>
            {cinemaNote}
            <AutoStrip className="mt-2 gap-2 pb-1">{cinema.map((g) => stripCard(g, "w-[31%]"))}</AutoStrip>
          </section>
        )}
        {Object.keys(titles).map((key) => row(key, titles[key]!, mixed[key] ?? [], go))}
        {row("kids", s("Büyümeyen Çocuklar", "Kids at Heart"), mixed["kids"] ?? [], go)}
        {minis}
        <button onClick={() => go("kids")} className="mx-auto mt-5 block rounded-full bg-gold px-6 py-2 text-sm font-extrabold text-black">
          {s("Tüm diziler ve oyunlar", "All series & games")}
        </button>
      </>);
    const list = inCategory(tab);
    return (<>
      <section className="mt-1 px-4">
        <h2 className="text-xl text-epic-soft">{titles[tab]}</h2>
        {list.length === 0 && <p className="py-8 text-center text-sm text-muted-foreground">{s("Yeni diziler yolda.", "New series are on the way.")}</p>}
      </section>
      {list.length > 0 && <SeriesGrid series={list} />}
    </>);
  };
  const openCharacter = (ch: UpcomingCharacter) => (ch.video ? setPlay({ src: ch.video, title: ch.name, poster: ch.poster, vertical: true }) : offline());
  const earlyAccess = (ch: UpcomingCharacter) =>
    toast.info(s("{name} yakında geliyor. Erken izleme açıldığında burada görünecek.", "{name} is coming soon. Early access will appear here when it opens.", { name: ch.name }));
  const others = otherPublished(all, featured);
  const tx = seriesTextOf(featured, lang);
  const poster = BUNDLED_POSTERS[featured.slug];
  const trailer = SERIES_TRAILERS[featured.slug];
  // Videosu depoda duran dizilerde vitrinde 1. bölüm döner.
  const heroVideo = trailer?.video || eps.find((e) => e.n === 1)?.video_url || "";
  const ft = trailer ? { ...trailer, video: heroVideo } : undefined;
  const openUpcoming = (u: (typeof UPCOMING)[number]) => {
    const name = lang === "tr" ? u.title : u.titleEn;
    if (u.video) setPlay({ src: trailerUrl(u.video), title: name, poster: u.poster && trailerUrl(u.poster), subsKey: u.key });
    else toast.info(t("trailer_soon"));
  };

  return (
    <AppShell>
      {!solo && (<>
      {/* 1) Yayındaki dizi: büyük vitrin; bölümler dizi sayfasında */}
      <section className="relative -mt-2 h-[44vh] min-h-[300px] w-full overflow-hidden">
        {ft?.video ? (
          <video src={ft.video} poster={poster ?? ft.poster} autoPlay muted loop playsInline className="absolute inset-0 h-full w-full object-cover" />
        ) : poster ? (
          <img src={poster} alt="" className="absolute inset-0 h-full w-full object-cover" />
        ) : (
          <div className="absolute inset-0 bg-gradient-to-br from-primary/30 via-card to-accent/20" />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-background via-background/40 to-black/30" />
        <div className="absolute inset-x-0 bottom-0 px-5 pb-6">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-red-600/90 px-2.5 py-1 text-[10px] font-bold uppercase tracking-widest text-white">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-white" /> {t("now_streaming")}
          </span>
          <h1 className="mt-3 font-display text-3xl font-bold leading-none text-[#FFF4D6] [text-shadow:0_2px_12px_#000]">{featured.title}</h1>
          {tx.tagline && <p className="mt-2 line-clamp-2 text-sm text-foreground/85">{tx.tagline}</p>}
          {epCount > 0 && <p className="mt-1 text-xs text-muted-foreground">{t("episodes_count", { n: epCount })}</p>}
          <div className="mt-4 flex gap-3">
            <Link to="/dizi/$slug" params={{ slug: featured.slug }} className="flex flex-1 items-center justify-center gap-2 rounded-full bg-gold px-5 py-3 text-sm font-bold text-black">
              <Play className="h-4 w-4 fill-black" /> {t("see_episodes")}
            </Link>
            {ft?.video && (
              <button onClick={() => setPlay({ src: ft.video, title: featured.title, poster: ft.poster })} className="flex items-center justify-center gap-2 rounded-full border border-gold/60 px-5 py-3 text-sm font-bold text-gold">
                <Film className="h-4 w-4" /> {t("play_trailer")}
              </button>
            )}
          </div>
        </div>
      </section>

      </>)}

      {/* Tek dizi modu: ana dizinin bölümleri yan yana, altında yakında gelecek karakterlerin fragmanları. */}
      {solo && (<div>
      <FeaturedCharacters
        tr={tr}
        onPlay={setPlay}
        browse={browse}
        beforeHero={ongoing(s("Devam Eden Diziler", "Ongoing Series"))}
        afterHero={<>
      {/* Yeni gelenler: en yeni dört dizi büyük afişle. */}
      {older.length > 0 && (
        <section className="mt-4">
          <h2 className="px-4 text-xl text-epic-soft"><Bi en="New Arrivals" tr="Yeni Gelenler" /></h2>
          <SeriesGrid series={older.slice(0, 4)} cols={2} badge={s("Yeni", "New")} />
        </section>
      )}
      {/* Sizin için seçtiklerimiz: bütün diziler kare kare, yan yana ve alt alta. */}
      {older.length > 0 && (
        <section className="mt-4">
          <h2 className="px-4 text-xl text-epic-soft"><Bi en="Picked for You" tr="Sizin için seçtiklerimiz" /></h2>
          <SeriesGrid series={older} />
        </section>
      )}
      {games}
      {/* Diziler: yetişkin dizileri çocuk animasyonlarından ayrı, en üstte durur. */}
      {nextMonth.length > 0 && (
        <div className="mx-3 mt-5 rounded-3xl border border-gold/30 bg-gradient-to-b from-primary/15 via-card/40 to-transparent pb-3">
          <p className="px-4 pt-4 text-[11px] font-bold uppercase tracking-[0.2em] text-gold/80">{s("Diziler", "Series")}</p>
      {/* Vizyona girecekler: depodaki "nextMonth" listesindeki diziler yalnızca fragmanlarıyla durur. */}
      {nextMonth.length > 0 && (
        <section className="mt-3 px-4">
          <h2 className="font-display text-lg font-bold text-gold"><Bi en="Coming to Screens" tr="Vizyona girecekler" /></h2>
          <p className="mt-0.5 text-xs text-muted-foreground">{s("Yeni diziler yolda. Fragmanlarını izle.", "New series are on the way. Watch the trailers.")}</p>
          <div className="mt-3 flex gap-3 overflow-x-auto pb-2">
            {nextMonth.map((u) => (
              <button
                key={u.key}
                onClick={() => setPlay({ src: trailerUrl(`${u.key}_720.mp4`), title: loc({ tr: u.title, en: u.titleEn, loc: u.loc }), poster: trailerUrl(`${u.key}_poster.jpg`), subsKey: u.key })}
                className="relative w-28 shrink-0 text-start"
              >
                <img src={trailerUrl(`${u.key}_poster.jpg`)} alt="" loading="lazy" className="aspect-[2/3] w-full rounded-2xl bg-gradient-to-br from-primary/30 via-card to-accent/20 object-cover" />
                <span className="absolute left-1.5 top-1.5 rounded-full bg-black/70 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider text-gold">{s("Vizyona girecek", "Coming soon")}</span>
                <p className="mt-2 line-clamp-2 text-xs font-semibold">{loc({ tr: u.title, en: u.titleEn, loc: u.loc })}</p>
                <p className="text-[10px] text-muted-foreground">{s("Fragmanı izle", "Watch trailer")}</p>
              </button>
            ))}
          </div>
        </section>
      )}
        </div>
      )}
      {(going.length > 0 || nextMonth.length > 0) && (
        <div className="mt-7 px-4">
          <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-gold/80">{s("Büyümeyen çocuklar", "Kids at heart")}</p>
          <p className="mt-0.5 text-xs text-muted-foreground">{s("Her yaşa uygun animasyonlar.", "Animations for every age.")}</p>
        </div>
      )}
      {eps.length > 0 && (
        <section className="mt-5">
          <h2 className="flex items-center gap-2 px-4 font-display text-lg font-bold text-gold">
            {featured.title}
          </h2>
          <div className="mt-3 flex snap-x gap-2 overflow-x-auto px-4 pb-2">
            {eps.map((e) => (
              <Link key={e.id} to="/izle/$slug/$n" params={{ slug: featured.slug, n: String(e.n) }} className="relative aspect-[9/16] w-24 shrink-0 snap-start overflow-hidden rounded-xl border border-primary/30 bg-card">
                {poster && <img src={poster} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover" />}
                <span className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/10 to-black/40" />
                <span className="absolute left-2 top-1.5 font-display text-2xl font-bold text-[#FFF4D6] [text-shadow:0_2px_8px_#000]">{e.n}</span>
                <span className="absolute inset-0 m-auto grid h-8 w-8 place-items-center rounded-full bg-black/50 ring-2 ring-gold/70">
                  <Play className="ml-0.5 h-3.5 w-3.5 fill-gold text-gold" />
                </span>
                <span className="absolute inset-x-1.5 bottom-1.5 line-clamp-2 text-[10px] font-bold leading-tight text-[#FFF4D6]">
                  {episodeTitle(e, lang) ?? `${t("episode")} ${e.n}`}
                </span>
              </Link>
            ))}
          </div>
        </section>
      )}
        </>}
      />
      </div>)}

      {/* Tek dizi modunda eski fragmanlar, takvim ve kapsül ana ekranda gizlenir; kodları arşivde kalır. */}
      {!solo && (<>
      {/* 2) Gelecek diziler: büyük fragman kartları */}
      <section className="mt-6 px-5">
        <h2 className="flex items-center gap-2 font-display text-xl font-bold text-gold">
          <Sparkles className="h-5 w-5" /> {t("upcoming_title")}
        </h2>
        <p className="mt-1 text-xs text-muted-foreground">{t("upcoming_sub")}</p>
      </section>
      <div className="mt-3 flex snap-x snap-mandatory gap-3 overflow-x-auto px-5 pb-2">
        {UPCOMING.map((u) => {
          const name = lang === "tr" ? u.title : u.titleEn;
          return (
            <button key={u.key} onClick={() => openUpcoming(u)} className={`relative aspect-video w-[82vw] max-w-md shrink-0 snap-center overflow-hidden rounded-2xl border border-primary/30 bg-gradient-to-br text-start ${u.bg}`}>
              {u.poster && <img src={trailerUrl(u.poster)} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover" />}
              <span className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/20 to-transparent" />
              <span className="absolute left-3 top-3 rounded-full bg-black/60 px-2.5 py-1 text-[10px] font-bold uppercase tracking-widest text-gold">{monthName(u.month, lang)}</span>
              <span className="absolute inset-0 m-auto grid h-14 w-14 place-items-center rounded-full bg-black/50 ring-2 ring-gold/70">
                <Play className="ml-1 h-6 w-6 fill-gold text-gold" />
              </span>
              <span className="absolute inset-x-3 bottom-3">
                <span className="block font-display text-xl font-bold leading-tight text-[#FFF4D6] [text-shadow:0_2px_8px_#000]">{name}</span>
                <span className="mt-1 line-clamp-2 block text-[12px] leading-snug text-foreground/85">{lang === "tr" ? u.hook.tr : u.hook.en}</span>
              </span>
            </button>
          );
        })}
      </div>

      {/* 3) Yayın takvimi: her ay bir dizi */}
      <section className="mt-8 px-5">
        <h2 className="flex items-center gap-2 text-sm font-bold">
          <CalendarDays className="h-4 w-4 text-gold" /> {t("calendar")}
        </h2>
        <div className="mt-3 grid grid-cols-3 gap-2">
          {UPCOMING.map((u) => {
            const name = lang === "tr" ? u.title : u.titleEn;
            return (
              <button key={u.key} onClick={() => openUpcoming(u)} className="relative aspect-[3/4] overflow-hidden rounded-xl border border-primary/20 text-start">
                {u.poster && <img src={trailerUrl(u.poster)} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover" />}
                <span className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/30 to-black/10" />
                <span className="absolute left-1.5 top-1.5 rounded bg-black/60 px-1.5 py-0.5 text-[9px] font-bold uppercase text-gold">{monthName(u.month, lang)}</span>
                <span className="absolute inset-x-1.5 bottom-1.5 line-clamp-2 text-[11px] font-bold leading-tight text-[#FFF4D6]">{name}</span>
              </button>
            );
          })}
        </div>
      </section>
      </>)}

      <div className="px-5">
        {!solo && (<Link to="/kapsul" className="mt-8 flex items-center gap-4 rounded-2xl border border-primary/40 bg-card/80 p-4 shadow-neon">
          <Orbit className="h-9 w-9 shrink-0 text-primary" />
          <div>
            <p className="text-sm font-bold">{t("capsule_cta")}</p>
            <p className="mt-0.5 text-xs text-muted-foreground">{t("capsule_cta_sub")}</p>
          </div>
        </Link>)}

        {!solo && others.length > 0 && (
          <section className="mt-8">
            <h2 className="text-sm font-bold">{t("more_series")}</h2>
            <div className="mt-3 flex gap-3 overflow-x-auto pb-2">
              {others.map((s) => {
                const src = BUNDLED_POSTERS[s.slug];
                return (
                  <Link key={s.id} to="/dizi/$slug" params={{ slug: s.slug }} className="w-32 shrink-0">
                    {src ? (
                      <img src={src} alt={s.title} width={768} height={1152} loading="lazy" className="aspect-[2/3] w-full rounded-2xl object-cover" />
                    ) : (
                      <div className="grid aspect-[2/3] w-full place-items-center rounded-2xl bg-gradient-to-br from-primary/30 via-card to-accent/20">
                        <span className="px-3 text-center text-xs font-bold uppercase tracking-widest text-muted-foreground">{s.title}</span>
                      </div>
                    )}
                    <p className="mt-2 line-clamp-2 text-xs font-semibold">{seriesNames(s.slug, s.title).en}</p>
                    <p className="text-[10px] text-gold/80">{seriesNames(s.slug, s.title).tr}</p>
                  </Link>
                );
              })}
            </div>
          </section>
        )}
        <div className="h-8" />
      </div>
      {peek && <SeriesPreview series={peek} onClose={() => setPeek(null)} />}
      {play && <TrailerModal src={play.src} poster={play.poster} title={play.title} subsKey={play.subsKey} subs={play.subs} defaultLang={lang} vertical={play.vertical} onEnded={play.next} onClose={() => setPlay(null)} />}
    </AppShell>
  );
}
