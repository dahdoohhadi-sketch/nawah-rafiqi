import React from 'react';
import { Volume2, VolumeX } from 'lucide-react';

interface NavbarProps {
  muted: boolean;
  onToggleMute: () => void;
  onNavigate: (sectionId: string) => void;
}

export const Navbar: React.FC<NavbarProps> = ({ muted, onToggleMute, onNavigate }) => {
  return (
    <header className="fixed inset-x-0 top-0 z-50 px-3 pt-3 sm:px-6 sm:pt-4">
      <nav className="glass-panel mx-auto flex max-w-6xl items-center justify-between rounded-2xl px-4 py-2.5 sm:px-5">
        {/* Brand mark */}
        <button
          type="button"
          onClick={() => onNavigate('studio')}
          className="flex items-center gap-2.5 text-right focus:outline-none"
        >
          <span className="relative flex h-9 w-9 items-center justify-center rounded-xl border border-[#D6A24C]/45 bg-[#D6A24C]/12">
            <span className="h-3.5 w-3.5 rounded-[4px] border-2 border-[#F0C77B]" />
            <span className="absolute -bottom-0.5 -right-0.5 h-2 w-2 rounded-full bg-[#14B8A6]" />
          </span>
          <div className="leading-tight">
            <div className="text-sm font-black tracking-tight text-[#F5F2EA] sm:text-base">
              نواة · رفيقي
            </div>
            <div className="font-mono-spec text-[10px] font-semibold text-[#F0C77B]">
              NAWAH V1.1
            </div>
          </div>
        </button>

        {/* Desktop nav links */}
        <div className="hidden items-center gap-6 text-sm font-semibold text-[#94A3B8] md:flex">
          <button
            type="button"
            onClick={() => onNavigate('studio')}
            className="transition hover:text-[#F5F2EA]"
          >
            الاستوديو
          </button>
          <button
            type="button"
            onClick={() => onNavigate('worlds')}
            className="transition hover:text-[#F5F2EA]"
          >
            العوالم
          </button>
          <button
            type="button"
            onClick={() => onNavigate('features')}
            className="transition hover:text-[#F5F2EA]"
          >
            المزايا
          </button>
          <button
            type="button"
            onClick={() => onNavigate('specs')}
            className="transition hover:text-[#F5F2EA]"
          >
            التشريح الهندسي
          </button>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-2 sm:gap-2.5">
          <button
            type="button"
            onClick={onToggleMute}
            aria-label={muted ? 'تشغيل صوت البيزو' : 'كتم صوت البيزو'}
            title={muted ? 'تشغيل صوت البيزو' : 'كتم صوت البيزو'}
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-[#E2E8F0] transition hover:border-[#D6A24C]/45 hover:text-[#F0C77B]"
          >
            {muted ? <VolumeX className="h-4 w-4 text-[#F87171]" /> : <Volume2 className="h-4 w-4 text-[#14B8A6]" />}
          </button>

          <button
            type="button"
            onClick={() => onNavigate('preorder')}
            className="brass-button rounded-xl px-3.5 py-2 text-xs sm:px-5 sm:text-sm"
          >
            احجز نسختك
          </button>
        </div>
      </nav>
    </header>
  );
};
