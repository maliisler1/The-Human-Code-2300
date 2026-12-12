import { beforeEach, describe, expect, it } from "vitest";
import {
  DAILY_STARS,
  UNLOCK_COST,
  WEEKLY_UNLOCKS,
  claimDaily,
  claimedToday,
  getRewards,
  setRewards,
  spendForUnlock,
  streakDay,
  tomorrowStars,
  unlocksLeft,
  weekKey,
} from "@/lib/rewards";

const day = (d: number, h = 10) => new Date(2026, 11, d, h); // Aralık 2026; 14'ü pazartesi

describe("günlük giriş ödülü", () => {
  beforeEach(() => setRewards({ stars: 0, streak: 0, lastDay: "", week: "", weekUnlocks: 0 }));

  it("günde bir kez verilir ve üst üste girdikçe büyür", () => {
    expect(claimDaily(day(14))?.gained).toBe(5);
    expect(claimDaily(day(14, 23))).toBeNull();
    expect(claimedToday(getRewards(), day(14, 23))).toBe(true);
    expect(tomorrowStars(getRewards(), day(14))).toBe(5);
    for (let i = 1; i < 7; i++) expect(claimDaily(day(14 + i))?.gained).toBe(DAILY_STARS[i]);
    expect(getRewards().stars).toBe(90);
    expect(getRewards().streak).toBe(7);
    // 8. gün seri sürer, ödül baştan döner.
    expect(streakDay(getRewards(), day(21))).toBe(1);
    expect(claimDaily(day(21))?.gained).toBe(5);
    expect(getRewards().streak).toBe(8);
  });

  it("bir gün atlanınca seri sıfırlanır, saat geri alınınca ödül verilmez", () => {
    claimDaily(day(14));
    claimDaily(day(15));
    expect(claimDaily(day(17))?.gained).toBe(5);
    expect(getRewards().streak).toBe(1);
    expect(claimDaily(day(16))).toBeNull();
  });

  it("yıldızla haftada en çok iki bölüm açılır, pazartesi yenilenir", () => {
    expect(spendForUnlock(day(14))).toBe("stars");
    setRewards({ ...getRewards(), stars: UNLOCK_COST * 4 });
    expect(unlocksLeft(getRewards(), day(14))).toBe(WEEKLY_UNLOCKS);
    expect(spendForUnlock(day(14))).toBe("ok");
    expect(spendForUnlock(day(20))).toBe("ok");
    expect(spendForUnlock(day(20))).toBe("limit");
    expect(getRewards().stars).toBe(UNLOCK_COST * 2);
    expect(weekKey(day(20))).toBe("2026-12-14");
    expect(unlocksLeft(getRewards(), day(21))).toBe(WEEKLY_UNLOCKS);
    expect(spendForUnlock(day(21))).toBe("ok");
  });
});
