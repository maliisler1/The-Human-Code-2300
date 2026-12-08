import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState } from "react";
import { Lock, Play } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { AnimationSubscriptionCard, useAnimationAccess } from "@/components/AnimationSubscribe";
import { useAppState } from "@/lib/store";
import { useT } from "@/lib/i18n";

export const Route = createFileRoute("/oyun")({
  head: () => ({
    meta: [
      { title: "Games — AI Multiverse Cinema" },
      {
        name: "description",
        content:
          "Wobbly Rocket: tap and hold to fly Long Larry's wobbly rocket through the multiverse.",
      },
    ],
  }),
  component: GamesPage,
});

const FREE_LEVELS = 3;
const LEVEL_SECONDS = 60;
const LEVELS = [
  { name: "Moon Hop", bg: "moon", tint: ["#0b1030", "#2a2f6b"], speed: 150, gap: 1.5 },
  { name: "Cheese Planet", bg: "cheese", tint: ["#2b1a05", "#7a5a12"], speed: 175, gap: 1.3 },
  { name: "Flying Cows", bg: "cows", tint: ["#06260f", "#1f7a4a"], speed: 200, gap: 1.15 },
  { name: "Soup Cloud", bg: "soup", tint: ["#3a0d1b", "#a33a52"], speed: 225, gap: 1.0 },
  { name: "Wobble Storm", bg: "storm", tint: ["#1a0a3a", "#5a2fa8"], speed: 250, gap: 0.9 },
  { name: "Milky Way", bg: "milky", tint: ["#05050f", "#1a1a3a"], speed: 265, gap: 0.85 },
  { name: "Black Hole", bg: "blackhole", tint: ["#050505", "#2a1405"], speed: 280, gap: 0.8 },
] as const;
type Level = { name: string; bg: string; speed: number; gap: number };

function useImg(src: string) {
  const [img] = useState(() => {
    if (typeof Image === "undefined") return null;
    const i = new Image();
    i.src = src;
    return i;
  });
  return img;
}

const KEY = "wobbly-rocket-v1";
type Save = { done: number; stars: Record<number, number>; best: number };
function loadSave(): Save {
  try {
    return { done: 0, stars: {}, best: 0, ...JSON.parse(localStorage.getItem(KEY) ?? "{}") };
  } catch {
    return { done: 0, stars: {}, best: 0 };
  }
}
function writeSave(s: Save) {
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
  } catch {
    /* yok say */
  }
}

type Mode = { kind: "level"; index: number } | { kind: "endless" };

function GamesPage() {
  const { lang } = useT();
  const { state } = useAppState();
  const access = useAnimationAccess();
  const unlocked = state.seasonOwned || access.owned;
  const [save, setSave] = useState<Save>(() => loadSave());
  const [mode, setMode] = useState<Mode | null>(null);
  const tr = lang === "tr";

  if (mode) {
    return (
      <AppShell>
        <Rocket
          mode={mode}
          onExit={(r) => {
            if (r) {
              const next = { ...save };
              if (mode.kind === "level" && r.won) {
                next.done = Math.max(next.done, mode.index + 1);
                next.stars[mode.index] = Math.max(next.stars[mode.index] ?? 0, r.stars);
              }
              if (mode.kind === "endless") next.best = Math.max(next.best, r.score);
              writeSave(next);
              setSave(next);
            }
            setMode(null);
          }}
        />
      </AppShell>
    );
  }

  return (
    <AppShell>
      <div className="px-4 pb-28 pt-6">
        <h1 className="text-2xl font-extrabold">🚀 Wobbly Rocket</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Press and hold to fly. Let go to fall. Dodge the rocks, grab the stars!
        </p>
        <div className="mt-5 grid gap-3">
          {LEVELS.map((lv, i) => {
            const locked = i >= FREE_LEVELS && !unlocked;
            return (
              <button
                key={lv.name}
                disabled={locked || i > save.done}
                onClick={() => setMode({ kind: "level", index: i })}
                className="flex items-center justify-between rounded-2xl border p-4 text-left disabled:opacity-50"
                style={{ background: `linear-gradient(135deg, ${lv.tint[0]}, ${lv.tint[1]})` }}
              >
                <span>
                  <span className="block text-xs opacity-70">Level {i + 1}</span>
                  <span className="text-lg font-bold text-white">{lv.name}</span>
                </span>
                <span className="flex items-center gap-2 text-white">
                  {locked ? (
                    <Lock className="h-5 w-5" />
                  ) : i > save.done ? (
                    <Lock className="h-5 w-5 opacity-60" />
                  ) : (
                    <>
                      <span>{"⭐".repeat(save.stars[i] ?? 0) || ""}</span>
                      <Play className="h-5 w-5" />
                    </>
                  )}
                </span>
              </button>
            );
          })}
          <button
            disabled={!unlocked}
            onClick={() => setMode({ kind: "endless" })}
            className="flex items-center justify-between rounded-2xl border bg-secondary p-4 text-left disabled:opacity-50"
          >
            <span>
              <span className="block text-xs text-muted-foreground">Endless mode</span>
              <span className="text-lg font-bold">Best: {save.best} m</span>
            </span>
            {unlocked ? <Play className="h-5 w-5" /> : <Lock className="h-5 w-5" />}
          </button>
        </div>
        {!unlocked && (
          <div className="mt-5">
            <p className="mb-2 text-sm text-muted-foreground">
              Levels 4–7 and Endless mode are part of the subscription.
            </p>
            <AnimationSubscriptionCard tr={tr} />
          </div>
        )}
      </div>
    </AppShell>
  );
}

