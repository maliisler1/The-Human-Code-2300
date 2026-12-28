/** Uygulamadaki logo: ejderha gözü + "AI MULTIVERSE / CINEMA" yazısı. */
export function BrandLogo({ className = "" }: { className?: string }) {
  return (
    <span className={`flex items-center gap-2.5 leading-none ${className}`} aria-label="AI Multiverse Cinema">
      <img src="/marka/ejderha.webp" alt="" aria-hidden="true" width={48} height={48} className="h-12 w-12 shrink-0 rounded-full border-2 border-gold object-cover shadow-neon" />
      <span aria-hidden="true">
        <span className="block text-[10px] font-extrabold tracking-[0.45em] text-[#C9B8FF]">AI MULTIVERSE</span>
        <span className="mt-0.5 block text-[22px] font-black tracking-[0.14em] text-gold" style={{ fontFamily: '"Cinzel Decorative", serif' }}>
          CINEMA
        </span>
      </span>
    </span>
  );
}
