/** Devam eden dizilerin iki dilli adları: İngilizce önce, Türkçe altında gösterilir. */
export const SERIES_NAMES: Record<string, { en: string; tr: string }> = {
  "the-human-code-2300": { en: "The Human Code: 2300", tr: "İnsan Kodu: 2300" },
  "kayip-tren": { en: "The Lost Train", tr: "Kayıp Tren" },
  "gezegen-hatasi": { en: "Planet Glitch", tr: "Gezegen Hatası" },
  "yapay-aile": { en: "Artificial Family", tr: "Yapay Aile" },
  "robot-okulu": { en: "Robot School", tr: "Robot Okulu" },
  "son-kutuphaneci": { en: "The Last Librarian", tr: "Son Kütüphaneci" },
  "sessiz-sehir": { en: "Silent City", tr: "Sessiz Şehir" },
  "juno": { en: "Juno", tr: "Juno" },
  "the-girl-nobody-wanted": { en: "The Girl Nobody Wanted", tr: "Kimsenin İstemediği Kız" },
  "letter-door-7": { en: "The Letter at Door 7", tr: "7 Numaradaki Mektup" },
  "cat-who-knocks": { en: "The Cat Who Knocks", tr: "Kapıyı Çalan Kedi" },
  "sky-under-ice": { en: "The Sky Under the Ice", tr: "Buzun Altındaki Gökyüzü" },
  "fener-yolu": { en: "The Lantern Road", tr: "Fener Yolu" },
  "kagittan-turna": { en: "The Paper Crane", tr: "Kâğıttan Turna" },
  "pip": { en: "Pip", tr: "Pip" },
  "kurtarma-ekibi": { en: "Little Rescue Team", tr: "Küçük Kurtarma Ekibi" },
  "lumi": { en: "Lumi", tr: "Lumi" },
  "yarinin-mucitleri": { en: "Tomorrow's Inventors", tr: "Yarının Mucitleri" },
  "kucuk-robot": { en: "Little Robot", tr: "Küçük Robot" },
  "ruya-arsivi": { en: "The Dream Archive", tr: "Rüya Arşivi" },
};

export function seriesNames(slug: string, fallback: string): { en: string; tr: string } {
  return SERIES_NAMES[slug] ?? { en: fallback, tr: "" };
}
