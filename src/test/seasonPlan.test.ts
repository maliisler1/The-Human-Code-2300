import { describe, expect, it } from "vitest";
import { applySeason, seasonLength } from "@/lib/seasonPlan";

const row = (n: number, tr: string) => ({ n, titles: [{ lang: "tr", title: tr }, { lang: "de", title: "x" + n }] });

describe("applySeason", () => {
  it("cuts The Human Code to ten episodes and renames changed ones", () => {
    const rows = Array.from({ length: 20 }, (_, i) => row(i + 1, i === 0 ? "Uyanış" : i === 4 ? "Leon" : "Eski " + (i + 1)));
    const out = applySeason("the-human-code-2300", rows);
    expect(out).toHaveLength(10);
    expect(out[0]!.titles).toHaveLength(2); // ad aynı: çeviriler korunur
    expect(out[0]!.titles[1]).toEqual({ lang: "de", title: "x1" });
    expect(out[4]!.titles).toEqual([{ lang: "tr", title: "Kael" }, { lang: "en", title: "Kael" }]);
    expect(out[9]!.titles[0]!.title).toBe("Yeni Dünya");
    expect(seasonLength("the-human-code-2300")).toBe(10);
  });
  it("leaves series without a plan untouched", () => {
    const rows = [row(1, "a"), row(2, "b")];
    expect(applySeason("snooze-with-tik", rows)).toBe(rows);
    expect(applySeason(undefined, rows)).toBe(rows);
  });
});
