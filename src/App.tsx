import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import {
  Box,
  Cable,
  CheckCircle2,
  Clock,
  Cpu,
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
import { FloatingMascot } from './components/FloatingMascot';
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

export function App() {
  // Core hardware & display state
  const [enclosureId, setEnclosureId] = useState<EnclosureId>('obsidian');
  const [worldId, setWorldId] = useState<WorldId>('arabic');
  const [pixelPet, setPixelPet] = useState<PixelPetId>('fox');
  const [screenMode, setScreenMode] = useState<ScreenMode>('buddy');
  const [environmentMode, setEnvironmentMode] = useState<EnvironmentMode>('desk');
  const [showPhoneComparison, setShowPhoneComparison] = useState(false);

  // Audio state
  const [muted, setMuted] = useState(false);

  // Companion mood, poke combo, XP, speech bubble
  const [mood, setMood] = useState<MoodState>('happy');
  const [pokeCombo, setPokeCombo] = useState(0);
  const [pokeTrigger, setPokeTrigger] = useState(0);
  const [xp, setXp] = useState(64);
  const [level, setLevel] = useState(30);
  const [bubbleText, setBubbleText] = useState<string | null>(null);
  const [feedTimestamp, setFeedTimestamp] = useState(0);
  const [bursts, setBursts] = useState<FloatingBurst[]>([]);

  // Live zoom readout
  const [zoomPct, setZoomPct] = useState(100);
  const heroSceneRef = useRef<NawahSceneHandle>(null);

  // Stream Deck state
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

  // Working Pomodoro timer state
  const [pomo, setPomo] = useState<PomoState>({
    running: true,
    secondsLeft: 25 * 60 - 42,
    totalSeconds: 25 * 60,
    phase: 'focus',
  });

  // Exploded View scroll choreography state
  const [explodedAmount, setExplodedAmount] = useState(0);
  const [manualExplode, setManualExplode] = useState<number | null>(null);
  const [activeLayerId, setActiveLayerId] = useState<string | null>('bezel');
  const explodedSectionRef = useRef<HTMLElement>(null);
  const featuresRef = useRef<HTMLElement>(null);

  // Timers for poke mood recovery
  const angryTimerRef = useRef<number | null>(null);
  const boredTimerRef = useRef<number | null>(null);
  const bubbleTimerRef = useRef<number | null>(null);
  const loveResetTimerRef = useRef<number | null>(null);

  const currentEnclosure = useMemo(
    () => ENCLOSURES.find((e) => e.id === enclosureId)!,
    [enclosureId],
  );
  const currentWorld = useMemo(
    () => WORLDS.find((w) => w.id === worldId)!,
    [worldId],
  );

  // Ambient glow color reacts to mood (angry overrides to crimson red!) and selected world
  const ambientColor = mood === 'angry' ? '#EF4444' : currentWorld.ambientHex;
  const ambientSecondary = mood === 'angry' ? '#F97316' : currentWorld.ambientSecondaryHex;
  const ledColor = mood === 'angry' ? '#EF4444' : mood === 'love' ? '#FB7185' : currentWorld.ledHex;

  // Apply CSS custom properties for reactive ambient glow
  useEffect(() => {
    document.documentElement.style.setProperty('--ambient-color', ambientColor);
    document.documentElement.style.setProperty('--ambient-secondary', ambientSecondary);
  }, [ambientColor, ambientSecondary]);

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
          y: 28,
          opacity: 0,
          duration: 0.72,
          stagger: 0.09,
          ease: 'power3.out',
          clearProps: 'transform',
          scrollTrigger: {
            trigger: featuresRef.current,
            start: 'top 78%',
            once: true,
          },
        });
      }
    });

    return () => ctx.revert();
  }, []);

  const clearMoodTimers = () => {
    if (angryTimerRef.current) window.clearTimeout(angryTimerRef.current);
    if (boredTimerRef.current) window.clearTimeout(boredTimerRef.current);
    if (bubbleTimerRef.current) window.clearTimeout(bubbleTimerRef.current);
    if (loveResetTimerRef.current) window.clearTimeout(loveResetTimerRef.current);
  };

  const showBubble = (text: string, durationMs = 2100) => {
    setBubbleText(text);
    if (bubbleTimerRef.current) window.clearTimeout(bubbleTimerRef.current);
    bubbleTimerRef.current = window.setTimeout(() => setBubbleText(null), durationMs);
  };

  const spawnBursts = (symbol: string, color: string, count = 5) => {
    const now = Date.now();
    const items: FloatingBurst[] = Array.from({ length: count }).map((_, i) => ({
      id: now + i + Math.random(),
      symbol,
      x: 42 + Math.random() * 16,
      y: 36 + Math.random() * 12,
      tx: (Math.random() - 0.5) * 60,
      tx2: (Math.random() - 0.5) * 140,
      color,
    }));
    setBursts((prev) => [...prev.slice(-12), ...items]);
    window.setTimeout(() => {
      const ids = new Set(items.map((it) => it.id));
      setBursts((prev) => prev.filter((b) => !ids.has(b.id)));
    }, 1500);
  };

  // Interactive 3D Poke Raycast Handler: 1-5 = love + jump + hearts + XP; 6th = angry 5s -> bored -> happy
  const handlePoke = useCallback(() => {
    setPokeTrigger((c) => c + 1);
    const nextCombo = pokeCombo >= 6 ? 1 : pokeCombo + 1;

    if (nextCombo === 6) {
      clearMoodTimers();
      setPokeCombo(6);
      setMood('angry');
      showBubble('توقف! أزعجتني الآن 💢', 3200);
      spawnBursts('💢', '#EF4444', 5);
      piezo.playAngry();

      // After 5 seconds of anger -> bored -> back to happy
      angryTimerRef.current = window.setTimeout(() => {
        setMood('bored');
        setPokeCombo(0);
        showBubble('أشعر بالملل الآن... 🥱', 2600);
        boredTimerRef.current = window.setTimeout(() => {
          setMood('happy');
        }, 3200);
      }, 5000);
    } else {
      if (angryTimerRef.current) window.clearTimeout(angryTimerRef.current);
      if (boredTimerRef.current) window.clearTimeout(boredTimerRef.current);
      if (loveResetTimerRef.current) window.clearTimeout(loveResetTimerRef.current);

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
  }, [pokeCombo]);

  const handleFeed = () => {
    clearMoodTimers();
    setPokeCombo(0);
    setScreenMode('buddy');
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

  const handleSelectWorld = (id: WorldId, scrollToStudio = false) => {
    setWorldId(id);
    setScreenMode('buddy');
    if (mood === 'angry') {
      clearMoodTimers();
      setMood('happy');
      setPokeCombo(0);
    }
    piezo.playSwitchWorld();
    if (scrollToStudio) {
      document.getElementById('studio')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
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

  const handleDeckPress = (idx: number) => {
    setDeckFlashIndex(idx);
    piezo.playDeckKey();
    window.setTimeout(() => setDeckFlashIndex(null), 260);
  };

  const handleToggleTask = (id: string) => {
    setTasks((prev) => prev.map((t) => (t.id === id ? { ...t, done: !t.done } : t)));
    piezo.playTick();
  };

  const handleCycleTrack = (dir: 1 | -1) => {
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
  };

  const effectiveExplode = manualExplode ?? explodedAmount;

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

      <Navbar muted={muted} onToggleMute={handleToggleMute} onNavigate={handleNavigate} />

      <main className="relative z-10">
        {/* ================================================================ */}
        {/* SECTION 1: HERO + INTERACTIVE 3D STUDIO                          */}
        {/* ================================================================ */}
        <section id="studio" className="mx-auto max-w-6xl px-4 pb-16 pt-24 sm:px-6 sm:pt-28 lg:pb-24">
          <div className="mb-6 flex flex-col items-center text-center sm:mb-8">
            <h1 className="max-w-4xl text-4xl font-black leading-[1.15] tracking-tight text-[#F5F2EA] sm:text-5xl lg:text-6xl">
              نواة · رفيقي <span className="font-mono-spec text-[#F0C77B]">V1.1</span>
            </h1>
            <p className="mt-3 max-w-2xl text-base leading-relaxed text-[#94A3B8] sm:text-lg">
              رفيق مكتبك الذكي بتصميم صناعي فاخر — شاشة لمس <span className="font-mono-spec text-[#F5F2EA]">2.8&quot;</span> حيّة،
              أربعة عوالم تفاعلية، ستريم ديك ذكي، ومواقيت الصلاة عبر كابل <span className="font-mono-spec text-[#F5F2EA]">USB-C</span> واحد.
            </p>
          </div>

          {/* 3D Interactive Studio Viewport */}
          <div className="glass-panel relative overflow-hidden rounded-[28px] border border-white/10">
            {/* Subtle top HUD status strip inside viewport */}
            <div className="pointer-events-none absolute inset-x-0 top-0 z-20 flex items-center justify-between px-4 py-3 sm:px-5">
              <div className="glass-pill pointer-events-auto flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-bold">
                <span
                  className="h-2.5 w-2.5 rounded-full transition-colors duration-300"
                  style={{ backgroundColor: ledColor, boxShadow: `0 0 10px ${ledColor}` }}
                />
                <span className="text-[#F5F2EA]">
                  {mood === 'angry'
                    ? 'غاضب! أطعمه ليهدأ'
                    : mood === 'love'
                      ? 'سعيد · تفاعل مباشر'
                      : mood === 'bored'
                        ? 'يشعر بالملل'
                        : mood === 'eating'
                          ? `يتناول ${currentWorld.snackNameAr}`
                          : currentWorld.nameAr}
                </span>
                <span className="font-mono-spec text-[11px] text-[#94A3B8]">LV{level}</span>
              </div>

              {/* Environment toggle + Phone 6.1" size compare */}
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
                      <span className="hidden sm:inline">استوديو القياسات</span>
                    </>
                  ) : (
                    <>
                      <Layers className="h-3.5 w-3.5 text-[#14B8A6]" />
                      <span className="hidden sm:inline">بيئة المكتب</span>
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
            <div className="relative h-[430px] w-full sm:h-[520px] lg:h-[560px]">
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
                onPoke={handlePoke}
                onZoomChange={setZoomPct}
                cameraPreset={environmentMode === 'studio' ? 'studio' : 'hero'}
              />

              {/* Floating hearts / anger burst particles above 3D canvas */}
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
            </div>

            {/* Bottom Zoom Controls & Poke Hint HUD */}
            <div className="pointer-events-none absolute inset-x-0 bottom-3 z-20 flex items-center justify-between px-4 sm:px-5">
              <div className="glass-pill hidden items-center gap-2 rounded-full px-3 py-1.5 text-[11px] font-semibold text-[#94A3B8] sm:flex">
                <span>اسحب للتدوير 360°</span>
                <span className="text-white/20">•</span>
                <span>انقر على الجهاز لملاطفة رفيقي ({Math.min(pokeCombo, 6)}/6)</span>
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
            <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
              {/* Screen Mode Selector */}
              <div className="flex flex-wrap items-center gap-1.5">
                {[
                  { id: 'buddy' as ScreenMode, label: 'الرفيق والبومودورو' },
                  { id: 'deck' as ScreenMode, label: 'ستريم ديك' },
                  { id: 'tasks' as ScreenMode, label: 'مهام اليوم' },
                  { id: 'media' as ScreenMode, label: 'الوسائط' },
                ].map((tab) => {
                  const active = screenMode === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => {
                        setScreenMode(tab.id);
                        piezo.playTick();
                      }}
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
              <div className="flex flex-wrap items-center gap-2.5">
                <div className="flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/4 px-2 py-1.5">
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
                  className="flex items-center gap-2 rounded-xl border border-[#14B8A6]/45 bg-[#14B8A6]/15 px-4 py-2 text-xs font-extrabold text-[#5EEAD4] transition hover:bg-[#14B8A6]/25 sm:text-sm"
                >
                  <Utensils className="h-4 w-4" />
                  <span>إطعام رفيقي {currentWorld.snackEmoji}</span>
                </button>
              </div>
            </div>

            {/* Contextual Sub-Controls Synced Live with the 3D LCD Screen */}
            <div className="mt-4 border-t border-white/8 pt-4">
              {screenMode === 'buddy' && (
                <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-bold text-[#94A3B8]">العالم:</span>
                    {WORLDS.map((w) => {
                      const active = w.id === worldId;
                      return (
                        <button
                          key={w.id}
                          type="button"
                          onClick={() => handleSelectWorld(w.id)}
                          className={`flex items-center gap-2 rounded-xl border px-3 py-1.5 text-xs font-bold transition ${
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
                            className={`rounded-lg px-2.5 py-1 text-xs font-bold transition ${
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
                      <span>بومودورو</span>
                    </button>
                  </div>
                </div>
              )}

              {screenMode === 'deck' && (
                <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-bold text-[#94A3B8]">جرّب التبديل التلقائي حسب البرنامج:</span>
                    {(['chrome', 'vscode', 'premiere'] as DeckAppId[]).map((app) => {
                      const prof = DECK_PROFILES[app];
                      const active = deckApp === app;
                      return (
                        <button
                          key={app}
                          type="button"
                          onClick={() => {
                            setDeckApp(app);
                            setDeckPage(app === 'chrome' ? 0 : app === 'vscode' ? 1 : 2);
                            piezo.playSwitchWorld();
                          }}
                          className={`font-mono-spec rounded-xl border px-3.5 py-1.5 text-xs font-bold transition ${
                            active
                              ? 'border-white/50 bg-white/14 text-[#F5F2EA]'
                              : 'border-white/10 bg-white/4 text-[#94A3B8] hover:text-[#F5F2EA]'
                          }`}
                        >
                          {prof.name}
                        </button>
                      );
                    })}
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {DECK_PROFILES[deckApp].buttons.slice(0, 4).map((btn, idx) => (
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
                          ? 'border-[#14B8A6]/45 bg-[#14B8A6]/12 text-[#94A3B8] line-through'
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
                      onClick={() => setMedia((m) => ({ ...m, volume: Math.max(0, m.volume - 10), muted: false }))}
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
                      onClick={() => setMedia((m) => ({ ...m, volume: Math.min(100, m.volume + 10), muted: false }))}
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
        {/* SECTION 2: THE 4 LIVE INTERACTIVE WORLDS                         */}
        {/* ================================================================ */}
        <section id="worlds" className="mx-auto max-w-6xl px-4 py-20 sm:px-6 lg:py-24">
          <div className="mb-12 flex flex-col justify-between gap-4 md:flex-row md:items-end">
            <div>
              <p className="font-mono-spec mb-2 text-xs font-semibold tracking-[0.22em] text-[#F0C77B]">
                FOUR LIVING WORLDS
              </p>
              <h2 className="text-3xl font-black tracking-tight text-[#F5F2EA] sm:text-4xl lg:text-5xl">
                أربعة عوالم حيّة على مكتبك
              </h2>
            </div>
            <p className="max-w-md text-sm leading-relaxed text-[#94A3B8] sm:text-base">
              انقر على أي عالم ليقفز مباشرة إلى شاشة المجسم ثلاثي الأبعاد ويغيّر إضاءة الصفحة وألوان الـ LED المحيطية تلقائياً.
            </p>
          </div>

          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {WORLDS.map((w) => {
              const isSelected = w.id === worldId;
              return (
                <button
                  key={w.id}
                  type="button"
                  onClick={() => handleSelectWorld(w.id, true)}
                  className={`glass-panel group flex flex-col overflow-hidden rounded-3xl text-right transition duration-300 hover:-translate-y-1.5 ${
                    isSelected ? 'border-[#F0C77B]/65 shadow-[0_0_40px_-14px_rgba(214,162,76,0.5)]' : 'hover:border-white/20'
                  }`}
                >
                  <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#0A0E17]">
                    <WorldPreviewCanvas world={w.id} pixelPet={pixelPet} />
                    <div
                      className="pointer-events-none absolute inset-x-0 bottom-0 h-14"
                      style={{
                        background: 'linear-gradient(180deg, transparent 0%, rgba(11,15,24,0.88) 100%)',
                      }}
                    />
                    <span className="absolute right-3 top-3 rounded-full border border-white/15 bg-[#090D16]/75 px-2.5 py-0.5 text-[10px] font-bold text-[#F5F2EA] backdrop-blur-md">
                      {w.snackEmoji} {w.snackNameAr}
                    </span>
                  </div>

                  <div className="flex flex-1 flex-col p-5">
                    <div className="mb-1 flex items-center justify-between gap-2">
                      <h3 className="text-lg font-black text-[#F5F2EA]">{w.nameAr}</h3>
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
        {/* SECTION 3: COMMERCIAL V1.1 FEATURES BENTO GRID                   */}
        {/* ================================================================ */}
        <section id="features" ref={featuresRef} className="mx-auto max-w-6xl px-4 py-20 sm:px-6 lg:py-24">
          <div className="mb-12 text-center">
            <p className="font-mono-spec mb-2 text-xs font-semibold tracking-[0.22em] text-[#14B8A6]">
              COMMERCIAL EDITION V1.1
            </p>
            <h2 className="text-3xl font-black tracking-tight text-[#F5F2EA] sm:text-4xl lg:text-5xl">
              مصمم للاستخدام اليومي الاحترافي
            </h2>
          </div>

          <div className="grid gap-4 md:grid-cols-6">
            {/* Large Bento Card 1 */}
            <article className="bento-card glass-panel rounded-3xl p-7 md:col-span-4">
              <div className="mb-5 flex h-11 w-11 items-center justify-center rounded-2xl border border-[#38BDF8]/35 bg-[#38BDF8]/12 text-[#38BDF8]">
                <Cpu className="h-5 w-5" />
              </div>
              <h3 className="text-2xl font-black text-[#F5F2EA]">التبديل التلقائي لـ Stream Deck</h3>
              <p className="mt-2.5 max-w-xl text-sm leading-relaxed text-[#94A3B8] sm:text-base">
                يتعرّف جهاز <span className="text-[#F5F2EA]">نواة · رفيقي</span> تلقائياً على النافذة النشطة على ويندوز
                ويبدّل أزراره الستة بين <span className="font-mono-spec text-[#E2E8F0]">Chrome</span> و
                <span className="font-mono-spec text-[#E2E8F0]"> VS Code</span> و
                <span className="font-mono-spec text-[#E2E8F0]"> Premiere</span> في أقل من لحظة — مع دعم العربية الكاملة
                على الشاشة عبر بروتوكول USB فائق الاستقرار.
              </p>
              <div className="mt-5 flex flex-wrap gap-2">
                {['Chrome', 'VS Code', 'Premiere', 'Base64 USB 115200'].map((tag) => (
                  <span
                    key={tag}
                    className="font-mono-spec rounded-lg border border-white/10 bg-white/5 px-3 py-1 text-[11px] font-semibold text-[#CBD5E1]"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            </article>

            {/* Bento Card 2 */}
            <article className="bento-card glass-panel rounded-3xl p-7 md:col-span-2">
              <div className="mb-5 flex h-11 w-11 items-center justify-center rounded-2xl border border-red-400/35 bg-red-500/12 text-red-300">
                <VolumeX className="h-5 w-5" />
              </div>
              <h3 className="text-xl font-black text-[#F5F2EA]">الوضع الصامت للمكتب</h3>
              <p className="mt-2 text-sm leading-relaxed text-[#94A3B8]">
                كتم فوري لنغمات اللمس وتنبيهات البيزو بلمسة واحدة أثناء الاجتماعات أو العمل الليلي الهادئ، مع تعتيم تلقائي للشاشة.
              </p>
            </article>

            {/* Bento Card 3 */}
            <article className="bento-card glass-panel rounded-3xl p-7 md:col-span-2">
              <div className="mb-5 flex h-11 w-11 items-center justify-center rounded-2xl border border-[#D6A24C]/40 bg-[#D6A24C]/12 text-[#F0C77B]">
                <Clock className="h-5 w-5" />
              </div>
              <h3 className="text-xl font-black text-[#F5F2EA]">مواقيت الصلاة والبومودورو</h3>
              <p className="mt-2 text-sm leading-relaxed text-[#94A3B8]">
                عرض دائم لموعد الصلاة القادمة وساعة أذان رقمية دقيقة بجانب مؤقت بومودورو <span className="font-mono-spec text-[#F5F2EA]">7-Segment</span> حقيقي يحافظ على إيقاع يومك.
              </p>
            </article>

            {/* Bento Card 4 */}
            <article className="bento-card glass-panel rounded-3xl p-7 md:col-span-2">
              <div className="mb-5 flex h-11 w-11 items-center justify-center rounded-2xl border border-[#14B8A6]/40 bg-[#14B8A6]/12 text-[#5EEAD4]">
                <Cable className="h-5 w-5" />
              </div>
              <h3 className="text-xl font-black text-[#F5F2EA]">كابل USB-C واحد</h3>
              <p className="mt-2 text-sm leading-relaxed text-[#94A3B8]">
                طاقة وبيانات ومزامنة المهام والوسائط والأيقونات عبر كابل واحد مضفّر مرتب يبقي سطح مكتبك نظيفاً تماماً.
              </p>
            </article>

            {/* Bento Card 5 */}
            <article className="bento-card glass-panel rounded-3xl p-7 md:col-span-2">
              <div className="mb-5 flex h-11 w-11 items-center justify-center rounded-2xl border border-white/20 bg-white/8 text-[#F5F2EA]">
                <Sparkles className="h-5 w-5" />
              </div>
              <h3 className="text-xl font-black text-[#F5F2EA]">مثبّت ويندوز الاحترافي</h3>
              <p className="mt-2 text-sm leading-relaxed text-[#94A3B8]">
                تشغيل تلقائي في الخلفية بجانب الساعة، واجهة تحكم عربية كاملة، ومزامنة أسرع بعشر مرات دون أي إعدادات برمجية معقدة.
              </p>
            </article>
          </div>
        </section>

        {/* ================================================================ */}
        {/* SECTION 4: SCROLL-DRIVEN EXPLODED VIEW + SPECS + BOX CONTENTS    */}
        {/* ================================================================ */}
        <section id="specs" ref={explodedSectionRef} className="mx-auto max-w-6xl px-4 py-20 sm:px-6 lg:py-28">
          <div className="mb-10 flex flex-col justify-between gap-4 md:flex-row md:items-end">
            <div>
              <p className="font-mono-spec mb-2 text-xs font-semibold tracking-[0.22em] text-[#F0C77B]">
                EXPLODED ARCHITECTURE
              </p>
              <h2 className="text-3xl font-black tracking-tight text-[#F5F2EA] sm:text-4xl lg:text-5xl">
                تشريح هندسي دقيق في كل طبقة
              </h2>
            </div>

            {/* Manual Exploded View Scrub Slider */}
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
            {/* Exploded 3D Viewport */}
            <div className="glass-panel relative overflow-hidden rounded-[28px] lg:col-span-7">
              <div className="h-[400px] w-full sm:h-[470px]">
                <NawahScene
                  enclosure={currentEnclosure}
                  world={worldId}
                  pixelPet={pixelPet}
                  screenMode={screenMode}
                  environmentMode="studio"
                  showPhoneComparison={false}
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
                  explodedAmount={effectiveExplode}
                  activeLayerId={activeLayerId}
                  showLayerCallouts={true}
                  pokeTrigger={0}
                  feedTimestamp={0}
                  bubbleText={null}
                  onPoke={() => {}}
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

            {/* Interactive Layer Cards */}
            <div className="flex flex-col gap-3 lg:col-span-5">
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
                    className={`glass-panel rounded-2xl p-4 text-right transition ${
                      active
                        ? 'border-[#F0C77B]/65 bg-[#D6A24C]/12'
                        : 'hover:border-white/20'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <span className="font-mono-spec flex h-6 w-6 items-center justify-center rounded-md border border-[#D6A24C]/40 bg-[#D6A24C]/12 text-[11px] font-bold text-[#F0C77B]">
                          0{index + 1}
                        </span>
                        <span className="text-sm font-extrabold text-[#F5F2EA] sm:text-base">{layer.nameAr}</span>
                      </div>
                      <span className="font-mono-spec text-[10px] font-semibold text-[#94A3B8]">
                        {layer.spec.split('·')[0].trim()}
                      </span>
                    </div>
                    <p className="mt-2 text-xs leading-relaxed text-[#94A3B8]">{layer.descriptionAr}</p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Hardware Specs Strip + Box Contents */}
          <div className="mt-8 grid gap-5 lg:grid-cols-2">
            <div className="glass-panel rounded-3xl p-6 sm:p-7">
              <h3 className="mb-5 flex items-center gap-2 text-lg font-black text-[#F5F2EA]">
                <Ruler className="h-5 w-5 text-[#F0C77B]" />
                <span>المواصفات الفيزيائية الدقيقة</span>
              </h3>
              <dl className="grid grid-cols-2 gap-4 text-sm">
                {[
                  { k: 'الأبعاد الكلية', v: '96 × 66 × 38 mm' },
                  { k: 'زاوية العرض المريحة', v: '15° Ergonomic Tilt' },
                  { k: 'الشاشة', v: '2.8" Color Touch' },
                  { k: 'المعالج والاتصال', v: 'ESP32 · USB-C 115200' },
                  { k: 'مواد الهيكل', v: 'Matte 3D Printed' },
                  { k: 'الإطار الأمامي', v: '4-Bar Brass / Alloy' },
                ].map((spec) => (
                  <div key={spec.k} className="rounded-xl border border-white/8 bg-white/4 p-3.5">
                    <dt className="text-xs text-[#94A3B8]">{spec.k}</dt>
                    <dd className="font-mono-spec mt-1 text-sm font-bold text-[#F5F2EA]">{spec.v}</dd>
                  </div>
                ))}
              </dl>
            </div>

            <div className="glass-panel rounded-3xl p-6 sm:p-7">
              <h3 className="mb-5 flex items-center gap-2 text-lg font-black text-[#F5F2EA]">
                <Box className="h-5 w-5 text-[#14B8A6]" />
                <span>محتويات الصندوق الفاخر</span>
              </h3>
              <ul className="grid gap-3 text-sm sm:grid-cols-2">
                {[
                  'جهاز نواة · رفيقي V1.1 باللون المختار',
                  'قلم لمس جانبي متوازن مع المشبك',
                  'كابل USB-C مضفّر عالي الجودة',
                  'بطاقة الدفعة التأسيسية المرقّمة',
                  'وصول كامل لتطبيق BuddyDeck على ويندوز',
                  'علبة إهداء فاخرة مبطّنة بالإسفنج',
                ].map((item) => (
                  <li
                    key={item}
                    className="flex items-start gap-2.5 rounded-xl border border-white/8 bg-white/4 p-3.5 text-[#E2E8F0]"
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
        {/* SECTION 5: FOUNDERS PRE-ORDER & RESERVATION PASS                 */}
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

      {/* Floating Mini Rafiqi Mascot (bottom-right waving companion) */}
      <FloatingMascot
        world={worldId}
        mood={mood}
        onClick={() => handleNavigate('studio')}
      />
    </div>
  );
}

export default App;
