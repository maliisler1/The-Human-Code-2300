import { useEffect, useState } from "react";
import { BrandLogo } from "@/components/BrandLogo";

let shown = false;

/** Açılışta kısa süre logomuz görünür (her açılışta bir kez). */
export function Splash() {
  const [visible, setVisible] = useState(!shown);
  useEffect(() => {
    if (!visible) return;
    shown = true;
    const t = setTimeout(() => setVisible(false), 1600);
    return () => clearTimeout(t);
  }, [visible]);
  if (!visible) return null;
  return (
    <div className="fixed inset-0 z-[100] grid place-items-center bg-background" onClick={() => setVisible(false)}>
      <BrandLogo className="scale-150" />
    </div>
  );
}
