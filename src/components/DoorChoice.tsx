import { useEffect, useMemo, useState } from "react";
import { X } from "lucide-react";
import { doorVtt, type Door } from "@/lib/doors";

type Props = {
  doors: [Door, Door];
  tr: (a: string, b: string) => string;
  subLang: string;
  autoplay: boolean;
  muted: boolean;
  volume: number;
  onNext?: (() => void) | undefined;
  onClose: () => void;
};

/** Oynatıcının üstünde açılır; ekran boyutunu ve izleyicinin ses, altyazı, otomatik geçiş ayarlarını değiştirmez. */
export function DoorChoice({ doors, tr, subLang, autoplay, muted, volume, onNext, onClose }: Props) {
  const [open, setOpen] = useState<number | null>(null);
  const [ended, setEnded] = useState(false);
  // Otomatik geçiş açıksa ve kapı seçilmezse sonraki bölüme geçilir.
  const [left, setLeft] = useState(autoplay && onNext ? 10 : null);
  const pick = (i: number) => { setEnded(false); setLeft(null); setOpen(i); };

  useEffect(() => {
    if (left === null) return;
    if (left <= 0) { onNext?.(); return; }
    const timer = setTimeout(() => setLeft(left - 1), 1000);
    return () => clearTimeout(timer);
  }, [left]);

  const cues = open === null ? undefined : doors[open]!.subs[subLang];
  const track = useMemo(() => (cues ? URL.createObjectURL(new Blob([doorVtt(cues)], { type: "text/vtt" })) : null), [cues]);
  useEffect(() => () => { if (track) URL.revokeObjectURL(track); }, [track]);

  return (
    <div className="absolute inset-0 z-[5] flex flex-col items-center justify-center gap-3 overflow-auto bg-black/90 p-4 pt-16">
      {open === null ? (
        <>
          <h2 className="text-center font-display text-lg font-bold text-gold">{tr("Hangi kapıyı açacaksın?", "Which door will you open?")}</h2>
          <div className="grid w-full max-w-sm grid-cols-2 gap-3">
            {doors.map((d, i) => (
              <button key={d.video} onClick={() => pick(i)} className="rounded-2xl bg-primary px-3 py-6 text-sm font-bold">🚪 {tr(d.tr, d.en)}</button>
            ))}
          </div>
          {left !== null && <p className="text-xs text-white/70">{tr(`Sonraki bölüm ${left} sn sonra`, `Next episode in ${left}s`)}</p>}
        </>
      ) : (
        <video key={`${doors[open]!.video}:${track}`} src={doors[open]!.video} autoPlay playsInline controls onEnded={() => setEnded(true)}
          onLoadedMetadata={(e) => { e.currentTarget.muted = muted; e.currentTarget.volume = volume; }} className="min-h-0 w-full flex-1 bg-black object-contain">
          {track && <track kind="subtitles" src={track} srcLang={subLang} default />}
        </video>
      )}
      <div className="flex flex-wrap justify-center gap-3">
        {open !== null && ended && <button onClick={() => pick(1 - open)} className="rounded-full bg-secondary px-4 py-3 text-sm">{tr("Diğer kapıyı dene", "Try the other door")}</button>}
        {onNext && <button onClick={onNext} className="rounded-full bg-primary px-4 py-3 text-sm">{tr("Sonraki bölüm", "Next episode")}</button>}
        <button onClick={onClose} className="rounded-full bg-secondary px-4 py-3 text-sm" aria-label={tr("Kapat", "Close")}><X className="h-4 w-4" /></button>
      </div>
    </div>
  );
}
