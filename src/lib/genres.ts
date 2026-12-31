/** Ana ekran menüsündeki türler. Bir dizi birden çok türde yer alabilir. */
export const GENRES: { key: string; tr: string; en: string; slugs: string[] }[] = [
  { key: "drama", tr: "Drama", en: "Drama", slugs: ["the-girl-nobody-wanted", "letter-door-7", "cat-who-knocks", "fener-yolu", "juno", "kagittan-turna", "saatcinin-kizi", "yapay-aile", "sessiz-sehir"] },
  { key: "fantasy", tr: "Fantastik", en: "Fantasy", slugs: ["the-girl-nobody-wanted", "letter-door-7", "sky-under-ice", "cat-who-knocks", "fener-yolu", "yildiz-haritasi", "kayip-tren", "ruya-arsivi", "son-kutuphaneci", "saatcinin-kizi"] },
  { key: "scifi", tr: "Bilim Kurgu", en: "Sci-Fi", slugs: ["letter-door-7", "the-human-code-2300", "the-human-code-2099", "gezegen-hatasi", "yapay-aile", "robot-okulu", "sessiz-sehir", "kucuk-robot", "ruya-arsivi", "yarinin-mucitleri"] },
  { key: "comedy", tr: "Komedi", en: "Comedy", slugs: ["gezegen-hatasi", "robot-okulu", "pip", "kucuk-robot"] },
];

/** Herkese açık yeni dramalar (ana sayfa). Listede olmayan diziler "Büyümeyen Çocuklar"da durur. */
export const NEW_DRAMA_SLUGS: string[] = ["the-girl-nobody-wanted", "letter-door-7", "the-midnight-key"];

/** "Sinema Dizileri": gerçek film görünümlü bütün diziler. Çizgi film tarzındakiler yalnızca kendi bölümlerinde durur. */
export const CINEMA_SLUGS: string[] = [
  ...NEW_DRAMA_SLUGS, "cat-who-knocks", "sky-under-ice", "fener-yolu", "kagittan-turna", "juno", "pip",
  "sessiz-sehir", "ruya-arsivi", "son-kutuphaneci", "gezegen-hatasi", "kayip-tren", "the-human-code-2300",
];

/**
 * Videosu İngilizce konuşmayan diziler. Listede olmayan her dizi İngilizcedir; null = sözsüz
 * (ses dili ve altyazı satırı gösterilmez).
 */
export const SPEECH: Record<string, "tr" | null> = { "the-human-code-2300": "tr", "kucuk-robot": null };

/** Dizinin videosundaki konuşma dili. */
export function speechOf(slug: string): "en" | "tr" | null {
  return slug in SPEECH ? (SPEECH[slug] ?? null) : "en";
}

/**
 * Ana sayfa sıralarını karıştırır: her sıra, üstteki sıraların başında görünmeyen dizilerle başlar.
 * Eşitlikte sıra her gün değişir (gün + sıra + dizi adından üretilen sabit sayı); aynı gün içinde yerinden oynamaz.
 */
export function mixRows<T extends { slug: string }>(first: readonly T[], rows: { key: string; list: readonly T[] }[], day: number, visible = 3): Record<string, T[]> {
  const seen = new Map<string, number>();
  const mark = (list: readonly T[]) => list.slice(0, visible).forEach((g) => seen.set(g.slug, (seen.get(g.slug) ?? 0) + 1));
  const hash = (text: string) => {
    let h = 2166136261;
    for (const c of text) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
    h = Math.imul(h ^ (h >>> 15), 2246822507);
    return (h ^ (h >>> 13)) >>> 0;
  };
  mark(first);
  const out: Record<string, T[]> = {};
  for (const { key, list } of rows) {
    const mixed = [...list].sort((a, b) => (seen.get(a.slug) ?? 0) - (seen.get(b.slug) ?? 0) || hash(`${day}|${key}|${a.slug}`) - hash(`${day}|${key}|${b.slug}`));
    mark(mixed);
    out[key] = mixed;
  }
  return out;
}
