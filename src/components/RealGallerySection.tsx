import React, { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Expand, Sparkles, X } from 'lucide-react';
import { REAL_SCREENS, type RealScreenItem } from '../types';
import { piezo } from '../audio/piezoAudio';

interface RealGallerySectionProps {
  onTryOn3D: (item: RealScreenItem) => void;
}

type GalleryFilter = 'all' | 'worlds' | 'system';

const DeviceMockupFrame: React.FC<{ src: string; alt: string; compact?: boolean }> = ({ src, alt, compact }) => (
  <div
    className={`relative rounded-[20px] bg-gradient-to-b from-[#1C2230] via-[#10141D] to-[#0B0E15] shadow-[0_22px_50px_-18px_rgba(0,0,0,0.88)] ${
      compact ? 'p-2.5 sm:p-3' : 'p-3 sm:p-4'
    }`}
    style={{
      border: '1px solid rgba(214, 162, 76, 0.36)',
      boxShadow:
        'inset 0 1px 0 rgba(255,255,255,0.12), inset 0 0 0 1px rgba(0,0,0,0.4), 0 22px 46px -18px rgba(0,0,0,0.88)',
    }}
  >
    {/* Subtle side stylus accent */}
    <span className="absolute -left-[3px] top-1/2 h-14 w-[3px] -translate-y-1/2 rounded-full bg-gradient-to-b from-[#F0C77B] via-[#D6A24C] to-[#8C611B] opacity-75" />
    {/* Subtle top LED status bar accent */}
    <span className="absolute right-2.5 top-2 h-1.5 w-1.5 rounded-full bg-[#14B8A6] shadow-[0_0_8px_#14B8A6]" />

    {/* 4-bar brass bezel framing crisp real PNG screen */}
    <div className="overflow-hidden rounded-[12px] border-[2.5px] border-[#D6A24C]/85 bg-[#05080D] p-[1px]">
      <img
        src={src}
        alt={alt}
        className="aspect-[4/3] w-full rounded-[9px] object-cover object-center transition duration-500 group-hover:scale-[1.02]"
        style={{ imageRendering: 'pixelated' }}
        loading="lazy"
      />
    </div>
  </div>
);

