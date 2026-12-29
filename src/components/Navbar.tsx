import React, { useEffect, useState } from 'react';
import {
  Box,
  Cpu,
  Globe,
  HelpCircle,
  Home,
  MessageSquareHeart,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import type { MoodState, WorldId } from '../types';

interface NavbarProps {
  muted: boolean;
  onToggleMute: () => void;
  onNavigate: (sectionId: string) => void;
  activeSection: string;
  world: WorldId;
  mood: MoodState;
  screenMode: string;
}

const NAV_ITEMS = [
  { id: 'hero', label: 'الرئيسية والتصوّر 3D', shortLabel: 'الرئيسية', icon: Home },
  { id: 'worlds', label: 'الشاشات والعوالم الأربع', shortLabel: 'الشاشات والعوالم', icon: Globe },
  { id: 'features', label: 'المميزات الأساسية', shortLabel: 'المميزات', icon: Cpu },
  { id: 'architecture', label: 'البنية الهندسية والأبعاد 3D', shortLabel: 'البنية الهندسية', icon: Box },
  { id: 'faq', label: 'الأسئلة الشائعة', shortLabel: 'الأسئلة الشائعة', icon: HelpCircle },
  { id: 'interest', label: 'سجّل اهتمامك', shortLabel: 'سجّل اهتمامك', icon: MessageSquareHeart },
];

export const Navbar: React.FC<NavbarProps> = ({
  muted,
  onToggleMute,
  onNavigate,
  activeSection,
  world,
  mood,
  screenMode,
}) => {
  const [drawerOpen, setDrawerOpen] = useState(false);

  const companionDot =
    screenMode === 'face' && mood === 'angry'
      ? '#EF4444'
      : world === 'arabic'
        ? '#14B8A6'
        : world === 'pixel'
          ? '#F97316'
          : world === 'anime'
            ? '#8664E2'
            : '#EE6094';

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setDrawerOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    document.body.style.overflow = drawerOpen ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [drawerOpen]);

  const handleLinkClick = (id: string) => {
    setDrawerOpen(false);
    onNavigate(id);
  };

  return (
    <>
      <header className="fixed inset-x-0 top-0 z-50 px-3 pt-2.5 sm:px-6 sm:pt-3.5">
        <nav
          className="mx-auto flex max-w-6xl items-center justify-between gap-2 rounded-2xl border border-white/12 px-3 py-2 shadow-[0_18px_50px_-20px_rgba(0,0,0,0.9)] sm:px-5 sm:py-2.5"
          style={{
            backgroundColor: 'rgba(8, 12, 20, 0.92)',
            backdropFilter: 'blur(18px)',
            WebkitBackdropFilter: 'blur(18px)',
          }}
        >
          {/* Right side (RTL start): Hamburger menu + Brand */}
          <div className="flex items-center gap-2 sm:gap-3">
            <button
              type="button"
              onClick={() => setDrawerOpen((prev) => !prev)}
              aria-label={drawerOpen ? 'إغلاق القائمة' : 'فتح قائمة التنقل'}
              aria-expanded={drawerOpen}
              className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-white/12 bg-white/5 text-[#F5F2EA] transition hover:border-[#D6A24C]/60"
            >
              <span className="relative h-4 w-5">
                <span
                  className={`absolute left-0 h-0.5 w-5 rounded-full bg-current transition-all duration-300 ${
                    drawerOpen ? 'top-1.5 rotate-45' : 'top-0'
                  }`}
                />
                <span
                  className={`absolute left-0 top-1.5 h-0.5 w-5 rounded-full bg-current transition-all duration-200 ${
                    drawerOpen ? 'opacity-0 scale-x-0' : 'opacity-100'
                  }`}
                />
                <span
                  className={`absolute left-0 h-0.5 w-5 rounded-full bg-current transition-all duration-300 ${
                    drawerOpen ? 'top-1.5 -rotate-45' : 'top-3'
                  }`}
                />
              </span>
            </button>

            <button
              type="button"
              onClick={() => handleLinkClick('hero')}
              className="flex min-h-[44px] items-center gap-2 text-right focus:outline-none sm:gap-2.5"
            >
              <span className="relative hidden h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#D6A24C]/45 bg-[#D6A24C]/12 sm:flex">
                <span className="h-3 w-3 rounded-[3px] border-2 border-[#F0C77B]" />
                <span className="absolute -bottom-0.5 -right-0.5 h-2 w-2 rounded-full bg-[#14B8A6]" />
              </span>
              <div className="leading-tight">
                <div className="whitespace-nowrap text-sm font-black tracking-tight text-[#F5F2EA] sm:text-base">
                  نواة · رفيقي
                </div>
                <div className="font-mono-spec text-[11px] font-semibold text-[#F0C77B]">
                  NAWAH V1.1
                </div>
              </div>
            </button>
          </div>

          {/* Desktop concise nav links */}
          <div className="hidden items-center gap-5 text-sm font-bold lg:flex">
            {NAV_ITEMS.slice(0, 5).map((item) => {
              const active = activeSection === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleLinkClick(item.id)}
                  className={`min-h-[44px] px-1 transition ${
                    active ? 'text-[#F0C77B]' : 'text-[#CBD5E1] hover:text-[#F5F2EA]'
                  }`}
                >
                  {item.shortLabel}
                </button>
              );
            })}
          </div>

          {/* Left side (RTL end): Compact companion button + Mute + CTA */}
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={() => handleLinkClick('hero')}
              title="العودة للتفاعل مع رفيقي ثلاثي الأبعاد"
              aria-label="العودة لرفيقي ثلاثي الأبعاد"
              className="relative hidden h-11 w-11 items-center justify-center rounded-xl border border-white/12 bg-white/5 transition hover:border-[#D6A24C]/55 sm:flex"
            >
              <svg viewBox="0 0 36 36" className="h-6 w-6">
                <rect x="6" y="7" width="24" height="22" rx="6" fill="#18202E" stroke={companionDot} strokeWidth="2.2" />
                <circle cx="14" cy="17" r="2.1" fill="#F5F2EA" />
                <circle cx="22" cy="17" r="2.1" fill="#F5F2EA" />
                {screenMode === 'face' && mood === 'angry' ? (
                  <path d="M13 23 Q18 20 23 23" fill="none" stroke="#F87171" strokeWidth="2" strokeLinecap="round" />
                ) : (
                  <path d="M13 21.5 Q18 25 23 21.5" fill="none" stroke="#F0C77B" strokeWidth="2" strokeLinecap="round" />
                )}
              </svg>
              <span
                className="absolute -bottom-0.5 -left-0.5 h-2.5 w-2.5 rounded-full border border-[#080C14]"
                style={{ backgroundColor: companionDot }}
              />
            </button>

            <button
              type="button"
              onClick={onToggleMute}
              aria-label={muted ? 'تشغيل صوت البيزو' : 'كتم صوت البيزو'}
              title={muted ? 'تشغيل صوت البيزو' : 'كتم صوت البيزو'}
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-white/12 bg-white/5 text-[#E2E8F0] transition hover:border-[#D6A24C]/45 hover:text-[#F0C77B]"
            >
              {muted ? <VolumeX className="h-5 w-5 text-[#F87171]" /> : <Volume2 className="h-5 w-5 text-[#14B8A6]" />}
            </button>

            <button
              type="button"
              onClick={() => handleLinkClick('interest')}
              className="brass-button min-h-[44px] whitespace-nowrap rounded-xl px-3.5 py-2 text-xs sm:px-4 sm:text-sm"
            >
              سجّل اهتمامك
            </button>
          </div>
        </nav>
      </header>

      {/* Backdrop overlay */}
      <div
        className={`fixed inset-0 z-[55] bg-black/65 backdrop-blur-sm transition-opacity duration-300 ${
          drawerOpen ? 'pointer-events-auto opacity-100' : 'pointer-events-none opacity-0'
        }`}
        onClick={() => setDrawerOpen(false)}
      />

      {/* RTL Glass Slide-Over Drawer from RIGHT */}
      <aside
        className={`fixed inset-y-0 right-0 z-[60] flex w-[86vw] max-w-sm flex-col border-l border-white/12 p-6 shadow-2xl transition-transform duration-300 ease-out ${
          drawerOpen ? 'translate-x-0' : 'translate-x-full'
        }`}
        style={{
          backgroundColor: 'rgba(8, 12, 20, 0.96)',
          backdropFilter: 'blur(24px)',
          WebkitBackdropFilter: 'blur(24px)',
        }}
        aria-hidden={!drawerOpen}
      >
        <div className="mb-8 flex items-center justify-between border-b border-white/10 pb-5">
          <div>
            <div className="text-lg font-black text-[#F5F2EA]">نواة · رفيقي V1.1</div>
            <div className="text-sm text-[#94A3B8]">قائمة التنقل السريع</div>
          </div>
          <button
            type="button"
            onClick={() => setDrawerOpen(false)}
            aria-label="إغلاق القائمة الجانبية"
            className="flex h-11 w-11 items-center justify-center rounded-xl border border-white/12 bg-white/6 text-[#E2E8F0] transition hover:border-[#D6A24C]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="flex flex-1 flex-col gap-2">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleLinkClick(item.id)}
                className={`flex min-h-[52px] items-center gap-3.5 rounded-2xl border px-4 py-3 text-right text-sm font-bold transition sm:text-base ${
                  active
                    ? 'border-[#F0C77B]/55 bg-[#D6A24C]/16 text-[#F5F2EA]'
                    : 'border-white/5 bg-white/[0.03] text-[#CBD5E1] hover:border-white/15 hover:bg-white/[0.07]'
                }`}
              >
                <span
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border ${
                    active
                      ? 'border-[#F0C77B]/50 bg-[#D6A24C]/20 text-[#F0C77B]'
                      : 'border-white/10 bg-white/5 text-[#94A3B8]'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                </span>
                <span className="leading-snug">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="mt-6 border-t border-white/10 pt-5">
          <button
            type="button"
            onClick={() => handleLinkClick('interest')}
            className="brass-button min-h-[48px] w-full rounded-xl py-3 text-sm sm:text-base"
          >
            سجّل اهتمامك (مجاني)
          </button>
          <p className="mt-3 text-center text-sm text-[#94A3B8]">
            المنتج قيد التطوير · دون دفع أو التزام
          </p>
        </div>
      </aside>
    </>
  );
};
