import { useEffect, useState, useSyncExternalStore } from "react";
import { Check, Star } from "lucide-react";
import { toast } from "sonner";
import { s } from "@/lib/phrases";
import {
  DAILY_STARS,
  UNLOCK_COST,
  claimDaily,
  claimedToday,
  getRewards,
  streakDay,
  subscribeRewards,
  todayStars,
  tomorrowStars,
} from "@/lib/rewards";

export function useRewards() {
  return useSyncExternalStore(subscribeRewards, getRewards, getRewards);
}

/** Ana sayfadaki günlük giriş ödülü kartı: 7 günlük seri, bugünün ödülü ve yıldız bakiyesi. */
export function DailyReward() {
  const r = useRewards();
  // Sunucuda ve ilk çizimde boş durur; cihaz saati yalnızca tarayıcıda okunur.
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => setNow(new Date()), []);
  if (!now) return null;
  const done = claimedToday(r, now);
  const day = streakDay(r, now);

  const claim = () => {
    const res = claimDaily(new Date());
    if (res) toast.success(s("+{n} yıldız!", "+{n} stars!", { n: res.gained }));
    setNow(new Date());
  };

  return (
    <section
      aria-label={s("Günlük ödül", "Daily reward")}
      className="mx-3 mt-2 rounded-3xl border border-gold/40 bg-gradient-to-br from-gold/20 via-card to-primary/20 p-4"
    >
      <div className="flex items-center justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-gold">
            {s("Günlük ödül", "Daily reward")}
          </p>
          <p className="text-[11px] text-muted-foreground">
            {s("{n} yıldız = 1 kilitli bölüm", "{n} stars = 1 locked episode", { n: UNLOCK_COST })}
          </p>
        </div>
        <span
          data-testid="star-balance"
          className="flex items-center gap-1 rounded-full border border-gold/40 bg-black/30 px-3 py-1 text-sm font-extrabold text-gold"
        >
          <Star className="h-4 w-4 fill-gold" /> {r.stars}
        </span>
      </div>
      <ol className="mt-3 grid grid-cols-7 gap-1">
        {DAILY_STARS.map((n, i) => {
          const d = i + 1;
          const got = d < day || (d === day && done);
          const today = d === day && !done;
          return (
            <li
              key={d}
              className={`grid place-items-center rounded-xl border py-1.5 text-center ${
                got
                  ? "border-gold/50 bg-gold/20 text-gold"
                  : today
                    ? "border-gold bg-gold text-black shadow-[0_0_18px_rgba(255,210,90,0.5)]"
                    : "border-white/10 bg-white/5 text-muted-foreground"
              }`}
            >
              <span className="text-[9px] font-semibold uppercase">
                {s("{n}. gün", "Day {n}", { n: d })}
              </span>
              <span className="flex items-center gap-0.5 text-sm font-extrabold">
                {got ? <Check className="h-3.5 w-3.5" /> : n}
              </span>
            </li>
          );
        })}
      </ol>
      {done ? (
        <p className="mt-3 text-center text-xs font-semibold text-muted-foreground">
          {s("Yarın yine gel: {n} yıldız seni bekliyor.", "Come back tomorrow for {n} stars.", {
            n: tomorrowStars(r, now),
          })}
        </p>
      ) : (
        <button
          onClick={claim}
          data-testid="claim-daily"
          className="mt-3 flex w-full items-center justify-center gap-2 rounded-full bg-gold py-2.5 text-sm font-bold text-black"
        >
          <Star className="h-4 w-4 fill-black" />{" "}
          {s("{n} yıldızı al", "Claim {n} stars", { n: todayStars(r, now) })}
        </button>
      )}
    </section>
  );
}