type Result = { won: boolean; stars: number; score: number } | null;

function Rocket({ mode, onExit }: { mode: Mode; onExit: (r: Result) => void }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [over, setOver] = useState<null | { won: boolean; stars: number; score: number }>(null);
  const lvDef: Level = useMemo(
    () =>
      mode.kind === "level"
        ? (LEVELS[mode.index] ?? LEVELS[0])
        : { name: "Endless", bg: "storm", speed: 190, gap: 1.2 },
    [mode],
  );
  const bgImg = useImg(`/oyun/${lvDef.bg}.jpg`);
  const shipImg = useImg("/oyun/ship.png");
  const astImg = useImg("/oyun/asteroid.png");
  const whImg = useImg("/oyun/wormhole.jpg");

  useEffect(() => {
    const cv = ref.current;
    if (!cv) return;
    const ctx = cv.getContext("2d");
    if (!ctx) return;
    const W = 360,
      H = 560;
    cv.width = W;
    cv.height = H;
    const lv = lvDef;
    const endless = mode.kind === "endless";
    const spd = () => lv.speed + (endless ? Math.min(160, dist / 120) : 0);
    const R = (a: number, b: number) => a + Math.random() * (b - a);
    let y = H / 2,
      vy = 0,
      hold = false,
      wob = 0,
      hits = 0,
      stars = 0,
      t = 0,
      dist = 0,
      inv = 0,
      shake = 0,
      endAt = 0;
    let last = performance.now(),
      raf = 0,
      ended = false,
      spawn = 0,
      tx = 0;
    type Obj = {
      x: number;
      y: number;
      r: number;
      star: boolean;
      rot: number;
      vr: number;
      hit?: boolean;
    };
    type Part = {
      x: number;
      y: number;
      vx: number;
      vy: number;
      l: number;
      a: number;
      col: string;
      s: number;
    };
    const objs: Obj[] = [];
    const parts: Part[] = [];
    const sf = Array.from({ length: 70 }, () => ({
      x: R(0, W),
      y: R(0, H),
      z: R(0.2, 1),
      tw: R(0, 6),
    }));
    const down = () => {
      hold = true;
    };
    const up = () => {
      hold = false;
    };
    const tilt = (e: DeviceOrientationEvent) => {
      tx = Math.max(-30, Math.min(30, e.gamma ?? 0)) / 30;
    };
    cv.addEventListener("pointerdown", down);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
    window.addEventListener("deviceorientation", tilt);
    const burst = (x: number, yy: number, col: string, n: number) => {
      for (let i = 0; i < n; i++)
        parts.push({
          x,
          y: yy,
          vx: R(-120, 120),
          vy: R(-120, 120),
          l: R(0.4, 0.9),
          a: 1,
          col,
          s: R(1.5, 3.5),
        });
    };
    function finish(won: boolean) {
      if (ended) return;
      ended = true;
      endAt = performance.now();
      const res = {
        won,
        stars: won ? (hits === 0 ? 3 : hits === 1 ? 2 : 1) : 0,
        score: Math.round(dist / 10),
      };
      setTimeout(() => setOver(res), won ? 1800 : 0);
    }
    function hurt() {
      if (inv > 0) return;
      hits++;
      inv = 1.1;
      shake = 0.35;
      burst(72, y, "#ffb36b", 22);
      if (hits >= 3) finish(false);
    }
    function drawStar(x: number, yy: number, r: number) {
      if (!ctx) return;
      ctx.save();
      ctx.translate(x, yy);
      const gl = ctx.createRadialGradient(0, 0, 0, 0, 0, r * 2.4);
      gl.addColorStop(0, "rgba(255,230,120,.55)");
      gl.addColorStop(1, "rgba(255,230,120,0)");
      ctx.fillStyle = gl;
      ctx.beginPath();
      ctx.arc(0, 0, r * 2.4, 0, 7);
      ctx.fill();
      ctx.rotate(t * 2);
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const a = (i * Math.PI) / 5 - Math.PI / 2,
          rr = i % 2 ? r * 0.45 : r;
        ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
      }
      ctx.closePath();
      const g = ctx.createLinearGradient(0, -r, 0, r);
      g.addColorStop(0, "#fff6b0");
      g.addColorStop(1, "#f2a900");
      ctx.fillStyle = g;
      ctx.fill();
      ctx.strokeStyle = "#b87400";
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.restore();
    }
    function frame(now: number) {
      if (!ctx) return;
      const dt = Math.min(0.033, (now - last) / 1000);
      last = now;
      if (!ended) {
        t += dt;
        dist += spd() * dt;
        inv = Math.max(0, inv - dt);
        shake = Math.max(0, shake - dt);
        vy += (hold ? -520 : 420) * dt;
        vy = Math.max(-260, Math.min(300, vy));
        y += vy * dt;
        wob += dt * 6;
        if (hold && Math.random() < 0.9)
          parts.push({
            x: 40,
            y: y + R(-3, 3),
            vx: -R(60, 140),
            vy: R(-25, 25),
            l: R(0.25, 0.5),
            a: 1,
            col: Math.random() < 0.5 ? "#9fe8ff" : "#2f8bff",
            s: R(2, 4),
          });
        if (y < 20) {
          y = 20;
          vy = 0;
        }
        if (y > H - 20) {
          y = H - 20;
          vy = 0;
          hurt();
        }
        spawn -= dt;
        if (spawn <= 0) {
          spawn =
            (endless ? Math.max(0.55, lv.gap - dist / 6000) : lv.gap) * (0.6 + Math.random() * 0.8);
          const star = Math.random() < 0.3;
          objs.push({
            x: W + 40,
            y: R(40, H - 40),
            r: star ? 13 : R(16, 30),
            star,
            rot: 0,
            vr: R(-1.5, 1.5),
          });
        }
        for (const o of objs) {
          o.x -= spd() * dt;
          o.rot += o.vr * dt;
          const dx = o.x - 74,
            dy = o.y - y;
          if (!o.hit && dx * dx + dy * dy < (o.r + 16) ** 2) {
            o.hit = true;
            if (o.star) {
              stars++;
              burst(o.x, o.y, "#ffe27a", 16);
            } else hurt();
            o.x = -100;
          }
        }
        while (objs.length && (objs[0]?.x ?? 0) < -60) objs.shift();
        if (mode.kind === "level" && t >= LEVEL_SECONDS) finish(true);
      }
      for (const p of parts) {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.l -= dt;
        p.a = Math.max(0, p.l * 2);
      }
      for (let i = parts.length - 1; i >= 0; i--) if ((parts[i]?.l ?? 0) <= 0) parts.splice(i, 1);
      ctx.save();
      if (shake > 0) ctx.translate(R(-4, 4) * shake * 3, R(-4, 4) * shake * 3);
      if (bgImg?.complete && bgImg.width) {
        const w = bgImg.width,
          sp = (dist * 0.35) % (w * 2);
        for (let k = -1; k < 3; k++) {
          ctx.save();
          ctx.translate(k * w - sp - tx * 30 + (k % 2 ? w : 0), 0);
          ctx.scale(k % 2 ? -1 : 1, 1);
          ctx.drawImage(bgImg, 0, 0, w, H);
          ctx.restore();
        }
      } else {
        ctx.fillStyle = "#0a0a1a";
        ctx.fillRect(0, 0, W, H);
      }
      ctx.fillStyle = "rgba(0,0,0,.18)";
      ctx.fillRect(0, 0, W, H);
      for (const s of sf) {
        const x = (((s.x - dist * 0.25 * s.z) % W) + W) % W;
        ctx.globalAlpha = 0.4 + 0.6 * Math.abs(Math.sin(t * 2 + s.tw)) * s.z;
        ctx.fillStyle = "#fff";
        ctx.fillRect(x, s.y, s.z * 2.2, s.z * 2.2);
      }
      ctx.globalAlpha = 1;
      for (const o of objs) {
        if (o.star) drawStar(o.x, o.y, o.r);
        else if (astImg?.complete && astImg.width) {
          ctx.save();
          ctx.translate(o.x, o.y);
          ctx.rotate(o.rot);
          const s = o.r * 2.3;
          ctx.drawImage(astImg, -s / 2, -s / 2, s, (s * astImg.height) / astImg.width);
          ctx.restore();
        }
      }
      for (const p of parts) {
        ctx.globalAlpha = p.a;
        ctx.fillStyle = p.col;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.s, 0, 7);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      if (shipImg?.complete && shipImg.width) {
        ctx.save();
        ctx.translate(74, y);
        ctx.rotate(Math.sin(wob) * 0.2 - vy / 900);
        ctx.globalAlpha = inv > 0 && Math.floor(inv * 12) % 2 ? 0.45 : 1;
        const w = 108,
          h = (w * shipImg.height) / shipImg.width;
        if (hold) {
          const L = 30 + Math.sin(t * 60) * 7;
          const f = ctx.createLinearGradient(-w * 0.46, 0, -w * 0.46 - L - 10, 0);
          f.addColorStop(0, "#fff");
          f.addColorStop(0.2, "#9fe8ff");
          f.addColorStop(0.55, "#2f8bff");
          f.addColorStop(1, "rgba(40,100,255,0)");
          ctx.fillStyle = f;
          ctx.beginPath();
          ctx.moveTo(-w * 0.44, -9);
          ctx.quadraticCurveTo(-w * 0.46 - L - 10, 0, -w * 0.44, 9);
          ctx.closePath();
          ctx.fill();
        }
        ctx.shadowColor = hold ? "rgba(90,170,255,.95)" : "rgba(120,255,230,.5)";
        ctx.shadowBlur = hold ? 18 : 10;
        ctx.drawImage(shipImg, -w / 2, -h / 2, w, h);
        ctx.restore();
        ctx.globalAlpha = 1;
      }
      ctx.restore();
      ctx.fillStyle = "rgba(0,0,0,.35)";
      ctx.fillRect(0, 0, W, 34);
      ctx.fillStyle = "#fff";
      ctx.font = "bold 15px sans-serif";
      ctx.textBaseline = "middle";
      ctx.textAlign = "left";
      ctx.fillText(`❤️ ${Math.max(0, 3 - hits)}    ⭐ ${stars}`, 12, 17);
      ctx.textAlign = "right";
      ctx.fillText(
        mode.kind === "level"
          ? `${Math.max(0, Math.ceil(LEVEL_SECONDS - t))} s`
          : `${Math.round(dist / 10)} m`,
        W - 12,
        17,
      );
      if (ended && mode.kind === "level" && hits < 3 && whImg?.complete && whImg.width) {
        const e = now - endAt;
        ctx.save();
        ctx.globalAlpha = Math.min(1, e / 900);
        ctx.translate(W / 2, H / 2);
        ctx.rotate(e / 2500);
        const z = (1 + e / 1500) * 1.6;
        ctx.scale(z, z);
        ctx.drawImage(whImg, -whImg.width / 2, -whImg.height / 2);
        ctx.restore();
      }
      raf = requestAnimationFrame(frame);
    }
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      cv.removeEventListener("pointerdown", down);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
      window.removeEventListener("deviceorientation", tilt);
    };
  }, [mode, lvDef, bgImg, shipImg, astImg, whImg]);

  return (
    <div className="px-2 pb-28 pt-3">
      <canvas
        ref={ref}
        className="mx-auto block w-full max-w-sm touch-none select-none rounded-2xl border"
      />
      {over && (
        <div className="fixed inset-0 z-[70] grid place-items-center bg-background/80 p-6 backdrop-blur-sm">
          <div className="w-full max-w-xs rounded-3xl border bg-card p-6 text-center">
            <div className="text-5xl">{over.won ? "🎉" : "💫"}</div>
            <h2 className="mt-2 text-xl font-bold">
              {mode.kind === "endless"
                ? `${over.score} m`
                : over.won
                  ? "Level complete!"
                  : "Oops, wobbled!"}
            </h2>
            {over.won && <div className="mt-1 text-2xl">{"⭐".repeat(over.stars)}</div>}
            <button
              onClick={() => onExit(over)}
              className="mt-5 w-full rounded-full bg-neon py-3 text-sm font-bold text-primary-foreground shadow-neon"
            >
              OK
            </button>
          </div>
        </div>
      )}
      <button
        onClick={() => onExit(null)}
        className="mx-auto mt-3 block text-xs text-muted-foreground underline"
      >
        Back
      </button>
    </div>
  );
}
