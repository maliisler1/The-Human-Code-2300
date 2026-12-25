import { Lock, Play, Search, Star, Tv, X, Zap } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { toast } from "sonner";
import { AnimationSubscribeButton, useAnimationAccess, useSubscriptionOffer } from "@/components/AnimationSubscribe";
import { useRewards } from "@/components/DailyReward";
import { ads } from "@/lib/ads";
import { UNLOCK_COST, spendForUnlock, unlocksLeft } from "@/lib/rewards";
import { FREE_CHARACTER_EPISODES, characterEpisodeId, getAnimationAccess, hasCharacterAccess, setAnimationAccess, type AnimationAccess } from "@/lib/animations";
import { characterEpisode, useCharacters, useShelves, type UpcomingCharacter } from "@/lib/characters";
import { countWatch } from "@/lib/watchCount";
import type { SubTrack } from "@/lib/characters";
import { markWatched, recentKeys, useProgress } from "@/lib/progress";
import { useAppState } from "@/lib/store";
import { loc, s } from "@/lib/phrases";

type Playing = { src: string; title: string; poster?: string | undefined; subs?: SubTrack | undefined; vertical?: boolean; next?: (() => void) | undefined };

/**
 * Ana ekran: dönen vitrin, "kaldığın yerden devam et", temalı raflar ve bütün karakterlerin üçlü ızgarası.
 * Bölümleri yayında olan karta dokununca bölüm listesi açılır; yalnızca fragmanı olan kartta fragman oynar.
 * Bölüm bitince sıradaki bölüm otomatik açılır.
 * İlk 2 bölüm ücretsiz; sonrakiler reklam izleyerek ya da aylık abonelikle açılır.
 */
type Lead = { title: string; sub: string; poster: string; onOpen: () => void };

