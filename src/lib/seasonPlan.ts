/**
 * Yeni sezon planı: dizinin bölüm sayısı ve bölüm adları.
 * Veritabanında eski sezondan kalan kayıtlar (fazla bölümler, eski adlar) bu planla örtülür;
 * planı olmayan diziler olduğu gibi kalır.
 */
const PLANS: Record<string, { tr: string; en: string }[]> = {
  "the-human-code-2300": [
    { tr: "Uyanış", en: "Awakening" },
    { tr: "Kayıp Sinyal", en: "Lost Signal" },
    { tr: "Gölgenin Adı", en: "The Shadow's Name" },
    { tr: "Kale", en: "The Fortress" },
    { tr: "Kael", en: "Kael" },
    { tr: "Yirmi Üç Işık", en: "Twenty-Three Lights" },
    { tr: "İhanet", en: "Betrayal" },
    { tr: "Nyra'nın Seçimi", en: "Nyra's Choice" },
    { tr: "Son Kapı", en: "The Last Gate" },
    { tr: "Yeni Dünya", en: "A New World" },
  ],
};

export const seasonLength = (slug: string | undefined): number | undefined => (slug ? PLANS[slug]?.length : undefined);

export function applySeason<T extends { n: number; titles: { lang: string; title: string }[] }>(slug: string | undefined, rows: T[]): T[] {
  const plan = slug ? PLANS[slug] : undefined;
  if (!plan) return rows;
  return rows
    .filter((e) => e.n >= 1 && e.n <= plan.length)
    .map((e) => {
      const p = plan[e.n - 1]!;
      // Ad plandakiyle aynıysa çevirileri de geçerlidir; değiştiyse eski çeviriler atılır.
      if (e.titles.find((t) => t.lang === "tr")?.title === p.tr) return e;
      return { ...e, titles: [{ lang: "tr", title: p.tr }, { lang: "en", title: p.en }] };
    });
}
