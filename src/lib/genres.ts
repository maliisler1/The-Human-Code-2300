/** Ana ekran menüsündeki türler. Bir dizi birden çok türde yer alabilir. */
export const GENRES = [
  { key: "drama", tr: "Drama", en: "Drama", slugs: ["the-girl-nobody-wanted", "letter-door-7", "cat-who-knocks", "fener-yolu", "juno", "kagittan-turna", "saatcinin-kizi", "yapay-aile", "sessiz-sehir"] },
  { key: "fantasy", tr: "Fantastik", en: "Fantasy", slugs: ["the-girl-nobody-wanted", "letter-door-7", "sky-under-ice", "cat-who-knocks", "fener-yolu", "yildiz-haritasi", "kayip-tren", "ruya-arsivi", "son-kutuphaneci", "saatcinin-kizi"] },
  { key: "scifi", tr: "Bilim Kurgu", en: "Sci-Fi", slugs: ["letter-door-7", "the-human-code-2300", "the-human-code-2099", "gezegen-hatasi", "yapay-aile", "robot-okulu", "sessiz-sehir", "kucuk-robot", "ruya-arsivi", "yarinin-mucitleri"] },
  { key: "comedy", tr: "Komedi", en: "Comedy", slugs: ["gezegen-hatasi", "robot-okulu", "pip", "kucuk-robot"] },
] as const;

/** Herkese açık yeni dramalar (ana sayfa). Listede olmayan diziler "Büyümeyen Çocuklar"da durur. */
export const NEW_DRAMA_SLUGS: string[] = ["the-girl-nobody-wanted", "letter-door-7", "the-midnight-key"];

/** "Sinema Dizileri": gerçek film görünümlü bütün diziler. Çizgi film tarzındakiler yalnızca kendi bölümlerinde durur. */
export const CINEMA_SLUGS: string[] = [
  ...NEW_DRAMA_SLUGS, "cat-who-knocks", "sky-under-ice", "fener-yolu", "kagittan-turna", "juno", "pip",
  "sessiz-sehir", "ruya-arsivi", "son-kutuphaneci", "gezegen-hatasi", "kayip-tren", "the-human-code-2300",
];

/**
 * Dizinin videosundaki konuşma dili. Bütün diziler İngilizce konuşur; tek istisna The Human Code 2300 (Türkçe).
 * "Little Robot" sözsüzdür: ses dili ve altyazı satırı gösterilmez.
 */
export function speechOf(slug: string): "en" | "tr" | null {
  if (slug === "kucuk-robot") return null;
  return slug === "the-human-code-2300" ? "tr" : "en";
}
