import React from 'react';
import type { MoodState, WorldId } from '../types';

interface FloatingMascotProps {
  world: WorldId;
  mood: MoodState;
  onClick: () => void;
}

export const FloatingMascot: React.FC<FloatingMascotProps> = ({ world, mood, onClick }) => {
  const accent =
    mood === 'angry'
      ? '#EF4444'
      : world === 'arabic'
        ? '#14B8A6'
        : world === 'pixel'
          ? '#F97316'
          : world === 'anime'
            ? '#A855F7'
            : '#EC4899';

  const statusText =
    mood === 'angry'
      ? 'أطعم رفيقي ليهدأ!'
      : mood === 'love'
        ? 'أحبك يا صديقي ♥'
        : 'انقر لتعود لرفيقي';

  return (
    <button
      type="button"
      onClick={onClick}
      aria-label="العودة للتفاعل مع مجسم رفيقي ثلاثي الأبعاد"
      className="group fixed bottom-5 right-5 z-40 flex items-center gap-3 rounded-full border border-white/15 bg-[#0D131F]/88 py-2 pl-4 pr-2 shadow-2xl backdrop-blur-xl transition hover:-translate-y-0.5 hover:border-[#D6A24C]/55 sm:bottom-6 sm:right-6"
    >
      {/* Cute mini animated Rafiqi avatar */}
      <div
        className="animate-float-gentle relative flex h-12 w-12 items-center justify-center rounded-full border border-white/20"
        style={{
          background: `radial-gradient(circle at 30% 25%, ${accent}55, #0B1019 72%)`,
          boxShadow: `0 0 22px -6px ${accent}`,
        }}
      >
        <svg viewBox="0 0 64 64" className="h-10 w-10">
          {/* Device mini silhouette */}
          <rect x="12" y="14" width="40" height="36" rx="10" fill="#18202E" stroke={accent} strokeWidth="2.4" />
          {/* Screen face */}
          <rect x="17" y="19" width="30" height="24" rx="5" fill="#0B111C" />
          {/* Eyes */}
          {mood === 'angry' ? (
            <>
              <path d="M22 28 L29 31" stroke="#F87171" strokeWidth="2.8" strokeLinecap="round" />
              <path d="M42 28 L35 31" stroke="#F87171" strokeWidth="2.8" strokeLinecap="round" />
              <circle cx="26" cy="33" r="1.8" fill="#F87171" />
              <circle cx="38" cy="33" r="1.8" fill="#F87171" />
            </>
          ) : mood === 'love' ? (
            <>
              <text x="26" y="34" textAnchor="middle" fontSize="10" fill="#FB7185">♥</text>
              <text x="38" y="34" textAnchor="middle" fontSize="10" fill="#FB7185">♥</text>
            </>
          ) : (
            <>
              <circle cx="26" cy="30" r="2.8" fill="#F5F2EA" />
              <circle cx="38" cy="30" r="2.8" fill="#F5F2EA" />
              <path d="M27 36 Q32 40 37 36" fill="none" stroke="#F0C77B" strokeWidth="2.2" strokeLinecap="round" />
            </>
          )}
          {/* Waving little hand */}
          <g className="animate-wave-hand">
            <circle cx="53" cy="26" r="5" fill="#F0C77B" stroke="#090D16" strokeWidth="1.5" />
          </g>
        </svg>
        <span
          className="absolute -bottom-0.5 -left-0.5 h-3 w-3 rounded-full border-2 border-[#0D131F]"
          style={{ backgroundColor: accent }}
        />
      </div>

      <div className="hidden text-right sm:block">
        <div className="text-xs font-extrabold text-[#F5F2EA]">رفيقي متصل</div>
        <div className="text-[11px] font-medium text-[#94A3B8] transition group-hover:text-[#F0C77B]">
          {statusText}
        </div>
      </div>
    </button>
  );
};
