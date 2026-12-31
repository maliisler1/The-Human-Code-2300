import { Link } from "@tanstack/react-router";
import { BrandLogo } from "@/components/BrandLogo";
import { Bi } from "@/components/Bi";
import { Clapperboard, Crown, Drama, Flame, Gamepad2, Globe, Laugh, Lock, Play, Rocket, Search, Sparkles, Star, ToyBrick, Tv, WandSparkles, X, Zap } from "lucide-react";
import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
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
import { useT } from "@/lib/i18n";
import { LanguageSheet } from "@/components/LanguageSheet";

/** Yatay bölüm afişi olan karakter dizileri: public/trailers/<key>_ep<N>.jpg */
const EP_POSTER_KEYS = new Set(["leon"]);

type Playing = { src: string; title: string; poster?: string | undefined; subs?: SubTrack | undefined; vertical?: boolean; next?: (() => void) | undefined };

/**
 * Ana ekran: "kaldığın yerden devam et", temalı raflar ve bütün karakterlerin üçlü ızgarası.
 * Bölümleri yayında olan karta dokununca bölüm listesi açılır; yalnızca fragmanı olan kartta fragman oynar.
 * Bölüm bitince sıradaki bölüm otomatik açılır.
 * İlk 2 bölüm ücretsiz; sonrakiler reklam izleyerek ya da aylık abonelikle açılır.
 */
/** Kutu yazısı hiçbir dilde kelime ortasından bölünmesin diye sığana kadar küçülür. */
function FitLabel({ text }: { text: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const fit = () => {
      let size = 11;
      el.style.overflowWrap = "normal";
      el.style.fontSize = `${size}px`;
      while (el.scrollWidth > el.clientWidth && size > 8) {
        size -= 0.5;
        el.style.fontSize = `${size}px`;
      }
      if (el.scrollWidth > el.clientWidth) el.style.overflowWrap = "anywhere";
    };
    fit();
    void document.fonts?.ready.then(fit);
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }, [text]);
  return <span ref={ref} className="block w-full break-keep leading-[1.15]">{text}</span>;
}

