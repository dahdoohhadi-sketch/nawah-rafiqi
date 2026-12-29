import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import {
  Box,
  Cable,
  CheckCircle2,
  Clock,
  Cpu,
  Download,
  Gamepad2,
  Layers,
  MessageCircle,
  Minus,
  MonitorSmartphone,
  Music,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Ruler,
  SkipBack,
  SkipForward,
  Smartphone,
  Sparkles,
  Utensils,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  DECK_KEY_LABELS,
  ENCLOSURES,
  EXPLODED_LAYERS,
  INITIAL_TASKS,
  PIXEL_PETS,
  SCREEN_IMAGE_PATHS,
  TRACKS,
  WHATSAPP_DEFAULT_URL,
  WORLDS,
  type DeckAppId,
  type EnclosureId,
  type EnvironmentMode,
  type MediaState,
  type MoodState,
  type PixelPetId,
  type PomoState,
  type RealScreenItem,
  type ScreenMode,
  type TaskItem,
  type WorldId,
} from './types';
import { piezo } from './audio/piezoAudio';
import { usePrefersReducedMotion } from './hooks/usePrefersReducedMotion';
import type { NawahSceneHandle } from './components/scene/NawahScene';
import { Navbar } from './components/Navbar';
import { RealGallerySection } from './components/RealGallerySection';
import { FaqSection } from './components/FaqSection';
import { InterestSection } from './components/InterestSection';

const LazyNawahScene = lazy(() => import('./components/scene/NawahScene'));

gsap.registerPlugin(ScrollTrigger);

interface FloatingBurst {
  id: number;
  symbol: string;
  x: number;
  y: number;
  tx: number;
  tx2: number;
  color: string;
}

const SECTION_IDS = ['hero', 'worlds', 'features', 'architecture', 'how-it-works', 'faq', 'interest'];

const SCREEN_TABS: { id: ScreenMode; label: string }[] = [
  { id: 'face', label: 'الرفيق والبومودورو' },
  { id: 'deck', label: 'ستريم ديك' },
  { id: 'tasks', label: 'مهام اليوم' },
  { id: 'media', label: 'الوسائط' },
  { id: 'adhan', label: 'ساعة الأذان' },
  { id: 'hub', label: 'القائمة Hub' },
  { id: 'pc', label: 'إحصائيات PC' },
  { id: 'weather', label: 'الطقس' },
  { id: 'calendar', label: 'التقويم' },
  { id: 'habits', label: 'العادات' },
  { id: 'splash', label: 'الإقلاع' },
];

const SceneFallback: React.FC<{ imageSrc: string; label: string }> = ({ imageSrc, label }) => (
  <div className="flex h-full w-full flex-col items-center justify-center gap-4 bg-[#070A10] p-6 text-center">
    <div className="w-full max-w-[340px] overflow-hidden rounded-2xl border-2 border-[#D6A24C]/65 bg-[#0C1018] p-2 shadow-2xl">
      <img
        src={imageSrc}
        alt={label}
        width={960}
        height={720}
        className="aspect-[4/3] w-full rounded-xl object-cover"
        style={{ imageRendering: 'pixelated' }}
      />
    </div>
    <p className="text-sm font-semibold text-[#94A3B8]">{label}</p>
  </div>
);

