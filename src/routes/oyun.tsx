import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { useAnimationAccess } from "@/components/AnimationSubscribe";
import { useAppState } from "@/lib/store";

// Oyunlar siteden yüklenir: yeni oyun, bölüm ve görseller Play güncellemesi olmadan görünür.
const GAMES_ORIGIN = "https://aimultiversecinema.com";
const GAMES_URL = `${GAMES_ORIGIN}/oyna`;

export const Route = createFileRoute("/oyun")({
  head: () => ({ meta: [{ title: "Games — AI Multiverse Cinema" }] }),
  component: GamesPage,
});

function GamesPage() {
  const { state } = useAppState();
  const access = useAnimationAccess();
  const owned = state.seasonOwned || access.owned;
  const navigate = useNavigate();
  const frame = useRef<HTMLIFrameElement>(null);
  const [online, setOnline] = useState(() =>
    typeof navigator === "undefined" ? true : navigator.onLine,
  );
  const [attempt, setAttempt] = useState(0);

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

  return (
    <AppShell>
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
            <p className="mt-3 text-sm text-muted-foreground">Games need an internet connection.</p>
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