export function FeaturedCharacters({
  tr,
  onPlay,
  browse,
  beforeHero,
  afterHero,
  middle,
}: {
  tr: boolean;
  onPlay: (p: Playing | null) => void;
  /** Ana sayfa ve tür sekmelerinin içeriği; "go" başka sekmeye geçirir. */
  browse?: (tab: string, go: (tab: string) => void, minis?: ReactNode) => ReactNode;
  /** En üstte: kayan dizi şeridi. */
  beforeHero?: ReactNode;
  afterHero?: ReactNode;
  /** İlk temalı raftan sonra gösterilecek bölüm ("Önümüzdeki ay"). */
  middle?: ReactNode;
}) {
  const { state } = useAppState();
  useT();
  const [langOpen, setLangOpen] = useState(false);
  const { featured: FEATURED_CHARACTERS, soon: SOON_CHARACTERS } = useCharacters();
  const access = useAnimationAccess();
  const offer = useSubscriptionOffer();
  const rewards = useRewards();
  const [locked, setLocked] = useState<{ ch: UpcomingCharacter; n: number } | null>(null);
  const [busy, setBusy] = useState(false);
  const [open, setOpen] = useState<UpcomingCharacter | null>(null);
  const [filter, setFilter] = useState("all");
  const [tab, setTab] = useState("popular");
  const [searching, setSearching] = useState(false);
  const [query, setQuery] = useState("");
  const shelves = useShelves();
  const progress = useProgress();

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

  const shelf = (key: string, title: ReactNode, items: UpcomingCharacter[], note?: (ch: UpcomingCharacter) => string) => (
    <section key={key} className="mt-6">
      <h2 className="px-4 font-display text-lg font-bold text-gold">{title}</h2>
      <div className="mt-2.5 flex snap-x scroll-px-4 gap-2.5 overflow-x-auto px-4 pb-1">{items.map((ch) => card(ch, true, note?.(ch)))}</div>
    </section>
  );

  // Arama: karakter adı ve açıklamasında (iki dilde) geçenleri bulur.
  const q = query.trim().toLocaleLowerCase(tr ? "tr" : "en");
  const found = q ? all.filter((ch) => `${ch.name} ${ch.hook.tr} ${ch.hook.en} ${loc(ch.hook)}`.toLocaleLowerCase(tr ? "tr" : "en").includes(q)) : all;
  const tile = "flex min-h-[54px] min-w-0 flex-col items-center justify-center gap-1 rounded-2xl border px-0.5 py-1.5 text-center text-[11px] font-bold leading-[1.1]";
  const goTab = (key: string) => { setTab(key); window.scrollTo(0, 0); };
  const searchBar = (<>
    <div className="app-brand-bar bg-background/95 px-4 pb-2 backdrop-blur">
      <div className="flex items-center gap-2">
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
          <BrandLogo className="min-w-0 flex-1" />
        )}
        <button
          onClick={() => { setSearching((v) => !v); setQuery(""); }}
          aria-label={searching ? (s("Aramayı kapat", "Close search")) : s("Ara", "Search")}
          className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-white/15 bg-card text-gold"
        >
          {searching ? <X className="h-5 w-5" /> : <Search className="h-5 w-5" />}
        </button>
        {!searching && (
          <button onClick={() => setLangOpen(true)} aria-label={s("Dil", "Language")} className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-gold/50 bg-card text-gold">
            <Globe className="h-5 w-5" />
          </button>
        )}
      </div>
    </div>
      {!searching && (
        <div className="grid grid-cols-5 gap-1.5 px-4 pb-2 pt-1">
          {([
            { key: "new", label: s("Yeni", "New"), icon: Sparkles },
            { key: "popular", label: s("Popüler", "Popular"), icon: Flame },
            { key: "adults", label: s("Sinema Dizileri", "Cinema Series"), icon: Clapperboard },
            { key: "drama", label: s("Drama", "Drama"), icon: Drama },
            { key: "fantasy", label: s("Fantastik", "Fantasy"), icon: WandSparkles },
            { key: "scifi", label: s("Bilim Kurgu", "Sci-Fi"), icon: Rocket },
            { key: "comedy", label: s("Komedi", "Comedy"), icon: Laugh },
            { key: "kids", label: s("Büyümeyen Çocuklar", "Kids at Heart"), icon: ToyBrick },
          ] as const).map((m) => (
            <button key={m.key} onClick={() => setTab(m.key)} aria-pressed={tab === m.key} className={`${tile} ${tab === m.key ? "border-gold bg-gold text-black" : "border-gold/25 bg-card text-foreground"}`}>
              <m.icon className={`h-5 w-5 ${tab === m.key ? "text-black" : "text-gold"}`} />
              <FitLabel text={m.label} />
            </button>
          ))}
          <Link to="/oyun" className={`${tile} border-gold/25 bg-card text-foreground`}><Gamepad2 className="h-5 w-5 text-gold" /><FitLabel text={s("Oyunlar", "Games")} /></Link>
          <Link to="/jeton" className={`${tile} border-gold bg-card text-gold`}><Crown className="h-5 w-5 fill-gold text-gold" />VIP</Link>
        </div>
      )}
      {langOpen && <LanguageSheet onClose={() => setLangOpen(false)} />}
  </>);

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
      {!searching && tab !== "kids" && <div className="pb-2">{browse?.(tab, goTab, all.length > 0 ? shelf("minis", <span className="flex items-end justify-between gap-2">{s("15 Saniyelik Minikler", "15-Second Minis")}<button onClick={() => goTab("kids")} className="shrink-0 py-1 font-sans text-xs font-bold text-gold">{s("Tümü", "See all")} ›</button></span>, all.slice(0, 15)) : null)}</div>}
      {!searching && tab === "kids" && (<>
      {beforeHero}
      {recent.length > 0 &&
        shelf("recent", <Bi en="Continue Watching" tr="Kaldığın yerden devam et" />, recent, (ch) => {
          const n = Math.min(progress[ch.key]?.n ?? 1, ch.episodes ?? 1);
          return s("{n}. bölüm", "Episode {n}", { n: n });
        })}

      {/* Minik karakterler (15 saniyelik) dizilerden önce gelir. */}
      {shelfRows.map((sh) => shelf(sh.key, <Bi en={sh.en} tr={loc(sh)} />, sh.items))}

      {afterHero}

      {middle}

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
            <div className={`mt-2 grid gap-2 ${EP_POSTER_KEYS.has(open.key) ? "grid-cols-2" : "grid-cols-5"}`}>
              {Array.from({ length: open.episodes ?? 0 }, (_, i) => i + 1).map((n) => {
                const free = allowed(open, n);
                if (EP_POSTER_KEYS.has(open.key))
                  return (
                    <button
                      key={n}
                      onClick={() => { const ch = open; setOpen(null); play(ch, n); }}
                      aria-label={s("{name} {n}. bölüm", "{name} episode {n}", { name: open.name, n }) + (free ? "" : s(" (kilitli)", " (locked)"))}
                      className={`relative grid aspect-video place-items-center overflow-hidden rounded-xl border text-lg font-bold ${free ? "border-gold/60 text-gold" : "border-white/20 text-muted-foreground"}`}
                    >
                      <img src={`/trailers/${open.key}_ep${n}.jpg`} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover" onError={(ev) => { ev.currentTarget.style.display = "none"; }} />
                      <span className="absolute left-1.5 top-1.5 grid h-6 min-w-6 place-items-center rounded-full bg-background/80 px-1.5 text-xs">{free ? n : <Lock className="h-3 w-3" />}</span>
                    </button>
                  );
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
