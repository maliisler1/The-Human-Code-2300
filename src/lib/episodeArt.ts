// The Human Code: 2300 — bölüm kartları için küçük resimler ve kanca cümleleri (B · Sinema Altını tasarımı).
const thumbs = import.meta.glob("@/assets/hc/e*.jpg", { eager: true, import: "default" }) as Record<string, string>;

const yaThumbs = import.meta.glob("@/assets/yapay-aile/e*.jpg", { eager: true, import: "default" }) as Record<string, string>;
const YA_THUMBS: Record<number, string> = {};
for (const [path, url] of Object.entries(yaThumbs)) {
  const m = /\/e(\d+)\.jpg$/.exec(path);
  if (m) YA_THUMBS[Number(m[1])] = url;
}

const HC_THUMBS: Record<number, string> = {};
for (const [path, url] of Object.entries(thumbs)) {
  const m = /\/e(\d+)\.jpg$/.exec(path);
  if (m) HC_THUMBS[Number(m[1])] = url;
}

const HC_HOOKS_TR: Record<number, string> = {
  1: "Kapsül 23 açılıyor",
  2: "Elyra'dan gelen çağrı",
  3: "Kızıl gözler karanlıkta",
  4: "Bulutların üstündeki kale",
  5: "Kapüşonun ardındaki yüz",
  6: "Uyuyan yirmi iki yolcu",
  7: "Hain aramızda",
  8: "Nyra seçimini yapıyor",
  9: "Elyra'nın eşiğinde",
  10: "Sezon finali",
};

const HC_SLUGS = new Set(["the-human-code-2300", "neo-genesis-2099"]);

export function episodeThumb(slug: string, n: number): string | undefined {
  if (slug === "yapay-aile") return YA_THUMBS[n];
  return HC_SLUGS.has(slug) ? HC_THUMBS[n] : undefined;
}

export function episodeHook(slug: string, n: number, lang: string): string | undefined {
  return HC_SLUGS.has(slug) && lang === "tr" ? HC_HOOKS_TR[n] : undefined;
}
