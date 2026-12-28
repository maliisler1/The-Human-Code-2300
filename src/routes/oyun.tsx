import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { useAnimationAccess } from "@/components/AnimationSubscribe";
import { useAppState } from "@/lib/store";
import { useT } from "@/lib/i18n";
import { s } from "@/lib/phrases";

// Oyunlar siteden yüklenir: yeni oyun, bölüm ve görseller Play güncellemesi olmadan görünür.
const GAMES_ORIGIN = "https://aimultiversecinema.com";
const GAMES_URL = `${GAMES_ORIGIN}/oyna`;

// Rüya Arşivi oyunları uygulamanın içinde durur (public/oyunlar/...), internetten bağımsız açılır.
const RUYA_GAMES = [
  // Elira siteden açılır: yeni bölümler Play güncellemesi olmadan gelir.
  { key: "elira", title: "Elira: The Light That Remembers", sub: ["Feneri oynat, 60 saniyede sırrı bul.", "Move the lantern and find the secret in 60 seconds."], cover: "/oyunlar/elira/cover.webp" },
  { key: "ruya-kanadi", title: "Dream Wing", sub: ["Kahramanını seç, iki dünyanın üstünden uç. Sonsuz mod.", "Pick your hero and ride, and fly through two worlds. Endless mode."], cover: "/oyunlar/ruya-kanadi/assets/cv_kanat.webp" },
  { key: "yanki-dongusu", title: "Echo Loop", sub: ["3 boyutlu zaman döngüsü bulmacası: kapıları kendi yankılarınla aç.", "A 3D time-loop puzzle: open doors with your own echoes."], cover: "/oyunlar/yanki-dongusu/cover.webp" },
  { key: "ruya-avcisi", title: "Dream Catcher", sub: ["Kaçan rüyaları yakala, Umbra'nın dumanından kurtul.", "Catch the runaway dreams and escape Umbra's smoke."], cover: "/oyunlar/ruya-avcisi/assets/cv_avci.webp" },
] as const;

export const Route = createFileRoute("/oyun")({
  head: () => ({ meta: [{ title: "Games — AI Multiverse Cinema" }] }),
  component: GamesPage,
});

function GamesPage() {
  const { state } = useAppState();
  useT();
  const access = useAnimationAccess();
  const owned = state.seasonOwned || access.owned;
  const navigate = useNavigate();
  const frame = useRef<HTMLIFrameElement>(null);
  const [online, setOnline] = useState(() =>
    typeof navigator === "undefined" ? true : navigator.onLine,
  );
  const [attempt, setAttempt] = useState(0);
  const [ruya, setRuya] = useState<string | null>(() => {
    // Ana ekrandaki Elira kartı oyunu doğrudan açar.
    if (typeof window === "undefined" || window.location.hash !== "#elira") return null;
    return "elira";
  });

  const send = () =>
    frame.current?.contentWindow?.postMessage({ type: "amc-access", owned }, GAMES_ORIGIN);

  useEffect(() => {
    const onMsg = (e: MessageEvent) => {
      if (e.origin !== GAMES_ORIGIN) return;
      const d = e.data as { type?: string } | null;
      if (d?.type === "amc-games-ready") send();
      if (d?.type === "amc-subscribe") void navigate({ to: "/jeton" });
    };
    const on = () => setOnline(true);
    const off = () => setOnline(false);
    window.addEventListener("message", onMsg);
    window.addEventListener("online", on);
    window.addEventListener("offline", off);
    send();
    return () => {
      window.removeEventListener("message", onMsg);
      window.removeEventListener("online", on);
      window.removeEventListener("offline", off);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [owned]);

  if (ruya) {
    return (
      <AppShell brand={false}>
        <div className="flex items-center justify-between gap-2 px-3 py-2">
          <img src="/marka/ejderha.webp" alt="AI Multiverse Cinema" className="h-9 w-9 shrink-0 rounded-full border-2 border-gold object-cover" />
          <button onClick={() => setRuya(null)} className="mr-auto shrink-0 whitespace-nowrap rounded-full border border-gold/40 px-4 py-2 text-sm font-bold">← {s("Oyunlar", "Games")}</button>
          <span className="text-sm font-extrabold text-gold">{RUYA_GAMES.find((g) => g.key === ruya)?.title}</span>
        </div>
        <iframe
          src={ruya === "elira" ? `${GAMES_ORIGIN}/oyunlar/elira/index.html` : `/oyunlar/${ruya}/index.html`}
          title="Dream Archive game"
          allow="fullscreen; autoplay"
          className="block w-full border-0"
          style={{ height: "calc(100dvh - 9rem)" }}
        />
      </AppShell>
    );
  }

  return (
    <AppShell>
      <section className="mx-3 mt-3 rounded-3xl border border-gold/30 bg-gradient-to-b from-primary/15 via-card/40 to-transparent p-3">
        <p className="px-1 text-[11px] font-bold uppercase tracking-[0.2em] text-gold/80">{s("Rüya Arşivi Oyunları", "Dream Archive Games")}</p>
        <div className="mt-2 grid gap-3 sm:grid-cols-3">
          {RUYA_GAMES.map((g) => (
            <button key={g.key} onClick={() => setRuya(g.key)} className="overflow-hidden rounded-2xl border border-white/10 bg-card text-left transition hover:border-gold/60">
              <img src={g.cover} alt="" className="aspect-video w-full object-cover" loading="lazy" decoding="async" />
              <span className="block px-3 pt-2 text-base font-extrabold">{g.title}</span>
              <span className="block px-3 pb-3 text-xs text-muted-foreground">{s(g.sub[0], g.sub[1])}</span>
            </button>
          ))}
        </div>
      </section>
      {online ? (
        <iframe
          key={attempt}
          ref={frame}
          src={GAMES_URL}
          title="Games"
          onLoad={send}
          allow="accelerometer; gyroscope; fullscreen; autoplay"
          className="block w-full border-0"
          style={{ height: "calc(100dvh - 6rem)" }}
        />
      ) : (
        <div className="grid min-h-[60vh] place-items-center px-6 text-center">
          <div>
            <div className="text-5xl">🚀</div>
            <p className="mt-3 text-sm text-muted-foreground">{s("Oyunlar için internet bağlantısı gerekiyor.", "Games need an internet connection.")}</p>
            <button
              onClick={() => setAttempt((n) => n + 1)}
              className="mt-4 rounded-full bg-neon px-6 py-2.5 text-sm font-bold text-primary-foreground shadow-neon"
            >
              Try again
            </button>
          </div>
        </div>
      )}
    </AppShell>
  );
}