export const RealGallerySection: React.FC<RealGallerySectionProps> = ({ onTryOn3D }) => {
  const [filter, setFilter] = useState<GalleryFilter>('all');
  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  const visibleItems =
    filter === 'all' ? REAL_SCREENS : REAL_SCREENS.filter((s) => s.category === filter);

  const activeScreen = activeIndex !== null ? visibleItems[activeIndex] ?? null : null;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (activeIndex === null) return;
      if (e.key === 'Escape') setActiveIndex(null);
      if (e.key === 'ArrowLeft') setActiveIndex((i) => (i === null ? null : (i + 1) % visibleItems.length));
      if (e.key === 'ArrowRight') {
        setActiveIndex((i) => (i === null ? null : (i - 1 + visibleItems.length) % visibleItems.length));
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [activeIndex, visibleItems.length]);

  const filters: { id: GalleryFilter; label: string; count: number }[] = [
    { id: 'all', label: 'الكل', count: REAL_SCREENS.length },
    { id: 'worlds', label: 'العوالم الأربعة', count: REAL_SCREENS.filter((s) => s.category === 'worlds').length },
    { id: 'system', label: 'الإنتاجية والنظام', count: REAL_SCREENS.filter((s) => s.category === 'system').length },
  ];

  return (
    <div id="real-gallery" className="mb-16">
      <div className="mb-6 flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
        <div>
          <div className="mb-2 inline-flex items-center gap-2 rounded-full border border-[#D6A24C]/40 bg-[#D6A24C]/12 px-3 py-1 text-[11px] font-bold text-[#F0C77B]">
            <Sparkles className="h-3.5 w-3.5" />
            <span>16 شاشة حقيقية · إصدار V1.1</span>
          </div>
          <h3 className="text-2xl font-black tracking-tight text-[#F5F2EA] sm:text-3xl lg:text-4xl">
            معرض شاشات نواة · رفيقي V1.1
          </h3>
          <p className="mt-2 max-w-2xl text-xs leading-relaxed text-[#94A3B8] sm:text-sm">
            لقطات أصلية مباشرة من فيرموير الجهاز معروضة داخل إطار نواة الأسود والذهبي — اضغط على أي لقطة للتكبير أو لتجربتها فوراً على المجسم ثلاثي الأبعاد.
          </p>
        </div>

        {/* Fast category filter tabs */}
        <div className="no-scrollbar flex items-center gap-2 overflow-x-auto pb-1">
          {filters.map((f) => {
            const active = filter === f.id;
            return (
              <button
                key={f.id}
                type="button"
                onClick={() => {
                  setFilter(f.id);
                  setActiveIndex(null);
                  piezo.playTick();
                }}
                className={`flex shrink-0 items-center gap-2 rounded-full border px-4 py-2 text-xs font-bold transition ${
                  active
                    ? 'border-[#F0C77B] bg-[#D6A24C] text-[#090C12] shadow-lg shadow-[#D6A24C]/25'
                    : 'border-white/12 bg-white/5 text-[#CBD5E1] hover:border-white/25 hover:text-[#F5F2EA]'
                }`}
              >
                <span>{f.label}</span>
                <span
                  className={`font-mono-spec rounded-full px-1.5 py-0.5 text-[10px] ${
                    active ? 'bg-black/20 text-[#090C12]' : 'bg-white/10 text-[#94A3B8]'
                  }`}
                >
                  {f.count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Horizontal snap carousel on mobile, spacious grid on tablet/desktop */}
      <div className="no-scrollbar -mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-3 sm:mx-0 sm:grid sm:grid-cols-2 sm:overflow-visible sm:px-0 sm:pb-0 lg:grid-cols-3 xl:grid-cols-4">
        {visibleItems.map((screen, idx) => (
          <div
            key={screen.id}
            className="glass-panel group flex w-[80vw] max-w-[300px] shrink-0 snap-center flex-col justify-between rounded-3xl p-3.5 transition duration-300 hover:-translate-y-1 hover:border-[#D6A24C]/45 sm:w-auto sm:max-w-none"
          >
            <div>
              <button
                type="button"
                onClick={() => {
                  setActiveIndex(idx);
                  piezo.playTick();
                }}
                className="relative block w-full text-right focus:outline-none"
                aria-label={`تكبير شاشة: ${screen.titleAr}`}
              >
                <DeviceMockupFrame src={screen.src} alt={screen.titleAr} compact />
                <span className="absolute bottom-2.5 left-2.5 flex h-8 w-8 items-center justify-center rounded-xl border border-white/20 bg-[#080C14]/82 text-[#F5F2EA] opacity-90 backdrop-blur-md transition group-hover:border-[#F0C77B] group-hover:text-[#F0C77B]">
                  <Expand className="h-3.5 w-3.5" />
                </span>
              </button>

              <div className="mt-3.5 px-1">
                <div className="flex items-center justify-between gap-2">
                  <h4 className="truncate text-sm font-black text-[#F5F2EA]">{screen.titleAr}</h4>
                  <span className="shrink-0 rounded-full border border-[#D6A24C]/30 bg-[#D6A24C]/10 px-2 py-0.5 text-[10px] font-bold text-[#F0C77B]">
                    {screen.tagAr}
                  </span>
                </div>
                <p className="mt-1.5 line-clamp-2 text-[11px] leading-relaxed text-[#94A3B8]">
                  {screen.captionAr}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                onTryOn3D(screen);
                piezo.playSwitchWorld();
              }}
              className="mt-3.5 flex w-full items-center justify-between rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-[11px] font-bold text-[#E2E8F0] transition hover:border-[#F0C77B]/55 hover:bg-[#D6A24C]/14 hover:text-[#F0C77B]"
            >
              <span>عرضها على المجسم الـ 3D</span>
              <span>←</span>
            </button>
          </div>
        ))}
      </div>

      {/* Lightbox Modal with Prev/Next navigation */}
      {activeScreen && activeIndex !== null && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center bg-black/88 p-4 backdrop-blur-md"
          onClick={() => setActiveIndex(null)}
          role="dialog"
          aria-modal="true"
        >
          <div
            className="glass-panel relative max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-3xl p-4 sm:p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between gap-3">
              <div>
                <span className="font-mono-spec text-[11px] font-bold text-[#F0C77B]">
                  {activeIndex + 1} / {visibleItems.length}
                </span>
                <h4 className="text-lg font-black text-[#F5F2EA] sm:text-xl">{activeScreen.titleAr}</h4>
              </div>
              <button
                type="button"
                onClick={() => setActiveIndex(null)}
                aria-label="إغلاق المعرض"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-white/20 bg-white/8 text-[#F5F2EA] transition hover:border-[#D6A24C]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="relative">
              <DeviceMockupFrame src={activeScreen.src} alt={activeScreen.titleAr} />
              <button
                type="button"
                onClick={() => setActiveIndex((activeIndex - 1 + visibleItems.length) % visibleItems.length)}
                aria-label="الشاشة السابقة"
                className="absolute right-2 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-white/20 bg-[#080C14]/82 text-[#F5F2EA] backdrop-blur-md transition hover:border-[#F0C77B]"
              >
                <ChevronRight className="h-5 w-5" />
              </button>
              <button
                type="button"
                onClick={() => setActiveIndex((activeIndex + 1) % visibleItems.length)}
                aria-label="الشاشة التالية"
                className="absolute left-2 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-white/20 bg-[#080C14]/82 text-[#F5F2EA] backdrop-blur-md transition hover:border-[#F0C77B]"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-xs leading-relaxed text-[#94A3B8] sm:text-sm">{activeScreen.captionAr}</p>
              <button
                type="button"
                onClick={() => {
                  const chosen = activeScreen;
                  setActiveIndex(null);
                  onTryOn3D(chosen);
                  piezo.playSwitchWorld();
                }}
                className="brass-button shrink-0 rounded-xl px-5 py-2.5 text-xs sm:text-sm"
              >
                عرض على المجسم 3D
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
