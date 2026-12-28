import { useAnimationAccess } from "@/components/AnimationSubscribe";
import { refreshSubscription } from "@/lib/animations";
import { push } from "@/lib/push";
import { getAgeGroup, subscribeAgeGroup } from "@/lib/age";
import { Link, useLocation } from "@tanstack/react-router";
import { Hop as Home, User, Crown, Languages, ShieldCheck, Gamepad2, Gift, Heart, Sparkles } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { useAppState } from "@/lib/store";
import { useT, detectDeviceLang, LANG_NAMES, RTL, translate, type Lang } from "@/lib/i18n";

import { s } from "@/lib/phrases";
import { Bi } from "@/components/Bi";
import { Splash } from "@/components/Splash";
import { AgeGate } from "@/components/AgeGate";
import { BrandLogo } from "@/components/BrandLogo";
import { ads } from "@/lib/ads";
import { season } from "@/lib/season";

let seasonChecked = false;

export function TokenBadge() {
  const { state, user, isAdmin } = useAppState();
  const { t } = useT();
  const subscribed = useAnimationAccess().owned;
  return (
    <div className="flex items-center gap-2">
      <Link to="/jeton" className="flex items-center gap-1.5 rounded-full glass border px-3 py-1.5 text-xs font-bold text-gold">
        <Crown className="h-4 w-4" /> {state.seasonOwned || subscribed ? "✓" : t("nav_season")}
      </Link>
      {isAdmin && (
        <Link to="/yonetim" className="rounded-full glass border p-2 text-primary" aria-label="Yönetim">
          <ShieldCheck className="h-4 w-4" />
        </Link>
      )}
      <Link to={user ? "/profil" : "/giris"} className="rounded-full glass border p-2" aria-label="Hesabım">
        <User className="h-4 w-4" />
      </Link>
    </div>
  );
}

function LanguageSuggestion() {
  const { state, update, ready } = useAppState();
  const [device, setDevice] = useState<Lang | null>(null);
  useEffect(() => setDevice(detectDeviceLang()), []);
  if (!ready || state.langChosen || !device) return null;
  const name = LANG_NAMES[device];
  const t = (k: string) => translate(device, k, { lang: name });
  const accept = () =>
    update((s) => ({ ...s, uiLang: device, audioLang: device, subLang: "off", langChosen: true }));
  return (
    <div className="fixed inset-0 z-[60] grid place-items-end bg-background/70 p-4 backdrop-blur-sm" dir={RTL.includes(device) ? "rtl" : "ltr"}>
      <div className="mx-auto w-full max-w-md rounded-3xl border bg-card p-6">
        <Languages className="h-6 w-6 text-primary" />
        <h2 className="mt-3 text-lg font-bold">{t("suggest_title")}</h2>
        <p className="mt-1 text-sm text-muted-foreground">{t("suggest_body")}</p>
        <button onClick={accept} className="mt-5 w-full rounded-full bg-neon py-3 text-sm font-bold text-primary-foreground shadow-neon">
          {t("suggest_yes")}
        </button>
        <Link
          to="/ayarlar"
          onClick={() => update((s) => ({ ...s, langChosen: true }))}
          className="mt-2 block w-full rounded-full bg-secondary py-3 text-center text-sm font-semibold"
        >
          {t("suggest_other")}
        </Link>
      </div>
    </div>
  );
}

export function AppShell({ children, brand = true }: { children: ReactNode; brand?: boolean }) {
  const { t, lang } = useT();
  const { state, update, ready, user } = useAppState();
  // Sezonu satın alan ya da animasyon abonesi olan kullanıcıya reklam gösterilmez.
  const subscribed = useAnimationAccess().owned;
  const adFree = state.seasonOwned || subscribed;
  useEffect(() => { void ads.setAdFree(adFree).then(() => ads.start()); }, [adFree]);
  useEffect(() => {
    // Uygulama açılışında Google Play'deki sezon satın almasını bir kez doğrula.
    if (!ready || seasonChecked) return;
    seasonChecked = true;
    void (async () => {
      await refreshSubscription();
      const owned = await season.check();
      if (owned !== null) update((s) => (s.seasonOwned === owned ? s : { ...s, seasonOwned: owned }));
    })();
  }, [ready, update]);
  useEffect(() => {
    // "Yeni bölüm" bildirimi yalnızca 13 yaş ve üstüne sorulur; çocuktan cihaz kaydı alınmaz.
    const tryPush = () => { if (getAgeGroup() === "adult") void push.start(); };
    tryPush();
    return subscribeAgeGroup(tryPush);
  }, []);
  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = RTL.includes(lang) ? "rtl" : "ltr";
  }, [lang]);
  // Ana sayfanın başlığı (logo + arama) kendi içinde; diğer bütün sayfalarda logo en üstte durur.
  const home = useLocation().pathname === "/";
  const nav = [
    { to: "/", en: "Home", tr: "Ana Sayfa", icon: Home },
    { to: "/senin-icin", en: "For You", tr: "Senin İçin", icon: Sparkles },
    { to: "/listem", en: "My List", tr: "Listem", icon: Heart },
    { to: "/oduller", en: "Rewards", tr: "Ödüller", icon: Gift },
    { to: "/oyun", en: "Games", tr: "Oyunlar", icon: Gamepad2 },
    { to: user ? "/profil" : "/giris", en: "Profile", tr: "Profil", icon: User },
  ] as const;
  return (
    <div className="mx-auto min-h-screen max-w-md bg-background app-safe-top app-ad-space">
      {!home && brand && (
        <div className="app-brand-bar bg-background/95 px-4 pb-2 backdrop-blur">
          <Link to="/" className="flex w-fit" aria-label="AI Multiverse Cinema">
            <BrandLogo />
          </Link>
        </div>
      )}
      {children}
      {/* Dil seçeneği: her sayfanın en altında. */}
      <div className="flex justify-center px-4 pb-2 pt-6">
        <Link to="/ayarlar" className="flex items-center gap-2 rounded-full border border-gold/40 px-5 py-2 text-sm font-bold text-gold">
          <Languages className="h-4 w-4" /> <span className="text-center"><Bi en="Subtitles & Language" tr="Altyazı ve Dil" />: {LANG_NAMES[lang]}</span>
        </Link>
      </div>
      <AgeGate />
      <Splash />
      <nav className="fixed inset-x-0 bottom-0 z-50 mx-auto max-w-md glass border-t app-safe-bottom app-ad-nav">
        <div className="grid grid-cols-6">
          {nav.map(({ to, en, tr, icon: Icon }) => (
            <Link
              key={to}
              to={to}
              activeOptions={{ exact: true }}
              className="flex flex-col items-center gap-1 py-3 text-center text-[10px] leading-tight text-muted-foreground data-[status=active]:text-primary"
            >
              <Icon className="h-5 w-5" />
              <span><Bi en={en} tr={tr} /></span>
            </Link>
          ))}
        </div>
      </nav>
      <LanguageSuggestion />
    </div>
  );
}
