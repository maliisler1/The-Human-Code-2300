import { X } from "lucide-react";
import { useAppState } from "@/lib/store";
import { useT, LANGS, LANG_NAMES, SUB_LANGS, SUB_NAMES, type Lang, type SubLang } from "@/lib/i18n";
import { s } from "@/lib/phrases";

/** Ana ekrandaki dil penceresi: yalnızca uygulama dili ve altyazı dili. */
export function LanguageSheet({ onClose }: { onClose: () => void }) {
  const { state, update } = useAppState();
  const { t, lang } = useT();
  const field = "mt-2 w-full rounded-2xl border border-gold/40 bg-background px-4 py-3 text-base text-foreground outline-none";
  return (
    <div className="fixed inset-0 z-[70] grid place-items-end bg-background/70 backdrop-blur-sm" onClick={onClose}>
      <div className="mx-auto w-full max-w-md rounded-t-3xl border border-gold/40 bg-card p-5 pb-8 app-safe-bottom" onClick={(e) => e.stopPropagation()} role="dialog" aria-label={s("Dil", "Language")}>
        <div className="flex items-center justify-between">
          <h2 className="font-display text-xl font-bold text-gold">{s("Dil", "Language")}</h2>
          <button onClick={onClose} aria-label={s("Kapat", "Close")} className="rounded-full border border-white/15 p-2"><X className="h-4 w-4" /></button>
        </div>
        <label className="mt-4 block">
          <span className="text-sm font-semibold text-muted-foreground">{t("ui_lang")}</span>
          <select value={lang} onChange={(e) => update((st) => ({ ...st, uiLang: e.target.value as Lang, langChosen: true }))} className={field}>
            {LANGS.map((l) => <option key={l} value={l}>{LANG_NAMES[l]}</option>)}
          </select>
        </label>
        <label className="mt-4 block">
          <span className="text-sm font-semibold text-muted-foreground">{t("sub_lang")}</span>
          <select value={state.subLang} onChange={(e) => update((st) => ({ ...st, subLang: e.target.value as SubLang | "off" }))} className={field}>
            <option value="off">{t("sub_off")}</option>
            {SUB_LANGS.map((l) => <option key={l} value={l}>{SUB_NAMES[l]}</option>)}
          </select>
        </label>
        <button onClick={onClose} className="mt-6 w-full rounded-full bg-gold py-3 text-sm font-extrabold text-black">{s("Tamam", "Done")}</button>
      </div>
    </div>
  );
}
