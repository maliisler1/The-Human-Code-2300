import { useSyncExternalStore } from "react";
import { CINEMA_SLUGS, GENRES, NEW_DRAMA_SLUGS, SPEECH } from "@/lib/genres";
import { SERIES_NAMES } from "@/lib/names";

/**
 * Dizi listeleri siteden okunur: yeni dizi siteye eklenince uygulama güncellemesi gerekmeden
 * doğru adıyla ve doğru bölümde görünür. İnternet yoksa son okunan liste, o da yoksa
 * uygulamayla gelen liste kullanılır.
 */
const URL = "https://aimultiversecinema.com/api/public/dizi-listesi";
const KEY = "amc-dizi-listesi-v1";
const listeners = new Set<() => void>();
let revision = 0;

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
const isSlug = (v: unknown): v is string => typeof v === "string" && /^[a-z0-9-]{1,60}$/.test(v);
const slugs = (v: unknown): string[] | null => (Array.isArray(v) && v.length > 0 && v.length <= 500 && v.every(isSlug) ? [...new Set(v)] : null);
const replace = (target: string[], next: string[] | null) => { if (next) target.splice(0, target.length, ...next); };

/** Gelen listeyi doğrulayıp uygular. Bozuk veri hiçbir şeyi değiştirmez. */
export function applySeriesLists(raw: unknown): boolean {
  if (!isObject(raw) || raw["version"] !== 1) return false;
  if (isObject(raw["names"]))
    for (const [slug, n] of Object.entries(raw["names"]))
      if (isSlug(slug) && isObject(n) && typeof n["en"] === "string" && n["en"] && typeof n["tr"] === "string")
        SERIES_NAMES[slug] = { en: n["en"].slice(0, 80), tr: n["tr"].slice(0, 80) };
  if (isObject(raw["genres"])) for (const g of GENRES) replace(g.slugs, slugs(raw["genres"][g.key]));
  replace(CINEMA_SLUGS, slugs(raw["cinema"]));
  replace(NEW_DRAMA_SLUGS, slugs(raw["newDrama"]));
  if (isObject(raw["speech"]))
    for (const [slug, v] of Object.entries(raw["speech"])) if (isSlug(slug) && (v === "tr" || v === null)) SPEECH[slug] = v;
  revision++;
  listeners.forEach((fn) => fn());
  return true;
}

/** Uygulama açılırken bir kez çağrılır: önce son okunan liste, ardından sitedeki güncel liste. */
export async function loadSeriesLists() {
  let cached = "";
  try {
    cached = localStorage.getItem(KEY) ?? "";
    if (cached) applySeriesLists(JSON.parse(cached));
  } catch { /* bozuk ya da kapalı depolama: uygulamayla gelen liste kalır */ }
  try {
    const res = await fetch(URL);
    if (!res.ok) return;
    const text = await res.text();
    if (text !== cached && applySeriesLists(JSON.parse(text))) localStorage.setItem(KEY, text);
  } catch { /* internet yok: eldeki liste kullanılır */ }
}

/** Liste güncellenince ekranı yeniler. */
export function useSeriesLists() {
  return useSyncExternalStore((fn) => { listeners.add(fn); return () => { listeners.delete(fn); }; }, () => revision, () => 0);
}
