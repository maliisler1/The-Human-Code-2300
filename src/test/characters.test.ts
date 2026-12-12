import { describe, expect, it } from "vitest";
import { BUNDLED_CATALOG, BUNDLED_SPOTLIGHT, UPCOMING_CHARACTERS, catalogPaths, characterEpisode, parseCatalog, parseSpotlight, splitCharacters } from "@/lib/characters";

describe("animasyon kataloğu", () => {
  it("uygulamayla gelen katalogda 30 karakterin hepsi bölümlü", () => {
    const { featured, soon } = splitCharacters(UPCOMING_CHARACTERS);
    expect(featured.map((c) => c.key).slice(0, 5)).toEqual(["they-are-strange", "kacaklar", "bobolar", "leon", "zip-zap"]);
    expect(featured).toHaveLength(33);
    expect(soon).toHaveLength(0);
  });
  it("vitrinin başına alınacak dizi katalogdan okunur", () => {
    expect(BUNDLED_SPOTLIGHT).toBe("the-human-code-2300");
    expect(parseSpotlight({ spotlight: "leon" })).toBe("leon");
    expect(parseSpotlight({ spotlight: "../x" })).toBeNull();
    expect(parseSpotlight({})).toBeNull();
    expect(parseSpotlight(null)).toBeNull();
  });
  it("depoya ulaşılamadığında afiş uygulamadan gelir, video bağlantısı boştur", () => {
    const bip = UPCOMING_CHARACTERS.find((c) => c.key === "bip")!;
    expect(bip.poster).toBe("/karakterler/bip.webp");
    expect(bip.video).toBe("");
    expect(characterEpisode(bip, 1)).toBe("");
  });
  it("depoda olması gereken dosyaları sayar", () => {
    // 29 fragman + karakter bölümleri + Dusty'nin 5 ek bölümü + Abram, Nova ve Leon (2 bölüm); afişler uygulamayla gelir (Mia'nın ve Zip Zap'inki depodan).
    expect(catalogPaths(BUNDLED_CATALOG)).toHaveLength(33 + 592 + 5 + 4 + 10);
    expect(catalogPaths(BUNDLED_CATALOG, true)).toHaveLength(33 + 592 + 5 + 4 + 38);
    expect(catalogPaths([{ key: "yeni", name: "Yeni", tr: "a", en: "b", episodes: 2 }])).toEqual([
      "karakterler/yeni.mp4",
      "karakterler/yeni.webp",
      "karakterler/yeni-ep1.mp4",
      "karakterler/yeni-ep2.mp4",
    ]);
  });
  it("geçerli kataloğu kabul eder, bozuk olanı reddeder", () => {
    expect(parseCatalog({ characters: [{ key: "yeni", name: "Yeni", tr: "a", en: "b", episodes: 3 }] })).toEqual([
      { key: "yeni", name: "Yeni", tr: "a", en: "b", episodes: 3 },
    ]);
    expect(parseCatalog({ characters: [{ key: "../kotu", name: "X", tr: "a", en: "b" }] })).toBeNull();
    expect(parseCatalog({ characters: [{ key: "x", name: 5, tr: "a", en: "b" }] })).toBeNull();
    expect(parseCatalog({ characters: [] })).toBeNull();
    expect(parseCatalog(null)).toBeNull();
  });
  it("geçersiz bölüm sayısını yok sayar", () => {
    expect(parseCatalog({ characters: [{ key: "x", name: "X", tr: "a", en: "b", episodes: -2 }] })).toEqual([{ key: "x", name: "X", tr: "a", en: "b" }]);
  });
});

describe("parseNextMonth", () => {
  it("reads the corner list and falls back to the Turkish title", async () => {
    const { parseNextMonth, BUNDLED_NEXT_MONTH } = await import("@/lib/characters");
    expect(parseNextMonth({ nextMonth: [{ key: "kayip-tren", title: "Kayıp Tren" }] })).toEqual([{ key: "kayip-tren", title: "Kayıp Tren", titleEn: "Kayıp Tren" }]);
    expect(parseNextMonth({ nextMonth: [] })).toEqual([]);
    expect(parseNextMonth({})).toBeNull();
    expect(parseNextMonth({ nextMonth: [{ key: "../x", title: "a" }] })).toBeNull();
    expect(BUNDLED_NEXT_MONTH.map((s) => s.key).slice(0, 2)).toEqual(["ruya-arsivi", "kayip-tren"]);
    expect(BUNDLED_NEXT_MONTH).toHaveLength(12);
  });
});

import { parseSubs } from "@/lib/characters";

describe("bölüm altyazıları", () => {
  it("geçerli altyazıyı kabul eder, bozuk dili atlar", () => {
    const s = parseSubs({ "1": { cues: [[1, 2], [3, 4]], text: { en: ["Hi", "Bye"], tr: ["Selam"] } } });
    expect(s?.["1"]?.cues).toHaveLength(2);
    expect(s?.["1"]?.text["en"]).toEqual(["Hi", "Bye"]);
    expect(s?.["1"]?.text["tr"]).toBeUndefined();
  });
  it("bozuk altyazıda bölümü altyazısız bırakır", () => {
    expect(parseSubs({ "1": { cues: [[2, 1]], text: { en: ["x"] } } })).toBeUndefined();
    expect(parseSubs("x")).toBeUndefined();
  });
});
