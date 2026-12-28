import { useT } from "@/lib/i18n";
import { s } from "@/lib/phrases";

/** Seçilen uygulama dilindeki metin; dil seçilmemişse İngilizce. */
export function Bi({ en, tr }: { en: string; tr: string; className?: string }) {
  useT();
  return <>{s(tr, en)}</>;
}
