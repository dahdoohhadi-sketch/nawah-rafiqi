import {
  SCREEN_IMAGE_PATHS,
  type DeckAppId,
  type MediaState,
  type MoodState,
  type PixelPetId,
  type PomoState,
  type ScreenMode,
  type TaskItem,
  type WorldId,
} from '../types';

export interface ScreenRenderState {
  screenMode: ScreenMode;
  world: WorldId;
  pixelPet: PixelPetId;
  mood: MoodState;
  xp: number;
  level: number;
  deckApp: DeckAppId;
  deckPage: number;
  deckFlashIndex: number | null;
  tasks: TaskItem[];
  media: MediaState;
  pomo: PomoState;
  feedProgress: number;
  timeMs: number;
}

const W = 640;
const H = 480;

// In-memory HTMLImageElement cache for all 16 real firmware PNGs
const imageCache = new Map<string, HTMLImageElement>();
let preloadStarted = false;

export function preloadAllScreenImages() {
  if (preloadStarted || typeof Image === 'undefined') return;
  preloadStarted = true;
  Object.values(SCREEN_IMAGE_PATHS).forEach((src) => {
    const img = new Image();
    img.decoding = 'sync';
    img.src = src;
    imageCache.set(src, img);
  });
}

function getScreenImage(src: string): HTMLImageElement | null {
  preloadAllScreenImages();
  let img = imageCache.get(src);
  if (!img) {
    img = new Image();
    img.src = src;
    imageCache.set(src, img);
  }
  return img.complete && img.naturalWidth > 0 ? img : null;
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

const SEG_MAP: Record<string, number[]> = {
  '0': [1, 1, 1, 1, 1, 1, 0],
  '1': [0, 1, 1, 0, 0, 0, 0],
  '2': [1, 1, 0, 1, 1, 0, 1],
  '3': [1, 1, 1, 1, 0, 0, 1],
  '4': [0, 1, 1, 0, 0, 1, 1],
  '5': [1, 0, 1, 1, 0, 1, 1],
  '6': [1, 0, 1, 1, 1, 1, 1],
  '7': [1, 1, 1, 0, 0, 0, 0],
  '8': [1, 1, 1, 1, 1, 1, 1],
  '9': [1, 1, 1, 1, 0, 1, 1],
};

function drawSevenSegDigit(
  ctx: CanvasRenderingContext2D,
  ch: string,
  x: number,
  y: number,
  w: number,
  h: number,
  t: number,
  color: string,
) {
  const segs = SEG_MAP[ch] ?? [0, 0, 0, 0, 0, 0, 0];
  const halfH = h / 2;
  const g = Math.max(2, t * 0.34);
  ctx.fillStyle = color;

  const hBar = (sx: number, sy: number, sw: number, on: boolean) => {
    if (!on) return;
    roundRect(ctx, sx, sy, sw, t, t * 0.36);
    ctx.fill();
  };
  const vBar = (sx: number, sy: number, sh: number, on: boolean) => {
    if (!on) return;
    roundRect(ctx, sx, sy, t, sh, t * 0.36);
    ctx.fill();
  };

  hBar(x + t * 0.6, y, w - t * 1.2, !!segs[0]);
  vBar(x + w - t, y + t * 0.6, halfH - t * 0.9 - g, !!segs[1]);
  vBar(x + w - t, y + halfH + g, halfH - t * 0.9 - g, !!segs[2]);
  hBar(x + t * 0.6, y + h - t, w - t * 1.2, !!segs[3]);
  vBar(x, y + halfH + g, halfH - t * 0.9 - g, !!segs[4]);
  vBar(x, y + t * 0.6, halfH - t * 0.9 - g, !!segs[5]);
  hBar(x + t * 0.6, y + halfH - t / 2, w - t * 1.2, !!segs[6]);
}

// Lower-panel background colors sampled EXACTLY from the real PNG exports!
const LOWER_PANEL_COLORS: Record<WorldId, { bg: string; angryBg: string; digit: string; accent: string }> = {
  arabic: { bg: '#0E4650', angryBg: '#501E24', digit: '#F5EFE0', accent: '#F4C458' },
  classic: { bg: '#FFCDDE', angryBg: '#FFA8AA', digit: '#4A3666', accent: '#EE6094' },
  anime: { bg: '#D4DEFF', angryBg: '#EE96AA', digit: '#4A3666', accent: '#8664E2' },
  pixel: { bg: '#60402C', angryBg: '#602A28', digit: '#ECF0FF', accent: '#FFB048' },
};

function resolveScreenSource(state: ScreenRenderState): string {
  switch (state.screenMode) {
    case 'splash':
      return SCREEN_IMAGE_PATHS.splash;
    case 'deck':
      return SCREEN_IMAGE_PATHS.deck;
    case 'tasks':
      return SCREEN_IMAGE_PATHS.tasks;
    case 'media':
      return SCREEN_IMAGE_PATHS.media;
    case 'hub':
      return SCREEN_IMAGE_PATHS.hub;
    case 'adhan':
      return SCREEN_IMAGE_PATHS.adhan;
    case 'pc':
      return SCREEN_IMAGE_PATHS.pc;
    case 'weather':
      return SCREEN_IMAGE_PATHS.weather;
    case 'calendar':
      return SCREEN_IMAGE_PATHS.calendar;
    case 'habits':
      return SCREEN_IMAGE_PATHS.habits;
    case 'face':
    default:
      if (state.world === 'arabic') {
        return state.mood === 'angry' ? SCREEN_IMAGE_PATHS.arabicAngry : SCREEN_IMAGE_PATHS.arabicHappy;
      }
      if (state.world === 'classic') return SCREEN_IMAGE_PATHS.classic;
      if (state.world === 'anime') return SCREEN_IMAGE_PATHS.anime;
      return state.pixelPet === 'cat' ? SCREEN_IMAGE_PATHS.pixelCat : SCREEN_IMAGE_PATHS.pixelFox;
  }
}

export function renderNawahScreen(ctx: CanvasRenderingContext2D, state: ScreenRenderState) {
  ctx.clearRect(0, 0, W, H);
  ctx.imageSmoothingEnabled = false;

  const src = resolveScreenSource(state);
  const img = getScreenImage(src);

  if (img) {
    ctx.drawImage(img, 0, 0, W, H);
  } else {
    // Sleek dark obsidian loading fallback while PNG decodes
    ctx.fillStyle = '#0B1019';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#D6A24C';
    ctx.font = '700 22px "Cairo", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('نواة · رفيقي V1.1', W / 2, H / 2);
    return;
  }

  // -----------------------------------------------------------------------
  // Dynamic LIVE overlays directly atop the authentic firmware PNGs
  // -----------------------------------------------------------------------

  // 1) FACE MODE: Live ticking Pomodoro digits & progress bar when running or adjusted
  if (state.screenMode === 'face') {
    const isModifiedTimer = state.pomo.running || state.pomo.secondsLeft !== 25 * 60;
    const isArabicAngry = state.world === 'arabic' && state.mood === 'angry';
    if (isModifiedTimer && !isArabicAngry) {
      const pal = LOWER_PANEL_COLORS[state.world];
      // Cleanly cover the static 25:00 digits band inside the solid lower panel
      ctx.fillStyle = pal.bg;
      ctx.fillRect(156, 286, 328, 92);

      const mins = Math.floor(state.pomo.secondsLeft / 60);
      const secs = state.pomo.secondsLeft % 60;
      const dStr = `${String(mins).padStart(2, '0')}${String(secs).padStart(2, '0')}`;
      const dw = 50;
      const dh = 80;
      const dt = 10;
      const gap = 16;
      const colonW = 28;
      const totalW = dw * 4 + gap * 2 + colonW + 12;
      const sx = (W - totalW) / 2;
      const sy = 292;

      drawSevenSegDigit(ctx, dStr[0], sx, sy, dw, dh, dt, pal.digit);
      drawSevenSegDigit(ctx, dStr[1], sx + dw + gap, sy, dw, dh, dt, pal.digit);

      const dotOn = !state.pomo.running || Math.floor(state.timeMs / 500) % 2 === 0;
      if (dotOn) {
        ctx.fillStyle = pal.digit;
        const cxDot = sx + dw * 2 + gap + colonW / 2 + 6;
        ctx.beginPath();
        ctx.arc(cxDot, sy + 24, 6.2, 0, Math.PI * 2);
        ctx.arc(cxDot, sy + 56, 6.2, 0, Math.PI * 2);
        ctx.fill();
      }

      const rx = sx + dw * 2 + gap + colonW + 12;
      drawSevenSegDigit(ctx, dStr[2], rx, sy, dw, dh, dt, pal.digit);
      drawSevenSegDigit(ctx, dStr[3], rx + dw + gap, sy, dw, dh, dt, pal.digit);

      // Live progress track update
      const pct = Math.max(0.02, Math.min(1, 1 - state.pomo.secondsLeft / Math.max(1, state.pomo.totalSeconds)));
      roundRect(ctx, 78, 386, 484, 9, 5);
      ctx.fillStyle = state.world === 'arabic' || state.world === 'pixel' ? 'rgba(255,255,255,0.22)' : 'rgba(62,46,82,0.16)';
      ctx.fill();
      roundRect(ctx, 78, 386, 484 * pct, 9, 5);
      ctx.fillStyle = pal.accent;
      ctx.fill();
    }

    // Play/Pause button indicator flash when running (on non-angry worlds where button 0 shows static ▶)
    if (state.pomo.running && !isArabicAngry) {
      roundRect(ctx, 6, 405, 118, 60, 30);
      ctx.fillStyle = '#FF8A60';
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.7)';
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.fillStyle = '#161830';
      roundRect(ctx, 51, 421, 9, 28, 3);
      ctx.fill();
      roundRect(ctx, 68, 421, 9, 28, 3);
      ctx.fill();
    }

    // Subtle glowing hearts overlay when love mood active on real PNG
    if (state.mood === 'love') {
      ctx.save();
      ctx.fillStyle = '#FF4D7D';
      ctx.font = 'bold 34px sans-serif';
      const bob = Math.sin(state.timeMs / 160) * 6;
      ctx.fillText('♥', 180, 128 + bob);
      ctx.fillText('♥', 460, 118 - bob);
      ctx.restore();
    }

    // Subtle angry blush overlay for non-arabic worlds (arabic swaps to real 03_world_arabic_angry.png!)
    if (state.mood === 'angry' && state.world !== 'arabic') {
      ctx.save();
      ctx.fillStyle = 'rgba(239, 68, 68, 0.16)';
      ctx.fillRect(0, 0, W, 280);
      ctx.font = 'bold 38px sans-serif';
      ctx.fillText('💢', 435, 112);
      ctx.restore();
    }

    // Cute snack indicator while feeding
    if (state.mood === 'eating' || state.feedProgress > 0.05) {
      const emoji =
        state.world === 'arabic' ? '🍵' : state.world === 'classic' ? '🍰' : state.world === 'anime' ? '🍣' : '🍪';
      ctx.save();
      ctx.font = '46px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(emoji, W / 2, 232 - Math.sin(state.timeMs / 140) * 8);
      ctx.restore();
    }
    return;
  }

  // 2) STREAM DECK: Flashed key border + Page indicator swap (1/2 <-> 2/2) directly atop 08_screen_stream_deck.png
  if (state.screenMode === 'deck') {
    if (state.deckPage % 2 === 1) {
      // Update top-right 1/2 badge cleanly to 2/2
      ctx.fillStyle = '#0A101B';
      ctx.fillRect(574, 8, 60, 38);
      ctx.fillStyle = '#F4C458';
      ctx.font = '800 22px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('2/2', 604, 28);
      // Swap active page dot
      ctx.fillStyle = '#1E293B';
      ctx.beginPath();
      ctx.arc(516, 26, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#F4C458';
      ctx.beginPath();
      ctx.arc(536, 26, 6, 0, Math.PI * 2);
      ctx.fill();
    }

    if (state.deckFlashIndex !== null) {
      const col = state.deckFlashIndex % 3;
      const row = Math.floor(state.deckFlashIndex / 3);
      const kx = 70 + col * 172;
      const ky = 68 + row * 192;
      ctx.save();
      roundRect(ctx, kx, ky, 158, 178, 22);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
      ctx.fill();
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 4.5;
      ctx.stroke();
      ctx.restore();
    }
    return;
  }

  // 3) TASKS USB: Live check/uncheck rows directly over 09_screen_tasks_usb.png
  if (state.screenMode === 'tasks') {
    const rowY = [120, 204, 288, 372];
    const rowH = 72;
    state.tasks.slice(0, 4).forEach((task, idx) => {
      const y = rowY[idx];
      // Checkbox sits on the left side of the real PNG (x: 24..72, y + 14..y + 60)
      if (task.done) {
        roundRect(ctx, 22, y + 12, 52, 48, 10);
        ctx.fillStyle = '#14B8A6';
        ctx.fill();
        ctx.strokeStyle = '#071418';
        ctx.lineWidth = 4.5;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(35, y + 36);
        ctx.lineTo(45, y + 46);
        ctx.lineTo(62, y + 25);
        ctx.stroke();

        // Crisp teal strikethrough line across row text
        ctx.strokeStyle = '#14B8A6';
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.moveTo(96, y + 36);
        ctx.lineTo(540, y + 36);
        ctx.stroke();
      } else if (idx < 2) {
        // Rows 1 & 2 are checked in the base PNG — cleanly mask them unchecked when user unchecks!
        roundRect(ctx, 16, y + 2, 608, rowH - 4, 14);
        ctx.fillStyle = '#111C2D';
        ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.12)';
        ctx.lineWidth = 2;
        ctx.stroke();

        roundRect(ctx, 22, y + 12, 52, 48, 10);
        ctx.fillStyle = '#0B1320';
        ctx.fill();
        ctx.strokeStyle = '#14B8A6';
        ctx.lineWidth = 2.6;
        ctx.stroke();

        // Number badge on right
        ctx.fillStyle = '#E0AA3E';
        ctx.beginPath();
        ctx.arc(592, y + 36, 18, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#0A1018';
        ctx.font = '800 18px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(String(idx + 1), 592, y + 37);

        ctx.direction = 'rtl';
        ctx.fillStyle = '#F5F2EA';
        ctx.font = '800 22px "Cairo", sans-serif';
        ctx.textAlign = 'right';
        ctx.fillText(task.text, 554, y + 37);
        ctx.direction = 'ltr';
      }
    });
    return;
  }

  // 4) MEDIA: Subtle live progress + mute indicator atop 10_screen_media_controls.png
  if (state.screenMode === 'media') {
    const pct = Math.max(0.03, Math.min(1, state.media.progress));
    roundRect(ctx, 20, 320, 600, 12, 6);
    ctx.fillStyle = '#1E293B';
    ctx.fill();
    roundRect(ctx, 20, 320, 600 * pct, 12, 6);
    ctx.fillStyle = state.media.muted ? '#EF4444' : '#F4C458';
    ctx.fill();

    if (state.media.muted || state.media.silentMode) {
      roundRect(ctx, 252, 342, 136, 40, 20);
      ctx.fillStyle = '#7F1D1D';
      ctx.fill();
      ctx.strokeStyle = '#EF4444';
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.direction = 'rtl';
      ctx.fillStyle = '#FECACA';
      ctx.font = '800 16px "Cairo", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(state.media.muted ? 'مكتوم 🔇' : 'صامت', 320, 362);
      ctx.direction = 'ltr';
    }
    if (!state.media.playing) {
      roundRect(ctx, 248, 396, 144, 70, 20);
      ctx.fillStyle = '#F4C458';
      ctx.fill();
      ctx.fillStyle = '#0B1019';
      ctx.beginPath();
      ctx.moveTo(306, 412);
      ctx.lineTo(306, 450);
      ctx.lineTo(344, 431);
      ctx.closePath();
      ctx.fill();
    }
  }
}