export function FeaturedCharacters({
  tr,
  onPlay,
  lead,
  spots,
  afterHero,
  middle,
}: {
  tr: boolean;
  onPlay: (p: Playing | null) => void;
  /** Vitrinin ilk karesi: ana dizi. */
  lead?: Lead | undefined;
  /** Vitrinin hemen altında gösterilecek bölüm (ana dizinin bölümleri). */
  /** Vitrinin en başına alınan diziler: en yeni dizi ilk karede, eskileri sırayla arkasında (kayarak diğer sıraya geçer). */
  spots?: { key: string; title: string; sub: string; poster: string; onOpen: () => void }[] | undefined;
  afterHero?: ReactNode;
  /** İlk temalı raftan sonra gösterilecek bölüm ("Önümüzdeki ay"). */
  middle?: ReactNode;
}) {
  const { state } = useAppState();
  const { featured: FEATURED_CHARACTERS, soon: SOON_CHARACTERS } = useCharacters();
  const access = useAnimationAccess();
  const offer = useSubscriptionOffer();
  const rewards = useRewards();
  const [locked, setLocked] = useState<{ ch: UpcomingCharacter; n: number } | null>(null);
  const [busy, setBusy] = useState(false);
  const [open, setOpen] = useState<UpcomingCharacter | null>(null);
  const [slideAt, setSlideAt] = useState(0);
  const [filter, setFilter] = useState("all");
  const [searching, setSearching] = useState(false);
  const [query, setQuery] = useState("");
  const shelves = useShelves();
  const progress = useProgress();

  // Vitrin 3 saniyede bir sıradaki diziye geçer; kullanıcı seçince sayaç baştan başlar, parmak üstündeyken durur.
  const [holding, setHolding] = useState(false);
  const touchX = useRef<number | null>(null);
  const swiped = useRef(false);
  useEffect(() => {
    if (holding) return;
    const id = setTimeout(() => setSlideAt((i) => i + 1), 3000);
    return () => clearTimeout(id);
  }, [slideAt, holding]);

  const allowed = (ch: UpcomingCharacter, n: number, a = access) => hasCharacterAccess(ch.key, n, a, state.seasonOwned);

  // Bölüm bitince sıradaki bölüm kendiliğinden başlar; kilitliyse kilit penceresi açılır.
  const play = (ch: UpcomingCharacter, n: number, a = access): void => {
    if (!allowed(ch, n, a)) {
      onPlay(null);
      setLocked({ ch, n });
      return;
    }
    const src = characterEpisode(ch, n);
    if (!src) {
      onPlay(null);
      toast.info(s("Video şu an yüklenemedi. İnternet bağlantını kontrol edip tekrar dene.", "The video could not be loaded. Check your connection and try again."));
      return;
    }
    markWatched(ch.key, n);
    countWatch(ch.key, n);
    onPlay({
      src,
      title: `${ch.name} · ${n}`,
      poster: ch.poster,
      subs: ch.subs?.[String(n)],
      vertical: true,
      next: n < (ch.episodes ?? 0) ? () => play(ch, n + 1, a) : undefined,
    });
  };

  const openAfter = (next: AnimationAccess) => {
    setAnimationAccess(next);
    if (!locked) return;
    const { ch, n } = locked;
    setLocked(null);
    play(ch, n, next);
  };

  const unlockWithAd = async () => {
    if (!locked || busy) return;
    setBusy(true);
    const result = await ads.showRewarded();
    setBusy(false);
    if (result === "dismissed") {
      toast.info(s("Bölümü açmak için reklamı sonuna kadar izlemelisin.", "Watch the ad to the end to unlock the episode."));
      return;
    }
    // Reklam bulunamadıysa kullanıcı takılmasın: bölüm bir kereliğine hediye.
    toast.success(
      result === "unavailable"
        ? s("Şu an reklam yok. {n}. bölüm sana hediye!", "No ad right now. Episode {n} is on us!", { n: locked.n })
        : s("{n}. bölüm açıldı!", "Episode {n} unlocked!", { n: locked.n }),
    );
    openAfter({ ...access, unlocked: [...access.unlocked, characterEpisodeId(locked.ch.key, locked.n)] });
  };

  // Günlük ödül yıldızlarıyla bölüm açma: haftada sınırlı sayıda.
  const unlockWithStars = () => {
    if (!locked || busy) return;
    const result = spendForUnlock();
    if (result === "limit") {
      toast.info(s("Bu haftaki yıldızla açma hakkın doldu. Pazartesi yenilenir.", "You used this week's star unlocks. They reset on Monday."));
      return;
    }
    if (result === "stars") {
      toast.info(s("Yeterli yıldızın yok. Her gün girerek yıldız kazan.", "Not enough stars yet. Come back daily to earn more."));
      return;
    }
    toast.success(s("{n}. bölüm açıldı!", "Episode {n} unlocked!", { n: locked.n }));
    openAfter({ ...access, unlocked: [...access.unlocked, characterEpisodeId(locked.ch.key, locked.n)] });
  };

  const all = [...FEATURED_CHARACTERS, ...SOON_CHARACTERS];
  const byKey = new Map(all.map((ch) => [ch.key, ch]));
  const trailer = (ch: UpcomingCharacter) => {
    if (!ch.video) {
      toast.info(s("Video şu an yüklenemedi. İnternet bağlantını kontrol edip tekrar dene.", "The video could not be loaded. Check your connection and try again."));
      return;
    }
    countWatch(ch.key, 0);
    onPlay({ src: ch.video, title: ch.name, poster: ch.poster, vertical: true });
  };
  const openCard = (ch: UpcomingCharacter) => (ch.episodes ? setOpen(ch) : trailer(ch));

  // Vitrin: önce listenin ilk dizisi (Abram, Kiri & Kori), sonra ana dizi (Tik), sonra sıradaki karakterler döner.
  const toSlide = (ch: UpcomingCharacter) => ({ key: ch.key, title: ch.name, sub: loc(ch.hook), poster: ch.poster, go: () => play(ch, 1) });
  // Her yeni olan başta: katalogdaki "yeni" rafında duran karakterler vitrinin ilk karesidir.
  const freshKeys = new Set(shelves.find((sh) => sh.key === "yeni")?.members ?? []);
  const freshSlides = FEATURED_CHARACTERS.filter((ch) => freshKeys.has(ch.key)).map(toSlide);
  const charSlides = FEATURED_CHARACTERS.slice(0, 4).filter((ch) => !freshKeys.has(ch.key)).map(toSlide);
  // En yeni dizi her zaman ilk karede; ardından yeni karakterler ve diğer diziler. Vitrinde en çok 20 kare durur.
  const spotSlides = (spots ?? []).map((sp) => ({ key: `spot-${sp.key}`, title: sp.title, sub: sp.sub, poster: sp.poster, go: sp.onOpen }));
  const slides = [
    ...spotSlides.slice(0, 1),
    ...freshSlides,
    ...spotSlides.slice(1),
    ...charSlides.slice(0, 1),
    ...(lead ? [{ key: "lead", title: lead.title, sub: lead.sub, poster: lead.poster, go: lead.onOpen }] : []),
    ...charSlides.slice(1),
  ].slice(0, 20);
  const slide = slides.length ? slides[slideAt % slides.length]! : null;
  const swipeEnd = (x: number) => {
    const from = touchX.current;
    touchX.current = null;
    setHolding(false);
    if (from === null || Math.abs(x - from) < 40) return;
    swiped.current = true;
    const step = x < from ? 1 : -1;
    setSlideAt((i) => ((i % slides.length) + step + slides.length) % slides.length);
  };

  const recent = recentKeys(progress)
    .map((k) => byKey.get(k))
    .filter((ch): ch is UpcomingCharacter => !!ch?.episodes)
    .slice(0, 8);
  const shelfRows = shelves
    .map((sh) => ({ ...sh, items: sh.members.map((k) => byKey.get(k)).filter((ch): ch is UpcomingCharacter => !!ch) }))
    .filter((sh) => sh.items.length > 0);
  const grid = filter === "all" ? all : (shelfRows.find((sh) => sh.key === filter)?.items ?? all);

  const card = (ch: UpcomingCharacter, wide = false, note?: string) => (
    <button
      key={ch.key}
      onClick={() => (note && ch.episodes ? play(ch, Math.min(progress[ch.key]?.n ?? 1, ch.episodes)) : openCard(ch))}
      aria-label={s("{name} dizisini aç", "Open {name}", { name: ch.name })}
      className={`${wide ? "w-[29vw] max-w-[132px] shrink-0 snap-start" : "w-full"} text-start`}
    >
      <span className="relative block aspect-[3/4] w-full overflow-hidden rounded-xl border border-primary/30 bg-gradient-to-br from-primary/30 via-card to-accent/20">
        <img src={ch.poster} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover" />
        {ch.episodes ? (
          !note && <span className="absolute left-1.5 top-1.5 rounded-full bg-gold px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-black">{s("Yeni", "New")}</span>
        ) : (
          <span className="absolute left-1.5 top-1.5 rounded-full bg-black/65 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-gold">{s("Yakında", "Soon")}</span>
        )}
        <span className="absolute bottom-1.5 right-1.5 grid h-6 w-6 place-items-center rounded-full bg-black/55 ring-1 ring-gold/70">
          <Play className="ml-px h-3 w-3 fill-gold text-gold" />
        </span>
      </span>
      <span className="mt-1.5 block truncate text-[13px] font-bold leading-tight text-[#FFF4D6]">{ch.name}</span>
      <span className="block truncate text-[10px] text-muted-foreground">
        {note ?? (ch.episodes ? (s("{n} bölüm", "{n} episodes", { n: ch.episodes })) : s("Fragmanı izle", "Watch trailer"))}
      </span>
    </button>
  );

  const shelf = (key: string, title: string, items: UpcomingCharacter[], note?: (ch: UpcomingCharacter) => string) => (
    <section key={key} className="mt-6">
      <h2 className="px-4 font-display text-lg font-bold text-gold">{title}</h2>
      <div className="mt-2.5 flex snap-x gap-2.5 overflow-x-auto px-4 pb-1">{items.map((ch) => card(ch, true, note?.(ch)))}</div>
    </section>
  );

  // Arama: karakter adı ve açıklamasında (iki dilde) geçenleri bulur.
  const q = query.trim().toLocaleLowerCase(tr ? "tr" : "en");
  const found = q ? all.filter((ch) => `${ch.name} ${ch.hook.tr} ${ch.hook.en} ${loc(ch.hook)}`.toLocaleLowerCase(tr ? "tr" : "en").includes(q)) : all;
  const searchBar = (
    <div className="flex items-center gap-2 px-4 pb-2 pt-1">
      {searching ? (
        <label className="flex flex-1 items-center gap-2 rounded-full border border-gold/40 bg-card px-3 py-2">
          <Search className="h-4 w-4 shrink-0 text-gold" />
          <input
            autoFocus
            value={query}
            onChange={(ev) => setQuery(ev.target.value)}
            placeholder={s("Karakter ara", "Search characters")}
            aria-label={s("Karakter ara", "Search characters")}
            className="min-w-0 flex-1 bg-transparent text-sm text-foreground outline-none placeholder:text-muted-foreground"
          />
        </label>
      ) : (
        <>
          <span className="h-10 w-10 shrink-0" aria-hidden="true" />
          <p className="flex flex-1 items-center justify-center gap-2.5 leading-none" aria-label="AI Multiverse Cinema">
            <span className="relative grid h-9 w-9 shrink-0 place-items-center rounded-full border-2 border-gold text-gold" aria-hidden="true">
              <Play className="ml-0.5 h-4 w-4 fill-gold" />
              <span className="absolute -right-0.5 -top-1 h-2 w-2 rounded-full bg-[#C9B8FF]" />
            </span>
            <span>
              <span className="block text-[10px] font-extrabold tracking-[0.45em] text-[#C9B8FF]">AI MULTIVERSE</span>
              <span className="mt-0.5 block text-[22px] font-black tracking-[0.14em] text-gold" style={{ fontFamily: '"Cinzel Decorative", serif' }}>CINEMA</span>
            </span>
          </p>
        </>
      )}
      <button
        onClick={() => { setSearching((v) => !v); setQuery(""); }}
        aria-label={searching ? (s("Aramayı kapat", "Close search")) : s("Ara", "Search")}
        className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-white/15 bg-card text-gold"
      >
        {searching ? <X className="h-5 w-5" /> : <Search className="h-5 w-5" />}
      </button>
    </div>
  );

  return (
    <>
      {searchBar}
      {searching && (
        <section className="px-4 pb-6">
          <p className="text-[11px] text-muted-foreground">
            {found.length > 0
              ? s("{n} sonuç", "{n} results", { n: found.length })
              : s("Sonuç bulunamadı. Başka bir ad dene.", "No results. Try another name.")}
          </p>
          <div className="mt-3 grid grid-cols-3 gap-x-2.5 gap-y-4">{found.map((ch) => card(ch))}</div>
        </section>
      )}
      {!searching && (<>
      {slide && (
        <section className="px-4 pt-1">
          <button
            onTouchStart={(e) => { touchX.current = e.touches[0]?.clientX ?? null; swiped.current = false; setHolding(true); }}
            onTouchEnd={(e) => swipeEnd(e.changedTouches[0]?.clientX ?? 0)}
            onTouchCancel={() => { touchX.current = null; setHolding(false); }}
            onClick={() => { if (!swiped.current) slide.go(); swiped.current = false; }}
            style={{ touchAction: "pan-y" }}
            className="relative block h-[30vh] min-h-[200px] w-full overflow-hidden rounded-2xl border border-gold/30 text-start" aria-label={slide.title}>
            <img key={slide.key} src={slide.poster} alt="" className="absolute inset-0 h-full w-full object-cover" />
            <span className="absolute inset-0 bg-gradient-to-t from-black/95 via-black/25 to-transparent" />
            <span className="absolute inset-x-4 bottom-4 flex items-end justify-between gap-3">
              <span className="min-w-0">
                <span className="block truncate font-display text-2xl font-bold leading-tight text-[#FFF4D6] [text-shadow:0_2px_10px_#000]">{slide.title}</span>
                <span className="mt-0.5 line-clamp-1 block text-xs text-foreground/85">{slide.sub}</span>
              </span>
              <span className="flex shrink-0 items-center gap-1.5 rounded-full bg-gold px-4 py-2 text-xs font-bold text-black">
                <Play className="h-3.5 w-3.5 fill-black" /> {s("İzle", "Watch")}
              </span>
            </span>
          </button>
          <div className="mt-2 flex justify-center gap-1.5">
            {slides.map((sl, i) => (
              <button key={sl.key} onClick={() => setSlideAt(i)} aria-label={`${i + 1}`} className={`h-1.5 rounded-full ${i === slideAt % slides.length ? "w-5 bg-gold" : "w-1.5 bg-white/25"}`} />
            ))}
          </div>
        </section>
      )}

      {recent.length > 0 &&
        shelf("recent", s("Kaldığın yerden devam et", "Continue watching"), recent, (ch) => {
          const n = Math.min(progress[ch.key]?.n ?? 1, ch.episodes ?? 1);
          return s("{n}. bölüm", "Episode {n}", { n: n });
        })}

      {afterHero}

      {shelfRows.slice(0, 1).map((sh) => shelf(sh.key, loc(sh), sh.items))}

      {middle}

      {shelfRows.slice(1).map((sh) => shelf(sh.key, loc(sh), sh.items))}

      <section className="mt-7">
        <h2 className="flex items-center gap-2 px-4 font-display text-lg font-bold text-gold">
          <Zap className="h-4 w-4 fill-gold" /> {s("Tüm animasyonlar · {n}", "All animations · {n}", { n: all.length })}
        </h2>
        <p className="mt-0.5 px-4 text-[11px] text-muted-foreground">
          {s("15 saniyelik dizilerin ilk {n} bölümü ücretsiz.", "The first {n} episodes of the 15-second series are free.", { n: FREE_CHARACTER_EPISODES })}
        </p>
        <div className="mt-2.5 flex gap-2 overflow-x-auto px-4 pb-1">
          {[{ key: "all", tr: "Tümü", en: "All" }, ...shelfRows].map((c) => (
            <button
              key={c.key}
              onClick={() => setFilter(c.key)}
              className={`shrink-0 rounded-full border px-3 py-1.5 text-xs font-bold ${filter === c.key ? "border-gold bg-gold text-black" : "border-white/20 text-foreground/85"}`}
            >
              {loc(c)}
            </button>
          ))}
        </div>
        <div className="mt-3 grid grid-cols-3 gap-x-2.5 gap-y-4 px-4">{grid.map((ch) => card(ch))}</div>
      </section>

      </>)}

      {open && !locked && (
        <div className="fixed inset-0 z-[55] grid place-items-end bg-background/70 backdrop-blur-sm" onClick={() => setOpen(null)}>
          <div className="mx-auto w-full max-w-md rounded-t-3xl border bg-card p-5 pb-8" onClick={(ev) => ev.stopPropagation()} role="dialog" aria-label={open.name}>
            <div className="flex gap-4">
              <img src={open.poster} alt="" className="aspect-[9/16] w-24 shrink-0 rounded-xl object-cover" />
              <div className="min-w-0 flex-1">
                <h2 className="font-display text-2xl font-bold text-[#FFF4D6]">{open.name}</h2>
                <p className="mt-1 text-sm text-foreground/85">{loc(open.hook)}</p>
                <button onClick={() => { const ch = open; setOpen(null); play(ch, 1); }} className="mt-3 flex w-full items-center justify-center gap-2 rounded-full bg-gold py-2.5 text-sm font-bold text-black">
                  <Play className="h-4 w-4 fill-black" /> {s("Baştan izle", "Play from start")}
                </button>
              </div>
            </div>
            <p className="mt-4 text-xs font-bold uppercase tracking-widest text-muted-foreground">{s("Bölümler", "Episodes")}</p>
            <div className="mt-2 grid grid-cols-5 gap-2">
              {Array.from({ length: open.episodes ?? 0 }, (_, i) => i + 1).map((n) => {
                const free = allowed(open, n);
                return (
                  <button
                    key={n}
                    onClick={() => { const ch = open; setOpen(null); play(ch, n); }}
                    aria-label={s("{name} {n}. bölüm", "{name} episode {n}", { name: open.name, n }) + (free ? "" : s(" (kilitli)", " (locked)"))}
                    className={`grid aspect-square place-items-center rounded-xl border text-lg font-bold ${free ? "border-gold/60 text-gold" : "border-white/20 text-muted-foreground"}`}
                  >
                    {free ? n : <Lock className="h-4 w-4" />}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {locked && (
        <div className="fixed inset-0 z-[60] grid place-items-end bg-background/70 p-4 backdrop-blur-sm" onClick={() => setLocked(null)}>
          <div className="mx-auto w-full max-w-md rounded-3xl border bg-card p-6" onClick={(ev) => ev.stopPropagation()} role="dialog" aria-label={s("Kilitli bölüm", "Locked episode")}>
            <Lock className="h-6 w-6 text-gold" />
            <h2 className="mt-3 text-lg font-bold">{s("Bu bölüm kilitli", "This episode is locked")}</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              {locked.ch.name} · {s("{n}. bölüm", "Episode {n}", { n: locked.n })}
            </p>
            {ads.canReward() && (
              <button
                onClick={() => void unlockWithAd()}
                disabled={busy}
                className="mt-5 flex w-full items-center justify-center gap-2 rounded-full bg-secondary py-3 text-sm font-semibold disabled:opacity-60"
              >
                <Tv className="h-4 w-4" /> {busy ? "…" : s("Reklam izle, bu bölümü aç", "Watch an ad to unlock this episode")}
              </button>
            )}
            <button
              onClick={unlockWithStars}
              disabled={busy}
              data-testid="unlock-stars"
              className={`mt-3 flex w-full items-center justify-center gap-2 rounded-full border border-gold/50 py-3 text-sm font-semibold text-gold disabled:opacity-60 ${rewards.stars >= UNLOCK_COST && unlocksLeft(rewards) > 0 ? "" : "opacity-60"}`}
            >
              <Star className="h-4 w-4 fill-gold" /> {s("{n} yıldızla aç", "Unlock with {n} stars", { n: UNLOCK_COST })}
            </button>
            <p className="mt-1.5 text-center text-[11px] text-muted-foreground">
              {s("Yıldızın: {n}", "Your stars: {n}", { n: rewards.stars })} · {s("Bu hafta kalan: {n}", "Left this week: {n}", { n: unlocksLeft(rewards) })}
            </p>
            <AnimationSubscribeButton tr={tr} offer={offer} onSubscribed={() => openAfter({ ...getAnimationAccess(), owned: true })} />
          </div>
        </div>
      )}
    </>
  );
}
