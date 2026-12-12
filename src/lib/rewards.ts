// Günlük giriş ödülü: her gün yıldız, üst üste girdikçe büyür. Yıldızlarla haftada en çok
// WEEKLY_UNLOCKS kilitli animasyon bölümü açılır (abonelik değerini korumak için sınırlı).
// Durum cihazda saklanır; reklamla açılan bölümlerle aynı yerde (animations.ts) kullanılır.

/** Üst üste giriş gününe göre ödül; 7. günden sonra baştan döner. Haftada toplam 90 yıldız. */
export const DAILY_STARS: readonly number[] = [5, 5, 10, 10, 15, 15, 30];
export const UNLOCK_COST = 40;
export const WEEKLY_UNLOCKS = 2;

const KEY = "amc.rewards.v1";
export type Rewards = {
  stars: number;
  /** Üst üste giriş sayısı (son alınan güne kadar). */
  streak: number;
  /** Son ödülün alındığı yerel gün, "2026-12-12". */
  lastDay: string;
  /** Yıldızla bölüm açılan hafta (pazartesi günü) ve o haftaki sayı. */
  week: string;
  weekUnlocks: number;
};
const EMPTY: Rewards = { stars: 0, streak: 0, lastDay: "", week: "", weekUnlocks: 0 };

const pad = (n: number) => String(n).padStart(2, "0");
export const dayKey = (d: Date) =>
  `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const addDays = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
/** Haftanın pazartesi günü; haftalık sınır pazartesi sıfırlanır. */
export const weekKey = (d: Date) => dayKey(addDays(d, -((d.getDay() + 6) % 7)));

const int = (v: unknown) =>
  typeof v === "number" && Number.isFinite(v) && v > 0 ? Math.floor(v) : 0;
const str = (v: unknown) => (typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : "");

let cached: Rewards | undefined;
const listeners = new Set<() => void>();

function read(): Rewards {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? "{}") as Partial<Rewards>;
    return {
      stars: int(raw.stars),
      streak: int(raw.streak),
      lastDay: str(raw.lastDay),
      week: str(raw.week),
      weekUnlocks: int(raw.weekUnlocks),
    };
  } catch {
    return EMPTY;
  }
}

export function getRewards(): Rewards {
  cached ??= read();
  return cached;
}

export function setRewards(next: Rewards) {
  cached = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    // Depolama kapalıysa ödüller yalnızca bu oturumda geçerli kalır.
  }
  listeners.forEach((fn) => fn());
}

export function subscribeRewards(fn: () => void) {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}

/** Bugün alınacak (ya da alınmış) ödülün seri günü: 1..7. */
export function streakDay(r: Rewards, now = new Date()): number {
  const today = dayKey(now);
  if (r.lastDay === today) return ((r.streak - 1) % 7) + 1;
  const next = r.lastDay === dayKey(addDays(now, -1)) ? r.streak + 1 : 1;
  return ((next - 1) % 7) + 1;
}

export const claimedToday = (r: Rewards, now = new Date()) => r.lastDay === dayKey(now);

/** Bugünün ödülü (alınmadıysa alınacak, alındıysa yarınki miktar için `tomorrowStars`). */
export const todayStars = (r: Rewards, now = new Date()) => DAILY_STARS[streakDay(r, now) - 1] ?? 5;
export const tomorrowStars = (r: Rewards, now = new Date()) =>
  DAILY_STARS[streakDay(r, now) % 7] ?? 5;

/** Günlük ödülü verir; bugün zaten alındıysa null döner. Saat geri alınırsa da ödül verilmez. */
export function claimDaily(now = new Date()): { gained: number; rewards: Rewards } | null {
  const r = getRewards();
  const today = dayKey(now);
  if (r.lastDay >= today && r.lastDay !== "") return null;
  const streak = r.lastDay === dayKey(addDays(now, -1)) ? r.streak + 1 : 1;
  const gained = DAILY_STARS[(streak - 1) % 7] ?? 5;
  const next = { ...r, stars: r.stars + gained, streak, lastDay: today };
  setRewards(next);
  return { gained, rewards: next };
}

/** Bu hafta yıldızla açılabilecek kalan bölüm sayısı. */
export function unlocksLeft(r: Rewards, now = new Date()): number {
  return Math.max(0, WEEKLY_UNLOCKS - (r.week === weekKey(now) ? r.weekUnlocks : 0));
}

export type SpendResult = "ok" | "stars" | "limit";

/** Bir bölüm açmak için yıldız harcar: yıldız yetmezse "stars", haftalık sınır dolduysa "limit". */
export function spendForUnlock(now = new Date()): SpendResult {
  const r = getRewards();
  if (unlocksLeft(r, now) <= 0) return "limit";
  if (r.stars < UNLOCK_COST) return "stars";
  const week = weekKey(now);
  setRewards({
    ...r,
    stars: r.stars - UNLOCK_COST,
    week,
    weekUnlocks: (r.week === week ? r.weekUnlocks : 0) + 1,
  });
  return "ok";
}
