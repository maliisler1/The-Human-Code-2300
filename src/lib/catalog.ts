import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { Lang } from "@/lib/i18n";
import { signMedia, snoozeEpisodePath } from "@/lib/media";
import { getBundledVideo } from "@/lib/videos";
import { applySeason } from "@/lib/seasonPlan";

/** Bölüm videoları "animations" deposunda duran dizi. */
const SNOOZE_SLUG = "snooze-with-tik";

export type TrackStatus = "ready" | "planned" | "none";
export type Category = "scifi" | "comedy" | "romance";

export type SeriesText = { lang: string; tagline: string | null; description: string | null };

export type SeriesRow = {
  id: string;
  slug: string;
  title: string;
  category: Category;
  poster_url: string | null;
  status: "draft" | "published";
  sort: number;
  text: Partial<Record<Lang, SeriesText>>;
};

export type EpisodeRow = {
  id: string;
  series_id: string;
  n: number;
  minutes: number;
  video_url: string | null;
  duration_sec: number | null;
  status: "draft" | "ready";
  titles: { lang: string; title: string }[];
  tracks: { kind: "audio" | "subs"; lang: string; status: TrackStatus; url: string | null }[];
};

const VIDEO_URL_ENDPOINT = "https://aimultiversecinema.com/api/public/mobile-video-url";

async function mobileVideoUrl(path: string): Promise<string | null> {
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const res = await fetch(VIDEO_URL_ENDPOINT, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ path }),
      });
      if (res.ok) {
        const body = (await res.json()) as { url?: string };
        return typeof body.url === "string" ? body.url : null;
      }
      if (res.status < 500) return null;
    } catch {
      // ağ hatası: bir kez daha dene
    }
  }
  return null;
}

/** Özel kovalardaki dosyalar için geçici (imzalı) erişim bağlantısı üretir. */
export async function signedUrl(bucket: "posters" | "videos" | "faces", path: string | null): Promise<string | null> {
  if (!path) return null;
  // Root-relative paths are public assets (bundled platform assets or files in /public).
  if (path.startsWith("/")) return path;
  // Tam adresler (ör. "animations" deposundan alınmış süreli bağlantılar) olduğu gibi kullanılır.
  if (/^https?:\/\//.test(path)) return path;
  // "videos" kovası özeldir; imzalı bağlantıyı ana uygulamanın sunucusu üretir.
  if (bucket === "videos") return mobileVideoUrl(path);
  const { data, error } = await supabase.storage.from(bucket).createSignedUrl(path, 60 * 60 * 6);
  return error ? null : data.signedUrl;
}

export const seriesListQuery = queryOptions({
  queryKey: ["series", "list"],
  queryFn: async (): Promise<SeriesRow[]> => {
    const { data, error } = await supabase
      .from("series")
      .select("*, series_text(lang,tagline,description)")
      .order("sort", { ascending: true });
    if (error) throw error;
    return ((data ?? []) as unknown as (SeriesRow & { series_text?: SeriesText[] })[]).map((s) => {
      const text: Partial<Record<Lang, SeriesText>> = {};
      for (const t of s.series_text ?? []) text[t.lang as Lang] = t;
      const { series_text: _drop, ...rest } = s;
      return { ...rest, text };
    });
  },
});

export const episodeListQuery = (seriesId: string, slug: string) =>
  queryOptions({
    queryKey: ["episodes", seriesId],
    queryFn: async (): Promise<EpisodeRow[]> => {
      const { data, error } = await supabase
        .from("episodes")
        .select("*, episode_titles(lang,title), tracks(kind,lang,status,url)")
        .eq("series_id", seriesId)
        .order("n", { ascending: true });
      if (error) throw error;
      type Raw = EpisodeRow & { episode_titles?: { lang: string; title: string }[] };
      const rows = (data ?? []) as unknown as Raw[];
      // Snooze with Tik bölümleri "animations" deposundadır; süreli bağlantıları burada alınır.
      const remote: Record<string, string> =
        slug === SNOOZE_SLUG ? await signMedia(rows.map((e) => snoozeEpisodePath(e.n))).catch(() => ({})) : {};
      const list = rows.map((e) => {
        const { episode_titles, ...rest } = e;
        const titles = realTitles(slug, e.n, episode_titles ?? []);
        // Depodaki ya da örnek videolar yalnızca bölümün kendi videosu yokken kullanılır.
        const bundled = e.video_url ? null : (remote[snoozeEpisodePath(e.n)] ?? getBundledVideo(slug, e.n));
        if (bundled) {
          return { ...rest, titles, video_url: bundled, status: "ready" as const };
        }
        return { ...rest, titles };
      });
      return applySeason(slug, list);
    },
  });

/** Veritabanında "2. Bölüm" gibi duran Kayıp Tren bölümlerinin gerçek adları. */
const LOST_TRAIN: Record<number, [string, string]> = {
  2: ["Saat Vagonu", "The Clock Carriage"], 3: ["Kırmızı Kapı", "The Red Door"], 4: ["Ağaçtaki Salıncak", "The Swing on the Tree"],
  5: ["Son İstasyon", "The Last Station"], 6: ["Kırık Ray", "The Broken Rail"], 7: ["İsimler İstasyonu", "The Station of Names"],
  8: ["Son Bilet", "The Last Ticket"], 9: ["Dedenin Sözü", "Grandfather's Promise"], 10: ["Eve Dönüş", "The Way Home"],
};

export function realTitles(slug: string, n: number, titles: EpisodeRow["titles"]): EpisodeRow["titles"] {
  const own = slug === "kayip-tren" ? LOST_TRAIN[n] : undefined;
  return own ? [{ lang: "tr", title: own[0] }, { lang: "en", title: own[1] }] : titles;
}

/** Bölümde istenen dilde ses/altyazı durumu. Kayıt yoksa "none". */
export function trackStatus(ep: EpisodeRow, kind: "audio" | "subs", lang: string): TrackStatus {
  if (kind === "subs" && lang === "off") return "ready";
  const row = ep.tracks.find((t) => t.kind === kind && t.lang === lang);
  return row?.status ?? "none";
}

/** Bölüm başlığı: seçili dil, yoksa İngilizce, yoksa Türkçe, yoksa boş. */
export function episodeTitle(ep: EpisodeRow, lang: Lang): string | null {
  const t = ep.titles.find((x) => x.lang === lang) ?? ep.titles.find((x) => x.lang === "en") ?? ep.titles.find((x) => x.lang === "tr");
  return t?.title ?? null;
}

export function seriesTextOf(s: SeriesRow, lang: Lang): SeriesText {
  return s.text[lang] ?? s.text.en ?? s.text.tr ?? { lang, tagline: null, description: null };
}
