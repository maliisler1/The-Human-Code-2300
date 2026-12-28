import { useEffect, useState } from "react";

/** "Listem": kullanıcının kaydettiği diziler; yalnızca bu cihazda saklanır. */
const KEY = "amc.list.v1";
const EVENT = "amc-list";

function read(): string[] {
  try {
    const v: unknown = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    return Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : [];
  } catch {
    return [];
  }
}

export function useMyList() {
  const [list, setList] = useState<string[]>([]);
  useEffect(() => {
    const sync = () => setList(read());
    sync();
    window.addEventListener(EVENT, sync);
    return () => window.removeEventListener(EVENT, sync);
  }, []);
  const toggle = (slug: string) => {
    const now = read();
    const next = now.includes(slug) ? now.filter((x) => x !== slug) : [slug, ...now];
    try {
      localStorage.setItem(KEY, JSON.stringify(next));
    } catch {
      return;
    }
    window.dispatchEvent(new Event(EVENT));
  };
  return { list, toggle };
}
