import { useEffect, useRef, type ReactNode } from "react";

/** Kare kare kayan şerit: 3 saniyede bir sıradaki karta geçer; kullanıcı dokununca bir süre durur. */
export function AutoStrip({ children, className = "" }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const holdUntil = useRef(0);
  useEffect(() => {
    const id = setInterval(() => {
      const el = ref.current;
      const first = el?.firstElementChild as HTMLElement | null | undefined;
      if (!el || !first || document.hidden || Date.now() < holdUntil.current) return;
      const max = el.scrollWidth - el.clientWidth;
      if (max <= 1) return;
      // Sağdan sola dillerde kaydırma konumu eksiye doğru ilerler.
      const dir = getComputedStyle(el).direction === "rtl" ? -1 : 1;
      const step = first.offsetWidth + (parseFloat(getComputedStyle(el).columnGap) || 0);
      const at = Math.abs(el.scrollLeft);
      el.scrollTo({ left: at >= max - 4 ? 0 : dir * (at + step), behavior: "smooth" });
    }, 3000);
    return () => clearInterval(id);
  }, []);
  const hold = () => { holdUntil.current = Date.now() + 8000; };
  return (
    <div ref={ref} onPointerDown={hold} onTouchStart={hold} onTouchMove={hold} onWheel={hold} className={`flex snap-x snap-mandatory overflow-x-auto ${className}`}>
      {children}
    </div>
  );
}