export function App() {
  const reducedMotion = usePrefersReducedMotion();
  const [isClient, setIsClient] = useState(false);
  const [architectureVisible, setArchitectureVisible] = useState(false);

  const [enclosureId, setEnclosureId] = useState<EnclosureId>('obsidian');
  const [worldId, setWorldId] = useState<WorldId>('arabic');
  const [pixelPet, setPixelPet] = useState<PixelPetId>('fox');
  const [screenMode, setScreenMode] = useState<ScreenMode>('face');
  const [environmentMode, setEnvironmentMode] = useState<EnvironmentMode>('desk');
  const [showPhoneComparison, setShowPhoneComparison] = useState(false);

  const [muted, setMuted] = useState(false);
  const [activeSection, setActiveSection] = useState('hero');

  // Emotional state strictly isolated to screenMode === 'face'
  const [mood, setMood] = useState<MoodState>('happy');
  const [pokeCombo, setPokeCombo] = useState(0);
  const [pokeTrigger, setPokeTrigger] = useState(0);
  const [xp, setXp] = useState(64);
  const [level, setLevel] = useState(30);
  const [bubbleText, setBubbleText] = useState<string | null>(null);
  const [toastText, setToastText] = useState<string | null>(null);
  const [feedTimestamp, setFeedTimestamp] = useState(0);
  const [bursts, setBursts] = useState<FloatingBurst[]>([]);

  const [zoomPct, setZoomPct] = useState(100);
  const heroSceneRef = useRef<NawahSceneHandle>(null);

  const [deckApp] = useState<DeckAppId>('vscode');
  const [deckPage, setDeckPage] = useState(0);
  const [deckFlashIndex, setDeckFlashIndex] = useState<number | null>(null);

  const [tasks, setTasks] = useState<TaskItem[]>(INITIAL_TASKS);

  const [media, setMedia] = useState<MediaState>({
    title: TRACKS[0].title,
    artist: TRACKS[0].artist,
    playing: true,
    volume: 72,
    muted: false,
    silentMode: false,
    progress: 0.96,
    trackIndex: 0,
  });

  const [pomo, setPomo] = useState<PomoState>({
    running: false,
    secondsLeft: 25 * 60,
    totalSeconds: 25 * 60,
    phase: 'focus',
  });

  const [explodedAmount, setExplodedAmount] = useState(0);
  const [manualExplode, setManualExplode] = useState<number | null>(null);
  const [activeLayerId, setActiveLayerId] = useState<string | null>('bezel');
  const explodedSectionRef = useRef<HTMLElement>(null);
  const featuresRef = useRef<HTMLElement>(null);

  const angryTimerRef = useRef<number | null>(null);
  const boredTimerRef = useRef<number | null>(null);
  const bubbleTimerRef = useRef<number | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const loveResetTimerRef = useRef<number | null>(null);

  useEffect(() => {
    setIsClient(true);
  }, []);

  const currentEnclosure = useMemo(
    () => ENCLOSURES.find((e) => e.id === enclosureId)!,
    [enclosureId],
  );
  const currentWorld = useMemo(
    () => WORLDS.find((w) => w.id === worldId)!,
    [worldId],
  );

  const isFaceAngry = screenMode === 'face' && mood === 'angry';
  const isFaceLove = screenMode === 'face' && mood === 'love';
  const ambientColor = isFaceAngry ? '#EF4444' : currentWorld.ambientHex;
  const ambientSecondary = isFaceAngry ? '#F97316' : currentWorld.ambientSecondaryHex;
  const ledColor = isFaceAngry ? '#EF4444' : isFaceLove ? '#FB7185' : currentWorld.ledHex;

  useEffect(() => {
    document.documentElement.style.setProperty('--ambient-color', ambientColor);
    document.documentElement.style.setProperty('--ambient-secondary', ambientSecondary);
  }, [ambientColor, ambientSecondary]);

  const clearMoodTimers = useCallback(() => {
    if (angryTimerRef.current) window.clearTimeout(angryTimerRef.current);
    if (boredTimerRef.current) window.clearTimeout(boredTimerRef.current);
    if (bubbleTimerRef.current) window.clearTimeout(bubbleTimerRef.current);
    if (loveResetTimerRef.current) window.clearTimeout(loveResetTimerRef.current);
  }, []);

  const showBubble = useCallback((text: string, durationMs = 2100) => {
    setBubbleText(text);
    if (bubbleTimerRef.current) window.clearTimeout(bubbleTimerRef.current);
    bubbleTimerRef.current = window.setTimeout(() => setBubbleText(null), durationMs);
  }, []);

  const showToast = useCallback((text: string, durationMs = 1650) => {
    setToastText(text);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToastText(null), durationMs);
  }, []);

  const switchScreenMode = useCallback(
    (nextMode: ScreenMode) => {
      if (nextMode !== 'face') {
        clearMoodTimers();
        setMood('happy');
        setPokeCombo(0);
        setBubbleText(null);
        setBursts([]);
      }
      setToastText(null);
      setScreenMode(nextMode);
      piezo.playTick();
    },
    [clearMoodTimers],
  );

  // Defer second 3D scene until approaching viewport
  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined' || !explodedSectionRef.current) return;
    const obs = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setArchitectureVisible(true);
          obs.disconnect();
        }
      },
      { rootMargin: '260px 0px' },
    );
    obs.observe(explodedSectionRef.current);
    return () => obs.disconnect();
  }, []);

  // Active Scroll Spy
  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
        if (visible[0]?.target.id) setActiveSection(visible[0].target.id);
      },
      { rootMargin: '-25% 0px -45% 0px', threshold: [0.1, 0.25, 0.5] },
    );
    SECTION_IDS.forEach((id) => {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    });
    return () => observer.disconnect();
  }, []);

  // Pomodoro & Media tickers
  useEffect(() => {
    const id = window.setInterval(() => {
      setPomo((prev) => {
        if (!prev.running) return prev;
        if (prev.secondsLeft <= 1) {
          const nextPhase = prev.phase === 'focus' ? 'break' : 'focus';
          const secs = nextPhase === 'focus' ? 25 * 60 : 5 * 60;
          return { running: true, secondsLeft: secs, totalSeconds: secs, phase: nextPhase };
        }
        return { ...prev, secondsLeft: prev.secondsLeft - 1 };
      });
      setMedia((prev) => {
        if (!prev.playing) return prev;
        const next = prev.progress + 0.008;
        return { ...prev, progress: next > 1 ? 0.05 : next };
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  // GSAP ScrollTrigger respecting prefers-reduced-motion
  useEffect(() => {
    if (reducedMotion) return;
    const ctx = gsap.context(() => {
      if (explodedSectionRef.current) {
        ScrollTrigger.create({
          trigger: explodedSectionRef.current,
          start: 'top 72%',
          end: 'bottom 42%',
          scrub: 0.65,
          onUpdate: (self) => {
            const eased = Math.min(1, Math.max(0, (self.progress - 0.08) / 0.62));
            setExplodedAmount(eased);
          },
        });
      }
      if (featuresRef.current) {
        gsap.from('.bento-card', {
          y: 22,
          opacity: 0,
          duration: 0.65,
          stagger: 0.08,
          ease: 'power3.out',
          clearProps: 'transform',
          scrollTrigger: {
            trigger: featuresRef.current,
            start: 'top 80%',
            once: true,
          },
        });
      }
    });
    return () => ctx.revert();
  }, [reducedMotion]);

  const spawnBursts = useCallback(
    (symbol: string, color: string, count = 5) => {
      if (reducedMotion) return;
      const now = Date.now();
      const items: FloatingBurst[] = Array.from({ length: count }).map((_, i) => ({
        id: now + i + Math.random(),
        symbol,
        x: 42 + Math.random() * 16,
        y: 34 + Math.random() * 12,
        tx: (Math.random() - 0.5) * 60,
        tx2: (Math.random() - 0.5) * 140,
        color,
      }));
      setBursts((prev) => [...prev.slice(-12), ...items]);
      window.setTimeout(() => {
        const ids = new Set(items.map((it) => it.id));
        setBursts((prev) => prev.filter((b) => !ids.has(b.id)));
      }, 1500);
    },
    [reducedMotion],
  );

  const triggerFacePoke = useCallback(() => {
    setPokeTrigger((c) => c + 1);
    const nextCombo = pokeCombo >= 6 ? 1 : pokeCombo + 1;

    if (nextCombo === 6) {
      clearMoodTimers();
      setPokeCombo(6);
      setMood('angry');
      showBubble('توقف! أزعجتني الآن 💢', 3200);
      spawnBursts('💢', '#EF4444', 5);
      piezo.playAngry();

      angryTimerRef.current = window.setTimeout(() => {
        setMood('bored');
        setPokeCombo(0);
        showBubble('أشعر بالملل الآن... 🥱', 2600);
        boredTimerRef.current = window.setTimeout(() => setMood('happy'), 3200);
      }, 5000);
    } else {
      clearMoodTimers();
      setPokeCombo(nextCombo);
      setMood('love');
      setXp((prev) => {
        const updated = prev + 12;
        if (updated >= 100) {
          setLevel((lv) => lv + 1);
          return updated - 100;
        }
        return updated;
      });
      const phrases = [
        'هيهي! أحب هذا ♥',
        'سعيد بوجودك معي ♥',
        'يا سلام! طاقة إيجابية ✨',
        'دغدغة لطيفة! ♥',
        'رفيقك جاهز للتركيز ♥',
      ];
      showBubble(phrases[(nextCombo - 1) % phrases.length]);
      spawnBursts('♥', '#FB7185', 5);
      piezo.playPokeLove(nextCombo);

      loveResetTimerRef.current = window.setTimeout(() => setMood('happy'), 2800);
    }
  }, [clearMoodTimers, pokeCombo, showBubble, spawnBursts]);

  const handleToggleTask = useCallback((id: string) => {
    setTasks((prev) => prev.map((t) => (t.id === id ? { ...t, done: !t.done } : t)));
    piezo.playTick();
  }, []);

  const handleDeckPress = useCallback(
    (idx: number) => {
      const btn = DECK_KEY_LABELS[idx];
      if (!btn) return;
      setDeckFlashIndex(idx);
      showToast(`${btn.shortcut} · ${btn.label}`);
      piezo.playDeckKey();
      window.setTimeout(() => setDeckFlashIndex(null), 260);
    },
    [showToast],
  );

  const handleCycleTrack = useCallback((dir: 1 | -1) => {
    setMedia((prev) => {
      const nextIdx = (prev.trackIndex + dir + TRACKS.length) % TRACKS.length;
      return {
        ...prev,
        trackIndex: nextIdx,
        title: TRACKS[nextIdx].title,
        artist: TRACKS[nextIdx].artist,
        progress: 0.14,
        playing: true,
      };
    });
    piezo.playTick();
  }, []);

  const scrollToId = useCallback(
    (sectionId: string) => {
      document.getElementById(sectionId)?.scrollIntoView({
        behavior: reducedMotion ? 'auto' : 'smooth',
        block: 'start',
      });
    },
    [reducedMotion],
  );

  const handleScreenTap = useCallback(
    (cx: number, cy: number) => {
      if (screenMode === 'face') {
        if (cy < 280) {
          triggerFacePoke();
          return;
        }
        if (cy >= 398) {
          const idx = cx < 128 ? 0 : cx < 256 ? 1 : cx < 384 ? 2 : cx < 512 ? 3 : 4;
          if (idx === 0) {
            setPomo((p) => ({ ...p, running: !p.running }));
            piezo.playTick();
          } else if (idx === 1) {
            setPomo({ running: false, secondsLeft: 25 * 60, totalSeconds: 25 * 60, phase: 'focus' });
            piezo.playTick();
          } else if (idx === 2) {
            scrollToId('real-gallery');
            piezo.playTick();
          } else if (idx === 3) {
            switchScreenMode('tasks');
          } else {
            switchScreenMode('hub');
          }
        }
        return;
      }

      if (screenMode === 'deck') {
        if (cx <= 64) {
          setDeckPage((p) => (p === 0 ? 1 : 0));
          showToast(`تم التبديل للصفحة ${deckPage === 0 ? '2/2' : '1/2'}`);
          piezo.playTick();
          return;
        }
        if (cx >= 576) {
          setDeckPage((p) => (p === 0 ? 1 : 0));
          showToast(`تم التبديل للصفحة ${deckPage === 0 ? '2/2' : '1/2'}`);
          piezo.playTick();
          return;
        }
        const col = Math.floor((cx - 70) / 172);
        const row = Math.floor((cy - 68) / 192);
        if (col >= 0 && col < 3 && row >= 0 && row < 2) {
          handleDeckPress(row * 3 + col);
        }
        return;
      }

      if (screenMode === 'tasks') {
        if (cy < 78 && cx < 140) {
          switchScreenMode('hub');
          return;
        }
        if (cy >= 120 && cy <= 448) {
          const rowIdx = Math.floor((cy - 120) / 84);
          const task = tasks[rowIdx];
          if (task) {
            handleToggleTask(task.id);
            showToast(task.done ? 'تم إلغاء تأشير المهمة' : 'أُنجزت المهمة ✓');
          }
        }
        return;
      }

      if (screenMode === 'media') {
        if (cy < 60 && cx < 150) {
          switchScreenMode('hub');
          return;
        }
        if (cy >= 338 && cy <= 390 && cx >= 245 && cx <= 395) {
          setMedia((m) => {
            const nextMuted = !m.muted;
            showToast(nextMuted ? 'تم كتم الصوت' : 'تم إلغاء الكتم');
            return { ...m, muted: nextMuted };
          });
          piezo.playTick();
          return;
        }
        if (cy >= 394) {
          if (cx < 126) {
            setMedia((m) => {
              const v = Math.max(0, m.volume - 10);
              showToast(`خفض الصوت: ${v}%`);
              return { ...m, volume: v, muted: false };
            });
            piezo.playTick();
          } else if (cx < 248) {
            handleCycleTrack(-1);
            showToast('المقطع السابق');
          } else if (cx < 392) {
            setMedia((m) => {
              showToast(!m.playing ? 'تشغيل الوسائط' : 'إيقاف مؤقت');
              return { ...m, playing: !m.playing };
            });
            piezo.playTick();
          } else if (cx < 514) {
            handleCycleTrack(1);
            showToast('المقطع التالي');
          } else {
            setMedia((m) => {
              const v = Math.min(100, m.volume + 10);
              showToast(`رفع الصوت: ${v}%`);
              return { ...m, volume: v, muted: false };
            });
            piezo.playTick();
          }
        }
        return;
      }

      if (screenMode === 'hub') {
        if (cy >= 120 && cy < 270) {
          switchScreenMode(cx < 320 ? 'face' : 'deck');
        } else if (cy >= 270 && cy < 420) {
          switchScreenMode(cx < 320 ? 'pc' : 'adhan');
        }
      }
    },
    [deckPage, handleCycleTrack, handleDeckPress, handleToggleTask, screenMode, scrollToId, showToast, switchScreenMode, tasks, triggerFacePoke],
  );

  const handleFeed = () => {
    clearMoodTimers();
    setPokeCombo(0);
    setScreenMode('face');
    setMood('eating');
    setFeedTimestamp(Date.now());
    setXp((prev) => {
      const updated = prev + 18;
      if (updated >= 100) {
        setLevel((lv) => lv + 1);
        return updated - 100;
      }
      return updated;
    });
    showBubble(`يم! شكراً على ${currentWorld.snackNameAr} ${currentWorld.snackEmoji}`, 2400);
    spawnBursts(currentWorld.snackEmoji, '#F0C77B', 4);
    piezo.playFeed();
    loveResetTimerRef.current = window.setTimeout(() => setMood('happy'), 2400);
  };

  const handleSelectWorld = (id: WorldId, scrollToHero = false) => {
    setWorldId(id);
    clearMoodTimers();
    setMood('happy');
    setPokeCombo(0);
    setBubbleText(null);
    setBursts([]);
    setScreenMode('face');
    piezo.playSwitchWorld();
    if (scrollToHero) scrollToId('hero');
  };

  const handleTryScreenOn3D = (item: RealScreenItem) => {
    clearMoodTimers();
    setPokeCombo(0);
    setBubbleText(null);
    setBursts([]);
    if (item.targetWorld) setWorldId(item.targetWorld);
    if (item.targetPet) setPixelPet(item.targetPet);
    setScreenMode(item.targetMode);
    setMood(item.id === 'scr-03' ? 'angry' : 'happy');
    scrollToId('hero');
  };

  const handleToggleMute = () => {
    const next = !muted;
    setMuted(next);
    piezo.setMuted(next);
    if (!next) piezo.playTick();
  };

  const effectiveExplode = manualExplode ?? (reducedMotion ? 0.85 : explodedAmount);

  return (
    <div className="surface-grain relative min-h-screen overflow-x-hidden bg-[#070A10] text-[#F5F2EA]">
      {/* Reactive Ambient Glow Orbs */}
      <div
        className="ambient-orb -top-28 right-[12%] h-[420px] w-[420px] opacity-28"
        style={{ backgroundColor: ambientColor }}
      />
      <div
        className="ambient-orb top-[32%] -left-24 h-[380px] w-[380px] opacity-18"
        style={{ backgroundColor: ambientSecondary }}
      />
      <div
        className="ambient-orb bottom-[8%] right-[25%] h-[440px] w-[440px] opacity-14"
        style={{ backgroundColor: ambientColor }}
      />

      <Navbar
        muted={muted}
        onToggleMute={handleToggleMute}
        onNavigate={scrollToId}
        activeSection={activeSection}
        world={worldId}
        mood={mood}
        screenMode={screenMode}
      />

      <main className="relative z-10">
        {/* ================================================================ */}
        {/* SECTION 1: HERO + LAZY 3D VISUALIZATION                          */}
        {/* ================================================================ */}
        <section id="hero" className="scroll-section mx-auto max-w-6xl px-4 pb-12 pt-24 sm:px-6 sm:pt-28 lg:pb-16">
          <div className="mb-5 flex flex-col items-center text-center sm:mb-7">
            <h1 className="max-w-4xl text-4xl font-black leading-[1.15] tracking-tight text-[#F5F2EA] sm:text-5xl lg:text-6xl">
              نواة · رفيقي <span className="font-mono-spec text-[#F0C77B]">V1.1</span>
            </h1>

            {/* Clear upfront status & Windows requirement near title */}
            <div className="mt-3 flex flex-wrap items-center justify-center gap-2 text-sm font-bold">
              <span className="rounded-full border border-[#D6A24C]/40 bg-[#D6A24C]/12 px-3.5 py-1 text-[#F0C77B]">
                قيد التطوير
              </span>
              <span className="rounded-full border border-white/15 bg-white/6 px-3.5 py-1 text-[#E2E8F0]">
                يتطلب ويندوز
              </span>
            </div>

            <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[#CBD5E1] sm:text-base">
              رفيق مكتبك الذكي بشاشة لمس <span className="font-mono-spec text-[#F5F2EA]">2.8&quot;</span>،
              أربعة عوالم تفاعلية، ستريم ديك، ومواقيت الصلاة عبر كابل{' '}
              <span className="font-mono-spec text-[#F5F2EA]">USB-C</span> واحد.
              المجسم أدناه تصوّر ثلاثي الأبعاد للمنتج قيد التطوير — التسجيل مجاني دون دفع أو التزام.
            </p>

            {/* Primary Hero CTAs: Interest Check + Visible WhatsApp */}
            <div className="mt-5 flex w-full flex-col items-center justify-center gap-2.5 sm:w-auto sm:flex-row">
              <button
                type="button"
                onClick={() => scrollToId('interest')}
                className="brass-button min-h-[48px] w-full rounded-xl px-7 py-3 text-base sm:w-auto"
              >
                سجّل اهتمامك (مجاني)
              </button>
              <a
                href={WHATSAPP_DEFAULT_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl border border-[#22C55E]/45 bg-[#22C55E]/15 px-6 py-3 text-sm font-extrabold text-[#86EFAC] transition hover:bg-[#22C55E] hover:text-[#052E16] sm:w-auto sm:text-base"
              >
                <MessageCircle className="h-5 w-5" />
                <span>تواصل عبر واتساب</span>
              </a>
            </div>
          </div>

          {/* 3D Interactive Studio Viewport */}
          <div className="glass-panel relative overflow-hidden rounded-[24px] border border-white/10 sm:rounded-[28px]">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/8 bg-[#090D16]/70 px-3 py-2 sm:px-5 sm:py-2.5">
              <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-bold text-[#CBD5E1] sm:text-sm">
                تصوّر ثلاثي الأبعاد
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setEnvironmentMode((prev) => (prev === 'desk' ? 'studio' : 'desk'));
                    piezo.playTick();
                  }}
                  className="glass-pill flex min-h-[44px] items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-bold text-[#E2E8F0] transition hover:border-[#D6A24C]/55 sm:text-sm"
                >
                  {environmentMode === 'desk' ? (
                    <>
                      <Ruler className="h-4 w-4 text-[#F0C77B]" />
                      <span>استوديو القياسات</span>
                    </>
                  ) : (
                    <>
                      <Layers className="h-4 w-4 text-[#14B8A6]" />
                      <span>بيئة المكتب</span>
                    </>
                  )}
                </button>
                {environmentMode === 'studio' && (
                  <button
                    type="button"
                    onClick={() => {
                      setShowPhoneComparison((prev) => !prev);
                      piezo.playTick();
                    }}
                    className={`glass-pill flex min-h-[44px] items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-bold transition sm:text-sm ${
                      showPhoneComparison
                        ? 'border-[#F0C77B]/70 bg-[#D6A24C]/20 text-[#F0C77B]'
                        : 'text-[#E2E8F0] hover:border-white/30'
                    }`}
                  >
                    <MonitorSmartphone className="h-4 w-4" />
                    <span className="hidden sm:inline">مقارنة بهاتف 6.1&quot;</span>
                  </button>
                )}
              </div>
            </div>

            <div className="relative h-[360px] w-full sm:h-[490px] lg:h-[550px]">
              {isClient ? (
                <Suspense
                  fallback={
                    <SceneFallback
                      imageSrc={currentWorld.previewImage}
                      label="جارٍ تحميل التصوّر ثلاثي الأبعاد..."
                    />
                  }
                >
                  <LazyNawahScene
                    ref={heroSceneRef}
                    enclosure={currentEnclosure}
                    world={worldId}
                    pixelPet={pixelPet}
                    screenMode={screenMode}
                    environmentMode={environmentMode}
                    showPhoneComparison={showPhoneComparison}
                    mood={mood}
                    xp={xp}
                    level={level}
                    deckApp={deckApp}
                    deckPage={deckPage}
                    deckFlashIndex={deckFlashIndex}
                    tasks={tasks}
                    media={media}
                    pomo={pomo}
                    ledColor={ledColor}
                    explodedAmount={0}
                    activeLayerId={null}
                    pokeTrigger={pokeTrigger}
                    feedTimestamp={feedTimestamp}
                    bubbleText={bubbleText}
                    toastText={toastText}
                    reducedMotion={reducedMotion}
                    onScreenTap={handleScreenTap}
                    onZoomChange={setZoomPct}
                    cameraPreset={environmentMode === 'studio' ? 'studio' : 'hero'}
                  />
                </Suspense>
              ) : (
                <SceneFallback
                  imageSrc={SCREEN_IMAGE_PATHS.arabicHappy}
                  label="نواة · رفيقي V1.1 — تصوّر ثلاثي الأبعاد"
                />
              )}

              {screenMode === 'face' && !reducedMotion && (
                <div className="pointer-events-none absolute inset-0 overflow-hidden">
                  {bursts.map((b) => (
                    <span
                      key={b.id}
                      className="animate-heart-rise absolute text-2xl font-black drop-shadow-lg"
                      style={
                        {
                          left: `${b.x}%`,
                          top: `${b.y}%`,
                          color: b.color,
                          '--tx': `${b.tx}px`,
                          '--tx2': `${b.tx2}px`,
                        } as React.CSSProperties
                      }
                    >
                      {b.symbol}
                    </span>
                  ))}
                </div>
              )}
            </div>

            {/* Bottom Zoom Controls (44px+ touch targets) */}
            <div className="pointer-events-none absolute inset-x-0 bottom-2.5 z-20 flex items-center justify-between px-3 sm:bottom-3 sm:px-5">
              <div className="glass-pill hidden items-center gap-2 rounded-full px-3.5 py-2 text-xs font-semibold text-[#CBD5E1] sm:flex">
                {screenMode === 'face' ? (
                  <span>انقر على وجه رفيقي للتفاعل ({Math.min(pokeCombo, 6)}/6) · أو على الأزرار السفلية</span>
                ) : screenMode === 'tasks' ? (
                  <span>انقر على أي صف مهمة للتأشير عليها ✓ أو زر رجوع للقائمة</span>
                ) : screenMode === 'deck' ? (
                  <span>انقر على أي زر من الـ 6 لإضاءة الإطار أو السهمين لتقليب الصفحة</span>
                ) : screenMode === 'media' ? (
                  <span>انقر على أزرار الصوت والتشغيل أو زر كتم مباشرة فوق الشاشة</span>
                ) : (
                  <span>معاينة شاشة من فيرموير نواة · رفيقي V1.1</span>
                )}
              </div>

              <div className="glass-pill pointer-events-auto mr-auto flex items-center gap-0.5 rounded-full p-1">
                <button
                  type="button"
                  onClick={() => heroSceneRef.current?.zoomOut()}
                  aria-label="تصغير"
                  className="flex h-11 w-11 items-center justify-center rounded-full text-[#E2E8F0] transition hover:bg-white/10"
                >
                  <Minus className="h-4 w-4" />
                </button>
                <span className="font-mono-spec min-w-[44px] text-center text-xs font-bold text-[#F0C77B]">
                  {zoomPct}%
                </span>
                <button
                  type="button"
                  onClick={() => heroSceneRef.current?.zoomIn()}
                  aria-label="تكبير"
                  className="flex h-11 w-11 items-center justify-center rounded-full text-[#E2E8F0] transition hover:bg-white/10"
                >
                  <Plus className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => heroSceneRef.current?.resetView()}
                  aria-label="إعادة ضبط زاوية العرض"
                  className="flex h-11 w-11 items-center justify-center rounded-full text-[#CBD5E1] transition hover:bg-white/10 hover:text-[#F5F2EA]"
                >
                  <RotateCcw className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>

          {/* Studio Control Dock */}
          <div className="glass-panel mt-3.5 rounded-3xl p-3.5 sm:mt-4 sm:p-5">
            <div className="no-scrollbar flex items-center gap-2 overflow-x-auto pb-1.5 sm:flex-wrap sm:pb-0">
              {SCREEN_TABS.map((tab) => {
                const active = screenMode === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => switchScreenMode(tab.id)}
                    className={`min-h-[44px] shrink-0 rounded-xl px-3.5 py-2 text-sm font-bold transition ${
                      active
                        ? 'bg-[#D6A24C] text-[#090C12] shadow-md shadow-[#D6A24C]/25'
                        : 'bg-white/5 text-[#CBD5E1] hover:bg-white/10'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            <div className="mt-3 flex flex-wrap items-center justify-between gap-2.5 border-t border-white/8 pt-3">
              <div className="flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/4 p-1">
                {ENCLOSURES.map((enc) => {
                  const active = enc.id === enclosureId;
                  return (
                    <button
                      key={enc.id}
                      type="button"
                      onClick={() => {
                        setEnclosureId(enc.id);
                        piezo.playTick();
                      }}
                      title={`${enc.nameAr} — ${enc.subtitleAr}`}
                      className={`flex min-h-[44px] items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-bold transition sm:text-sm ${
                        active ? 'bg-white/12 text-[#F5F2EA]' : 'text-[#CBD5E1] hover:text-[#F5F2EA]'
                      }`}
                    >
                      <span
                        className="h-4 w-4 rounded-full border-2"
                        style={{ backgroundColor: enc.swatchBody, borderColor: enc.swatchBezel }}
                      />
                      <span className="hidden sm:inline">{enc.nameAr}</span>
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={handleFeed}
                className="flex min-h-[44px] items-center gap-2 rounded-xl border border-[#14B8A6]/45 bg-[#14B8A6]/15 px-4 py-2 text-sm font-extrabold text-[#5EEAD4] transition hover:bg-[#14B8A6]/25"
              >
                <Utensils className="h-4 w-4" />
                <span>إطعام رفيقي {currentWorld.snackEmoji}</span>
              </button>
            </div>

            {(screenMode === 'face' || screenMode === 'deck' || screenMode === 'tasks' || screenMode === 'media') && (
              <div className="mt-3 border-t border-white/8 pt-3">
                {screenMode === 'face' && (
                  <div className="flex flex-col gap-2.5 md:flex-row md:items-center md:justify-between">
                    <div className="no-scrollbar flex items-center gap-2 overflow-x-auto pb-1 md:flex-wrap md:pb-0">
                      <span className="shrink-0 text-sm font-bold text-[#94A3B8]">العالم:</span>
                      {WORLDS.map((w) => {
                        const active = w.id === worldId;
                        return (
                          <button
                            key={w.id}
                            type="button"
                            onClick={() => handleSelectWorld(w.id)}
                            className={`flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-xl border px-3 py-1.5 text-sm font-bold transition ${
                              active
                                ? 'border-[#F0C77B]/70 bg-white/12 text-[#F5F2EA]'
                                : 'border-white/8 bg-white/4 text-[#CBD5E1] hover:border-white/20'
                            }`}
                          >
                            <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: w.ambientHex }} />
                            <span>{w.nameAr}</span>
                          </button>
                        );
                      })}
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {worldId === 'pixel' && (
                        <div className="flex items-center gap-1 rounded-xl border border-white/10 bg-white/4 p-1">
                          {PIXEL_PETS.map((pet) => (
                            <button
                              key={pet.id}
                              type="button"
                              onClick={() => {
                                setPixelPet(pet.id);
                                piezo.playTick();
                              }}
                              className={`min-h-[44px] rounded-lg px-3 py-1.5 text-sm font-bold transition ${
                                pixelPet === pet.id
                                  ? 'bg-[#F97316]/25 text-[#FDBA74]'
                                  : 'text-[#CBD5E1] hover:text-[#F5F2EA]'
                              }`}
                            >
                              {pet.emoji} {pet.nameAr}
                            </button>
                          ))}
                        </div>
                      )}

                      <button
                        type="button"
                        onClick={() => {
                          setPomo((prev) => ({ ...prev, running: !prev.running }));
                          piezo.playTick();
                        }}
                        className="flex min-h-[44px] items-center gap-2 rounded-xl border border-white/12 bg-white/6 px-4 py-1.5 text-sm font-bold text-[#F5F2EA] hover:border-[#D6A24C]/50"
                      >
                        {pomo.running ? <Pause className="h-4 w-4 text-[#F0C77B]" /> : <Play className="h-4 w-4 text-[#14B8A6]" />}
                        <span>{pomo.running ? 'إيقاف المؤقت' : 'تشغيل البومودورو'}</span>
                      </button>
                    </div>
                  </div>
                )}

                {screenMode === 'deck' && (
                  <div className="no-scrollbar flex items-center gap-2 overflow-x-auto pb-1">
                    <button
                      type="button"
                      onClick={() => {
                        setDeckPage((p) => (p === 0 ? 1 : 0));
                        piezo.playTick();
                      }}
                      className="min-h-[44px] shrink-0 rounded-xl border border-[#D6A24C]/40 bg-[#D6A24C]/12 px-3.5 py-2 text-sm font-bold text-[#F0C77B]"
                    >
                      صفحة {deckPage + 1}/2
                    </button>
                    {DECK_KEY_LABELS.map((btn, idx) => (
                      <button
                        key={btn.shortcut}
                        type="button"
                        onClick={() => handleDeckPress(idx)}
                        className="min-h-[44px] shrink-0 rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-sm font-bold text-[#E2E8F0] transition hover:border-[#F0C77B]/60"
                      >
                        {btn.label}
                      </button>
                    ))}
                  </div>
                )}

                {screenMode === 'tasks' && (
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
                    {tasks.map((task) => (
                      <button
                        key={task.id}
                        type="button"
                        onClick={() => handleToggleTask(task.id)}
                        className={`flex min-h-[44px] items-center gap-2 rounded-xl border px-3 py-2 text-right text-sm font-bold transition ${
                          task.done
                            ? 'border-[#14B8A6]/45 bg-[#14B8A6]/12 text-[#5EEAD4] line-through'
                            : 'border-white/10 bg-white/4 text-[#F5F2EA] hover:border-white/25'
                        }`}
                      >
                        <CheckCircle2
                          className={`h-4 w-4 shrink-0 ${task.done ? 'text-[#14B8A6]' : 'text-[#64748B]'}`}
                        />
                        <span className="truncate">{task.text}</span>
                      </button>
                    ))}
                  </div>
                )}

                {screenMode === 'media' && (
                  <div className="flex flex-wrap items-center justify-between gap-2.5">
                    <div className="flex items-center gap-2">
                      <Music className="h-4 w-4 shrink-0 text-[#F0C77B]" />
                      <span className="text-sm font-bold text-[#F5F2EA]">{media.title}</span>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          setMedia((m) => ({ ...m, volume: Math.max(0, m.volume - 10), muted: false }));
                          piezo.playTick();
                        }}
                        aria-label="خفض الصوت"
                        className="flex h-11 w-11 items-center justify-center rounded-lg border border-white/10 bg-white/6"
                      >
                        <Minus className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleCycleTrack(-1)}
                        aria-label="المقطع السابق"
                        className="flex h-11 w-11 items-center justify-center rounded-lg border border-white/10 bg-white/6"
                      >
                        <SkipForward className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setMedia((m) => ({ ...m, playing: !m.playing }));
                          piezo.playTick();
                        }}
                        aria-label={media.playing ? 'إيقاف مؤقت' : 'تشغيل'}
                        className="flex h-11 min-w-[56px] items-center justify-center rounded-lg bg-[#D6A24C] px-4 text-[#090C12]"
                      >
                        {media.playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleCycleTrack(1)}
                        aria-label="المقطع التالي"
                        className="flex h-11 w-11 items-center justify-center rounded-lg border border-white/10 bg-white/6"
                      >
                        <SkipBack className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setMedia((m) => ({ ...m, volume: Math.min(100, m.volume + 10), muted: false }));
                          piezo.playTick();
                        }}
                        aria-label="رفع الصوت"
                        className="flex h-11 w-11 items-center justify-center rounded-lg border border-white/10 bg-white/6"
                      >
                        <Plus className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setMedia((m) => ({ ...m, muted: !m.muted }));
                          piezo.playTick();
                        }}
                        aria-label={media.muted ? 'إلغاء الكتم' : 'كتم الصوت'}
                        className={`flex h-11 w-11 items-center justify-center rounded-lg border transition ${
                          media.muted ? 'border-red-500/50 bg-red-500/15 text-red-300' : 'border-white/10 bg-white/6 text-[#E2E8F0]'
                        }`}
                      >
                        {media.muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </section>

        {/* ================================================================ */}
        {/* SECTION 2: 16-SCREEN GALLERY + 4 REAL WORLD CARDS                */}
        {/* ================================================================ */}
        <section id="worlds" className="scroll-section mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:py-20">
          <RealGallerySection onTryOn3D={handleTryScreenOn3D} />

          <div className="mb-8 flex flex-col justify-between gap-3 md:flex-row md:items-end">
            <div>
              <p className="font-mono-spec mb-2 text-xs font-semibold tracking-[0.22em] text-[#F0C77B]">
                FOUR LIVING WORLDS
              </p>
              <h2 className="text-3xl font-black tracking-tight text-[#F5F2EA] sm:text-4xl lg:text-5xl">
                أربعة عوالم حيّة على مكتبك
              </h2>
            </div>
            <p className="max-w-md text-sm leading-relaxed text-[#CBD5E1] sm:text-base">
              لقطات من فيرموير V1.1 — انقر على أي عالم لعرضه على التصوّر ثلاثي الأبعاد.
            </p>
          </div>

          <div className="no-scrollbar -mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-2 sm:mx-0 sm:grid sm:grid-cols-2 sm:overflow-visible sm:px-0 sm:pb-0 lg:grid-cols-4">
            {WORLDS.map((w) => {
              const isSelected = w.id === worldId;
              const imgSrc =
                w.id === 'pixel'
                  ? pixelPet === 'cat'
                    ? SCREEN_IMAGE_PATHS.pixelCat
                    : SCREEN_IMAGE_PATHS.pixelFox
                  : w.previewImage;

              return (
                <div
                  key={w.id}
                  className={`glass-panel group flex w-[82vw] max-w-[320px] shrink-0 snap-center flex-col overflow-hidden rounded-3xl text-right transition duration-300 hover:-translate-y-1.5 sm:w-auto sm:max-w-none ${
                    isSelected ? 'border-[#F0C77B]/65 shadow-[0_0_40px_-14px_rgba(214,162,76,0.5)]' : 'hover:border-white/20'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => handleSelectWorld(w.id, true)}
                    className="block aspect-[4/3] w-full overflow-hidden bg-[#0A0E17] focus:outline-none"
                  >
                    <img
                      src={imgSrc}
                      alt={w.nameAr}
                      width={960}
                      height={720}
                      className="h-full w-full object-cover object-center transition duration-500 group-hover:scale-[1.03]"
                      style={{ imageRendering: 'pixelated' }}
                      loading="lazy"
                      decoding="async"
                    />
                  </button>

                  <div className="flex flex-1 flex-col p-4 sm:p-5">
                    <div className="mb-1.5 flex items-center justify-between gap-2">
                      <h3 className="text-base font-black text-[#F5F2EA] sm:text-lg">{w.nameAr}</h3>
                      <span className="shrink-0 rounded-full border border-white/12 bg-white/6 px-2.5 py-0.5 text-xs font-bold text-[#E2E8F0]">
                        {w.snackEmoji} {w.snackNameAr}
                      </span>
                    </div>
                    <p className="text-sm leading-relaxed text-[#CBD5E1]">{w.descriptionAr}</p>

                    {w.id === 'pixel' && (
                      <div className="mt-3 flex items-center gap-1.5">
                        {PIXEL_PETS.map((pet) => (
                          <button
                            key={pet.id}
                            type="button"
                            onClick={() => {
                              setPixelPet(pet.id);
                              setWorldId('pixel');
                              setScreenMode('face');
                              piezo.playTick();
                            }}
                            className={`min-h-[44px] flex-1 rounded-lg border py-1.5 text-sm font-bold transition ${
                              pixelPet === pet.id
                                ? 'border-[#FFB048]/70 bg-[#FFB048]/18 text-[#FDBA74]'
                                : 'border-white/10 bg-white/4 text-[#CBD5E1] hover:text-[#F5F2EA]'
                            }`}
                          >
                            {pet.emoji} {pet.nameAr}
                          </button>
                        ))}
                      </div>
                    )}

                    <button
                      type="button"
                      onClick={() => handleSelectWorld(w.id, true)}
                      className="mt-auto flex min-h-[44px] items-center justify-between border-t border-white/8 pt-3 text-sm font-bold"
                    >
                      <span style={{ color: w.accentHex }}>{isSelected ? 'مُفعّل الآن على المجسم' : 'عرض على المجسم'}</span>
                      <span className="text-[#CBD5E1] transition group-hover:-translate-x-1 group-hover:text-[#F5F2EA]">←</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* ================================================================ */}
        {/* SECTION 3: CORE FEATURES (Bento Desktop / Carousel Mobile)       */}
        {/* ================================================================ */}
        <section id="features" ref={featuresRef} className="scroll-section mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:py-20">
          <div className="mb-10 text-center">
            <p className="font-mono-spec mb-2 text-xs font-semibold tracking-[0.22em] text-[#14B8A6]">
              V1.1 FEATURES
            </p>
            <h2 className="text-3xl font-black tracking-tight text-[#F5F2EA] sm:text-4xl lg:text-5xl">
              مصمم للاستخدام اليومي على المكتب
            </h2>
            <p className="mt-2 text-sm text-[#94A3B8] md:hidden">اسحب أفقياً لاستعراض المزايا</p>
          </div>

          <div className="no-scrollbar -mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-2 md:mx-0 md:grid md:grid-cols-6 md:overflow-visible md:px-0 md:pb-0">
            <article className="bento-card glass-panel w-[84vw] max-w-sm shrink-0 snap-center rounded-3xl p-6 md:col-span-4 md:w-auto md:max-w-none md:p-7">
              <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-2xl border border-[#38BDF8]/35 bg-[#38BDF8]/12 text-[#38BDF8]">
                <Cpu className="h-5 w-5" />
              </div>
              <h3 className="text-xl font-black text-[#F5F2EA] sm:text-2xl">التبديل التلقائي لـ Stream Deck</h3>
              <p className="mt-2 max-w-xl text-sm leading-relaxed text-[#CBD5E1] sm:text-base">
                يتعرّف <span className="text-[#F5F2EA]">نواة · رفيقي</span> تلقائياً على النافذة النشطة على ويندوز
                ويبدّل أزراره الستة بين برامجك عبر كابل USB.
              </p>
            </article>

            <article className="bento-card glass-panel w-[84vw] max-w-sm shrink-0 snap-center rounded-3xl p-6 md:col-span-2 md:w-auto md:max-w-none md:p-7">
              <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-2xl border border-red-400/35 bg-red-500/12 text-red-300">
                <VolumeX className="h-5 w-5" />
              </div>
              <h3 className="text-lg font-black text-[#F5F2EA] sm:text-xl">الوضع الصامت للمكتب</h3>
              <p className="mt-2 text-sm leading-relaxed text-[#CBD5E1] sm:text-base">
                كتم فوري لنغمات اللمس والتنبيهات أثناء الاجتماعات أو العمل الليلي الهادئ، مع تعتيم تلقائي للشاشة.
              </p>
            </article>

            <article className="bento-card glass-panel w-[84vw] max-w-sm shrink-0 snap-center rounded-3xl p-6 md:col-span-2 md:w-auto md:max-w-none md:p-7">
              <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-2xl border border-[#D6A24C]/40 bg-[#D6A24C]/12 text-[#F0C77B]">
                <Clock className="h-5 w-5" />
              </div>
              <h3 className="text-lg font-black text-[#F5F2EA] sm:text-xl">مواقيت الصلاة والبومودورو</h3>
              <p className="mt-2 text-sm leading-relaxed text-[#CBD5E1] sm:text-base">
                ساعة أذان كاملة وجدول الصلوات الخمس بجانب مؤقت بومودورو{' '}
                <span className="font-mono-spec text-[#F5F2EA]">7-Segment</span> لتنظيم وقتك.
              </p>
            </article>

            <article className="bento-card glass-panel w-[84vw] max-w-sm shrink-0 snap-center rounded-3xl p-6 md:col-span-2 md:w-auto md:max-w-none md:p-7">
              <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-2xl border border-[#14B8A6]/40 bg-[#14B8A6]/12 text-[#5EEAD4]">
                <Cable className="h-5 w-5" />
              </div>
              <h3 className="text-lg font-black text-[#F5F2EA] sm:text-xl">كابل USB-C واحد</h3>
              <p className="mt-2 text-sm leading-relaxed text-[#CBD5E1] sm:text-base">
                طاقة وبيانات ومزامنة المهام والوسائط والأيقونات عبر كابل واحد يبقي مكتبك مرتباً.
              </p>
            </article>

            <article className="bento-card glass-panel w-[84vw] max-w-sm shrink-0 snap-center rounded-3xl p-6 md:col-span-2 md:w-auto md:max-w-none md:p-7">
              <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-2xl border border-white/20 bg-white/8 text-[#F5F2EA]">
                <Sparkles className="h-5 w-5" />
              </div>
              <h3 className="text-lg font-black text-[#F5F2EA] sm:text-xl">تطبيق ويندوز المرافق</h3>
              <p className="mt-2 text-sm leading-relaxed text-[#CBD5E1] sm:text-base">
                يتطلب ويندوز — تشغيل في الخلفية بجانب الساعة، واجهة تحكم عربية، ومزامنة سريعة.
              </p>
            </article>

            <article className="bento-card glass-panel w-[84vw] max-w-sm shrink-0 snap-center rounded-3xl p-6 md:col-span-3 md:w-auto md:max-w-none md:p-7">
              <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-2xl border border-[#38BDF8]/35 bg-[#38BDF8]/12 text-[#7DD3FC]">
                <Gamepad2 className="h-5 w-5" />
              </div>
              <h3 className="text-lg font-black text-[#F5F2EA] sm:text-xl">مكتبة Steam</h3>
              <p className="mt-2 text-sm leading-relaxed text-[#CBD5E1] sm:text-base">
                التفاصيل تُعلن لاحقاً.
              </p>
            </article>

            <article className="bento-card glass-panel w-[84vw] max-w-sm shrink-0 snap-center rounded-3xl p-6 md:col-span-3 md:w-auto md:max-w-none md:p-7">
              <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-2xl border border-[#D6A24C]/40 bg-[#D6A24C]/12 text-[#F0C77B]">
                <Smartphone className="h-5 w-5" />
              </div>
              <h3 className="text-lg font-black text-[#F5F2EA] sm:text-xl">تطبيق الهاتف</h3>
              <p className="mt-2 text-sm leading-relaxed text-[#CBD5E1] sm:text-base">
                التفاصيل تُعلن لاحقاً.
              </p>
            </article>
          </div>
        </section>

        {/* ================================================================ */}
        {/* SECTION 4: EXPLODED 3D VISUALIZATION + SPECS                     */}
        {/* ================================================================ */}
        <section id="architecture" ref={explodedSectionRef} className="scroll-section mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:py-22">
          <div className="mb-8 flex flex-col justify-between gap-4 md:flex-row md:items-end">
            <div>
              <p className="font-mono-spec mb-2 text-xs font-semibold tracking-[0.22em] text-[#F0C77B]">
                EXPLODED ARCHITECTURE
              </p>
              <h2 className="text-3xl font-black tracking-tight text-[#F5F2EA] sm:text-4xl lg:text-5xl">
                البنية الهندسية والأبعاد 3D
              </h2>
              <p className="mt-2 text-sm text-[#94A3B8] sm:text-base">
                تصوّر ثلاثي الأبعاد لطبقات الجهاز أثناء مرحلة التطوير.
              </p>
            </div>

            <div className="glass-pill flex min-h-[48px] items-center gap-3 rounded-2xl px-4 py-2">
              <label htmlFor="explode-range" className="text-sm font-bold text-[#CBD5E1]">
                تفكيك الطبقات
              </label>
              <input
                id="explode-range"
                type="range"
                min={0}
                max={100}
                value={Math.round(effectiveExplode * 100)}
                onChange={(e) => {
                  setArchitectureVisible(true);
                  setManualExplode(Number(e.target.value) / 100);
                }}
                className="h-6 w-28 accent-[#D6A24C]"
              />
              <span className="font-mono-spec min-w-[40px] text-sm font-bold text-[#F0C77B]">
                {Math.round(effectiveExplode * 100)}%
              </span>
            </div>
          </div>

          <div className="grid gap-6 lg:grid-cols-12">
            <div className="glass-panel relative overflow-hidden rounded-[28px] lg:col-span-7">
              <div className="h-[340px] w-full sm:h-[460px]">
                {isClient && architectureVisible ? (
                  <Suspense
                    fallback={
                      <SceneFallback
                        imageSrc={SCREEN_IMAGE_PATHS.hub}
                        label="جارٍ تحميل العرض التفجيري..."
                      />
                    }
                  >
                    <LazyNawahScene
                      enclosure={currentEnclosure}
                      world={worldId}
                      pixelPet={pixelPet}
                      screenMode={screenMode}
                      environmentMode="studio"
                      showPhoneComparison={false}
                      mood="happy"
                      xp={xp}
                      level={level}
                      deckApp={deckApp}
                      deckPage={deckPage}
                      deckFlashIndex={deckFlashIndex}
                      tasks={tasks}
                      media={media}
                      pomo={pomo}
                      ledColor={currentWorld.ledHex}
                      explodedAmount={effectiveExplode}
                      activeLayerId={activeLayerId}
                      showLayerCallouts={true}
                      pokeTrigger={0}
                      feedTimestamp={0}
                      bubbleText={null}
                      reducedMotion={reducedMotion}
                      onScreenTap={() => {}}
                      onSelectLayer={(id) => {
                        setActiveLayerId(id);
                        piezo.playTick();
                      }}
                      cameraPreset="exploded"
                    />
                  </Suspense>
                ) : (
                  <SceneFallback
                    imageSrc={SCREEN_IMAGE_PATHS.hub}
                    label="مرّر هنا لتحميل العرض التفجيري ثلاثي الأبعاد"
                  />
                )}
              </div>
              {manualExplode !== null && (
                <button
                  type="button"
                  onClick={() => setManualExplode(null)}
                  className="glass-pill absolute bottom-4 left-4 min-h-[44px] rounded-full px-4 py-2 text-xs font-bold text-[#CBD5E1] hover:text-[#F5F2EA]"
                >
                  ربط بالتمرير التلقائي
                </button>
              )}
            </div>

            <div className="flex flex-col gap-2.5 lg:col-span-5">
              {EXPLODED_LAYERS.map((layer, index) => {
                const active = activeLayerId === layer.id;
                return (
                  <button
                    key={layer.id}
                    type="button"
                    onClick={() => {
                      setArchitectureVisible(true);
                      setActiveLayerId(layer.id);
                      if (effectiveExplode < 0.5) setManualExplode(0.9);
                      piezo.playTick();
                    }}
                    className={`glass-panel min-h-[48px] rounded-2xl p-4 text-right transition ${
                      active ? 'border-[#F0C77B]/65 bg-[#D6A24C]/12' : 'hover:border-white/20'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <span className="font-mono-spec flex h-6 w-6 items-center justify-center rounded-md border border-[#D6A24C]/40 bg-[#D6A24C]/12 text-xs font-bold text-[#F0C77B]">
                          0{index + 1}
                        </span>
                        <span className="text-sm font-extrabold text-[#F5F2EA] sm:text-base">{layer.nameAr}</span>
                      </div>
                      <span className="font-mono-spec text-xs font-semibold text-[#94A3B8]">
                        {layer.spec}
                      </span>
                    </div>
                    <p className="mt-1.5 text-sm leading-relaxed text-[#CBD5E1]">{layer.descriptionAr}</p>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="mt-6 grid gap-5 lg:grid-cols-2">
            <div className="glass-panel rounded-3xl p-5 sm:p-7">
              <h3 className="mb-4 flex items-center gap-2 text-lg font-black text-[#F5F2EA]">
                <Ruler className="h-5 w-5 text-[#F0C77B]" />
                <span>المواصفات التصميمية (قابلة للتحديث)</span>
              </h3>
              <dl className="grid grid-cols-2 gap-3 text-sm">
                {[
                  { k: 'الأبعاد المستهدفة', v: '96 × 66 × 38 mm' },
                  { k: 'زاوية العرض', v: '15° Tilt' },
                  { k: 'الشاشة', v: '2.8" Touch' },
                  { k: 'الاتصال', v: 'ESP32 · USB-C' },
                  { k: 'النظام المطلوب', v: 'Windows' },
                  { k: 'الحالة الحالية', v: 'In Development' },
                ].map((spec) => (
                  <div key={spec.k} className="rounded-xl border border-white/8 bg-white/4 p-3.5">
                    <dt className="text-xs text-[#94A3B8] sm:text-sm">{spec.k}</dt>
                    <dd className="font-mono-spec mt-1 text-sm font-bold text-[#F5F2EA]">{spec.v}</dd>
                  </div>
                ))}
              </dl>
            </div>

            <div className="glass-panel rounded-3xl p-5 sm:p-7">
              <h3 className="mb-4 flex items-center gap-2 text-lg font-black text-[#F5F2EA]">
                <Box className="h-5 w-5 text-[#14B8A6]" />
                <span>ما يُتوقّع تضمينه مع الجهاز</span>
              </h3>
              <ul className="grid gap-2.5 text-sm sm:grid-cols-2">
                {[
                  'جهاز نواة · رفيقي V1.1',
                  'قلم لمس جانبي',
                  'كابل USB-C',
                  'تطبيق BuddyDeck لويندوز',
                ].map((item) => (
                  <li
                    key={item}
                    className="flex items-start gap-2.5 rounded-xl border border-white/8 bg-white/4 p-3.5 text-sm text-[#E2E8F0]"
                  >
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#14B8A6]" />
                    <span className="leading-snug">{item}</span>
                  </li>
                ))}
              </ul>
              <p className="mt-4 text-sm text-[#94A3B8]">
                محتويات العلبة النهائية تُؤكّد قبل بدء التصنيع.
              </p>
            </div>
          </div>
        </section>

        {/* ================================================================ */}
        {/* SECTION 5: HOW IT WORKS (#how-it-works)                          */}
        {/* ================================================================ */}
        <section id="how-it-works" className="scroll-section mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:py-20">
          <div className="mb-8 text-center">
            <p className="font-mono-spec mb-2 text-xs font-semibold tracking-[0.22em] text-[#F0C77B]">
              SETUP
            </p>
            <h2 className="text-3xl font-black tracking-tight text-[#F5F2EA] sm:text-4xl">
              كيف يعمل؟ في 3 خطوات
            </h2>
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            {[
              {
                step: '01',
                icon: Cable,
                title: 'وصّل كابل USB-C',
                desc: 'ضع نواة · رفيقي على مكتبك ووصله بكابل USB-C واحد مع جهاز ويندوز.',
              },
              {
                step: '02',
                icon: Download,
                title: 'شغّل تطبيق BuddyDeck',
                desc: 'يتطلب ويندوز — يضبط مواقيت الصلاة والمهام وأيقونات برامجك تلقائياً.',
              },
              {
                step: '03',
                icon: Sparkles,
                title: 'تنقّل بين الأوضاع باللمس',
                desc: 'الرفيق والبومودورو، ستريم ديك، مهام اليوم، الوسائط، ساعة الأذان، والطقس.',
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.step} className="glass-panel rounded-3xl p-6">
                  <div className="mb-4 flex items-center justify-between">
                    <span className="flex h-11 w-11 items-center justify-center rounded-2xl border border-[#D6A24C]/40 bg-[#D6A24C]/12 text-[#F0C77B]">
                      <Icon className="h-5 w-5" />
                    </span>
                    <span className="font-mono-spec text-2xl font-black text-white/15">{item.step}</span>
                  </div>
                  <h3 className="text-lg font-black text-[#F5F2EA]">{item.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#CBD5E1] sm:text-base">{item.desc}</p>
                </div>
              );
            })}
          </div>
        </section>

        {/* ================================================================ */}
        {/* SECTION 6: FAQ + VISIBLE WHATSAPP                                */}
        {/* ================================================================ */}
        <FaqSection />

        {/* ================================================================ */}
        {/* SECTION 7: INTEREST VALIDATION FORM                              */}
        {/* ================================================================ */}
        <InterestSection
          selectedEnclosure={enclosureId}
          selectedWorld={worldId}
          onSelectEnclosure={setEnclosureId}
          onSelectWorld={(w) => handleSelectWorld(w, false)}
        />
      </main>

      <footer className="relative z-10 border-t border-white/8 px-4 py-8 sm:px-6">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 text-center sm:flex-row sm:text-right">
          <div>
            <div className="text-base font-black text-[#F5F2EA]">نواة · رفيقي V1.1</div>
            <div className="text-sm text-[#94A3B8]">قيد التطوير · يتطلب ويندوز · تسجيل اهتمام مجاني</div>
          </div>
          <a
            href={WHATSAPP_DEFAULT_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="flex min-h-[44px] items-center gap-2 rounded-xl border border-[#22C55E]/40 bg-[#22C55E]/12 px-4 py-2 text-sm font-bold text-[#86EFAC] transition hover:bg-[#22C55E] hover:text-[#052E16]"
          >
            <MessageCircle className="h-4 w-4" />
            <span>واتساب مباشر</span>
          </a>
        </div>
      </footer>
    </div>
  );
}

export default App;
