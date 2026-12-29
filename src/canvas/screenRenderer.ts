import {
  DECK_PROFILES,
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

// 320x240 firmware geometry rendered at 2x (640x480) for crisp texture
const W = 640;
const H = 480;
const SPLIT_Y = 280; // Firmware y = 140 * 2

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

function drawCrown(ctx: CanvasRenderingContext2D, cx: number, cy: number, size: number, color: string) {
  ctx.save();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(cx - size, cy + size * 0.45);
  ctx.lineTo(cx - size * 1.12, cy - size * 0.4);
  ctx.lineTo(cx - size * 0.42, cy + size * 0.04);
  ctx.lineTo(cx, cy - size * 0.68);
  ctx.lineTo(cx + size * 0.42, cy + size * 0.04);
  ctx.lineTo(cx + size * 1.12, cy - size * 0.4);
  ctx.lineTo(cx + size, cy + size * 0.45);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#E09F24';
  ctx.fillRect(cx - size * 0.96, cy + size * 0.5, size * 1.92, size * 0.22);
  // tiny red/teal jewels
  ctx.fillStyle = '#EF4444';
  ctx.beginPath();
  ctx.arc(cx, cy + size * 0.15, size * 0.15, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawStar4(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, color: string) {
  ctx.save();
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    const rad = i % 2 === 0 ? r : r * 0.28;
    const px = cx + Math.cos(a) * rad;
    const py = cy + Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawVeinMark(ctx: CanvasRenderingContext2D, cx: number, cy: number, size: number, color: string) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  const d = size * 0.28;
  const l = size * 0.72;
  ctx.beginPath();
  ctx.moveTo(cx - l, cy - d);
  ctx.quadraticCurveTo(cx - d, cy - d, cx - d, cy - l);
  ctx.moveTo(cx + l, cy - d);
  ctx.quadraticCurveTo(cx + d, cy - d, cx + d, cy - l);
  ctx.moveTo(cx - l, cy + d);
  ctx.quadraticCurveTo(cx - d, cy + d, cx - d, cy + l);
  ctx.moveTo(cx + l, cy + d);
  ctx.quadraticCurveTo(cx + d, cy + d, cx + d, cy + l);
  ctx.stroke();
  ctx.restore();
}

function drawHeart(ctx: CanvasRenderingContext2D, cx: number, cy: number, size: number, color: string) {
  ctx.save();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(cx, cy + size * 0.38);
  ctx.bezierCurveTo(cx - size, cy - size * 0.2, cx - size * 0.55, cy - size * 0.9, cx, cy - size * 0.28);
  ctx.bezierCurveTo(cx + size * 0.55, cy - size * 0.9, cx + size, cy - size * 0.2, cx, cy + size * 0.38);
  ctx.fill();
  ctx.restore();
}

// Exact PAL table ported from CydBuddy.ino (lines 430-439)
const WORLD_PALETTES: Record<
  WorldId,
  {
    top: string;
    bot: string;
    angryTop: string;
    angryBot: string;
    accent: string;
    isDark: boolean;
    onAccent: string;
  }
> = {
  classic: {
    top: '#FFEEE4',
    bot: '#FFCDE2',
    angryTop: '#FFD6CE',
    angryBot: '#FFA8AA',
    accent: '#EE6094',
    isDark: false,
    onAccent: '#FFFFFF',
  },
  anime: {
    top: '#FCF0FF',
    bot: '#D4DEFF',
    angryTop: '#FFC8D0',
    angryBot: '#EE96AA',
    accent: '#8664E2',
    isDark: false,
    onAccent: '#FFFFFF',
  },
  pixel: {
    top: '#DCCEB0',
    bot: '#60402C',
    angryTop: '#D8A28E',
    angryBot: '#682C28',
    accent: '#FFB048',
    isDark: true,
    onAccent: '#161830',
  },
  arabic: {
    // Matched directly to real photo nawah-real-01.jpg + CydBuddy.ino M_FOCUS/M_HAPPY teal-blue
    top: '#1C6F8C',
    bot: '#1B4F82',
    angryTop: '#963C34',
    angryBot: '#501E24',
    accent: '#F4C458',
    isDark: true,
    onAccent: '#161830',
  },
};

// Crisp 7-segment digit renderer for Pomodoro clock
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
  onColor: string,
  offColor: string,
) {
  const segs = SEG_MAP[ch] ?? [0, 0, 0, 0, 0, 0, 0];
  const halfH = h / 2;
  const g = Math.max(2, t * 0.34);

  const drawH = (sx: number, sy: number, sw: number, on: boolean) => {
    if (!on && offColor === 'transparent') return;
    ctx.fillStyle = on ? onColor : offColor;
    roundRect(ctx, sx, sy, sw, t, t * 0.38);
    ctx.fill();
  };
  const drawV = (sx: number, sy: number, sh: number, on: boolean) => {
    if (!on && offColor === 'transparent') return;
    ctx.fillStyle = on ? onColor : offColor;
    roundRect(ctx, sx, sy, t, sh, t * 0.38);
    ctx.fill();
  };

  drawH(x + t * 0.65, y, w - t * 1.3, !!segs[0]);
  drawV(x + w - t, y + t * 0.65, halfH - t * 0.9 - g, !!segs[1]);
  drawV(x + w - t, y + halfH + g, halfH - t * 0.9 - g, !!segs[2]);
  drawH(x + t * 0.65, y + h - t, w - t * 1.3, !!segs[3]);
  drawV(x, y + halfH + g, halfH - t * 0.9 - g, !!segs[4]);
  drawV(x, y + t * 0.65, halfH - t * 0.9 - g, !!segs[5]);
  drawH(x + t * 0.65, y + halfH - t / 2, w - t * 1.3, !!segs[6]);
}

// Overlay HUD pills INSIDE the upper half (0..280) EXACTLY like nawah-real-01.jpg!
function drawFaceOverlayHud(ctx: CanvasRenderingContext2D, state: ScreenRenderState) {
  const pal = WORLD_PALETTES[state.world];
  const isArabic = state.world === 'arabic';
  const darkPill = state.world === 'arabic' || state.world === 'pixel';
  const pillBg = darkPill ? 'rgba(18, 42, 62, 0.86)' : 'rgba(255, 255, 255, 0.82)';
  const pillText = darkPill ? '#FAF0D6' : '#3C2848';
  const pillBorder = isArabic ? '#F4C458' : pal.accent;

  ctx.save();

  // TOP-LEFT: «مستوى 30» Arabic badge + thin XP bar inside bottom (generous inner margin so ZERO clipping!)
  roundRect(ctx, 18, 22, 126, 40, 20);
  ctx.fillStyle = pillBg;
  ctx.fill();
  ctx.strokeStyle = pillBorder;
  ctx.lineWidth = 2.6;
  ctx.stroke();

  // Arabic text «مستوى» + number
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'center';
  ctx.font = '800 18px "Cairo", sans-serif';
  ctx.fillStyle = darkPill ? '#F4C458' : '#7E3AF2';
  ctx.fillText(`مستوى ${state.level}`, 81, 39);

  // Thin XP bar cleanly tucked under text inside the capsule
  roundRect(ctx, 36, 52, 90, 4.5, 2);
  ctx.fillStyle = darkPill ? 'rgba(255,255,255,0.18)' : 'rgba(0,0,0,0.12)';
  ctx.fill();
  const xpPct = Math.max(0.12, Math.min(1, (state.xp % 100) / 100));
  roundRect(ctx, 36, 52, 90 * xpPct, 4.5, 2);
  ctx.fillStyle = pillBorder;
  ctx.fill();

  // TOP-CENTER: Golden crown resting above character head
  drawCrown(ctx, W / 2, 29, 18, '#F5C45E');

  // TOP-RIGHT: «20:35» capsule on top + «الفجر 06:07» capsule directly underneath
  roundRect(ctx, 514, 16, 108, 32, 16);
  ctx.fillStyle = pillBg;
  ctx.fill();
  ctx.strokeStyle = darkPill ? 'rgba(255,255,255,0.72)' : 'rgba(78,52,128,0.45)';
  ctx.lineWidth = 2.2;
  ctx.stroke();
  const colonOn = Math.floor(state.timeMs / 550) % 2 === 0;
  ctx.font = '800 18px "JetBrains Mono", monospace';
  ctx.fillStyle = darkPill ? '#FFFFFF' : '#2D243C';
  ctx.textAlign = 'center';
  ctx.fillText(colonOn ? '20:35' : '20 35', 568, 33);

  // Next prayer pill: «الفجر» right (gold) + «06:07» left (white/dark)
  roundRect(ctx, 434, 54, 188, 36, 18);
  ctx.fillStyle = darkPill ? 'rgba(20, 32, 46, 0.88)' : 'rgba(255, 255, 255, 0.84)';
  ctx.fill();
  ctx.strokeStyle = pillBorder;
  ctx.lineWidth = 2.4;
  ctx.stroke();

  ctx.textAlign = 'right';
  ctx.font = '800 18px "Cairo", sans-serif';
  ctx.fillStyle = darkPill ? '#F4C458' : pal.accent;
  ctx.fillText('الفجر', 606, 72);

  ctx.textAlign = 'left';
  ctx.font = '800 18px "JetBrains Mono", monospace';
  ctx.fillStyle = pillText;
  ctx.fillText('06:07', 450, 73);

  ctx.restore();
}

// =========================================================================
// BOTTOM HALF (y = 280..480) — 100% REAL HARDWARE POMODORO + 5 CAPSULE BUTTONS
// =========================================================================
function drawHardwareBottomPanel(ctx: CanvasRenderingContext2D, state: ScreenRenderState) {
  const pal = WORLD_PALETTES[state.world];
  const angry = state.mood === 'angry';
  const lowColor = angry ? pal.angryBot : pal.bot;
  const isDark = angry ? true : pal.isDark;
  const accent = angry ? '#FF6B5E' : pal.accent;

  ctx.save();
  // Clean solid dark/harmonious lower deck from y=280..480
  ctx.fillStyle = lowColor;
  ctx.fillRect(0, SPLIT_Y, W, H - SPLIT_Y);

  // Subtle horizontal shade right under the scene seam
  const seamGrad = ctx.createLinearGradient(0, SPLIT_Y, 0, SPLIT_Y + 12);
  seamGrad.addColorStop(0, 'rgba(0,0,0,0.22)');
  seamGrad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = seamGrad;
  ctx.fillRect(0, SPLIT_Y, W, 12);

  // Huge crisp centered 7-Segment Timer (matching 01:00 / 25:00 in real photo!)
  const mins = Math.floor(state.pomo.secondsLeft / 60);
  const secs = state.pomo.secondsLeft % 60;
  const dStr = `${String(mins).padStart(2, '0')}${String(secs).padStart(2, '0')}`;
  const segOn = isDark ? '#FFFFFF' : '#3E2E52';
  const segOff = isDark ? 'rgba(255,255,255,0.06)' : 'rgba(62,46,82,0.08)';

  const dw = 50;
  const dh = 80;
  const dt = 10;
  const gap = 16;
  const colonW = 28;
  const totalW = dw * 4 + gap * 2 + colonW + 12;
  const sx = (W - totalW) / 2;
  const sy = SPLIT_Y + 16;

  drawSevenSegDigit(ctx, dStr[0], sx, sy, dw, dh, dt, segOn, segOff);
  drawSevenSegDigit(ctx, dStr[1], sx + dw + gap, sy, dw, dh, dt, segOn, segOff);

  const dotOn = !state.pomo.running || Math.floor(state.timeMs / 500) % 2 === 0;
  ctx.fillStyle = dotOn ? segOn : segOff;
  const cxDot = sx + dw * 2 + gap + colonW / 2 + 6;
  ctx.beginPath();
  ctx.arc(cxDot, sy + 24, 6.2, 0, Math.PI * 2);
  ctx.arc(cxDot, sy + 56, 6.2, 0, Math.PI * 2);
  ctx.fill();

  const rx = sx + dw * 2 + gap + colonW + 12;
  drawSevenSegDigit(ctx, dStr[2], rx, sy, dw, dh, dt, segOn, segOff);
  drawSevenSegDigit(ctx, dStr[3], rx + dw + gap, sy, dw, dh, dt, segOn, segOff);

  // Thin horizontal progress bar track right under timer
  const pbX = 48;
  const pbY = 389;
  const pbW = W - 96;
  const pbH = 7;
  roundRect(ctx, pbX, pbY, pbW, pbH, 4);
  ctx.fillStyle = isDark ? 'rgba(255,255,255,0.22)' : 'rgba(62,46,82,0.16)';
  ctx.fill();
  const pct = 1 - state.pomo.secondsLeft / Math.max(1, state.pomo.totalSeconds);
  const fw = Math.max(12, Math.min(pbW, pbW * pct));
  roundRect(ctx, pbX, pbY, fw, pbH, 4);
  ctx.fillStyle = accent;
  ctx.fill();

  // 5 Capsule Pill Buttons matching firmware BTN_X = [2,66,130,194,258], BTN_W=60, BTN_Y=203, BTN_H=29 (x2!)
  const btnX = [10, 136, 262, 388, 514];
  const btnW = 116;
  const btnY = 408;
  const btnH = 58;
  const btnGlass = isDark ? 'rgba(255,255,255,0.12)' : 'rgba(255,255,255,0.55)';
  const btnEdge = isDark ? 'rgba(255,255,255,0.42)' : 'rgba(62,46,82,0.28)';
  const iconCol = isDark ? accent : pal.accent;
  const allTasksDone = state.tasks.length > 0 && state.tasks.every((t) => t.done);

  for (let i = 0; i < 5; i++) {
    const isPrimary = i === 0;
    const x = btnX[i];
    const cx = x + btnW / 2;
    const cy = btnY + btnH / 2;

    roundRect(ctx, x, btnY, btnW, btnH, 29);
    ctx.fillStyle = isPrimary ? (state.pomo.running ? '#FF8A60' : accent) : btnGlass;
    ctx.fill();
    ctx.strokeStyle = isPrimary ? 'rgba(255,255,255,0.65)' : btnEdge;
    ctx.lineWidth = 2.4;
    ctx.stroke();

    if (i === 0) {
      // Play / Pause
      ctx.fillStyle = pal.onAccent;
      if (state.pomo.running) {
        roundRect(ctx, cx - 12, cy - 14, 9, 28, 3);
        ctx.fill();
        roundRect(ctx, cx + 3, cy - 14, 9, 28, 3);
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.moveTo(cx - 10, cy - 16);
        ctx.lineTo(cx - 10, cy + 16);
        ctx.lineTo(cx + 16, cy);
        ctx.closePath();
        ctx.fill();
      }
    } else if (i === 1) {
      // Reset circular arrow
      ctx.strokeStyle = iconCol;
      ctx.lineWidth = 4.6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(cx, cy, 15, 0.5, Math.PI * 1.88);
      ctx.stroke();
      ctx.fillStyle = iconCol;
      ctx.beginPath();
      ctx.moveTo(cx + 12, cy - 20);
      ctx.lineTo(cx + 22, cy - 6);
      ctx.lineTo(cx + 4, cy - 6);
      ctx.closePath();
      ctx.fill();
    } else if (i === 2) {
      // Gallery frame icon
      ctx.strokeStyle = iconCol;
      ctx.lineWidth = 3.6;
      roundRect(ctx, cx - 20, cy - 14, 40, 28, 6);
      ctx.stroke();
      ctx.fillStyle = iconCol;
      ctx.beginPath();
      ctx.arc(cx + 9, cy - 5, 3.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(cx - 15, cy + 10);
      ctx.lineTo(cx - 3, cy - 4);
      ctx.lineTo(cx + 9, cy + 10);
      ctx.closePath();
      ctx.fill();
    } else if (i === 3) {
      // Tasks checklist icon + green checkmark badge (like real photo!)
      ctx.strokeStyle = iconCol;
      ctx.lineWidth = 3.4;
      roundRect(ctx, cx - 17, cy - 18, 34, 36, 6);
      ctx.stroke();
      for (const dy of [-8, 0, 8]) {
        ctx.fillStyle = iconCol;
        ctx.beginPath();
        ctx.arc(cx - 9, cy + dy, 2.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillRect(cx - 3, cy + dy - 1.5, 13, 3);
      }
      // Always show green check dot when tasks are done (or subtle indicator matching real photo)
      ctx.fillStyle = allTasksDone ? '#28C878' : '#28C878';
      ctx.beginPath();
      ctx.arc(cx + 18, cy - 14, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 2.6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(cx + 13, cy - 14);
      ctx.lineTo(cx + 17, cy - 10);
      ctx.lineTo(cx + 23, cy - 18);
      ctx.stroke();
    } else {
      // Menu 4 rounded squares grid
      ctx.fillStyle = iconCol;
      roundRect(ctx, cx - 16, cy - 15, 13, 13, 3.5);
      ctx.fill();
      roundRect(ctx, cx + 3, cy - 15, 13, 13, 3.5);
      ctx.fill();
      roundRect(ctx, cx - 16, cy + 2, 13, 13, 3.5);
      ctx.fill();
      roundRect(ctx, cx + 3, cy + 2, 13, 13, 3.5);
      ctx.fill();
    }
  }

  ctx.restore();
}

// =========================================================================
// WORLD 1: ARABIC MAJLIS (matched 1:1 to real photo nawah-real-01.jpg!)
// =========================================================================
function drawArabicWorld(ctx: CanvasRenderingContext2D, state: ScreenRenderState) {
  const t = state.timeMs;
  const mood = state.mood;
  const gold = '#CC9634';
  const goldD = '#8D611B';
  const goldL = '#F4D06E';
  const tealL = '#78CDC2';
  const ink = '#281C1A';
  const skin = '#EBC2AE';
  const skinSh = '#D2A290';
  const cloth = '#FCFAF2';
  const clothSh = '#DFE5E8';

  ctx.save();
  // Clip strictly to top half (0..280)
  ctx.beginPath();
  ctx.rect(0, 0, W, SPLIT_Y);
  ctx.clip();

  // Rich turquoise-blue sky gradient matching real photo
  const bg = ctx.createLinearGradient(0, 0, 0, SPLIT_Y);
  if (mood === 'angry') {
    bg.addColorStop(0, '#9E3C36');
    bg.addColorStop(1, '#582026');
  } else {
    bg.addColorStop(0, '#287D9C');
    bg.addColorStop(1, '#12507C');
  }
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, SPLIT_Y);

  // Subtle gold star sprinkles across wall
  drawStar4(ctx, 180, 128, 6, 'rgba(244,208,110,0.45)');
  drawStar4(ctx, 488, 132, 6, 'rgba(244,208,110,0.45)');
  drawStar4(ctx, 212, 182, 5, 'rgba(255,255,255,0.32)');
  drawStar4(ctx, 434, 174, 5, 'rgba(244,208,110,0.4)');

  // Ornate gold horizontal line + crimson carpet base strip at y=224..280
  ctx.fillStyle = '#0D4364';
  ctx.fillRect(0, 210, W, 70);
  ctx.fillStyle = goldL;
  ctx.fillRect(0, 206, W, 5);
  // Crimson carpet runner along seam
  ctx.fillStyle = '#B82D42';
  ctx.fillRect(0, 232, W, 48);
  ctx.fillStyle = '#E5B248';
  ctx.fillRect(0, 228, W, 5);
  // Gold diamond motifs on carpet
  for (let gx = 40; gx < W; gx += 68) {
    ctx.strokeStyle = '#F4D06E';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(gx, 240);
    ctx.lineTo(gx + 16, 256);
    ctx.lineTo(gx, 272);
    ctx.lineTo(gx - 16, 256);
    ctx.closePath();
    ctx.stroke();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(gx, 256, 3.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Andalusian arch behind head
  ctx.strokeStyle = goldL;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(320, 128, 118, Math.PI, 0, false);
  ctx.stroke();

  // Left arched Mashrabiya lattice window (matching real photo light interior!)
  roundRect(ctx, 22, 76, 98, 144, 44);
  ctx.fillStyle = gold;
  ctx.fill();
  roundRect(ctx, 29, 83, 84, 130, 38);
  ctx.fillStyle = '#DCE2E8';
  ctx.fill();
  ctx.strokeStyle = '#C69648';
  ctx.lineWidth = 2;
  for (let row = 0; row < 5; row++) {
    for (let col = 0; col < 3; col++) {
      const px = 46 + col * 24;
      const py = 104 + row * 24;
      ctx.beginPath();
      ctx.moveTo(px, py - 9);
      ctx.lineTo(px + 9, py);
      ctx.lineTo(px, py + 9);
      ctx.lineTo(px - 9, py);
      ctx.closePath();
      ctx.stroke();
    }
  }

  // Hanging brass lantern with warm golden glow (between mashrabiya & character)
  const sway = Math.sin(t / 650) * 0.1;
  ctx.save();
  ctx.translate(154, 0);
  ctx.rotate(sway);
  ctx.strokeStyle = goldL;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, 18);
  ctx.lineTo(0, 86);
  ctx.stroke();
  const lg = ctx.createRadialGradient(0, 122, 6, 0, 122, 54);
  lg.addColorStop(0, mood === 'angry' ? 'rgba(255,100,80,0.85)' : 'rgba(255,228,120,0.75)');
  lg.addColorStop(1, 'rgba(255,228,120,0)');
  ctx.fillStyle = lg;
  ctx.beginPath();
  ctx.arc(0, 122, 54, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = gold;
  ctx.beginPath();
  ctx.moveTo(-22, 96);
  ctx.lineTo(22, 96);
  ctx.lineTo(0, 74);
  ctx.closePath();
  ctx.fill();
  roundRect(ctx, -18, 96, 36, 48, 6);
  ctx.fillStyle = '#FFE482';
  ctx.fill();
  ctx.strokeStyle = goldD;
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.restore();

  // Right golden niche containing Dallah & finjans
  roundRect(ctx, 514, 96, 98, 114, 44);
  ctx.fillStyle = gold;
  ctx.fill();
  roundRect(ctx, 521, 103, 84, 100, 38);
  ctx.fillStyle = '#144B60';
  ctx.fill();
  ctx.fillStyle = goldL;
  ctx.fillRect(521, 178, 84, 6);
  // Golden Dallah
  const dcx = 562;
  const dcy = 152;
  ctx.beginPath();
  ctx.ellipse(dcx, dcy + 14, 18, 15, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(dcx - 6, dcy - 8, 12, 16);
  ctx.beginPath();
  ctx.arc(dcx, dcy - 10, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = goldL;
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(dcx - 16, dcy + 8);
  ctx.lineTo(dcx - 30, dcy - 5);
  ctx.moveTo(dcx + 17, dcy + 6);
  ctx.lineTo(dcx + 27, dcy + 20);
  ctx.stroke();

  // Golden incense mabkhara on right carpet
  const bx = 562;
  const by = 248;
  ctx.fillStyle = goldD;
  ctx.beginPath();
  ctx.ellipse(bx, by + 10, 26, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = goldL;
  ctx.beginPath();
  ctx.moveTo(bx - 18, by - 4);
  ctx.lineTo(bx + 18, by - 4);
  ctx.lineTo(bx, by - 26);
  ctx.closePath();
  ctx.fill();
  roundRect(ctx, bx - 16, by - 4, 32, 12, 4);
  ctx.fillStyle = gold;
  ctx.fill();

  // Mint tea tray on left carpet
  const tx = 86;
  const ty = 246;
  ctx.fillStyle = goldD;
  ctx.beginPath();
  ctx.ellipse(tx, ty + 10, 56, 12, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = goldL;
  ctx.beginPath();
  ctx.ellipse(tx, ty + 6, 54, 10, 0, 0, Math.PI * 2);
  ctx.fill();
  for (let i = 0; i < 3; i++) {
    const gx = tx - 28 + i * 28;
    roundRect(ctx, gx - 8, ty - 14, 16, 20, 4);
    ctx.fillStyle = '#B8622A';
    ctx.fill();
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#4ADE80';
    ctx.beginPath();
    ctx.ellipse(gx - 2, ty - 16, 6, 3.5, -0.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Top bunting pennants
  for (let i = 0; i < 20; i++) {
    const fx = 16 + i * 32;
    const fy = 0;
    ctx.fillStyle = i % 3 === 0 ? goldL : i % 3 === 1 ? '#5EEAD4' : '#E06072';
    ctx.beginPath();
    ctx.moveTo(fx - 10, fy);
    ctx.lineTo(fx + 10, fy);
    ctx.lineTo(fx, fy + 16);
    ctx.closePath();
    ctx.fill();
  }

  // ---- CHARACTER: Arabic Rafiqi (matched 1:1 to real photo!) ----
  const shakeX = mood === 'angry' ? Math.sin(t / 28) * 6 : Math.sin(t / 1400) * 2;
  const bounceY = mood === 'love' ? -Math.abs(Math.sin(t / 190)) * 10 : Math.sin(t / 700) * 2.5;
  const cx = 320 + shakeX;
  const cy = 172 + bounceY;

  // Ghutra draped smoothly over shoulders (with teal side flap stripes!)
  roundRect(ctx, cx - 144, 54 + bounceY * 0.6, 288, 224, 78);
  ctx.fillStyle = cloth;
  ctx.fill();
  roundRect(ctx, cx - 146, 210 + bounceY * 0.4, 54, 66, 12);
  ctx.fillStyle = clothSh;
  ctx.fill();
  roundRect(ctx, cx + 92, 210 + bounceY * 0.4, 54, 66, 12);
  ctx.fill();
  for (let i = 0; i < 4; i++) {
    ctx.fillStyle = tealL;
    ctx.fillRect(cx - 142, 222 + i * 13 + bounceY * 0.4, 46, 4);
    ctx.fillRect(cx + 96, 222 + i * 13 + bounceY * 0.4, 46, 4);
  }

  // Warm peach face oval
  ctx.fillStyle = skinSh;
  ctx.beginPath();
  ctx.ellipse(cx, cy + 4, 98, 86, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = skin;
  ctx.beginPath();
  ctx.ellipse(cx, cy + 1, 94, 82, 0, 0, Math.PI * 2);
  ctx.fill();

  // Iqal double black rings + gold stripe + side tassel
  roundRect(ctx, cx - 134, 72 + bounceY * 0.5, 268, 17, 8);
  ctx.fillStyle = ink;
  ctx.fill();
  roundRect(ctx, cx - 130, 93 + bounceY * 0.5, 260, 11, 5);
  ctx.fill();
  ctx.fillStyle = goldL;
  ctx.fillRect(cx - 124, 79 + bounceY * 0.5, 248, 2.5);
  const tsw = Math.sin(t / 300) * 5;
  ctx.strokeStyle = ink;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(cx + 122, 84 + bounceY * 0.5);
  ctx.lineTo(cx + 138 + tsw, 134 + bounceY * 0.5);
  ctx.stroke();
  ctx.fillStyle = goldL;
  ctx.beginPath();
  ctx.arc(cx + 138 + tsw, 138 + bounceY * 0.5, 5.5, 0, Math.PI * 2);
  ctx.fill();

  // Big dark-brown kohl-lined eyes with winged lashes (exact match to photo!)
  const blink = (t % 3900) < 110 && mood !== 'angry';
  const ey = cy - 4;
  for (const s of [-1, 1]) {
    const ex = cx + s * 42;
    if (mood === 'love') {
      drawHeart(ctx, ex, ey + 2, 18, '#E11D48');
    } else if (blink || mood === 'eating') {
      ctx.strokeStyle = ink;
      ctx.lineWidth = 6.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(ex, ey + 6, 17, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();
    } else if (mood === 'bored') {
      ctx.fillStyle = ink;
      roundRect(ctx, ex - 18, ey - 2, 36, 10, 4);
      ctx.fill();
    } else {
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.ellipse(ex, ey, 22, 24, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#4B2A26';
      ctx.beginPath();
      ctx.arc(ex + Math.sin(t / 1200) * 2, ey + 2, mood === 'angry' ? 12 : 16, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#1C0E10';
      ctx.beginPath();
      ctx.arc(ex + Math.sin(t / 1200) * 2, ey + 2, 7.5, 0, Math.PI * 2);
      ctx.fill();
      // Dual sparkle highlights
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(ex - 6, ey - 6, 6, 0, Math.PI * 2);
      ctx.arc(ex + 7, ey + 8, 3, 0, Math.PI * 2);
      ctx.fill();
      // Kohl upper eyeliner + winged lash
      ctx.strokeStyle = ink;
      ctx.lineWidth = 5.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(ex, ey + 2, 23, Math.PI * 1.05, Math.PI * 1.95);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(ex + s * 20, ey - 6);
      ctx.lineTo(ex + s * 31, ey - 14);
      ctx.stroke();
    }
    // Brows
    if (mood !== 'love' && mood !== 'eating') {
      ctx.strokeStyle = ink;
      ctx.lineWidth = 6.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      if (mood === 'angry') {
        ctx.moveTo(ex - s * 22, ey - 24);
        ctx.lineTo(ex + s * 20, ey - 38);
      } else {
        ctx.moveTo(ex - 20, ey - 32);
        ctx.quadraticCurveTo(ex, ey - 38, ex + 20, ey - 32);
      }
      ctx.stroke();
    }
  }

  // Rosy blush + beauty mark mole + tiny curved nose
  ctx.fillStyle = mood === 'love' || mood === 'angry' ? 'rgba(235,90,105,0.55)' : 'rgba(220,120,130,0.34)';
  ctx.beginPath();
  ctx.ellipse(cx - 66, cy + 28, 22, 11, 0, 0, Math.PI * 2);
  ctx.ellipse(cx + 66, cy + 28, 22, 11, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = ink;
  ctx.beginPath();
  ctx.arc(cx + 56, cy + 16, 2.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = skinSh;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(cx, cy + 26, 8, Math.PI * 0.2, Math.PI * 0.8);
  ctx.stroke();

  // Sweet curved smile
  ctx.strokeStyle = ink;
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  if (mood === 'angry') {
    ctx.fillStyle = '#FFFFFF';
    roundRect(ctx, cx - 24, cy + 44, 48, 18, 7);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx - 22, cy + 53);
    ctx.lineTo(cx + 22, cy + 53);
    ctx.stroke();
  } else if (mood === 'bored') {
    ctx.beginPath();
    ctx.moveTo(cx - 20, cy + 50);
    ctx.lineTo(cx + 20, cy + 50);
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.arc(cx, cy + 36, 20, Math.PI * 0.16, Math.PI * 0.84);
    ctx.stroke();
  }

  if (mood === 'angry') drawVeinMark(ctx, cx + 110, cy - 66, 24, '#DC2626');
  if (mood === 'eating' || state.feedProgress > 0.02) {
    const gx = cx + 12;
    const gy = cy + 58 - Math.sin(t / 180) * 10;
    roundRect(ctx, gx - 20, gy - 20, 40, 40, 8);
    ctx.fillStyle = '#B85D1F';
    ctx.fill();
    ctx.strokeStyle = '#F5F2EA';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = '#4ADE80';
    ctx.beginPath();
    ctx.ellipse(gx - 6, gy - 22, 10, 5, -0.5, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

// =========================================================================
// WORLD 2: KAWAII MOCHI (Exact CydBuddy.ino colors: #fff8ea cream, #e2bcb0 outline, #ff5c8c bow, 3-layer purple eyes!)
// =========================================================================
function drawClassicWorld(ctx: CanvasRenderingContext2D, state: ScreenRenderState) {
  const t = state.timeMs;
  const mood = state.mood;
  const ink = '#58386C';
  const skin = '#FFF8EA';
  const skinSh = '#FFE8D6';
  const edge = '#E2BCB0';
  const pinkEar = '#FFAABE';
  const bow = '#FF5C8C';

  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, W, SPLIT_Y);
  ctx.clip();

  const bg = ctx.createLinearGradient(0, 0, 0, SPLIT_Y);
  if (mood === 'angry') {
    bg.addColorStop(0, '#FFD6CE');
    bg.addColorStop(1, '#FFA8AA');
  } else {
    bg.addColorStop(0, '#FFEEE4');
    bg.addColorStop(1, '#FFCDE2');
  }
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, SPLIT_Y);

  // Floating translucent bubbles
  for (let i = 0; i < 9; i++) {
    const by = 290 - ((t / 24 + i * 56) % 310);
    const bx = 28 + i * 74 + Math.sin(t / 700 + i) * 8;
    const br = 8 + (i % 3) * 4;
    ctx.strokeStyle = 'rgba(255,255,255,0.72)';
    ctx.fillStyle = 'rgba(255,255,255,0.28)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(bx, by, br, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(bx - br * 0.35, by - br * 0.35, 2.2, 0, Math.PI * 2);
    ctx.fill();
  }

  const shakeX = mood === 'angry' ? Math.sin(t / 28) * 6 : 0;
  const hopY = mood === 'love' ? -Math.abs(Math.sin(t / 190)) * 12 : Math.sin(t / 550) * 3;
  const cx = 320 + shakeX;
  const cy = 176 + hopY;
  const rx = 186;
  const ry = 92;

  // Soft ears with warm #e2bcb0 outline and pink interior
  for (const s of [-1, 1]) {
    ctx.fillStyle = edge;
    ctx.beginPath();
    ctx.moveTo(cx + s * 42, cy - ry + 30);
    ctx.lineTo(cx + s * 174, cy - ry + 12);
    ctx.lineTo(cx + s * 146, cy - ry - 38);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = skin;
    ctx.beginPath();
    ctx.moveTo(cx + s * 52, cy - ry + 30);
    ctx.lineTo(cx + s * 164, cy - ry + 16);
    ctx.lineTo(cx + s * 142, cy - ry - 26);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = pinkEar;
    ctx.beginPath();
    ctx.moveTo(cx + s * 74, cy - ry + 26);
    ctx.lineTo(cx + s * 146, cy - ry + 18);
    ctx.lineTo(cx + s * 134, cy - ry - 12);
    ctx.closePath();
    ctx.fill();
  }

  // Soft cream plump Mochi head (no harsh black border!)
  ctx.fillStyle = edge;
  ctx.beginPath();
  ctx.ellipse(cx, cy + 5, rx + 6, ry + 6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = skin;
  ctx.beginPath();
  ctx.ellipse(cx, cy + 3, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = skinSh;
  ctx.beginPath();
  ctx.ellipse(cx, cy + 54, rx * 0.78, ry * 0.36, 0, 0, Math.PI * 2);
  ctx.fill();
  // Gloss highlight on top-left cheek/forehead
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.ellipse(cx - 98, cy - 52, 34, 11, -0.25, 0, Math.PI * 2);
  ctx.fill();

  // Top cute hair tuft
  const tuftSw = Math.sin(t / 300) * 6;
  ctx.strokeStyle = '#E09696';
  ctx.lineWidth = 8;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx - 4, cy - ry + 2);
  ctx.quadraticCurveTo(cx + tuftSw, cy - ry - 24, cx + 18 + tuftSw, cy - ry - 14);
  ctx.stroke();

  // Signature pink bow (#ff5c8c) on right ear
  const bx = cx + 122;
  const by = cy - ry + 20;
  ctx.fillStyle = bow;
  ctx.beginPath();
  ctx.moveTo(bx, by);
  ctx.lineTo(bx + 42, by - 22);
  ctx.lineTo(bx + 42, by + 22);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(bx, by);
  ctx.lineTo(bx - 42, by - 22);
  ctx.lineTo(bx - 42, by + 22);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#FF96B4';
  ctx.strokeStyle = '#D23C6E';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(bx, by, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Soft gradient rosy cheeks
  for (const s of [-1, 1]) {
    const cg = ctx.createRadialGradient(cx + s * 114, cy + 28, 4, cx + s * 114, cy + 28, 36);
    cg.addColorStop(0, mood === 'love' ? 'rgba(255,95,140,0.72)' : 'rgba(255,140,175,0.52)');
    cg.addColorStop(1, 'rgba(255,140,175,0)');
    ctx.fillStyle = cg;
    ctx.beginPath();
    ctx.ellipse(cx + s * 114, cy + 28, 38, 22, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Light soft whiskers
  ctx.strokeStyle = 'rgba(226, 188, 176, 0.9)';
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(cx + s * 144, cy + 16);
    ctx.lineTo(cx + s * 176, cy + 10);
    ctx.moveTo(cx + s * 144, cy + 32);
    ctx.lineTo(cx + s * 174, cy + 38);
    ctx.stroke();
  }

  // HUGE 3-layer purple Kawaii eyes (#4e3480 -> #845cbe -> #d6a0f0)
  const blink = (t % 3800) < 110 && mood !== 'angry';
  for (const s of [-1, 1]) {
    const ex = cx + s * 68;
    const ey = cy - 4;
    if (mood === 'love') {
      drawHeart(ctx, ex, ey + 6, 26, '#FF5C8C');
    } else if (blink || mood === 'eating') {
      ctx.strokeStyle = ink;
      ctx.lineWidth = 8;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(ex, ey + 14, 30, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();
    } else {
      const erx = 38;
      const ery = mood === 'bored' ? 22 : 44;
      ctx.fillStyle = ink;
      ctx.beginPath();
      ctx.ellipse(ex, ey, erx + 3, ery + 3, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#4E3480';
      ctx.beginPath();
      ctx.ellipse(ex, ey, erx, ery, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#845CBE';
      ctx.beginPath();
      ctx.ellipse(ex, ey + ery * 0.2, erx - 4, ery * 0.78, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#D6A0F0';
      ctx.beginPath();
      ctx.ellipse(ex, ey + ery * 0.5, erx - 12, ery * 0.48, 0, 0, Math.PI * 2);
      ctx.fill();
      // Pupil
      ctx.fillStyle = '#2E1C54';
      ctx.beginPath();
      ctx.ellipse(ex, ey + 2, 16, ery * 0.42, 0, 0, Math.PI * 2);
      ctx.fill();
      // Multiple glossy white highlights
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(ex - 14, ey - ery * 0.36, 13, 0, Math.PI * 2);
      ctx.arc(ex + 14, ey + ery * 0.36, 7, 0, Math.PI * 2);
      ctx.fill();
      drawStar4(ctx, ex + 20, ey - 6, 7, '#FFFFFF');
      // Wing lash
      ctx.strokeStyle = ink;
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.arc(ex, ey + 4, erx + 3, Math.PI * 1.12, Math.PI * 1.88);
      ctx.stroke();
      if (mood === 'angry') {
        ctx.fillStyle = skin;
        ctx.beginPath();
        ctx.moveTo(ex - erx - 8, ey - ery - 8);
        ctx.lineTo(ex + erx + 8, ey - ery - 8);
        ctx.lineTo(ex - s * (erx + 8), ey - 4);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = ink;
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.moveTo(ex + s * (erx + 4), ey - ery + 10);
        ctx.lineTo(ex - s * (erx + 4), ey - 4);
        ctx.stroke();
      }
    }
  }

  // Cute Kawaii 'w' mouth
  ctx.strokeStyle = ink;
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  if (mood === 'angry') {
    ctx.moveTo(cx - 22, cy + 56);
    ctx.quadraticCurveTo(cx, cy + 40, cx + 22, cy + 56);
  } else {
    ctx.arc(cx - 12, cy + 36, 12, 0.2, Math.PI - 0.2);
    ctx.arc(cx + 12, cy + 36, 12, 0.2, Math.PI - 0.2);
  }
  ctx.stroke();

  if (mood === 'angry') drawVeinMark(ctx, cx + 146, cy - 64, 24, '#DC2626');
  if (mood === 'eating' || state.feedProgress > 0.02) {
    const kx = cx;
    const ky = cy + 60 - Math.sin(t / 180) * 8;
    roundRect(ctx, kx - 30, ky - 14, 60, 32, 8);
    ctx.fillStyle = '#FDE68A';
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(kx - 30, ky - 4, 60, 9);
    ctx.fillStyle = '#EC4899';
    ctx.fillRect(kx - 30, ky + 5, 60, 7);
    ctx.fillStyle = '#E11D48';
    ctx.beginPath();
    ctx.arc(kx, ky - 17, 10, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

// =========================================================================
// WORLD 3: ANIME SAKURA (Exact CydBuddy.ino colors: #6852ba/#423280/#cebafa hair, cyan-blue eyes, navy collar, #fcf0ff->#d4deff)
// =========================================================================
function drawAnimeWorld(ctx: CanvasRenderingContext2D, state: ScreenRenderState) {
  const t = state.timeMs;
  const mood = state.mood;
  const ol = '#563862';
  const skin = '#FFEAE0';
  const skinSh = '#F4CEC6';
  const hair = '#6852BA';
  const hairD = '#423280';
  const hairLL = '#CEBAFA';
  const ribbon = '#F064A0';

  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, W, SPLIT_Y);
  ctx.clip();

  const bg = ctx.createLinearGradient(0, 0, 0, SPLIT_Y);
  if (mood === 'angry') {
    bg.addColorStop(0, '#FFC8D0');
    bg.addColorStop(1, '#EE96AA');
  } else {
    bg.addColorStop(0, '#FCF0FF');
    bg.addColorStop(1, '#D4DEFF');
  }
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, SPLIT_Y);

  // Drifting pink sakura petals & stars
  for (let i = 0; i < 12; i++) {
    const px = ((i * 73 + t * 0.04) % (W + 30)) - 15;
    const py = ((i * 49 + t * 0.025) % 260) + 8;
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(Math.sin(t / 600 + i) * 0.8);
    ctx.fillStyle = 'rgba(255,150,195,0.75)';
    ctx.beginPath();
    ctx.ellipse(0, 0, 9, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  drawStar4(ctx, 134, 118, 9, 'rgba(255,255,255,0.92)');
  drawStar4(ctx, 512, 132, 8, 'rgba(255,255,255,0.9)');

  const sway = Math.sin(t / 330) * 5;
  const shakeX = mood === 'angry' ? Math.sin(t / 28) * 6 : 0;
  const hopY = mood === 'love' ? -Math.abs(Math.sin(t / 190)) * 10 : Math.sin(t / 700) * 3;
  const cx = 320 + shakeX;
  const cy = 152 + hopY;

  // Back long layered hair
  ctx.fillStyle = hairD;
  ctx.beginPath();
  ctx.ellipse(cx, cy - 36, 178, 86, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(cx - 178, cy - 24);
  ctx.lineTo(cx - 110, cy - 16);
  ctx.lineTo(cx - 156 + sway, 280);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(cx + 178, cy - 24);
  ctx.lineTo(cx + 110, cy - 16);
  ctx.lineTo(cx + 156 - sway, 280);
  ctx.closePath();
  ctx.fill();

  // Twin pink hair ribbons
  ctx.fillStyle = ribbon;
  ctx.beginPath();
  ctx.arc(cx - 168, cy - 12, 14, 0, Math.PI * 2);
  ctx.arc(cx + 168, cy - 12, 14, 0, Math.PI * 2);
  ctx.fill();

  // Navy school uniform collar + white sailor V + pink bow
  ctx.fillStyle = '#343E7C';
  ctx.beginPath();
  ctx.ellipse(cx, 286, 148, 66, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = skinSh;
  ctx.fillRect(cx - 26, cy + 72, 52, 42);
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.moveTo(cx - 64, 240);
  ctx.lineTo(cx + 64, 240);
  ctx.lineTo(cx, 276);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = ribbon;
  ctx.beginPath();
  ctx.moveTo(cx, 248);
  ctx.lineTo(cx - 34, 266);
  ctx.lineTo(cx - 26, 284);
  ctx.closePath();
  ctx.moveTo(cx, 248);
  ctx.lineTo(cx + 34, 266);
  ctx.lineTo(cx + 26, 284);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#FFC878';
  ctx.beginPath();
  ctx.arc(cx, 254, 7, 0, Math.PI * 2);
  ctx.fill();

  // Pointed anime face
  ctx.fillStyle = ol;
  ctx.beginPath();
  ctx.ellipse(cx, cy, 126, 78, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(cx - 124, cy + 8);
  ctx.lineTo(cx + 124, cy + 8);
  ctx.lineTo(cx, cy + 96);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = skin;
  ctx.beginPath();
  ctx.ellipse(cx, cy - 2, 121, 74, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(cx - 119, cy + 6);
  ctx.lineTo(cx + 119, cy + 6);
  ctx.lineTo(cx, cy + 90);
  ctx.closePath();
  ctx.fill();

  // 4-layer cyan-blue glossy anime eyes (exact firmware colors!)
  const blink = (t % 4100) < 110 && mood !== 'angry';
  const ey = cy + 6;
  for (const s of [-1, 1]) {
    const ex = cx + s * 56;
    if (mood === 'love') {
      drawHeart(ctx, ex, ey + 6, 24, '#F43F5E');
    } else if (blink || mood === 'eating') {
      ctx.strokeStyle = ol;
      ctx.lineWidth = 7;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(ex, ey + 10, 22, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();
    } else {
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.ellipse(ex, ey, 34, 42, 0, 0, Math.PI * 2);
      ctx.fill();
      const irx = 27;
      const iry = mood === 'bored' ? 22 : 40;
      ctx.fillStyle = mood === 'angry' ? '#8A1C32' : '#24348C';
      ctx.beginPath();
      ctx.ellipse(ex, ey + 2, irx, iry, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = mood === 'angry' ? '#D63858' : '#3C6ED7';
      ctx.beginPath();
      ctx.ellipse(ex, ey + 6, irx - 3, iry * 0.82, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = mood === 'angry' ? '#F88A98' : '#6ECDF0';
      ctx.beginPath();
      ctx.ellipse(ex, ey + 14, irx - 8, iry * 0.56, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#BEF5FF';
      ctx.beginPath();
      ctx.ellipse(ex, ey + 24, irx - 15, iry * 0.24, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#141446';
      ctx.beginPath();
      ctx.ellipse(ex, ey + 2, 11, iry * 0.44, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(ex - 11, ey - iry * 0.35, 9, 0, Math.PI * 2);
      ctx.arc(ex + 11, ey + iry * 0.42, 4.5, 0, Math.PI * 2);
      ctx.fill();
      // Upper thick lash
      ctx.strokeStyle = ol;
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.arc(ex, ey + 4, 36, Math.PI * 1.08, Math.PI * 1.92);
      ctx.stroke();
    }
    if (mood === 'angry') {
      ctx.strokeStyle = ol;
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(ex - s * 22, ey - 24);
      ctx.lineTo(ex + s * 22, ey - 38);
      ctx.stroke();
    }
  }

  // Blush hatch lines
  for (const s of [-1, 1]) {
    ctx.fillStyle = 'rgba(255,140,170,0.42)';
    ctx.beginPath();
    ctx.ellipse(cx + s * 84, cy + 40, 26, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#F06482';
    ctx.lineWidth = 2.6;
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.moveTo(cx + s * (68 + i * 10) - 3, cy + 46);
      ctx.lineTo(cx + s * (68 + i * 10) + 3, cy + 34);
      ctx.stroke();
    }
  }

  // Mouth
  ctx.strokeStyle = ol;
  ctx.lineWidth = 4.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  if (mood === 'angry') {
    ctx.moveTo(cx - 18, cy + 72);
    ctx.quadraticCurveTo(cx, cy + 56, cx + 18, cy + 72);
  } else {
    ctx.arc(cx, cy + 56, 14, Math.PI * 0.16, Math.PI * 0.84);
  }
  ctx.stroke();

  // Layered bangs + ahoge tuft + angel-ring highlight #cebafa
  ctx.fillStyle = hair;
  ctx.beginPath();
  ctx.ellipse(cx, cy - 64, 138, 32, 0, 0, Math.PI * 2);
  ctx.fill();
  const tips = [-108, -68, -30, 6, 44, 82, 112];
  for (let i = 0; i < tips.length; i++) {
    ctx.beginPath();
    ctx.moveTo(cx + tips[i] - 25, cy - 64);
    ctx.lineTo(cx + tips[i] + 25, cy - 64);
    ctx.lineTo(cx + tips[i] + (i % 2 === 0 ? sway : -sway) * 0.4, cy - 12 + (i % 2) * 8);
    ctx.closePath();
    ctx.fill();
  }
  // Angel halo highlight
  ctx.strokeStyle = hairLL;
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.arc(cx, cy - 56, 86, Math.PI * 1.15, Math.PI * 1.85);
  ctx.stroke();
  // Ahoge top strand
  ctx.strokeStyle = hair;
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(cx, cy - 92);
  ctx.quadraticCurveTo(cx + 22 + sway, cy - 118, cx + 44 + sway, cy - 98);
  ctx.stroke();

  if (mood === 'angry') drawVeinMark(ctx, cx + 120, cy - 68, 24, '#DC2626');
  if (mood === 'eating' || state.feedProgress > 0.02) {
    const sx = cx + 8;
    const sy = cy + 62 - Math.sin(t / 180) * 8;
    roundRect(ctx, sx - 26, sy - 8, 52, 22, 8);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    roundRect(ctx, sx - 30, sy - 18, 60, 15, 7);
    ctx.fillStyle = '#FB7185';
    ctx.fill();
    ctx.fillStyle = '#1E293B';
    ctx.fillRect(sx - 7, sy - 18, 14, 32);
  }

  ctx.restore();
}

// =========================================================================
// WORLD 4: 8-BIT COZY ROOM (Exact 160x70 pixel grid ported cleanly to 0..280)
// =========================================================================
const PET_PALETTES: Record<PixelPetId, { main: string; shade: string; light: string; ear: string; snout: string; nose: string }> = {
  fox: { main: '#EC8A3A', shade: '#C4622A', light: '#FFEAC8', ear: '#42241E', snout: '#FFF3E0', nose: '#1C121C' },
  cat: { main: '#969CB0', shade: '#6C728C', light: '#ECECF4', ear: '#2E3042', snout: '#F5F5FC', nose: '#F0A0B0' },
  puppy: { main: '#D6A05C', shade: '#A06C38', light: '#FAE8C8', ear: '#462C1C', snout: '#FFF2DC', nose: '#1C121C' },
  bunny: { main: '#FAF4EE', shade: '#D6C8C4', light: '#FFFFFF', ear: '#F8AABC', snout: '#FFFFFF', nose: '#F472B6' },
};

function drawPixelWorld(ctx: CanvasRenderingContext2D, state: ScreenRenderState) {
  const t = state.timeMs;
  const mood = state.mood;
  const px = 4; // 160 * 4 = 640, 70 * 4 = 280
  const pRect = (x: number, y: number, w: number, h: number, color: string) => {
    ctx.fillStyle = color;
    ctx.fillRect(x * px, y * px, w * px, h * px);
  };

  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, W, SPLIT_Y);
  ctx.clip();
  ctx.imageSmoothingEnabled = false;

  const wall = mood === 'angry' ? '#D8A28E' : '#DCCEB0';
  const floor = mood === 'angry' ? '#965A42' : '#B07848';
  const floorLn = '#5E3824';
  const sky = mood === 'angry' ? '#B04642' : '#AAD6F0';
  const skyLo = mood === 'angry' ? '#EC825A' : '#FAEEC4';
  const hill = mood === 'angry' ? '#784646' : '#96B096';

  pRect(0, 0, 160, 52, wall);
  pRect(0, 50, 160, 2, '#6E5042');
  pRect(0, 52, 160, 18, floor);
  for (let r = 0; r < 3; r++) {
    pRect(0, 52 + r * 6, 160, 1, floorLn);
    for (let x = (r & 1) * 10; x < 160; x += 20) pRect(x, 52 + r * 6, 1, 6, floorLn);
  }

  // Window center with clouds & hills
  const wood = '#96643A';
  const woodD = '#623E28';
  const brick = '#B86442';
  const brickD = '#844432';
  const brickL = '#D6865A';
  pRect(61, 5, 38, 26, wood);
  pRect(62, 6, 36, 24, woodD);
  for (let y = 0; y < 22; y++) pRect(63, 7 + y, 34, 1, y < 11 ? sky : skyLo);
  const cxp = Math.floor(t / 220) % 34;
  pRect(63 + ((cxp + 4) % 27), 10, 6, 2, '#FFFDF6');
  for (let x = 0; x < 34; x++) {
    const hh = 3 + Math.floor(2.2 * Math.sin(x * 0.35));
    pRect(63 + x, 29 - hh, 1, hh, hill);
  }
  pRect(79, 7, 2, 22, wood);
  pRect(63, 17, 34, 1, wood);
  pRect(60, 31, 40, 2, brickL);

  // Left fireplace + brick + flames + plant
  pRect(2, 30, 34, 3, brickL);
  pRect(2, 33, 34, 1, brickD);
  pRect(4, 34, 30, 18, brick);
  for (let y = 37; y < 52; y += 4) {
    pRect(4, y, 30, 1, brickD);
    for (let x = (Math.floor(y / 4) & 1) ? 6 : 10; x < 34; x += 8) pRect(x, y - 3, 1, 3, brickD);
  }
  pRect(8, 38, 20, 14, '#1E1018');
  pRect(10, 50, 16, 2, '#6E4628');
  for (let i = 0; i < 3; i++) {
    const fx = 11 + i * 6;
    const fh = 6 + Math.floor(Math.sin(t / 110 + i * 2.1) * 2.5) + (i === 1 ? 3 : 0);
    pRect(fx - 2, 50 - fh, 5, fh, '#CE381E');
    pRect(fx - 1, 50 - Math.floor(fh * 0.7), 3, Math.floor(fh * 0.7), '#FA8C28');
    pRect(fx, 50 - Math.floor(fh * 0.4), 2, Math.floor(fh * 0.4), '#FFDE5A');
  }
  pRect(16, 48, 4, 2, '#FFFAD2');
  // Mantel plant
  pRect(26, 25, 6, 5, '#D68246');
  pRect(28, 17, 2, 8, '#50A05A');
  pRect(25, 19, 3, 3, '#38824C');
  pRect(30, 18, 3, 3, '#6EBE6E');

  // Right bookshelf full of colorful books
  pRect(118, 14, 42, 38, woodD);
  pRect(120, 16, 38, 34, '#462C20');
  const books = ['#C84646', '#F0B446', '#5A8CC8', '#6EAA6E', '#AA6EBE', '#E68246'];
  for (let s = 0; s < 3; s++) {
    const sy = 26 + s * 11;
    pRect(120, sy, 38, 2, wood);
    let bx = 121;
    for (let i = 0; bx < 155; i++) {
      const bw = 2 + ((i * 5) % 3);
      const bh = 6 + ((i * 7 + s * 3) % 3);
      if (bx + bw > 157) break;
      pRect(bx, sy - bh, bw, bh, books[(i * 5 + s * 2) % books.length]);
      bx += bw + (i % 4 === 3 ? 2 : 0);
    }
  }

  // Cozy rug under pet
  pRect(50, 58, 60, 8, '#BE4646');
  pRect(54, 60, 52, 4, '#ECBE6E');

  // Full-body sitting pixel pet in center
  const pal = PET_PALETTES[state.pixelPet];
  const shake = mood === 'angry' ? Math.round(Math.sin(t / 30) * 1.4) : 0;
  const hop = mood === 'love' ? -Math.round(Math.abs(Math.sin(t / 180)) * 4) : 0;
  const pcx = 80 + shake;
  const pcy = 44 + hop;
  const wag = Math.round(Math.sin(t / 240) * 2.5);

  // Fluffy tail
  pRect(pcx + 11, pcy + 9 + wag, 11, 5, pal.main);
  pRect(pcx + 17, pcy + 8 + wag, 5, 5, pal.light);
  // Sitting body & belly & paws
  pRect(pcx - 10, pcy + 4, 20, 14, pal.main);
  pRect(pcx - 6, pcy + 6, 12, 11, pal.light);
  pRect(pcx - 8, pcy + 17, 5, 3, pal.ear);
  pRect(pcx + 3, pcy + 17, 5, 3, pal.ear);
  // Head
  pRect(pcx - 13, pcy - 12, 26, 19, pal.main);
  pRect(pcx - 9, pcy - 2, 18, 8, pal.snout);

  // Ears
  if (state.pixelPet === 'bunny') {
    pRect(pcx - 10, pcy - 26, 6, 14, pal.main);
    pRect(pcx + 4, pcy - 26, 6, 14, pal.main);
    pRect(pcx - 8, pcy - 24, 2, 10, pal.ear);
    pRect(pcx + 6, pcy - 24, 2, 10, pal.ear);
  } else if (state.pixelPet === 'puppy') {
    pRect(pcx - 17, pcy - 10, 5, 13, pal.ear);
    pRect(pcx + 12, pcy - 10, 5, 13, pal.ear);
  } else {
    pRect(pcx - 12, pcy - 20, 7, 8, pal.main);
    pRect(pcx + 5, pcy - 20, 7, 8, pal.main);
    pRect(pcx - 10, pcy - 18, 3, 5, pal.ear);
    pRect(pcx + 7, pcy - 18, 3, 5, pal.ear);
  }

  // Eyes
  if (mood === 'love') {
    pRect(pcx - 8, pcy - 6, 4, 3, '#E11D48');
    pRect(pcx + 4, pcy - 6, 4, 3, '#E11D48');
  } else if (mood === 'bored' || mood === 'eating') {
    pRect(pcx - 9, pcy - 5, 5, 2, '#1C121C');
    pRect(pcx + 4, pcy - 5, 5, 2, '#1C121C');
  } else {
    pRect(pcx - 8, pcy - 7, 4, 5, '#1C121C');
    pRect(pcx + 4, pcy - 7, 4, 5, '#1C121C');
    pRect(pcx - 7, pcy - 6, 1, 2, '#FFFFFF');
    pRect(pcx + 5, pcy - 6, 1, 2, '#FFFFFF');
  }
  pRect(pcx - 2, pcy - 1, 4, 2, pal.nose);
  if (mood === 'angry') pRect(pcx + 16, pcy - 17, 4, 4, '#DC2626');
  if (mood === 'eating' || state.feedProgress > 0.02) {
    pRect(pcx - 15, pcy + 2, 7, 7, '#D97706');
    pRect(pcx - 13, pcy + 4, 2, 2, '#451A03');
  }

  ctx.imageSmoothingEnabled = true;
  ctx.restore();
}

// =========================================================================
// SCREEN MODE 2: SMART APP-AWARE STREAM DECK (CLEAN — NO FACE HUD!)
// =========================================================================
function drawDeckScreen(ctx: CanvasRenderingContext2D, state: ScreenRenderState) {
  const profile = DECK_PROFILES[state.deckApp];
  const buttons = profile.pages[state.deckPage % 2];

  ctx.fillStyle = '#090E17';
  ctx.fillRect(0, 0, W, H);

  // Clean Deck Header
  ctx.fillStyle = '#111827';
  ctx.fillRect(0, 0, W, 68);
  ctx.strokeStyle = profile.accent;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(0, 68);
  ctx.lineTo(W, 68);
  ctx.stroke();

  roundRect(ctx, 24, 16, 158, 36, 10);
  ctx.fillStyle = `${profile.accent}26`;
  ctx.fill();
  ctx.strokeStyle = profile.accent;
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.font = '800 17px "JetBrains Mono", monospace';
  ctx.fillStyle = '#F5F2EA';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(profile.name, 103, 34);

  ctx.direction = 'rtl';
  ctx.font = '800 19px "Cairo", sans-serif';
  ctx.fillStyle = '#F0C77B';
  ctx.textAlign = 'right';
  ctx.fillText(`ستريم ديك · صفحة ${(state.deckPage % 2) + 1}`, W - 26, 34);
  ctx.direction = 'ltr';

  // Side nav arrows (UV clickable!)
  for (const [cx, sym] of [
    [28, '◄'],
    [W - 28, '►'],
  ] as [number, string][]) {
    roundRect(ctx, cx - 20, 212, 40, 86, 12);
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.22)';
    ctx.lineWidth = 1.8;
    ctx.stroke();
    ctx.font = '700 20px "Cairo", sans-serif';
    ctx.fillStyle = '#F5F2EA';
    ctx.textAlign = 'center';
    ctx.fillText(sym, cx, 255);
  }

  // 3x2 grid of large tactile keys (UV clickable!)
  const startX = 64;
  const startY = 92;
  const kw = 158;
  const kh = 148;
  const gap = 19;

  buttons.forEach((btn, idx) => {
    const col = idx % 3;
    const row = Math.floor(idx / 3);
    const x = startX + col * (kw + gap);
    const y = startY + row * (kh + gap);
    const flashed = state.deckFlashIndex === idx;

    roundRect(ctx, x, y, kw, kh, 22);
    ctx.fillStyle = flashed ? btn.color : '#141B29';
    ctx.fill();
    ctx.strokeStyle = flashed ? '#FFFFFF' : `${btn.color}BB`;
    ctx.lineWidth = flashed ? 4 : 2.5;
    ctx.stroke();

    roundRect(ctx, x + 24, y + 12, kw - 48, 5, 3);
    ctx.fillStyle = btn.color;
    ctx.fill();

    ctx.font = '800 36px "JetBrains Mono", monospace';
    ctx.fillStyle = flashed ? '#FFFFFF' : btn.color;
    ctx.textAlign = 'center';
    ctx.fillText(btn.icon, x + kw / 2, y + 58);

    ctx.direction = 'rtl';
    ctx.font = '800 20px "Cairo", sans-serif';
    ctx.fillStyle = '#F5F2EA';
    ctx.fillText(btn.label, x + kw / 2, y + 102);
    ctx.direction = 'ltr';

    ctx.font = '700 13px "JetBrains Mono", monospace';
    ctx.fillStyle = flashed ? '#FFFFFF' : '#94A3B8';
    ctx.fillText(btn.shortcut, x + kw / 2, y + 129);
  });

  // Page dots footer
  for (let p = 0; p < 2; p++) {
    ctx.fillStyle = p === state.deckPage % 2 ? profile.accent : 'rgba(255,255,255,0.22)';
    ctx.beginPath();
    ctx.arc(W / 2 - 14 + p * 28, 444, p === state.deckPage % 2 ? 7 : 5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.font = '600 13px "JetBrains Mono", monospace';
  ctx.fillStyle = '#64748B';
  ctx.textAlign = 'right';
  ctx.fillText('TAP KEYS · USB 115200', W - 26, 444);
}

// =========================================================================
// SCREEN MODE 3: TODAY'S USB TASKS (CLEAN HEADER + BiDi FIX — NO FACE HUD!)
// =========================================================================
function drawTasksScreen(ctx: CanvasRenderingContext2D, state: ScreenRenderState) {
  ctx.fillStyle = '#080C15';
  ctx.fillRect(0, 0, W, H);

  const doneCount = state.tasks.filter((item) => item.done).length;
  const totalCount = Math.max(1, state.tasks.length);

  // Clean dedicated Tasks header (ZERO face clock / level / prayer overlays!)
  ctx.fillStyle = '#0E1624';
  ctx.fillRect(0, 0, W, 86);
  ctx.strokeStyle = 'rgba(20, 184, 166, 0.35)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, 86);
  ctx.lineTo(W, 86);
  ctx.stroke();

  // Separate RTL title & LTR badge so BiDi never reverses word order!
  ctx.direction = 'rtl';
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';
  ctx.font = '800 28px "Cairo", sans-serif';
  ctx.fillStyle = '#F5F2EA';
  ctx.fillText('مهام اليوم', W - 30, 42);

  roundRect(ctx, W - 252, 26, 86, 32, 10);
  ctx.fillStyle = 'rgba(20, 184, 166, 0.16)';
  ctx.fill();
  ctx.direction = 'ltr';
  ctx.textAlign = 'center';
  ctx.font = '700 13px "JetBrains Mono", monospace';
  ctx.fillStyle = '#5EEAD4';
  ctx.fillText('USB SYNC', W - 209, 43);

  ctx.textAlign = 'left';
  ctx.font = '800 19px "JetBrains Mono", monospace';
  ctx.fillStyle = '#14B8A6';
  ctx.fillText(`${doneCount} / ${totalCount}`, 32, 43);

  // Progress bar
  roundRect(ctx, 30, 106, W - 60, 10, 5);
  ctx.fillStyle = 'rgba(255,255,255,0.1)';
  ctx.fill();
  roundRect(ctx, 30, 106, (W - 60) * (doneCount / totalCount), 10, 5);
  ctx.fillStyle = '#14B8A6';
  ctx.fill();

  // 4 Interactive UV-clickable task rows
  state.tasks.slice(0, 4).forEach((task, i) => {
    const y = 136 + i * 72;
    roundRect(ctx, 28, y, W - 56, 60, 14);
    ctx.fillStyle = task.done ? 'rgba(20, 184, 166, 0.15)' : 'rgba(255,255,255,0.05)';
    ctx.fill();
    ctx.strokeStyle = task.done ? 'rgba(20, 184, 166, 0.6)' : 'rgba(255,255,255,0.1)';
    ctx.lineWidth = 1.8;
    ctx.stroke();

    // Checkbox on right (RTL)
    roundRect(ctx, W - 82, y + 14, 32, 32, 9);
    ctx.fillStyle = task.done ? '#14B8A6' : 'transparent';
    ctx.fill();
    ctx.strokeStyle = task.done ? '#14B8A6' : '#64748B';
    ctx.lineWidth = 2.4;
    ctx.stroke();
    if (task.done) {
      ctx.strokeStyle = '#071016';
      ctx.lineWidth = 3.8;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(W - 75, y + 30);
      ctx.lineTo(W - 69, y + 36);
      ctx.lineTo(W - 57, y + 23);
      ctx.stroke();
    }

    // Tag pill on left
    roundRect(ctx, 44, y + 17, 74, 26, 8);
    ctx.fillStyle = 'rgba(214,162,76,0.16)';
    ctx.fill();
    ctx.direction = 'rtl';
    ctx.font = '700 13px "Cairo", sans-serif';
    ctx.fillStyle = '#F0C77B';
    ctx.textAlign = 'center';
    ctx.fillText(task.tag, 81, y + 30);

    // Task text (RTL isolated)
    ctx.textAlign = 'right';
    ctx.font = '700 20px "Cairo", sans-serif';
    ctx.fillStyle = task.done ? '#5EEAD4' : '#F5F2EA';
    ctx.fillText(task.text, W - 98, y + 30);
    if (task.done) {
      const m = ctx.measureText(task.text);
      ctx.strokeStyle = '#14B8A6';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(W - 98, y + 30);
      ctx.lineTo(Math.max(132, W - 98 - m.width), y + 30);
      ctx.stroke();
    }
    ctx.direction = 'ltr';
  });

  ctx.direction = 'rtl';
  ctx.font = '600 14px "Cairo", sans-serif';
  ctx.fillStyle = '#64748B';
  ctx.textAlign = 'center';
  ctx.fillText('انقر على أي مهمة على الشاشة للتأشير عليها مباشرة', W / 2, 448);
  ctx.direction = 'ltr';
}

// =========================================================================
// SCREEN MODE 4: MEDIA & VOLUME CONTROL (CLEAN HEADER — NO FACE HUD!)
// =========================================================================
function drawMediaScreen(ctx: CanvasRenderingContext2D, state: ScreenRenderState) {
  ctx.fillStyle = '#090D16';
  ctx.fillRect(0, 0, W, H);

  // Clean Media Header
  ctx.fillStyle = '#0E1522';
  ctx.fillRect(0, 0, W, 64);
  ctx.strokeStyle = 'rgba(214, 162, 76, 0.32)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, 64);
  ctx.lineTo(W, 64);
  ctx.stroke();

  ctx.direction = 'rtl';
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';
  ctx.font = '800 22px "Cairo", sans-serif';
  ctx.fillStyle = '#F0C77B';
  ctx.fillText('التحكم بالوسائط والصوت', W - 28, 32);
  ctx.direction = 'ltr';

  // Mute / Silent chip clickable top-left
  roundRect(ctx, 26, 15, 134, 34, 10);
  ctx.fillStyle = state.media.muted || state.media.silentMode ? 'rgba(239,68,68,0.22)' : 'rgba(255,255,255,0.08)';
  ctx.fill();
  ctx.strokeStyle = state.media.muted || state.media.silentMode ? '#EF4444' : 'rgba(255,255,255,0.2)';
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.direction = 'rtl';
  ctx.font = '700 13px "Cairo", sans-serif';
  ctx.fillStyle = state.media.muted || state.media.silentMode ? '#FCA5A5' : '#E2E8F0';
  ctx.textAlign = 'center';
  ctx.fillText(state.media.muted ? 'الصوت مكتوم 🔇' : state.media.silentMode ? 'الوضع الصامت' : 'كتم الصوت', 93, 32);
  ctx.direction = 'ltr';

  // Album / Now playing card
  roundRect(ctx, 30, 86, W - 60, 174, 22);
  const cardGrad = ctx.createLinearGradient(30, 86, W - 30, 260);
  cardGrad.addColorStop(0, 'rgba(214, 162, 76, 0.16)');
  cardGrad.addColorStop(1, 'rgba(20, 184, 166, 0.14)');
  ctx.fillStyle = cardGrad;
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.12)';
  ctx.lineWidth = 1.8;
  ctx.stroke();

  // Animated equalizer bars
  for (let i = 0; i < 6; i++) {
    const h = state.media.playing && !state.media.muted
      ? 18 + Math.abs(Math.sin(state.timeMs / (180 + i * 35) + i)) * 56
      : 10;
    roundRect(ctx, 64 + i * 16, 196 - h, 10, h, 4);
    ctx.fillStyle = i % 2 === 0 ? '#D6A24C' : '#14B8A6';
    ctx.fill();
  }

  ctx.direction = 'rtl';
  ctx.textAlign = 'right';
  ctx.font = '800 26px "Cairo", sans-serif';
  ctx.fillStyle = '#F5F2EA';
  ctx.fillText(state.media.title, W - 56, 134);
  ctx.font = '600 18px "Cairo", sans-serif';
  ctx.fillStyle = '#94A3B8';
  ctx.fillText(state.media.artist, W - 56, 170);
  ctx.direction = 'ltr';

  // Progress scrubber
  roundRect(ctx, 56, 224, W - 112, 8, 4);
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  ctx.fill();
  roundRect(ctx, 56, 224, (W - 112) * Math.max(0.04, Math.min(1, state.media.progress)), 8, 4);
  ctx.fillStyle = '#F0C77B';
  ctx.fill();

  // 5 Transport buttons: Vol-, Prev, Play/Pause, Next, Vol+
  const buttons = [
    { label: '−', sub: 'خفض' },
    { label: '⏮', sub: 'سابق' },
    { label: state.media.playing ? '⏸' : '▶', sub: state.media.playing ? 'إيقاف' : 'تشغيل', primary: true },
    { label: '⏭', sub: 'تالي' },
    { label: '+', sub: 'رفع' },
  ];
  buttons.forEach((b, i) => {
    const bw = b.primary ? 116 : 96;
    const gap = 14;
    const totalW = 96 * 4 + 116 + gap * 4;
    const startX = (W - totalW) / 2;
    const bx = startX + i * (96 + gap) + (i > 2 ? 20 : 0);
    roundRect(ctx, bx, 286, bw, 92, 20);
    ctx.fillStyle = b.primary ? '#D6A24C' : '#141B29';
    ctx.fill();
    ctx.strokeStyle = b.primary ? '#F0C77B' : 'rgba(255,255,255,0.14)';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.font = b.primary ? '800 34px "JetBrains Mono", sans-serif' : '700 28px "JetBrains Mono", sans-serif';
    ctx.fillStyle = b.primary ? '#070A10' : '#F5F2EA';
    ctx.fillText(b.label, bx + bw / 2, 326);
    ctx.direction = 'rtl';
    ctx.font = '700 13px "Cairo", sans-serif';
    ctx.fillStyle = b.primary ? '#1A1308' : '#94A3B8';
    ctx.fillText(b.sub, bx + bw / 2, 358);
    ctx.direction = 'ltr';
  });

  // Volume readout
  const volText = state.media.muted ? 'MUTED · 0%' : `VOL · ${state.media.volume}%`;
  roundRect(ctx, 32, 404, W - 64, 46, 14);
  ctx.fillStyle = 'rgba(255,255,255,0.05)';
  ctx.fill();
  ctx.font = '700 16px "JetBrains Mono", monospace';
  ctx.fillStyle = state.media.muted ? '#F87171' : '#F0C77B';
  ctx.textAlign = 'left';
  ctx.fillText(volText, 56, 427);
  roundRect(ctx, 200, 422, 380, 10, 5);
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  ctx.fill();
  if (!state.media.muted) {
    roundRect(ctx, 200, 422, 380 * (state.media.volume / 100), 10, 5);
    ctx.fillStyle = '#14B8A6';
    ctx.fill();
  }
}

export function renderNawahScreen(ctx: CanvasRenderingContext2D, state: ScreenRenderState) {
  ctx.clearRect(0, 0, W, H);
  ctx.textBaseline = 'middle';

  if (state.screenMode === 'deck') {
    drawDeckScreen(ctx, state);
  } else if (state.screenMode === 'tasks') {
    drawTasksScreen(ctx, state);
  } else if (state.screenMode === 'media') {
    drawMediaScreen(ctx, state);
  } else {
    // 'face': Upper half 0..280 (world scene + in-screen Arabic HUD pills) + Lower half 280..480 (real Pomodoro 7-segment + 5 capsule buttons)
    if (state.world === 'arabic') {
      drawArabicWorld(ctx, state);
    } else if (state.world === 'pixel') {
      drawPixelWorld(ctx, state);
    } else if (state.world === 'anime') {
      drawAnimeWorld(ctx, state);
    } else {
      drawClassicWorld(ctx, state);
    }
    drawFaceOverlayHud(ctx, state);
    drawHardwareBottomPanel(ctx, state);
  }
}
