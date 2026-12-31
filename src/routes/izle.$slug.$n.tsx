import { speechOf } from "@/lib/genres";
import { useAnimationAccess } from "@/components/AnimationSubscribe";
import { ownsSeries, SNOOZE_SLUG } from "@/lib/animations";
import { createFileRoute, Link, notFound, useNavigate } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { countWatch } from "@/lib/watchCount";
import { ArrowLeft, X, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { AppShell } from "@/components/AppShell";
import { episodeListQuery, seriesListQuery, signedUrl, trackStatus, episodeTitle } from "@/lib/catalog";
import { DoorChoice } from "@/components/DoorChoice";
import { doorsFor } from "@/lib/doors";
import { FREE_EPISODES } from "@/lib/data";
import { markWatched } from "@/lib/progress";
import { useAppState } from "@/lib/store";
import { useT, LANG_NAMES, LANGS, SUB_LANGS, SUB_NAMES, type Lang, type SubLang } from "@/lib/i18n";
import { supabase } from "@/integrations/supabase/client";
import { canPlay, hasEpisodeAccess, nextPlayable } from "@/lib/playback";
import { ads } from "@/lib/ads";
import { offline } from "@/lib/offline";
import { BUNDLED_POSTERS } from "@/lib/posters";

/** Android WebView, afişi olmayan videoda gri bir "oynat" resmi gösterir; bunu önlemek için boş afiş. */
const BLANK_POSTER = "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7";

export const Route = createFileRoute("/izle/$slug/$n")({
  loader: async ({ context, params }) => {
    const list = await context.queryClient.ensureQueryData(seriesListQuery);
    const s = list.find((x) => x.slug === params.slug);
    if (!s) throw notFound();
    await context.queryClient.ensureQueryData(episodeListQuery(s.id, s.slug));
    return { id: s.id, slug: s.slug, n: Number(params.n) };
  },
  component: Player,
});

export function Player() {
  const { id, slug, n } = Route.useLoaderData();
  const { data: eps } = useSuspenseQuery(episodeListQuery(id, slug));
  const { state, user, update } = useAppState();
  const { t, lang } = useT();
  const nav = useNavigate();
  const video = useRef<HTMLVideoElement>(null);
  const audio = useRef<HTMLAudioElement>(null);
  const [src, setSrc] = useState<string | null>(null);
  const [subSrc, setSubSrc] = useState<string | null>(null);
  const [audioSrc, setAudioSrc] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  const [buffering, setBuffering] = useState(true);
  const [retry, setRetry] = useState(0);
  const [autoplay, setAutoplay] = useState(() => localStorage.getItem("amc-autoplay") !== "false");
  const [countdown, setCountdown] = useState<number | null>(null);
  const [doorsOpen, setDoorsOpen] = useState(false);
  const doors = doorsFor(slug, n);
  // Dikey bölümler ekranı uygulamanın içinde tam kaplar. Telefonun kendi tam ekranı bölüm
  // değişirken kapanıp videoyu küçülttüğü için kullanılmaz; böylece bölümler arasında boyut değişmez.
  const [tall, setTall] = useState(slug === SNOOZE_SLUG);
  const owned = ownsSeries(slug, state.seasonOwned, useAnimationAccess());
  const ep = eps.find((e) => e.n === n);
  const speech = speechOf(slug);
  const audioLangs = LANGS.filter((l) => ep?.tracks.some((x) => x.kind === "audio" && x.lang === l && x.status === "ready" && x.url));
  const next = nextPlayable(eps, n);
  const allowed = !!ep && hasEpisodeAccess(ep, state.unlocked, FREE_EPISODES, owned);
  const completed = useRef(false);
  const seek = useRef(0);
  const mutedFallback = useRef(false);
  const updateRef = useRef(update);
  updateRef.current = update;
  const tr = (a: string, b: string) => lang === "tr" ? a : b;

  // İzlenme sayacı: izin verilen bölüm açıldığında bir kez sayılır.
  useEffect(() => {
    if (!allowed) return;
    countWatch(slug, n);
    // Ana ekrandaki ilerleme çizgisi için.
    markWatched(slug, n, Date.now(), eps.length);
  }, [allowed, slug, n, eps.length]);

  useEffect(() => {
    let live = true;
    let subBlob: string | null = null;
    let timer: ReturnType<typeof setTimeout>;
    setSrc(null); setSubSrc(null); setAudioSrc(null); setFailed(false); setBuffering(true); setCountdown(null); setDoorsOpen(false);
    completed.current = false;
    mutedFallback.current = false;
    seek.current = ep ? state.resume[ep.id] ?? 0 : 0;
    if (!canPlay(ep) || !allowed) return;
    const current = ep;
    const load = async () => {
      // İndirilmiş bölüm: cihazdaki dosyalarla, internet olmadan oynar.
      const local = offline.get(current.id);
      if (local) {
        setSrc(offline.src(local.video));
        if (local.audio) setAudioSrc(offline.src(local.audio));
        const saved = local.subs?.[state.subLang];
        if (saved) {
          try {
            subBlob = URL.createObjectURL(new Blob([await (await fetch(offline.src(saved))).text()], {type:"text/vtt"}));
            if (live) setSubSrc(subBlob); else URL.revokeObjectURL(subBlob);
          } catch { /* altyazı okunamadı: video altyazısız oynar */ }
        }
        return;
      }
      try {
        const url = await signedUrl("videos", current.video_url);
        if (!url) throw new Error("video unavailable");
        if (!live) return;
        setSrc(url);
        // Seçilen dilde dublaj yoksa orijinal Türkçe sesle devam edilir (video dosyası konuşma içermez).
        const readyDub = (lang: string) => current.tracks.find(x => x.kind === "audio" && x.lang === lang && x.status === "ready" && x.url);
        const dub = readyDub(state.audioLang) ?? readyDub("tr");
        if (dub) {
          const au = await signedUrl("videos", dub.url);
          if (live) setAudioSrc(au);
        }
        const sub = current.tracks.find(x => x.kind === "subs" && x.lang === state.subLang && x.status === "ready" && x.url);
        if (sub) {
          const su = await signedUrl("videos", sub.url);
          if (su) {
            const r = await fetch(su);
            if (!r.ok) throw new Error("subtitle unavailable");
            subBlob = URL.createObjectURL(new Blob([await r.text()], {type:"text/vtt"}));
            if (live) setSubSrc(subBlob); else URL.revokeObjectURL(subBlob);
          }
        }
      } catch { if (live) setFailed(true); }
    };
    timer = setTimeout(() => { if (live && !video.current?.readyState) setFailed(true); }, 30000);
    void load();
    return () => { live = false; clearTimeout(timer); if (subBlob) URL.revokeObjectURL(subBlob); };
  }, [ep?.id, allowed, retry, state.audioLang, state.subLang]);

  useEffect(() => {
    let live = true;
    if (!ep || !user || !allowed) return;
    void supabase.from("user_progress").select("position_sec, completed").eq("user_id", user.id).eq("episode_id", ep.id).maybeSingle().then(({data}) => {
      if (live && data && !data.completed && data.position_sec > 5) {
        seek.current = data.position_sec;
        const v = video.current;
        if (v && v.readyState && v.currentTime < 1 && v.duration > seek.current) v.currentTime = seek.current;
      }
    });
    return () => { live = false; };
  }, [ep?.id, user?.id, allowed]);

  const save = (done = false) => {
    const v = video.current;
    if (!v || !ep || !allowed || (v.currentTime < 1 && !done)) return;
    if (done) completed.current = true;
    const position = completed.current ? 0 : Math.floor(v.currentTime);
    updateRef.current(s => ({...s, lastWatched:{slug,n}, resume:{...s.resume,[ep.id]:position}}));
    if (user) void supabase.from("user_progress").upsert({user_id:user.id,episode_id:ep.id,position_sec:Math.floor(v.currentTime),completed:completed.current},{onConflict:"user_id,episode_id"});
  };
  const saveRef = useRef(save); saveRef.current = save;
  useEffect(() => {
    const timer = setInterval(() => saveRef.current(), 5000);
    const hide = () => { if (document.visibilityState === "hidden") saveRef.current(); };
    document.addEventListener("visibilitychange", hide);
    return () => { clearInterval(timer); document.removeEventListener("visibilitychange", hide); saveRef.current(); };
  }, [ep?.id]);

  const goNext = () => {
    setCountdown(null);
    if (!next) return;
    if (!hasEpisodeAccess(next, state.unlocked, FREE_EPISODES, owned)) {
      toast.info(t("locked_ep"));
      void nav({to:"/dizi/$slug",params:{slug}});
      return;
    }
    void nav({to:"/izle/$slug/$n",params:{slug,n:String(next.n)}});
  };
  useEffect(() => {
    if (countdown === null || !autoplay) return;
    if (countdown <= 0) { goNext(); return; }
    const timer = setTimeout(() => setCountdown(v => v === null ? null : v - 1),1000);
    return () => clearTimeout(timer);
  }, [countdown, autoplay]);

  const syncAudio = () => {
    const v=video.current, a=audio.current;
    if (!v || !a) return;
    if (Math.abs(a.currentTime-v.currentTime)>0.35) a.currentTime=v.currentTime;
    a.playbackRate=v.playbackRate;
    a.volume=v.volume;
    if (v.paused) a.pause(); else void a.play().catch(() => {
      v.pause(); setAudioSrc(null); toast.info(tr("Dublaj başlatılamadı. Mevcut sesle devam edebilirsiniz.","Dubbing could not start. Continue with the original audio."));
    });
  };

  return <AppShell>
    <header className="flex items-center gap-3 px-5 pt-6">
      <Link to="/dizi/$slug" params={{slug}} className="rounded-full glass p-2" aria-label={t("back")}><ArrowLeft className="h-5 w-5"/></Link>
      <h1 className="text-base font-bold">{ep ? episodeTitle(ep,lang) ?? `${t("episode")} ${n}` : t("draft_ep")}</h1>
    </header>
    {!canPlay(ep) ? <p className="m-5 rounded-2xl bg-card p-5">{t("draft_ep_note")}</p> : !allowed ?
      <p className="m-5 rounded-2xl bg-card p-5">{t("locked_ep")} <Link to="/dizi/$slug" params={{slug}} className="text-primary underline">{t("back")}</Link></p> : <>
      <div data-tall={tall ? "true" : undefined} className={tall ? "fixed inset-0 z-[60] flex items-center justify-center bg-black" : "relative mx-5 mt-4 overflow-hidden rounded-2xl bg-black"}>
        {tall && <Link to="/dizi/$slug" params={{slug}} className="absolute right-4 top-[max(1rem,env(safe-area-inset-top))] z-10 rounded-full glass p-2" aria-label={t("back")}><X className="h-6 w-6"/></Link>}
        {failed ? <div className="grid aspect-video place-content-center gap-4 p-5 text-center">
          <p role="alert">{tr("Video yüklenemedi. İnternet bağlantınızı kontrol edin.","Video could not load. Check your connection.")}</p>
          <button className="rounded-full bg-primary p-3" onClick={() => setRetry(v=>v+1)}>{tr("Yeniden dene","Try again")}</button>
        </div> : src ? <>
          <video key={"v:"+retry} ref={video} src={src} controls autoPlay playsInline preload="auto" poster={BUNDLED_POSTERS[slug] ?? BLANK_POSTER} className={tall ? "h-[100dvh] w-full bg-black object-contain" : "aspect-video w-full"}
            {...(tall ? { controlsList: "nofullscreen noremoteplayback", disablePictureInPicture: true } : {})}
            onLoadedMetadata={e=>{const el=e.currentTarget;if(el.videoWidth&&el.videoHeight)setTall(el.videoHeight>el.videoWidth);setFailed(false);setBuffering(false);if(seek.current>5 && seek.current<e.currentTarget.duration)e.currentTarget.currentTime=seek.current;}}
            onError={()=>setFailed(true)} onWaiting={()=>setBuffering(true)} onPlaying={()=>setBuffering(false)} onCanPlay={e=>{setBuffering(false);const v=e.currentTarget;if(v&&!mutedFallback.current){void v.play().catch(()=>{mutedFallback.current=true;v.muted=true;void v.play().catch(()=>{});});}}}
            onPlay={syncAudio} onPause={()=>{audio.current?.pause();save();}} onSeeking={syncAudio} onTimeUpdate={syncAudio} onRateChange={syncAudio} onVolumeChange={syncAudio}
            onEnded={()=>{audio.current?.pause();save(true); void ads.atEpisodeEnd(); if(doors){setDoorsOpen(true);}else if(next && autoplay)setCountdown(3);}}
          >{subSrc && <track kind="subtitles" src={subSrc} srcLang={state.subLang} label={SUB_NAMES[state.subLang as SubLang]} default/>}</video>
          {buffering && <div className="pointer-events-none absolute inset-0 grid place-items-center bg-black/50"><Loader2 className="h-10 w-10 animate-spin text-white"/></div>}
        </> : <div className={tall ? "grid h-[100dvh] w-full place-items-center" : "grid aspect-video place-items-center"}><Loader2 className="h-8 w-8 animate-spin text-white"/></div>}
        {audioSrc && <audio ref={audio} src={audioSrc} preload="auto" onError={()=>{setAudioSrc(null);toast.info(tr("Dublaj yüklenemedi; mevcut ses kullanılacak.","Dubbing unavailable; using original audio."));}}/>}
        {doors && doorsOpen && <DoorChoice key={`${slug}-${n}`} doors={doors} tr={tr} subLang={state.subLang} autoplay={autoplay} muted={video.current?.muted ?? false} volume={video.current?.volume ?? 1} onNext={next ? goNext : undefined} onClose={()=>setDoorsOpen(false)}/>}
        {countdown !== null && <div className="absolute inset-x-0 bottom-0 flex items-center justify-between bg-background/90 p-3">
          <p className="text-xs">{t("next_in",{n:countdown})}</p>
          <button onClick={goNext} className="rounded-full bg-primary p-2 text-xs">{t("watch_now")}</button>
          <button onClick={()=>setCountdown(null)} aria-label={t("cancel_next")}><X/></button>
        </div>}
      </div>
      {/* Ses dili yalnızca birden çok seslendirme varsa seçilir; yoksa dizinin konuşma dili yazar. Sözsüz dizide ikisi de yoktur. */}
      {speech && <div className="mx-5 mt-3 grid grid-cols-2 gap-3">
        {audioLangs.length > 1 ? <label className="block"><span className="text-xs font-semibold text-muted-foreground">{t("audio_lang")}</span>
          <select aria-label={t("audio_lang")} value={state.audioLang} onChange={e=>{const v=e.target.value as Lang;update(s=>({...s,audioLang:v}));}} className="mt-1 w-full rounded-2xl border bg-card px-3 py-2 text-sm">
            {audioLangs.map(l=><option key={l} value={l}>{LANG_NAMES[l]}</option>)}
          </select></label> : <div><span className="text-xs font-semibold text-muted-foreground">{t("audio_lang")}</span>
          <p className="mt-1 rounded-2xl border bg-card px-3 py-2 text-sm">{LANG_NAMES[speech]}</p></div>}
        <label className="block"><span className="text-xs font-semibold text-muted-foreground">{t("sub_lang")}</span>
          <select aria-label={t("sub_lang")} value={state.subLang} onChange={e=>{const v=e.target.value as SubLang|"off";update(s=>({...s,subLang:v}));}} className="mt-1 w-full rounded-2xl border bg-card px-3 py-2 text-sm">
            <option value="off">{t("sub_off")}</option>
            {SUB_LANGS.map(l=><option key={l} value={l}>{SUB_NAMES[l]}</option>)}
          </select></label>
      </div>}
      {speech && state.subLang!=="off" && trackStatus(ep,"subs",state.subLang)!=="ready" && <p className="mx-5 mt-3 text-xs text-muted-foreground">{t("sub_missing",{lang:SUB_NAMES[state.subLang]})}</p>}
      <label className="m-5 flex items-center gap-3 rounded-2xl bg-card p-4 text-sm"><input type="checkbox" checked={autoplay} onChange={e=>{setAutoplay(e.target.checked);localStorage.setItem("amc-autoplay",String(e.target.checked));setCountdown(null);}}/>{t("autoplay")}</label>
      {next && <button onClick={goNext} className="mx-5 rounded-full bg-primary px-5 py-3">{t("episode")} {next.n} · {t("watch_now")}</button>}
      {!next && <p className="m-5 text-sm text-muted-foreground">{tr("Şu anda başka yayımlanmış bölüm yok.","No further published episode is available.")}</p>}
    </>}
    <button onClick={()=>{void nav({to:"/"});void ads.atSeriesEnd();}} className="m-5 rounded-full bg-secondary p-3 text-sm">{tr("Diğer dizileri keşfet","Explore other series")}</button>
  </AppShell>;
}
