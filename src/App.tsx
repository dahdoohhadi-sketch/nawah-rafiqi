import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import {
  Box,
  Cable,
  CheckCircle2,
  Clock,
  Cpu,
  Download,
  Layers,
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
  Sparkles,
  Utensils,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  DECK_PROFILES,
  ENCLOSURES,
  EXPLODED_LAYERS,
  INITIAL_TASKS,
  PIXEL_PETS,
  TRACKS,
  WORLDS,
  type DeckAppId,
  type EnclosureId,
  type EnvironmentMode,
  type MediaState,
  type MoodState,
  type PixelPetId,
  type PomoState,
  type ScreenMode,
  type TaskItem,
  type WorldId,
} from './types';
import { piezo } from './audio/piezoAudio';
import { NawahScene, type NawahSceneHandle } from './components/scene/NawahScene';
import { Navbar } from './components/Navbar';
import { WorldPreviewCanvas } from './components/WorldPreviewCanvas';
import { RealGallerySection } from './components/RealGallerySection';
import { PreOrderSection } from './components/PreOrderSection';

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

const SECTION_IDS = ['hero', 'worlds', 'features', 'architecture', 'how-it-works', 'preorder'];

export function App() {
  // Core hardware & display state
  const [enclosureId, setEnclosureId] = useState<EnclosureId>('obsidian');
  const [worldId, setWorldId] = useState<WorldId>('arabic');
  const [pixelPet, setPixelPet] = useState<PixelPetId>('fox');
  const [screenMode, setScreenMode] = useState<ScreenMode>('face');
  const [environmentMode, setEnvironmentMode] = useState<EnvironmentMode>('desk');
  const [showPhoneComparison, setShowPhoneComparison] = useState(false);

  // Audio & Scroll Spy
  const [muted, setMuted] = useState(false);
  const [activeSection, setActiveSection] = useState('hero');

  // Companion mood, poke combo, XP, speech bubble (strictly isolated to screenMode === 'face')
  const [mood, setMood] = useState<MoodState>('happy');
  const [pokeCombo, setPokeCombo] = useState(0);
  const [pokeTrigger, setPokeTrigger] = useState(0);
  const [xp, setXp] = useState(64);
  const [level, setLevel] = useState(30);
  const [bubbleText, setBubbleText] = useState<string | null>(null);
  const [toastText, setToastText] = useState<string | null>(null);
  const [feedTimestamp, setFeedTimestamp] = useState(0);
  const [bursts, setBursts] = useState<FloatingBurst[]>([]);

  // Live zoom readout
  const [zoomPct, setZoomPct] = useState(100);
  const heroSceneRef = useRef<NawahSceneHandle>(null);

  // Stream Deck state (2 pages per app)
  const [deckApp, setDeckApp] = useState<DeckAppId>('vscode');
  const [deckPage, setDeckPage] = useState(0);
  const [deckFlashIndex, setDeckFlashIndex] = useState<number | null>(null);

  // USB Tasks checklist state
  const [tasks, setTasks] = useState<TaskItem[]>(INITIAL_TASKS);

  // Media control state
  const [media, setMedia] = useState<MediaState>({
    title: TRACKS[0].title,
    artist: TRACKS[0].artist,
    playing: true,
    volume: 72,
    muted: false,
    silentMode: false,
    progress: 0.38,
    trackIndex: 0,
  });

  // Working Pomodoro timer state (starts ready at 25:00 matching firmware feel!)
  const [pomo, setPomo] = useState<PomoState>({
    running: false,
    secondsLeft: 25 * 60,
    totalSeconds: 25 * 60,
    phase: 'focus',
  });

  // Exploded View scroll choreography state
  const [explodedAmount, setExplodedAmount] = useState(0);
  const [manualExplode, setManualExplode] = useState<number | null>(null);
  const [activeLayerId, setActiveLayerId] = useState<string | null>('bezel');
  const explodedSectionRef = useRef<HTMLElement>(null);
  const featuresRef = useRef<HTMLElement>(null);

  // Timers
  const angryTimerRef = useRef<number | null>(null);
  const boredTimerRef = useRef<number | null>(null);
  const bubbleTimerRef = useRef<number | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const loveResetTimerRef = useRef<number | null>(null);

  const currentEnclosure = useMemo(
    () => ENCLOSURES.find((e) => e.id === enclosureId)!,
    [enclosureId],
  );
  const currentWorld = useMemo(
    () => WORLDS.find((w) => w.id === worldId)!,
    [worldId],
  );

  // CRITICAL ISOLATION: Red angry LED/ambient/keyboard ONLY applies when screenMode === 'face' AND mood === 'angry'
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

  // Safe mode switcher: IMMEDIATELY clears any anger, hearts, shake, bubbles, or red state when leaving 'face'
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

  // Active Scroll Spy via IntersectionObserver
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
        if (visible[0]?.target.id) {
          setActiveSection(visible[0].target.id);
        }
      },
      { rootMargin: '-25% 0px -45% 0px', threshold: [0.1, 0.25, 0.5] },
    );

    SECTION_IDS.forEach((id) => {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    });
    return () => observer.disconnect();
  }, []);

  // Real-time Pomodoro tick + media progress tick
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
        return { ...prev, progress: next > 1 ? 0.04 : next };
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  // GSAP ScrollTrigger for Exploded View + bento reveal choreography
  useEffect(() => {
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
  }, []);

  const spawnBursts = useCallback((symbol: string, color: string, count = 5) => {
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
  }, []);

  // Emotional poke reaction (called ONLY from upper half of 'face' screen!)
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
        boredTimerRef.current = window.setTimeout(() => {
          setMood('happy');
        }, 3200);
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

      loveResetTimerRef.current = window.setTimeout(() => {
        setMood('happy');
      }, 2800);
    }
  }, [clearMoodTimers, pokeCombo, showBubble, spawnBursts]);

  const handleToggleTask = useCallback((id: string) => {
    setTasks((prev) => prev.map((t) => (t.id === id ? { ...t, done: !t.done } : t)));
    piezo.playTick();
  }, []);

  const handleDeckPress = useCallback(
    (idx: number) => {
      const btn = DECK_PROFILES[deckApp].pages[deckPage % 2][idx];
      if (!btn) return;
      setDeckFlashIndex(idx);
      showToast(`${btn.shortcut} · تم تنفيذ: ${btn.label}`);
      piezo.playDeckKey();
      window.setTimeout(() => setDeckFlashIndex(null), 260);
    },
    [deckApp, deckPage, showToast],
  );

  const handleCycleTrack = useCallback((dir: 1 | -1) => {
    setMedia((prev) => {
      const nextIdx = (prev.trackIndex + dir + TRACKS.length) % TRACKS.length;
      return {
        ...prev,
        trackIndex: nextIdx,
        title: TRACKS[nextIdx].title,
        artist: TRACKS[nextIdx].artist,
        progress: 0.08,
        playing: true,
      };
    });
    piezo.playTick();
  }, []);

  // CRITICAL: Exact UV-mapped 640x480 touchscreen tap dispatcher isolated per screen!
  const handleScreenTap = useCallback(
    (cx: number, cy: number) => {
      if (screenMode === 'face') {
        // Upper half (0..280) => companion face poke reaction
        if (cy < 280) {
          triggerFacePoke();
          return;
        }
        // Lower 5 capsule pill buttons row (y = 398..474)
        if (cy >= 398) {
          const idx = cx < 130 ? 0 : cx < 256 ? 1 : cx < 382 ? 2 : cx < 508 ? 3 : 4;
          if (idx === 0) {
            setPomo((p) => ({ ...p, running: !p.running }));
            piezo.playTick();
          } else if (idx === 1) {
            setPomo({ running: false, secondsLeft: 25 * 60, totalSeconds: 25 * 60, phase: 'focus' });
            piezo.playTick();
          } else if (idx === 2) {
            document.getElementById('real-gallery')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
            piezo.playTick();
          } else if (idx === 3) {
            switchScreenMode('tasks');
          } else {
            switchScreenMode('deck');
          }
        }
        return;
      }

      if (screenMode === 'tasks') {
        // 4 interactive task rows: y = 136 + i*72 (height 60)
        if (cy >= 136 && cy <= 416) {
          const rowIdx = Math.floor((cy - 136) / 72);
          const task = tasks[rowIdx];
          if (task) {
            handleToggleTask(task.id);
          }
        }
        return;
      }

      if (screenMode === 'deck') {
        // Side arrows for switching Page 1 <-> Page 2
        if (cy >= 200 && cy <= 310 && cx <= 56) {
          setDeckPage((p) => (p === 0 ? 1 : 0));
          showToast('تم التبديل إلى صفحة أخرى');
          piezo.playTick();
          return;
        }
        if (cy >= 200 && cy <= 310 && cx >= 584) {
          setDeckPage((p) => (p === 0 ? 1 : 0));
          showToast('تم التبديل إلى صفحة أخرى');
          piezo.playTick();
          return;
        }
        // 3x2 grid of keys: startX=64, startY=92, kw=158, kh=148, gap=19
        const col = Math.floor((cx - 64) / 177);
        const row = Math.floor((cy - 92) / 167);
        if (col >= 0 && col < 3 && row >= 0 && row < 2) {
          const idx = row * 3 + col;
          handleDeckPress(idx);
        }
        return;
      }

      if (screenMode === 'media') {
        // Top-left mute chip
        if (cy < 70 && cx < 175) {
          setMedia((m) => {
            const nextMuted = !m.muted;
            showToast(nextMuted ? 'تم كتم الصوت' : 'تم إلغاء الكتم');
            return { ...m, muted: nextMuted };
          });
          piezo.playTick();
          return;
        }
        // 5 transport buttons row (y = 280..388)
        if (cy >= 280 && cy <= 388) {
          if (cx < 156) {
            setMedia((m) => {
              const v = Math.max(0, m.volume - 10);
              showToast(`خفض الصوت: ${v}%`);
              return { ...m, volume: v, muted: false };
            });
            piezo.playTick();
          } else if (cx < 268) {
            handleCycleTrack(-1);
            showToast('المقطع السابق');
          } else if (cx < 394) {
            setMedia((m) => {
              showToast(!m.playing ? 'تشغيل الوسائط' : 'إيقاف مؤقت');
              return { ...m, playing: !m.playing };
            });
            piezo.playTick();
          } else if (cx < 504) {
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
      }
    },
    [handleCycleTrack, handleDeckPress, handleToggleTask, screenMode, showToast, switchScreenMode, tasks, triggerFacePoke],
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

    loveResetTimerRef.current = window.setTimeout(() => {
      setMood('happy');
    }, 2400);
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
    if (scrollToHero) {
      document.getElementById('hero')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleToggleMute = () => {
    const next = !muted;
    setMuted(next);
    piezo.setMuted(next);
    if (!next) piezo.playTick();
  };

  const handleNavigate = (sectionId: string) => {
    document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const effectiveExplode = manualExplode ?? explodedAmount;
  const activeDeckButtons = DECK_PROFILES[deckApp].pages[deckPage % 2];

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
        onNavigate={handleNavigate}
        activeSection={activeSection}
        world={worldId}
        mood={mood}
        screenMode={screenMode}
      />

      <main className="relative z-10">
        {/* ================================================================ */}
        {/* SECTION 1: HERO + INTERACTIVE 3D STUDIO                          */}
        {/* ================================================================ */}
        <section id="hero" className="scroll-section mx-auto max-w-6xl px-4 pb-14 pt-24 sm:px-6 sm:pt-28 lg:pb-20">
          <div className="mb-5 flex flex-col items-center text-center sm:mb-7">
            <h1 className="max-w-4xl text-4xl font-black leading-[1.15] tracking-tight text-[#F5F2EA] sm:text-5xl lg:text-6xl">
              نواة · رفيقي <span className="font-mono-spec text-[#F0C77B]">V1.1</span>
            </h1>
            <p className="mt-2.5 max-w-2xl text-sm leading-relaxed text-[#94A3B8] sm:text-lg">
              رفيق مكتبك الذكي بتصميم صناعي فاخر — شاشة لمس <span className="font-mono-spec text-[#F5F2EA]">2.8&quot;</span> حية،
              أربعة عوالم مطابقة للفيرموير الحقيقي، ستريم ديك تفاعلي، ومواقيت الصلاة عبر كابل{' '}
              <span className="font-mono-spec text-[#F5F2EA]">USB-C</span> واحد.
            </p>
          </div>

          {/* 3D Interactive Studio Viewport (NO overlapping floating badge above the device screen!) */}
          <div className="glass-panel relative overflow-hidden rounded-[28px] border border-white/10">
            {/* Environment toggle cleanly tucked at top-left corner */}
            <div className="pointer-events-none absolute inset-x-0 top-0 z-20 flex items-center justify-end gap-1.5 px-3.5 py-3 sm:px-5">
              <div className="pointer-events-auto flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setEnvironmentMode((prev) => (prev === 'desk' ? 'studio' : 'desk'));
                    piezo.playTick();
                  }}
                  className="glass-pill flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold text-[#E2E8F0] transition hover:border-[#D6A24C]/55"
                >
                  {environmentMode === 'desk' ? (
                    <>
                      <Ruler className="h-3.5 w-3.5 text-[#F0C77B]" />
                      <span>استوديو القياسات</span>
                    </>
                  ) : (
                    <>
                      <Layers className="h-3.5 w-3.5 text-[#14B8A6]" />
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
                    className={`glass-pill flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold transition ${
                      showPhoneComparison
                        ? 'border-[#F0C77B]/70 bg-[#D6A24C]/20 text-[#F0C77B]'
                        : 'text-[#E2E8F0] hover:border-white/30'
                    }`}
                  >
                    <MonitorSmartphone className="h-3.5 w-3.5" />
                    <span className="hidden sm:inline">مقارنة بهاتف 6.1&quot;</span>
                  </button>
                )}
              </div>
            </div>

            {/* 3D Canvas Container */}
            <div className="relative h-[400px] w-full sm:h-[500px] lg:h-[550px]">
              <NawahScene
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
                onScreenTap={handleScreenTap}
                onZoomChange={setZoomPct}
                cameraPreset={environmentMode === 'studio' ? 'studio' : 'hero'}
              />

              {/* Floating hearts / anger burst particles ONLY in face mode */}
              {screenMode === 'face' && (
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

            {/* Bottom Zoom Controls & Context-Aware Interaction Hint HUD */}
            <div className="pointer-events-none absolute inset-x-0 bottom-3 z-20 flex items-center justify-between px-3.5 sm:px-5">
              <div className="glass-pill hidden items-center gap-2 rounded-full px-3 py-1.5 text-[11px] font-semibold text-[#CBD5E1] sm:flex">
                {screenMode === 'face' ? (
                  <span>انقر على وجه رفيقي للتفاعل ({Math.min(pokeCombo, 6)}/6) · أو على أزرار الشريط السفلي</span>
                ) : screenMode === 'tasks' ? (
                  <span>انقر مباشرة على أي مهمة فوق الشاشة للتأشير عليها ✓</span>
                ) : screenMode === 'deck' ? (
                  <span>انقر على أي زر في الشاشة أو على السهمين لتقليب الصفحات</span>
                ) : (
                  <span>انقر على أزرار التحكم بالصوت والتشغيل مباشرة فوق الشاشة</span>
                )}
              </div>

              <div className="glass-pill pointer-events-auto mr-auto flex items-center gap-1 rounded-full p-1">
                <button
                  type="button"
                  onClick={() => heroSceneRef.current?.zoomOut()}
                  aria-label="تصغير"
                  className="flex h-7 w-7 items-center justify-center rounded-full text-[#E2E8F0] transition hover:bg-white/10"
                >
                  <Minus className="h-3.5 w-3.5" />
                </button>
                <span className="font-mono-spec min-w-[44px] text-center text-[11px] font-bold text-[#F0C77B]">
                  {zoomPct}%
                </span>
                <button
                  type="button"
                  onClick={() => heroSceneRef.current?.zoomIn()}
                  aria-label="تكبير"
                  className="flex h-7 w-7 items-center justify-center rounded-full text-[#E2E8F0] transition hover:bg-white/10"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => heroSceneRef.current?.resetView()}
                  aria-label="إعادة ضبط زاوية العرض"
                  className="flex h-7 w-7 items-center justify-center rounded-full text-[#94A3B8] transition hover:bg-white/10 hover:text-[#F5F2EA]"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </div>

          {/* Compact Glassmorphic Studio Control Dock */}
          <div className="glass-panel mt-4 rounded-3xl p-4 sm:p-5">
            <div className="flex flex-col gap-3.5 lg:flex-row lg:items-center lg:justify-between">
              {/* Screen Mode Selector */}
              <div className="grid grid-cols-2 gap-1.5 sm:flex sm:flex-wrap sm:items-center">
                {[
                  { id: 'face' as ScreenMode, label: 'الرفيق والبومودورو' },
                  { id: 'deck' as ScreenMode, label: 'ستريم ديك' },
                  { id: 'tasks' as ScreenMode, label: 'مهام اليوم' },
                  { id: 'media' as ScreenMode, label: 'الوسائط' },
                ].map((tab) => {
                  const active = screenMode === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => switchScreenMode(tab.id)}
                      className={`rounded-xl px-3.5 py-2 text-xs font-bold transition sm:text-sm ${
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

              {/* Enclosure Finishes + Feed Button */}
              <div className="flex flex-wrap items-center justify-between gap-2 sm:justify-start">
                <div className="flex items-center gap-1 rounded-xl border border-white/10 bg-white/4 px-2 py-1.5">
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
                        className={`flex items-center gap-1.5 rounded-lg px-2 py-1 text-[11px] font-bold transition ${
                          active ? 'bg-white/12 text-[#F5F2EA]' : 'text-[#94A3B8] hover:text-[#F5F2EA]'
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
                  className="flex items-center gap-2 rounded-xl border border-[#14B8A6]/45 bg-[#14B8A6]/15 px-3.5 py-2 text-xs font-extrabold text-[#5EEAD4] transition hover:bg-[#14B8A6]/25 sm:text-sm"
                >
                  <Utensils className="h-4 w-4" />
                  <span>إطعام رفيقي {currentWorld.snackEmoji}</span>
                </button>
              </div>
            </div>

            {/* Contextual Sub-Controls Synced Live with the 3D LCD Screen */}
            <div className="mt-4 border-t border-white/8 pt-3.5">
              {screenMode === 'face' && (
                <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                  <div className="no-scrollbar flex items-center gap-2 overflow-x-auto pb-1 md:flex-wrap md:pb-0">
                    <span className="shrink-0 text-xs font-bold text-[#94A3B8]">العالم:</span>
                    {WORLDS.map((w) => {
                      const active = w.id === worldId;
                      return (
                        <button
                          key={w.id}
                          type="button"
                          onClick={() => handleSelectWorld(w.id)}
                          className={`flex shrink-0 items-center gap-2 rounded-xl border px-3 py-1.5 text-xs font-bold transition ${
                            active
                              ? 'border-[#F0C77B]/70 bg-white/12 text-[#F5F2EA]'
                              : 'border-white/8 bg-white/4 text-[#94A3B8] hover:border-white/20'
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
                            className={`rounded-lg px-2 py-1 text-xs font-bold transition ${
                              pixelPet === pet.id
                                ? 'bg-[#F97316]/25 text-[#FDBA74]'
                                : 'text-[#94A3B8] hover:text-[#F5F2EA]'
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
                      className="flex items-center gap-1.5 rounded-xl border border-white/12 bg-white/6 px-3 py-1.5 text-xs font-bold text-[#F5F2EA] hover:border-[#D6A24C]/50"
                    >
                      {pomo.running ? <Pause className="h-3.5 w-3.5 text-[#F0C77B]" /> : <Play className="h-3.5 w-3.5 text-[#14B8A6]" />}
                      <span>{pomo.running ? 'إيقاف المؤقت' : 'تشغيل البومودورو'}</span>
                    </button>
                  </div>
                </div>
              )}

              {screenMode === 'deck' && (
                <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-bold text-[#94A3B8]">التطبيق النشط:</span>
                    {(['chrome', 'vscode', 'premiere'] as DeckAppId[]).map((app) => {
                      const prof = DECK_PROFILES[app];
                      const active = deckApp === app;
                      return (
                        <button
                          key={app}
                          type="button"
                          onClick={() => {
                            setDeckApp(app);
                            setDeckPage(0);
                            showToast(`تم التحويل التلقائي إلى ${prof.name}`);
                            piezo.playSwitchWorld();
                          }}
                          className={`font-mono-spec rounded-xl border px-3 py-1.5 text-xs font-bold transition ${
                            active
                              ? 'border-white/50 bg-white/14 text-[#F5F2EA]'
                              : 'border-white/10 bg-white/4 text-[#94A3B8] hover:text-[#F5F2EA]'
                          }`}
                        >
                          {prof.name}
                        </button>
                      );
                    })}
                    <button
                      type="button"
                      onClick={() => {
                        setDeckPage((p) => (p === 0 ? 1 : 0));
                        piezo.playTick();
                      }}
                      className="rounded-xl border border-[#D6A24C]/40 bg-[#D6A24C]/12 px-3 py-1.5 text-xs font-bold text-[#F0C77B]"
                    >
                      صفحة {deckPage + 1}/2
                    </button>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {activeDeckButtons.slice(0, 4).map((btn, idx) => (
                      <button
                        key={btn.id}
                        type="button"
                        onClick={() => handleDeckPress(idx)}
                        className="rounded-lg border border-white/10 bg-white/5 px-2.5 py-1 text-[11px] font-bold text-[#E2E8F0] transition hover:border-[#F0C77B]/60"
                      >
                        {btn.icon} {btn.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {screenMode === 'tasks' && (
                <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
                  {tasks.map((task) => (
                    <button
                      key={task.id}
                      type="button"
                      onClick={() => handleToggleTask(task.id)}
                      className={`flex items-center gap-2.5 rounded-xl border px-3 py-2 text-right text-xs font-bold transition ${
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
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <Music className="h-4 w-4 text-[#F0C77B]" />
                    <span className="text-sm font-bold text-[#F5F2EA]">{media.title}</span>
                    <span className="hidden text-xs text-[#94A3B8] sm:inline">— {media.artist}</span>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setMedia((m) => ({ ...m, volume: Math.max(0, m.volume - 10), muted: false }));
                        piezo.playTick();
                      }}
                      className="rounded-lg border border-white/10 bg-white/6 px-2.5 py-1.5 text-xs font-bold hover:border-white/25"
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleCycleTrack(-1)}
                      className="rounded-lg border border-white/10 bg-white/6 px-2.5 py-1.5 text-xs font-bold hover:border-white/25"
                    >
                      <SkipForward className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setMedia((m) => ({ ...m, playing: !m.playing }));
                        piezo.playTick();
                      }}
                      className="rounded-lg bg-[#D6A24C] px-3.5 py-1.5 text-xs font-bold text-[#090C12]"
                    >
                      {media.playing ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleCycleTrack(1)}
                      className="rounded-lg border border-white/10 bg-white/6 px-2.5 py-1.5 text-xs font-bold hover:border-white/25"
                    >
                      <SkipBack className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setMedia((m) => ({ ...m, volume: Math.min(100, m.volume + 10), muted: false }));
                        piezo.playTick();
                      }}
                      className="rounded-lg border border-white/10 bg-white/6 px-2.5 py-1.5 text-xs font-bold hover:border-white/25"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setMedia((m) => ({ ...m, muted: !m.muted }));
                        piezo.playTick();
                      }}
                      className={`rounded-lg border px-2.5 py-1.5 text-xs font-bold transition ${
                        media.muted ? 'border-red-500/50 bg-red-500/15 text-red-300' : 'border-white/10 bg-white/6 text-[#E2E8F0]'
                      }`}
                    >
                      {media.muted ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setMedia((m) => ({ ...m, silentMode: !m.silentMode }));
                        piezo.playTick();
                      }}
                      className={`rounded-lg border px-3 py-1.5 text-xs font-bold transition ${
                        media.silentMode
                          ? 'border-red-500/50 bg-red-500/15 text-red-300'
                          : 'border-white/10 bg-white/6 text-[#94A3B8] hover:text-[#F5F2EA]'
                      }`}
                    >
                      الوضع الصامت
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </section>

        {/* ================================================================ */}
        {/* SECTION 2: REAL PHOTOS GALLERY + THE 4 LIVE INTERACTIVE WORLDS   */}
        {/* ================================================================ */}
        <section id="worlds" className="scroll-section mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:py-22">
          {/* Authentic Real Hardware Photo Gallery */}
          <RealGallerySection />

          <div className="mb-8 flex flex-col justify-between gap-3 md:flex-row md:items-end">
            <div>
              <p className="font-mono-spec mb-2 text-xs font-semibold tracking-[0.22em] text-[#F0C77B]">
                FOUR LIVING WORLDS
              </p>
              <h2 className="text-3xl font-black tracking-tight text-[#F5F2EA] sm:text-4xl lg:text-5xl">
                أربعة عوالم حيّة على مكتبك
              </h2>
            </div>
            <p className="max-w-md text-xs leading-relaxed text-[#94A3B8] sm:text-sm">
              اسحب أفقياً على الجوال أو انقر على أي عالم ليقفز مباشرة إلى شاشة المجسم ثلاثي الأبعاد بنفس رسوم فيرموير V1.1.
            </p>
          </div>

          {/* Horizontal snap carousel on mobile, 4-col grid on desktop */}
          <div className="no-scrollbar -mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-2 sm:mx-0 sm:grid sm:grid-cols-2 sm:overflow-visible sm:px-0 sm:pb-0 lg:grid-cols-4">
            {WORLDS.map((w) => {
              const isSelected = w.id === worldId;
              return (
                <button
                  key={w.id}
                  type="button"
                  onClick={() => handleSelectWorld(w.id, true)}
                  className={`glass-panel group flex w-[82vw] max-w-[320px] shrink-0 snap-center flex-col overflow-hidden rounded-3xl text-right transition duration-300 hover:-translate-y-1.5 sm:w-auto sm:max-w-none ${
                    isSelected ? 'border-[#F0C77B]/65 shadow-[0_0_40px_-14px_rgba(214,162,76,0.5)]' : 'hover:border-white/20'
                  }`}
                >
                  <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#0A0E17]">
                    <WorldPreviewCanvas world={w.id} pixelPet={pixelPet} />
                    <span className="absolute right-2.5 top-2.5 rounded-full border border-white/15 bg-[#090D16]/78 px-2.5 py-0.5 text-[10px] font-bold text-[#F5F2EA] backdrop-blur-md">
                      {w.snackEmoji} {w.snackNameAr}
                    </span>
                  </div>

                  <div className="flex flex-1 flex-col p-4 sm:p-5">
                    <div className="mb-1 flex items-center justify-between gap-2">
                      <h3 className="text-base font-black text-[#F5F2EA] sm:text-lg">{w.nameAr}</h3>
                      <span
                        className="h-2.5 w-2.5 shrink-0 rounded-full"
                        style={{ backgroundColor: w.ambientHex, boxShadow: `0 0 10px ${w.ambientHex}` }}
                      />
                    </div>
                    <p className="text-xs leading-relaxed text-[#94A3B8]">{w.descriptionAr}</p>
                    <div className="mt-4 flex items-center justify-between border-t border-white/8 pt-3 text-xs font-bold">
                      <span style={{ color: w.accentHex }}>{isSelected ? 'مُفعّل الآن على المجسم' : 'عرض على المجسم'}</span>
                      <span className="text-[#94A3B8] transition group-hover:-translate-x-1 group-hover:text-[#F5F2EA]">←</span>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* ================================================================ */}
        {/* SECTION 3: COMMERCIAL V1.1 FEATURES BENTO (Carousel on Mobile!)  */}
        {/* ================================================================ */}
        <section id="features" ref={featuresRef} className="scroll-section mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:py-22">
          <div className="mb-10 text-center">
            <p className="font-mono-spec mb-2 text-xs font-semibold tracking-[0.22em] text-[#14B8A6]">
              COMMERCIAL EDITION V1.1
            </p>
            <h2 className="text-3xl font-black tracking-tight text-[#F5F2EA] sm:text-4xl lg:text-5xl">
              مصمم للاستخدام اليومي الاحترافي
            </h2>
            <p className="mt-2 text-xs text-[#94A3B8] md:hidden">اسحب أفقياً لاستعراض المزايا</p>
          </div>

          <div className="no-scrollbar -mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-2 md:mx-0 md:grid md:grid-cols-6 md:overflow-visible md:px-0 md:pb-0">
            <article className="bento-card glass-panel w-[84vw] max-w-sm shrink-0 snap-center rounded-3xl p-6 md:col-span-4 md:w-auto md:max-w-none md:p-7">
              <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-2xl border border-[#38BDF8]/35 bg-[#38BDF8]/12 text-[#38BDF8]">
                <Cpu className="h-5 w-5" />
              </div>
              <h3 className="text-xl font-black text-[#F5F2EA] sm:text-2xl">التبديل التلقائي لـ Stream Deck</h3>
              <p className="mt-2 max-w-xl text-sm leading-relaxed text-[#94A3B8] sm:text-base">
                يتعرّف جهاز <span className="text-[#F5F2EA]">نواة · رفيقي</span> تلقائياً على النافذة النشطة على ويندوز
                ويبدّل أزراره الستة بين <span className="font-mono-spec text-[#E2E8F0]">Chrome</span> و
                <span className="font-mono-spec text-[#E2E8F0]"> VS Code</span> و
                <span className="font-mono-spec text-[#E2E8F0]"> Premiere</span> عبر بروتوكول USB فائق الاستقرار.
              </p>
            </article>

            <article className="bento-card glass-panel w-[84vw] max-w-sm shrink-0 snap-center rounded-3xl p-6 md:col-span-2 md:w-auto md:max-w-none md:p-7">
              <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-2xl border border-red-400/35 bg-red-500/12 text-red-300">
                <VolumeX className="h-5 w-5" />
              </div>
              <h3 className="text-lg font-black text-[#F5F2EA] sm:text-xl">الوضع الصامت للمكتب</h3>
              <p className="mt-2 text-sm leading-relaxed text-[#94A3B8]">
                كتم فوري لنغمات اللمس وتنبيهات البيزو بلمسة واحدة أثناء الاجتماعات أو العمل الليلي الهادئ، مع تعتيم تلقائي للشاشة.
              </p>
            </article>

            <article className="bento-card glass-panel w-[84vw] max-w-sm shrink-0 snap-center rounded-3xl p-6 md:col-span-2 md:w-auto md:max-w-none md:p-7">
              <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-2xl border border-[#D6A24C]/40 bg-[#D6A24C]/12 text-[#F0C77B]">
                <Clock className="h-5 w-5" />
              </div>
              <h3 className="text-lg font-black text-[#F5F2EA] sm:text-xl">مواقيت الصلاة والبومودورو</h3>
              <p className="mt-2 text-sm leading-relaxed text-[#94A3B8]">
                عرض دائم لموعد الصلاة القادمة وساعة أذان رقمية دقيقة بجانب مؤقت بومودورو{' '}
                <span className="font-mono-spec text-[#F5F2EA]">7-Segment</span> حقيقي يحافظ على إيقاع يومك.
              </p>
            </article>

            <article className="bento-card glass-panel w-[84vw] max-w-sm shrink-0 snap-center rounded-3xl p-6 md:col-span-2 md:w-auto md:max-w-none md:p-7">
              <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-2xl border border-[#14B8A6]/40 bg-[#14B8A6]/12 text-[#5EEAD4]">
                <Cable className="h-5 w-5" />
              </div>
              <h3 className="text-lg font-black text-[#F5F2EA] sm:text-xl">كابل USB-C واحد</h3>
              <p className="mt-2 text-sm leading-relaxed text-[#94A3B8]">
                طاقة وبيانات ومزامنة المهام والوسائط والأيقونات عبر كابل واحد مضفّر مرتب يبقي سطح مكتبك نظيفاً تماماً.
              </p>
            </article>

            <article className="bento-card glass-panel w-[84vw] max-w-sm shrink-0 snap-center rounded-3xl p-6 md:col-span-2 md:w-auto md:max-w-none md:p-7">
              <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-2xl border border-white/20 bg-white/8 text-[#F5F2EA]">
                <Sparkles className="h-5 w-5" />
              </div>
              <h3 className="text-lg font-black text-[#F5F2EA] sm:text-xl">مثبّت ويندوز الاحترافي</h3>
              <p className="mt-2 text-sm leading-relaxed text-[#94A3B8]">
                تشغيل تلقائي في الخلفية بجانب الساعة، واجهة تحكم عربية كاملة، ومزامنة سريعة بدون أي إعدادات برمجية.
              </p>
            </article>
          </div>
        </section>

        {/* ================================================================ */}
        {/* SECTION 4: SCROLL-DRIVEN EXPLODED VIEW + SPECS + BOX CONTENTS    */}
        {/* ================================================================ */}
        <section id="architecture" ref={explodedSectionRef} className="scroll-section mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:py-24">
          <div className="mb-8 flex flex-col justify-between gap-4 md:flex-row md:items-end">
            <div>
              <p className="font-mono-spec mb-2 text-xs font-semibold tracking-[0.22em] text-[#F0C77B]">
                EXPLODED ARCHITECTURE
              </p>
              <h2 className="text-3xl font-black tracking-tight text-[#F5F2EA] sm:text-4xl lg:text-5xl">
                البنية الهندسية والأبعاد 3D
              </h2>
            </div>

            <div className="glass-pill flex items-center gap-3 rounded-2xl px-4 py-2.5">
              <span className="text-xs font-bold text-[#94A3B8]">تفكيك الطبقات</span>
              <input
                type="range"
                min={0}
                max={100}
                value={Math.round(effectiveExplode * 100)}
                onChange={(e) => setManualExplode(Number(e.target.value) / 100)}
                className="h-1.5 w-28 accent-[#D6A24C]"
              />
              <span className="font-mono-spec min-w-[38px] text-xs font-bold text-[#F0C77B]">
                {Math.round(effectiveExplode * 100)}%
              </span>
            </div>
          </div>

          <div className="grid gap-6 lg:grid-cols-12">
            <div className="glass-panel relative overflow-hidden rounded-[28px] lg:col-span-7">
              <div className="h-[380px] w-full sm:h-[460px]">
                <NawahScene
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
                  onScreenTap={() => {}}
                  onSelectLayer={(id) => {
                    setActiveLayerId(id);
                    piezo.playTick();
                  }}
                  cameraPreset="exploded"
                />
              </div>
              {manualExplode !== null && (
                <button
                  type="button"
                  onClick={() => setManualExplode(null)}
                  className="glass-pill absolute bottom-4 left-4 rounded-full px-3 py-1 text-[11px] font-bold text-[#94A3B8] hover:text-[#F5F2EA]"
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
                      setActiveLayerId(layer.id);
                      if (effectiveExplode < 0.5) setManualExplode(0.9);
                      piezo.playTick();
                    }}
                    className={`glass-panel rounded-2xl p-3.5 text-right transition sm:p-4 ${
                      active ? 'border-[#F0C77B]/65 bg-[#D6A24C]/12' : 'hover:border-white/20'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <span className="font-mono-spec flex h-6 w-6 items-center justify-center rounded-md border border-[#D6A24C]/40 bg-[#D6A24C]/12 text-[11px] font-bold text-[#F0C77B]">
                          0{index + 1}
                        </span>
                        <span className="text-sm font-extrabold text-[#F5F2EA]">{layer.nameAr}</span>
                      </div>
                      <span className="font-mono-spec text-[10px] font-semibold text-[#94A3B8]">
                        {layer.spec.split('·')[0].trim()}
                      </span>
                    </div>
                    <p className="mt-1.5 text-xs leading-relaxed text-[#94A3B8]">{layer.descriptionAr}</p>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="mt-6 grid gap-5 lg:grid-cols-2">
            <div className="glass-panel rounded-3xl p-5 sm:p-7">
              <h3 className="mb-4 flex items-center gap-2 text-base font-black text-[#F5F2EA] sm:text-lg">
                <Ruler className="h-5 w-5 text-[#F0C77B]" />
                <span>المواصفات الفيزيائية الدقيقة</span>
              </h3>
              <dl className="grid grid-cols-2 gap-3 text-sm">
                {[
                  { k: 'الأبعاد الكلية', v: '96 × 66 × 38 mm' },
                  { k: 'زاوية العرض', v: '15° Tilt' },
                  { k: 'الشاشة', v: '2.8" Touch' },
                  { k: 'الاتصال', v: 'ESP32 · USB-C' },
                  { k: 'مواد الهيكل', v: 'Matte 3D Printed' },
                  { k: 'الإطار الأمامي', v: '4-Bar Alloy' },
                ].map((spec) => (
                  <div key={spec.k} className="rounded-xl border border-white/8 bg-white/4 p-3">
                    <dt className="text-xs text-[#94A3B8]">{spec.k}</dt>
                    <dd className="font-mono-spec mt-1 text-xs font-bold text-[#F5F2EA] sm:text-sm">{spec.v}</dd>
                  </div>
                ))}
              </dl>
            </div>

            <div className="glass-panel rounded-3xl p-5 sm:p-7">
              <h3 className="mb-4 flex items-center gap-2 text-base font-black text-[#F5F2EA] sm:text-lg">
                <Box className="h-5 w-5 text-[#14B8A6]" />
                <span>محتويات الصندوق الفاخر</span>
              </h3>
              <ul className="grid gap-2.5 text-sm sm:grid-cols-2">
                {[
                  'جهاز نواة · رفيقي V1.1 باللون المختار',
                  'قلم لمس جانبي متوازن مع المشبك',
                  'كابل USB-C مضفّر عالي الجودة',
                  'بطاقة الدفعة التأسيسية المرقّمة',
                  'تطبيق BuddyDeck لويندوز',
                  'علبة إهداء فاخرة مبطّنة',
                ].map((item) => (
                  <li
                    key={item}
                    className="flex items-start gap-2 rounded-xl border border-white/8 bg-white/4 p-3 text-xs text-[#E2E8F0] sm:text-sm"
                  >
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#14B8A6]" />
                    <span className="leading-snug">{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        {/* ================================================================ */}
        {/* SECTION 5: HOW IT WORKS (#how-it-works)                          */}
        {/* ================================================================ */}
        <section id="how-it-works" className="scroll-section mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:py-20">
          <div className="mb-8 text-center">
            <p className="font-mono-spec mb-2 text-xs font-semibold tracking-[0.22em] text-[#F0C77B]">
              PLUG &amp; PLAY SETUP
            </p>
            <h2 className="text-3xl font-black tracking-tight text-[#F5F2EA] sm:text-4xl">
              كيف يعمل؟ في 3 خطوات فقط
            </h2>
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            {[
              {
                step: '01',
                icon: Cable,
                title: 'وصّل كابل USB-C',
                desc: 'ضع نواة · رفيقي على مكتبك ووصله بكابل USB-C واحد مع جهاز الكمبيوتر دون محولات طاقة إضافية.',
              },
              {
                step: '02',
                icon: Download,
                title: 'شغّل BuddyDeck',
                desc: 'ثبّت تطبيق ويندوز الاحترافي ليبدأ التشغيل التلقائي ويضبط مواقيت الصلاة والمهام وأيقونات برامجك.',
              },
              {
                step: '03',
                icon: Sparkles,
                title: 'استمتع بـ 4 أوضاع ذكية',
                desc: 'تنقّل بلمسة واحدة بين الرفيق والبومودورو، ستريم ديك التلقائي، مهام اليوم، والتحكم بالوسائط والصوت.',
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
                  <p className="mt-2 text-sm leading-relaxed text-[#94A3B8]">{item.desc}</p>
                </div>
              );
            })}
          </div>
        </section>

        {/* ================================================================ */}
        {/* SECTION 6: FOUNDERS PRE-ORDER & LIVE EMAIL/WHATSAPP PASS         */}
        {/* ================================================================ */}
        <PreOrderSection
          selectedEnclosure={enclosureId}
          selectedWorld={worldId}
          onSelectEnclosure={setEnclosureId}
          onSelectWorld={(w) => handleSelectWorld(w, false)}
        />
      </main>

      {/* Minimal Industrial Footer */}
      <footer className="relative z-10 border-t border-white/8 px-4 py-8 sm:px-6">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 text-center sm:flex-row sm:text-right">
          <div>
            <div className="text-sm font-black text-[#F5F2EA]">نواة · رفيقي V1.1</div>
            <div className="text-xs text-[#94A3B8]">تصميم صناعي وتطوير عربي · الدفعة التأسيسية 2026</div>
          </div>
          <div className="font-mono-spec text-xs text-[#64748B]">
            96×66×38mm · ESP32 · USB-C · V1.1
          </div>
        </div>
      </footer>
    </div>
  );
}

export default App;
