import { beforeEach, describe, expect, it, vi } from "vitest";
import { applySeriesLists, loadSeriesLists } from "@/lib/series-lists";
import { CINEMA_SLUGS, GENRES, speechOf } from "@/lib/genres";
import { seriesNames } from "@/lib/names";

const list = {
  version: 1,
  names: { "yeni-dizi": { en: "New Series", tr: "Yeni Dizi" } },
  genres: { drama: ["yeni-dizi", "juno"] },
  cinema: ["yeni-dizi", "juno"],
  newDrama: ["yeni-dizi"],
  speech: { "yeni-dizi": "tr" },
};

describe("siteden okunan dizi listesi", () => {
  beforeEach(() => localStorage.clear());
  it("bozuk veri hiçbir şeyi değiştirmez", () => {
    const before = [...CINEMA_SLUGS];
    for (const bad of [null, "x", [], {}, { version: 2, cinema: ["a"] }]) expect(applySeriesLists(bad)).toBe(false);
    applySeriesLists({ version: 1, cinema: [], genres: { drama: ["<b>"] } });
    expect(CINEMA_SLUGS).toEqual(before);
    expect(GENRES.find((g) => g.key === "drama")?.slugs).toContain("juno");
  });
  it("internet yokken uygulamayla gelen liste kalır", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("offline")));
    await loadSeriesLists();
    expect(seriesNames("juno", "?").en).toBe("Juno");
  });
  it("yeni dizi güncelleme olmadan adıyla ve bölümüyle gelir, sonra internetsiz de kalır", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(JSON.stringify(list))));
    await loadSeriesLists();
    expect(seriesNames("yeni-dizi", "?")).toEqual({ en: "New Series", tr: "Yeni Dizi" });
    expect(CINEMA_SLUGS[0]).toBe("yeni-dizi");
    expect(GENRES.find((g) => g.key === "drama")?.slugs[0]).toBe("yeni-dizi");
    expect(speechOf("yeni-dizi")).toBe("tr");
    expect(speechOf("juno")).toBe("en");
    expect(localStorage.getItem("amc-dizi-listesi-v1")).toContain("yeni-dizi");
  });
});
