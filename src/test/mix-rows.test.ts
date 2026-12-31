import { describe, expect, it } from "vitest";
import { mixRows } from "@/lib/genres";

const S = (text: string) => text.split("").map((slug) => ({ slug }));
const top = (list: { slug: string }[] | undefined) => (list ?? []).slice(0, 3).map((g) => g.slug);

describe("ana sayfa sıraları", () => {
  it("alt alta gelen sıralar aynı dizilerle başlamaz ve hiçbir dizi kaybolmaz", () => {
    for (let day = 20000; day < 20060; day++) {
      const m = mixRows(S("abc"), [{ key: "x", list: S("abcdefgh") }, { key: "y", list: S("abcdefgh") }], day);
      expect(top(m["x"]).some((g) => "abc".includes(g))).toBe(false);
      expect([...(m["x"] ?? [])].map((g) => g.slug).sort().join("")).toBe("abcdefgh");
      expect(top(m["y"]).filter((g) => top(m["x"]).includes(g)).length).toBeLessThanOrEqual(1);
    }
  });
  it("aynı gün aynı, başka gün farklı sıra verir", () => {
    const run = (day: number) => top(mixRows([], [{ key: "x", list: S("abcdefgh") }], day)["x"]).join("");
    expect(run(20000)).toBe(run(20000));
    expect(new Set(Array.from({ length: 10 }, (_, i) => run(20000 + i))).size).toBeGreaterThan(3);
  });
});
