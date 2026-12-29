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
  feedProgress: number; // 0..1 while eating/drinking
  timeMs: number;
}

const W = 640;
const H = 480;

// Helper for rounded rectangles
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
  ctx.lineTo(cx - size * 1.08, cy - size * 0.35);
  ctx.lineTo(cx - size * 0.42, cy + size * 0.05);
  ctx.lineTo(cx, cy - size * 0.65);
  ctx.lineTo(cx + size * 0.42, cy + size * 0.05);
  ctx.lineTo(cx + size * 1.08, cy - size * 0.35);
  ctx.lineTo(cx + size, cy + size * 0.45);
  ctx.closePath();
  ctx.fill();
  ctx.fillRect(cx - size * 0.95, cy + size * 0.52, size * 1.9, size * 0.22);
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
  const g = Math.max(1.5, t * 0.32);

  const drawH = (sx: number, sy: number, sw: number, on: boolean) => {
    ctx.fillStyle = on ? onColor : offColor;
    roundRect(ctx, sx, sy, sw, t, t * 0.45);
    ctx.fill();
  };
  const drawV = (sx: number, sy: number, sh: number, on: boolean) => {
    ctx.fillStyle = on ? onColor : offColor;
    roundRect(ctx, sx, sy, t, sh, t * 0.45);
    ctx.fill();
  };

  drawH(x + t * 0.6, y, w - t * 1.2, !!segs[0]);
  drawV(x + w - t, y + t * 0.6, halfH - t * 0.9 - g, !!segs[1]);
  drawV(x + w - t, y + halfH + g, halfH - t * 0.9 - g, !!segs[2]);
  drawH(x + t * 0.6, y + h - t, w - t * 1.2, !!segs[3]);
  drawV(x, y + halfH + g, halfH - t * 0.9 - g, !!segs[4]);
  drawV(x, y + t * 0.6, halfH - t * 0.9 - g, !!segs[5]);
  drawH(x + t * 0.6, y + halfH - t / 2, w - t * 1.2, !!segs[6]);
}

function drawTopBar(ctx: CanvasRenderingContext2D, state: ScreenRenderState, accent: string, isDarkText = false) {
  ctx.save();
  ctx.fillStyle = isDarkText ? 'rgba(255,255,255,0.58)' : 'rgba(10, 15, 25, 0.72)';
  ctx.fillRect(0, 0, W, 56);
  ctx.strokeStyle = isDarkText ? 'rgba(40,30,20,0.12)' : 'rgba(255,255,255,0.09)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(0, 56);
  ctx.lineTo(W, 56);
  ctx.stroke();

  // Left: Level 30 + Golden Crown + XP pill
  drawCrown(ctx, 30, 26, 11, '#F5C45E');
  ctx.font = '800 18px "JetBrains Mono", monospace';
  ctx.fillStyle = isDarkText ? '#1E2430' : '#F5F2EA';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(`LV ${state.level}`, 50, 23);

  // XP bar
  roundRect(ctx, 50, 36, 98, 7, 4);
  ctx.fillStyle = isDarkText ? 'rgba(0,0,0,0.12)' : 'rgba(255,255,255,0.14)';
  ctx.fill();
  const xpPct = Math.max(0.08, Math.min(1, (state.xp % 100) / 100));
  roundRect(ctx, 50, 36, 98 * xpPct, 7, 4);
  ctx.fillStyle = accent;
  ctx.fill();

  // Center: Clock 20:35
  const colonOn = Math.floor(state.timeMs / 550) % 2 === 0;
  ctx.font = '700 22px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.fillStyle = isDarkText ? '#1E2430' : '#F5F2EA';
  ctx.fillText(colonOn ? '20:35' : '20 35', W / 2, 28);

  // Right: Next Prayer الفجر 06:07
  ctx.textAlign = 'right';
  ctx.font = '700 16px "Cairo", sans-serif';
  ctx.fillStyle = isDarkText ? '#8C5B16' : '#F0C77B';
  ctx.fillText('الفجر', W - 78, 28);
  ctx.font = '700 17px "JetBrains Mono", monospace';
  ctx.fillStyle = isDarkText ? '#1E2430' : '#F5F2EA';
  ctx.fillText('06:07', W - 18, 28);

  // Subtle crescent next to prayer time
  ctx.fillStyle = '#F0C77B';
  ctx.beginPath();
  ctx.arc(W - 124, 27, 6.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = isDarkText ? 'rgba(255,255,255,0.58)' : 'rgba(10, 15, 25, 0.72)';
  ctx.beginPath();
  ctx.arc(W - 121, 25, 5.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawBottomPomodoro(ctx: CanvasRenderingContext2D, state: ScreenRenderState, accent: string) {
  const by = 376;
  const bh = H - by;
  ctx.save();
  ctx.fillStyle = 'rgba(8, 12, 20, 0.88)';
  ctx.fillRect(0, by, W, bh);
  ctx.strokeStyle = 'rgba(255,255,255,0.1)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, by);
  ctx.lineTo(W, by);
  ctx.stroke();

  // Progress bar line across top of footer
  const pct = 1 - state.pomo.secondsLeft / Math.max(1, state.pomo.totalSeconds);
  ctx.fillStyle = accent;
  ctx.fillRect(0, by - 2, W * Math.max(0.03, Math.min(1, pct)), 4);

  // Left pill: Mode label & state
  roundRect(ctx, 20, by + 22, 164, 58, 14);
  ctx.fillStyle = 'rgba(255,255,255,0.06)';
  ctx.fill();
  ctx.strokeStyle = state.pomo.running ? accent : 'rgba(255,255,255,0.12)';
  ctx.lineWidth = 1.8;
  ctx.stroke();

  ctx.fillStyle = state.pomo.running ? accent : '#94A3B8';
  ctx.beginPath();
  ctx.arc(44, by + 51, 6, 0, Math.PI * 2);
  ctx.fill();

  ctx.textAlign = 'right';
  ctx.font = '800 18px "Cairo", sans-serif';
  ctx.fillStyle = '#F5F2EA';
  ctx.fillText(state.pomo.phase === 'focus' ? 'جلسة تركيز' : 'استراحة قصيرة', 166, by + 43);
  ctx.font = '600 13px "Cairo", sans-serif';
  ctx.fillStyle = '#94A3B8';
  ctx.fillText(state.pomo.running ? 'قيد التشغيل' : 'جاهز للبدء', 166, by + 65);

  // Center: Big crisp 7-Segment Timer
  const mins = Math.floor(state.pomo.secondsLeft / 60);
  const secs = state.pomo.secondsLeft % 60;
  const dStr = `${String(mins).padStart(2, '0')}${String(secs).padStart(2, '0')}`;
  const segCol = state.mood === 'angry' ? '#F87171' : accent;
  const offCol = 'rgba(255,255,255,0.07)';
  const tx = 224;
  const ty = by + 20;
  const dw = 34;
  const dh = 62;
  const dt = 7.5;

  drawSevenSegDigit(ctx, dStr[0], tx, ty, dw, dh, dt, segCol, offCol);
  drawSevenSegDigit(ctx, dStr[1], tx + 44, ty, dw, dh, dt, segCol, offCol);

  const dotBlink = !state.pomo.running || Math.floor(state.timeMs / 500) % 2 === 0;
  ctx.fillStyle = dotBlink ? segCol : offCol;
  ctx.beginPath();
  ctx.arc(tx + 95, ty + 20, 4.5, 0, Math.PI * 2);
  ctx.arc(tx + 95, ty + 42, 4.5, 0, Math.PI * 2);
  ctx.fill();

  drawSevenSegDigit(ctx, dStr[2], tx + 112, ty, dw, dh, dt, segCol, offCol);
  drawSevenSegDigit(ctx, dStr[3], tx + 156, ty, dw, dh, dt, segCol, offCol);

  // Right: Mood / Hardware badge
  roundRect(ctx, 456, by + 22, 164, 58, 14);
  ctx.fillStyle = 'rgba(255,255,255,0.06)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.1)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  const moodLabel =
    state.mood === 'angry'
      ? 'منزعج! 💢'
      : state.mood === 'love'
        ? 'سعيد ♥'
        : state.mood === 'bored'
          ? 'يشعر بالملل'
          : state.mood === 'eating'
            ? 'يتناول وجبته'
            : 'هادئ ومتفاعل';
  ctx.textAlign = 'center';
  ctx.font = '700 16px "Cairo", sans-serif';
  ctx.fillStyle = state.mood === 'angry' ? '#FCA5A5' : '#F5F2EA';
  ctx.fillText(moodLabel, 538, by + 44);
  ctx.font = '600 12px "JetBrains Mono", monospace';
  ctx.fillStyle = '#94A3B8';
  ctx.fillText('NAWAH V1.1 · USB', 538, by + 66);

  ctx.restore();
}

// =========================================================================
// WORLD 1: ARABIC MAJLIS (faithful port from CydBuddy.ino drawMajlis/Arabic)
// =========================================================================
function drawArabicWorld(ctx: CanvasRenderingContext2D, state: ScreenRenderState) {
  const t = state.timeMs;
  const mood = state.mood;
  const gold = '#CC9634';
  const goldD = '#8D611B';
  const goldL = '#F4D06E';
  const teal = '#188E86';
  const tealD = '#0C585C';
  const tealL = '#78CDC2';
  const ink = '#281C1A';
  const skin = '#F0C498';
  const skinSh = '#DAA67C';
  const cloth = '#FCFAF2';
  const clothSh = '#E2E0D6';

  const sx = 2; // Map firmware 320x160 face region into 640x320 (y offset 56)
  ctx.save();
  ctx.translate(0, 56);

  // Background gradient
  const grad = ctx.createLinearGradient(0, 0, 0, 320);
  if (mood === 'angry') {
    grad.addColorStop(0, '#B04642');
    grad.addColorStop(1, '#F08C5A');
  } else if (mood === 'bored') {
    grad.addColorStop(0, '#2C5E68');
    grad.addColorStop(1, '#58868A');
  } else if (mood === 'love') {
    grad.addColorStop(0, '#0F6D70');
    grad.addColorStop(1, '#26B6A4');
  } else {
    grad.addColorStop(0, '#0D5E64');
    grad.addColorStop(1, '#1C8E89');
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, 320);

  // Subtle geometric diamond wall pattern
  ctx.strokeStyle = mood === 'angry' ? 'rgba(255,220,180,0.08)' : 'rgba(244,208,110,0.09)';
  ctx.lineWidth = 1.5;
  for (let gx = 0; gx < W + 40; gx += 48) {
    for (let gy = 0; gy < 250; gy += 48) {
      ctx.beginPath();
      ctx.moveTo(gx, gy - 14);
      ctx.lineTo(gx + 14, gy);
      ctx.lineTo(gx, gy + 14);
      ctx.lineTo(gx - 14, gy);
      ctx.closePath();
      ctx.stroke();
    }
  }

  // Floor & ornate carpet
  ctx.fillStyle = mood === 'angry' ? '#7B2F2C' : '#0B4A4F';
  ctx.fillRect(0, 244, W, 76);
  ctx.fillStyle = '#9D2D36';
  ctx.fillRect(72, 260, W - 144, 60);
  ctx.strokeStyle = goldL;
  ctx.lineWidth = 3;
  ctx.strokeRect(84, 268, W - 168, 44);

  // Andalusian Arch behind center
  ctx.strokeStyle = gold;
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.moveTo(188, 250);
  ctx.lineTo(188, 128);
  ctx.arc(320, 128, 132, Math.PI, 0, false);
  ctx.lineTo(452, 250);
  ctx.stroke();
  ctx.strokeStyle = goldL;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(202, 246);
  ctx.lineTo(202, 130);
  ctx.arc(320, 130, 118, Math.PI, 0, false);
  ctx.lineTo(438, 246);
  ctx.stroke();

  // Left Mashrabiya Window
  roundRect(ctx, 22, 68, 92, 128, 42);
  ctx.fillStyle = gold;
  ctx.fill();
  roundRect(ctx, 28, 74, 80, 116, 36);
  ctx.fillStyle = mood === 'angry' ? '#5E2424' : '#0E4850';
  ctx.fill();
  ctx.strokeStyle = gold;
  ctx.lineWidth = 1.6;
  for (let row = 0; row < 4; row++) {
    for (let col = 0; col < 3; col++) {
      const px = 44 + col * 24;
      const py = 96 + row * 24;
      ctx.beginPath();
      ctx.moveTo(px, py - 9);
      ctx.lineTo(px + 9, py);
      ctx.lineTo(px, py + 9);
      ctx.lineTo(px - 9, py);
      ctx.closePath();
      ctx.stroke();
    }
  }

  // Right Dallah Niche + Crescent & Star
  roundRect(ctx, 530, 74, 92, 124, 40);
  ctx.fillStyle = gold;
  ctx.fill();
  roundRect(ctx, 536, 80, 80, 112, 36);
  ctx.fillStyle = mood === 'angry' ? '#5A2525' : '#10545A';
  ctx.fill();
  ctx.fillStyle = goldL;
  ctx.fillRect(536, 166, 80, 7);
  // Golden Dallah
  const dcx = 576;
  const dcy = 140;
  ctx.beginPath();
  ctx.ellipse(dcx, dcy + 14, 18, 16, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(dcx - 6, dcy - 10, 12, 16);
  ctx.beginPath();
  ctx.arc(dcx, dcy - 12, 6, 0, Math.PI * 2);
  ctx.fillStyle = gold;
  ctx.fill();
  ctx.strokeStyle = goldL;
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(dcx - 16, dcy + 8);
  ctx.lineTo(dcx - 30, dcy - 6);
  ctx.moveTo(dcx + 17, dcy + 6);
  ctx.lineTo(dcx + 28, dcy + 24);
  ctx.stroke();
  // Two finjan cups
  ctx.fillStyle = '#FAF8F0';
  roundRect(ctx, dcx - 30, dcy + 23, 16, 9, 4);
  ctx.fill();
  roundRect(ctx, dcx + 16, dcy + 23, 16, 9, 4);
  ctx.fill();
  // Crescent + Star above niche
  ctx.fillStyle = goldL;
  ctx.beginPath();
  ctx.arc(576, 44, 16, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = mood === 'angry' ? '#BC5248' : '#0E666C';
  ctx.beginPath();
  ctx.arc(583, 41, 14, 0, Math.PI * 2);
  ctx.fill();
  drawStar4(ctx, 598, 34, 8, goldL);

  // Hanging Brass Lantern with glow
  const sway = Math.sin(t / 650) * 0.14;
  const lx = 140;
  ctx.save();
  ctx.translate(lx, 0);
  ctx.rotate(sway);
  ctx.strokeStyle = gold;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(0, 74);
  ctx.stroke();
  const glowRad = 46 + Math.sin(t / 160) * 5;
  const lGlow = ctx.createRadialGradient(0, 102, 4, 0, 102, glowRad);
  lGlow.addColorStop(0, mood === 'angry' ? 'rgba(255,110,90,0.85)' : 'rgba(255,220,120,0.75)');
  lGlow.addColorStop(1, 'rgba(255,220,120,0)');
  ctx.fillStyle = lGlow;
  ctx.beginPath();
  ctx.arc(0, 102, glowRad, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = gold;
  ctx.beginPath();
  ctx.moveTo(-14, 82);
  ctx.lineTo(14, 82);
  ctx.lineTo(0, 68);
  ctx.closePath();
  ctx.fill();
  roundRect(ctx, -11, 82, 22, 28, 5);
  ctx.fillStyle = mood === 'angry' ? '#FF8066' : '#FFE08A';
  ctx.fill();
  ctx.strokeStyle = goldD;
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.restore();

  // Mabkhara incense burner (right floor) with rising smoke
  const bx = 584;
  const by = 252;
  ctx.fillStyle = goldD;
  ctx.beginPath();
  ctx.ellipse(bx, by + 12, 26, 8, 0, 0, Math.PI * 2);
  ctx.fill();
  roundRect(ctx, bx - 18, by - 6, 36, 18, 6);
  ctx.fillStyle = gold;
  ctx.fill();
  ctx.fillStyle = goldL;
  ctx.beginPath();
  ctx.moveTo(bx - 14, by - 8);
  ctx.lineTo(bx + 14, by - 8);
  ctx.lineTo(bx, by - 26);
  ctx.closePath();
  ctx.fill();
  for (let i = 0; i < 3; i++) {
    const ph = ((t / 22 + i * 38) % 110);
    const alpha = Math.max(0, 1 - ph / 110) * 0.5;
    ctx.strokeStyle = `rgba(255,255,255,${alpha.toFixed(2)})`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(bx + Math.sin((ph + i * 18) * 0.09) * 12, by - 32 - ph, 7 + ph * 0.14, Math.PI * 1.1, Math.PI * 1.9);
    ctx.stroke();
  }

  // Mint tea tray (left floor)
  const tx = 74;
  const ty = 252;
  ctx.fillStyle = goldD;
  ctx.beginPath();
  ctx.ellipse(tx, ty + 10, 52, 12, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = gold;
  ctx.beginPath();
  ctx.ellipse(tx, ty + 6, 50, 10, 0, 0, Math.PI * 2);
  ctx.fill();
  for (let i = 0; i < 3; i++) {
    const gx = tx - 28 + i * 28;
    roundRect(ctx, gx - 8, ty - 14, 17, 20, 5);
    ctx.fillStyle = '#B06026';
    ctx.fill();
    ctx.strokeStyle = '#F0F8F4';
    ctx.lineWidth = 2;
    ctx.stroke();
    // mint leaf
    ctx.fillStyle = '#46AA64';
    ctx.beginPath();
    ctx.moveTo(gx - 2, ty - 14);
    ctx.lineTo(gx - 10, ty - 24);
    ctx.lineTo(gx, ty - 20);
    ctx.closePath();
    ctx.fill();
  }

  // Top bunting flags
  for (let i = 0; i < 16; i++) {
    const fx = 20 + i * 40;
    const fy = 4 + Math.sin(i * 0.9 + t / 900) * 4;
    ctx.fillStyle = i % 3 === 0 ? goldL : i % 3 === 1 ? tealL : '#DC5A5A';
    ctx.beginPath();
    ctx.moveTo(fx - 10, fy);
    ctx.lineTo(fx + 10, fy);
    ctx.lineTo(fx, fy + 18);
    ctx.closePath();
    ctx.fill();
  }
  ctx.strokeStyle = goldD;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, 5);
  ctx.lineTo(W, 5);
  ctx.stroke();

  // ---- CHARACTER: Rafiqi in Ghutra & Iqal ----
  const shakeX = mood === 'angry' ? Math.sin(t / 28) * 7 : Math.sin(t / 1200) * 3;
  const bounceY = mood === 'love' ? -Math.abs(Math.sin(t / 190)) * 14 : Math.sin(t / 650) * 4;
  const cx = 320 + shakeX;
  const cy = 160 + bounceY;

  // Thobe shoulders
  ctx.fillStyle = cloth;
  ctx.beginPath();
  ctx.ellipse(cx, 318, 144, 72, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = skinSh;
  ctx.beginPath();
  ctx.moveTo(cx - 56, 236);
  ctx.lineTo(cx + 56, 236);
  ctx.lineTo(cx, 304);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = gold;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(cx - 56, 236);
  ctx.lineTo(cx, 304);
  ctx.lineTo(cx + 56, 236);
  ctx.stroke();
  for (let i = 0; i < 3; i++) {
    ctx.fillStyle = gold;
    ctx.beginPath();
    ctx.arc(cx, 256 + i * 12, 4, 0, Math.PI * 2);
    ctx.fill();
  }

  // Ghutra draping down shoulders
  roundRect(ctx, cx - 164, 42, 328, 236, 92);
  ctx.fillStyle = cloth;
  ctx.fill();
  roundRect(ctx, cx - 164, 224, 60, 56, 16);
  ctx.fillStyle = clothSh;
  ctx.fill();
  roundRect(ctx, cx + 104, 224, 60, 56, 16);
  ctx.fill();
  for (let i = 0; i < 4; i++) {
    ctx.fillStyle = tealL;
    ctx.fillRect(cx - 160, 224 + i * 14, 52, 4);
    ctx.fillRect(cx + 108, 224 + i * 14, 52, 4);
  }

  // Face oval
  ctx.fillStyle = skinSh;
  ctx.beginPath();
  ctx.ellipse(cx, cy + 8, 106, 92, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = skin;
  ctx.beginPath();
  ctx.ellipse(cx, cy + 4, 102, 88, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(200, 146, 106, 0.45)';
  ctx.beginPath();
  ctx.ellipse(cx, 110 + bounceY * 0.4, 92, 16, 0, 0, Math.PI * 2);
  ctx.fill();

  // Iqal black rings + gold stripe + tassel
  roundRect(ctx, cx - 148, 62 + bounceY * 0.5, 296, 20, 10);
  ctx.fillStyle = ink;
  ctx.fill();
  roundRect(ctx, cx - 144, 86 + bounceY * 0.5, 288, 12, 6);
  ctx.fill();
  ctx.fillStyle = gold;
  ctx.fillRect(cx - 140, 70 + bounceY * 0.5, 280, 2.5);
  for (let x = cx - 120; x <= cx + 120; x += 40) {
    ctx.fillStyle = teal;
    ctx.beginPath();
    ctx.arc(x, 108 + bounceY * 0.5, 4, 0, Math.PI * 2);
    ctx.fill();
  }
  const tsw = Math.sin(t / 300) * 6;
  ctx.strokeStyle = ink;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(cx + 132, 78 + bounceY * 0.5);
  ctx.lineTo(cx + 148 + tsw, 132 + bounceY * 0.5);
  ctx.stroke();
  ctx.fillStyle = gold;
  ctx.beginPath();
  ctx.arc(cx + 148 + tsw, 136 + bounceY * 0.5, 6, 0, Math.PI * 2);
  ctx.fill();

  // Eyes & expressions
  const blink = (t % 3900) < 110 && mood !== 'angry';
  const ey = cy + 8;
  for (const s of [-1, 1]) {
    const ex = cx + s * 44;
    if (mood === 'love') {
      drawHeart(ctx, ex, ey + 2, 18, '#E11D48');
    } else if (mood === 'eating') {
      ctx.strokeStyle = ink;
      ctx.lineWidth = 7;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(ex, ey + 6, 17, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();
    } else if (blink || mood === 'bored') {
      ctx.fillStyle = ink;
      roundRect(ctx, ex - 18, ey - 2, 36, mood === 'bored' ? 12 : 6, 4);
      ctx.fill();
      if (mood === 'bored') {
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(ex, ey + 11, 8, 0, Math.PI);
        ctx.fill();
        ctx.fillStyle = ink;
        ctx.beginPath();
        ctx.arc(ex, ey + 11, 4, 0, Math.PI);
        ctx.fill();
      }
    } else {
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.ellipse(ex, ey, 19, 21, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = ink;
      ctx.beginPath();
      ctx.arc(ex + Math.sin(t / 1100) * 3, ey + 2, mood === 'angry' ? 9 : 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(ex - 4, ey - 5, 4.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Eyebrows
    if (mood !== 'love' && mood !== 'eating') {
      ctx.strokeStyle = ink;
      ctx.lineWidth = 8;
      ctx.lineCap = 'round';
      ctx.beginPath();
      if (mood === 'angry') {
        ctx.moveTo(ex - s * 22, ey - 26);
        ctx.lineTo(ex + s * 20, ey - 40);
      } else if (mood === 'bored') {
        ctx.moveTo(ex - 18, ey - 26);
        ctx.lineTo(ex + 18, ey - 26);
      } else {
        ctx.moveTo(ex - 20, ey - 32);
        ctx.quadraticCurveTo(ex, ey - 40, ex + 20, ey - 32);
      }
      ctx.stroke();
    }
  }

  // Blush cheeks & mole
  ctx.fillStyle = mood === 'love' || mood === 'angry' ? 'rgba(235,90,100,0.68)' : 'rgba(235,110,110,0.34)';
  ctx.beginPath();
  ctx.ellipse(cx - 76, cy + 48, 22, 11, 0, 0, Math.PI * 2);
  ctx.ellipse(cx + 76, cy + 48, 22, 11, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = ink;
  ctx.beginPath();
  ctx.arc(cx + 64, cy + 32, 2.5, 0, Math.PI * 2);
  ctx.fill();

  // Nose
  ctx.strokeStyle = skinSh;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(cx, cy + 36, 9, Math.PI * 0.15, Math.PI * 0.85);
  ctx.stroke();

  // Mouth
  ctx.strokeStyle = ink;
  ctx.fillStyle = ink;
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  if (mood === 'angry') {
    roundRect(ctx, cx - 28, cy + 58, 56, 20, 8);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.strokeStyle = ink;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx - 26, cy + 68);
    ctx.lineTo(cx + 26, cy + 68);
    ctx.stroke();
  } else if (mood === 'bored') {
    ctx.beginPath();
    ctx.moveTo(cx - 22, cy + 68);
    ctx.lineTo(cx + 22, cy + 68);
    ctx.stroke();
  } else if (mood === 'love' || mood === 'eating') {
    ctx.fillStyle = '#B84550';
    ctx.beginPath();
    ctx.arc(cx, cy + 58, 22, 0, Math.PI);
    ctx.fill();
    ctx.strokeStyle = ink;
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.arc(cx, cy + 52, 22, Math.PI * 0.18, Math.PI * 0.82);
    ctx.stroke();
  }

  // Status effects
  if (mood === 'angry') {
    drawVeinMark(ctx, cx + 118, cy - 72, 26, '#DC2626');
    drawVeinMark(ctx, cx - 122, cy - 60, 18, '#DC2626');
  } else if (mood === 'love') {
    for (let i = 0; i < 4; i++) {
      const a = t / 500 + i * 1.6;
      drawHeart(ctx, cx + Math.cos(a) * 180, 130 + Math.sin(a) * 60, 12 + (i % 2) * 5, i % 2 === 0 ? '#FB7185' : goldL);
    }
  } else if (mood === 'bored') {
    for (let i = 0; i < 3; i++) {
      if ((Math.floor(t / 400) % 4) > i) {
        ctx.fillStyle = tealD;
        ctx.beginPath();
        ctx.arc(cx + 124 + i * 18, cy - 88, 6, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  // Eating prop: Mint Tea glass (استكانة شاي بالنعناع)
  if (mood === 'eating' || state.feedProgress > 0.02) {
    const lift = Math.sin(t / 180) * 12;
    const gx = cx + 12;
    const gy = cy + 68 - lift;
    roundRect(ctx, gx - 24, gy - 26, 48, 52, 10);
    ctx.fillStyle = '#B85D1F';
    ctx.fill();
    ctx.strokeStyle = '#F5F2EA';
    ctx.lineWidth = 4;
    ctx.stroke();
    // Golden tea rim + mint leaf
    ctx.fillStyle = '#4ADE80';
    ctx.beginPath();
    ctx.ellipse(gx - 8, gy - 28, 12, 6, -0.5, 0, Math.PI * 2);
    ctx.fill();
    // Handle & saucer
    ctx.fillStyle = goldL;
    ctx.fillRect(gx - 34, gy + 24, 68, 7);
    ctx.strokeStyle = 'rgba(255,255,255,0.65)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(gx - 6, gy - 42, 7, Math.PI * 1.1, Math.PI * 1.9);
    ctx.arc(gx + 10, gy - 50, 7, Math.PI * 1.1, Math.PI * 1.9);
    ctx.stroke();
  }

  void sx;
  ctx.restore();
}

// =========================================================================
// WORLD 2: 8-BIT COZY ROOM (exact 160x80 pixel grid port + 4 pet palettes)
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
  const px = 4; // 160 * 4 = 640, 80 * 4 = 320
  const pRect = (x: number, y: number, w: number, h: number, color: string) => {
    ctx.fillStyle = color;
    ctx.fillRect(x * px, y * px, w * px, h * px);
  };

  ctx.save();
  ctx.translate(0, 56);
  ctx.imageSmoothingEnabled = false;

  // Room mood colors from CydBuddy.ino
  const wall = mood === 'angry' ? '#D8A28E' : mood === 'bored' ? '#B0B6C0' : mood === 'love' ? '#EED2AA' : '#DCCEB0';
  const wallSh = mood === 'angry' ? '#A87464' : '#B5A68E';
  const floor = mood === 'angry' ? '#965A42' : mood === 'bored' ? '#8C6850' : '#B07848';
  const floorLn = '#5E3824';
  const sky = mood === 'angry' ? '#B04642' : mood === 'bored' ? '#96A0B0' : '#AAD6F0';
  const skyLo = mood === 'angry' ? '#EC825A' : mood === 'bored' ? '#C4CAD4' : '#FAEEC4';
  const hill = mood === 'angry' ? '#784646' : '#96B096';

  // Walls + speckle + baseboard + floor planks
  pRect(0, 0, 160, 58, wall);
  for (let i = 0; i < 32; i++) pRect((i * 37) % 160, (i * 19) % 52, 1, 1, wallSh);
  pRect(0, 56, 160, 2, '#6E5042');
  pRect(0, 58, 160, 22, floor);
  for (let r = 0; r < 4; r++) {
    pRect(0, 58 + r * 6, 160, 1, floorLn);
    for (let x = (r & 1) * 10; x < 160; x += 20) pRect(x, 58 + r * 6, 1, 6, floorLn);
  }

  // Center Window
  const wood = '#96643A';
  const woodD = '#623E28';
  const brick = '#B86442';
  const brickD = '#844432';
  const brickL = '#D6865A';
  pRect(61, 6, 38, 28, wood);
  pRect(62, 7, 36, 26, woodD);
  for (let y = 0; y < 24; y++) {
    pRect(63, 8 + y, 34, 1, y < 12 ? sky : skyLo);
  }
  // Rolling clouds or rain
  if (mood === 'bored') {
    for (let i = 0; i < 7; i++) pRect(65 + i * 5, 8 + (Math.floor(t / 55 + i * 5) % 22), 1, 2, '#BED2EB');
  } else {
    const cxp = Math.floor(t / 220) % 40;
    pRect(63 + ((cxp + 4) % 28), 11, 6, 2, '#FFF9EE');
    pRect(63 + ((cxp + 18) % 26), 15, 5, 2, '#FFF9EE');
  }
  for (let x = 0; x < 34; x++) {
    const hh = 3 + Math.floor(2.2 * Math.sin(x * 0.35));
    pRect(63 + x, 32 - hh, 1, hh, hill);
  }
  pRect(79, 8, 2, 24, wood);
  pRect(63, 19, 34, 1, wood);
  pRect(60, 34, 40, 2, brickL);

  // Left Fireplace + Frame + Flames + Plant
  pRect(4, 5, 22, 22, wood);
  pRect(5, 6, 20, 20, woodD);
  pRect(6, 7, 18, 18, sky);
  pRect(6, 17, 18, 8, hill);
  pRect(2, 32, 34, 3, brickL);
  pRect(2, 35, 34, 1, brickD);
  pRect(4, 36, 30, 22, brick);
  for (let y = 39; y < 58; y += 4) {
    pRect(4, y, 30, 1, brickD);
    for (let x = (Math.floor(y / 4) & 1) ? 6 : 10; x < 34; x += 8) pRect(x, y - 3, 1, 3, brickD);
  }
  pRect(8, 42, 20, 16, '#1E1018');
  pRect(10, 56, 16, 2, '#6E4628');
  // Animated flames
  for (let i = 0; i < 3; i++) {
    const fx = 11 + i * 6;
    const fh = 6 + Math.floor(Math.sin(t / 110 + i * 2.1) * 3) + (i === 1 ? 3 : 0);
    pRect(fx - 2, 56 - fh, 5, fh, '#CE381E');
    pRect(fx - 1, 56 - Math.floor(fh * 0.72), 3, Math.floor(fh * 0.72), '#FA8C28');
    pRect(fx, 56 - Math.floor(fh * 0.45), 2, Math.floor(fh * 0.45), '#FFDE5A');
  }
  pRect(16, 53, 4, 3, '#FFFAD2');
  // Fireplace warm floor glow
  ctx.fillStyle = `rgba(255,170,80,${(0.24 + Math.sin(t / 140) * 0.08).toFixed(2)})`;
  ctx.beginPath();
  ctx.ellipse(20 * px, 61 * px, 18 * px, 3 * px, 0, 0, Math.PI * 2);
  ctx.fill();
  // Potted plant on mantel
  pRect(26, 27, 6, 5, '#D68246');
  pRect(25, 26, 8, 1, '#ECA05A');
  const psw = Math.round(Math.sin(t / 600));
  pRect(28, 18, 2, 8, '#50A05A');
  pRect(26 + psw, 19, 3, 4, '#38824C');
  pRect(30 + psw, 20, 3, 3, '#6EBE6E');

  // Right Bookshelf
  pRect(118, 10, 42, 48, woodD);
  pRect(120, 12, 38, 44, '#462C20');
  const books = ['#C84646', '#F0B446', '#5A8CC8', '#6EAA6E', '#AA6EBE', '#E68246'];
  for (let s = 0; s < 3; s++) {
    const sy = 25 + s * 14;
    pRect(120, sy, 38, 2, wood);
    let bx = 121;
    for (let i = 0; bx < 155; i++) {
      const bw = 2 + ((i * 5) % 3);
      const bh = 7 + ((i * 7 + s * 3) % 4);
      if (bx + bw > 157) break;
      pRect(bx, sy - bh, bw, bh, books[(i * 5 + s * 2) % books.length]);
      pRect(bx, sy - bh, 1, bh, 'rgba(255,255,255,0.28)');
      bx += bw + (i % 4 === 3 ? 2 : 0);
    }
  }
  pRect(136, 5, 6, 5, '#D68246');
  pRect(137, 1, 4, 4, '#50A05A');
  pRect(139, 1, 2, 2, '#E64646');

  // Woven rug
  pRect(52, 66, 56, 8, '#BE4646');
  pRect(56, 68, 48, 4, '#ECBE6E');

  // ---- PIXEL PET (Fox / Cat / Puppy / Bunny) ----
  const pal = PET_PALETTES[state.pixelPet];
  const shake = mood === 'angry' ? Math.round(Math.sin(t / 30) * 1.6) : 0;
  const hop = mood === 'love' ? Math.round(Math.abs(Math.sin(t / 180)) * -4) : 0;
  const pcx = 80 + shake;
  const pcy = 50 + hop;
  const wag = Math.round(Math.sin(t / (mood === 'love' ? 110 : 280)) * 3);

  // Tail
  pRect(pcx + 11, pcy + 10 + wag, 10, 5, pal.main);
  pRect(pcx + 17, pcy + 9 + wag, 5, 5, pal.light);
  if (state.pixelPet === 'bunny') {
    pRect(pcx + 11, pcy + 12, 6, 6, pal.light);
  }

  // Body
  pRect(pcx - 10, pcy + 6, 20, 14, pal.main);
  pRect(pcx - 6, pcy + 8, 12, 11, pal.light);
  // Paws
  pRect(pcx - 8, pcy + 19, 5, 3, pal.ear);
  pRect(pcx + 3, pcy + 19, 5, 3, pal.ear);

  // Head
  pRect(pcx - 13, pcy - 12, 26, 20, pal.main);
  pRect(pcx - 11, pcy - 14, 22, 2, pal.main);
  pRect(pcx - 9, pcy - 2, 18, 9, pal.snout);

  // Ears by pet type
  if (state.pixelPet === 'bunny') {
    pRect(pcx - 10, pcy - 28, 6, 15, pal.main);
    pRect(pcx + 4, pcy - 28, 6, 15, pal.main);
    pRect(pcx - 8, pcy - 25, 2, 10, pal.ear);
    pRect(pcx + 6, pcy - 25, 2, 10, pal.ear);
  } else if (state.pixelPet === 'puppy') {
    pRect(pcx - 17, pcy - 10, 5, 13, pal.ear);
    pRect(pcx + 12, pcy - 10, 5, 13, pal.ear);
  } else {
    pRect(pcx - 12, pcy - 21, 7, 8, pal.main);
    pRect(pcx + 5, pcy - 21, 7, 8, pal.main);
    pRect(pcx - 10, pcy - 19, 3, 5, state.pixelPet === 'cat' ? '#F0A0B0' : pal.ear);
    pRect(pcx + 7, pcy - 19, 3, 5, state.pixelPet === 'cat' ? '#F0A0B0' : pal.ear);
  }

  // Eyes
  const blink = (t % 3800) < 120 && mood !== 'angry';
  if (mood === 'love') {
    pRect(pcx - 8, pcy - 6, 4, 2, '#E11D48');
    pRect(pcx - 7, pcy - 4, 2, 2, '#E11D48');
    pRect(pcx + 4, pcy - 6, 4, 2, '#E11D48');
    pRect(pcx + 5, pcy - 4, 2, 2, '#E11D48');
  } else if (blink || mood === 'bored' || mood === 'eating') {
    pRect(pcx - 9, pcy - 5, 5, 2, '#1C121C');
    pRect(pcx + 4, pcy - 5, 5, 2, '#1C121C');
  } else {
    pRect(pcx - 8, pcy - 7, 4, 5, '#1C121C');
    pRect(pcx + 4, pcy - 7, 4, 5, '#1C121C');
    pRect(pcx - 7, pcy - 6, 1, 2, '#FFFFFF');
    pRect(pcx + 5, pcy - 6, 1, 2, '#FFFFFF');
    if (mood === 'angry') {
      pRect(pcx - 9, pcy - 9, 5, 1, '#1C121C');
      pRect(pcx + 4, pcy - 9, 5, 1, '#1C121C');
      pRect(pcx - 7, pcy - 8, 3, 1, '#1C121C');
      pRect(pcx + 4, pcy - 8, 3, 1, '#1C121C');
    }
  }

  // Nose + mouth
  pRect(pcx - 2, pcy - 1, 4, 2, pal.nose);
  pRect(pcx - 3, pcy + 2, 6, 1, '#4A2C2C');
  if (mood === 'angry') {
    pRect(pcx + 16, pcy - 18, 4, 4, '#DC2626');
    pRect(pcx + 15, pcy - 17, 6, 2, '#DC2626');
  }
  if (mood === 'eating' || state.feedProgress > 0.02) {
    // Warm pixel cookie
    pRect(pcx - 16, pcy + 2, 8, 8, '#D97706');
    pRect(pcx - 14, pcy + 4, 2, 2, '#451A03');
    pRect(pcx - 10, pcy + 6, 2, 2, '#451A03');
  }

  // Pet badge inside top corner of cozy room
  ctx.imageSmoothingEnabled = true;
  ctx.font = '700 13px "JetBrains Mono", monospace';
  ctx.fillStyle = 'rgba(20,15,24,0.68)';
  roundRect(ctx, 14, 12, 118, 26, 8);
  ctx.fill();
  ctx.fillStyle = '#FBBF24';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(`8-BIT · ${state.pixelPet.toUpperCase()}`, 26, 25);

  ctx.restore();
}

// =========================================================================
// WORLD 3: ANIME SAKURA (pastel violet + drifting petals + sparkly eyes)
// =========================================================================
function drawAnimeWorld(ctx: CanvasRenderingContext2D, state: ScreenRenderState) {
  const t = state.timeMs;
  const mood = state.mood;
  const ol = '#563862';
  const skin = '#FFEAE0';
  const skinSh = '#F4CEC6';
  const hair = '#6852BA';
  const hairD = '#423280';
  const hairL = '#A68CEC';
  const ribbon = '#F064A0';

  ctx.save();
  ctx.translate(0, 56);

  const bg = ctx.createLinearGradient(0, 0, 0, 320);
  if (mood === 'angry') {
    bg.addColorStop(0, '#9E3852');
    bg.addColorStop(1, '#F29A8C');
  } else if (mood === 'bored') {
    bg.addColorStop(0, '#5A5882');
    bg.addColorStop(1, '#A9A2C4');
  } else {
    bg.addColorStop(0, '#3C286C');
    bg.addColorStop(0.55, '#7A54B8');
    bg.addColorStop(1, '#F3B6D4');
  }
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, 320);

  // Drifting sakura petals
  for (let i = 0; i < 14; i++) {
    const px = ((i * 83 + t * 0.042 + i * 27) % (W + 40)) - 20;
    const py = ((i * 59 + t * 0.028) % 300) + 10;
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(Math.sin(t / 600 + i) * 0.8);
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,190,220,0.85)' : 'rgba(255,220,238,0.72)';
    ctx.beginPath();
    ctx.ellipse(0, 0, 9, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Sparkles
  drawStar4(ctx, 64, 52, 12, 'rgba(255,255,255,0.82)');
  drawStar4(ctx, 578, 76, 10, 'rgba(255,255,255,0.78)');
  drawStar4(ctx, 92, 224, 9, 'rgba(255,255,255,0.7)');
  drawStar4(ctx, 540, 212, 11, 'rgba(255,235,190,0.82)');

  const sway = Math.sin(t / 330) * 6;
  const shakeX = mood === 'angry' ? Math.sin(t / 26) * 7 : 0;
  const hopY = mood === 'love' ? -Math.abs(Math.sin(t / 190)) * 12 : Math.sin(t / 700) * 4;
  const cx = 320 + shakeX;
  const cy = 152 + hopY;

  // Back long hair
  ctx.fillStyle = hairD;
  ctx.beginPath();
  ctx.ellipse(cx, cy - 42, 186, 94, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(cx - 186, cy - 28);
  ctx.lineTo(cx - 118, cy - 20);
  ctx.lineTo(cx - 166 + sway, 300);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(cx + 186, cy - 28);
  ctx.lineTo(cx + 118, cy - 20);
  ctx.lineTo(cx + 166 - sway, 300);
  ctx.closePath();
  ctx.fill();
  // Hair ribbons
  ctx.fillStyle = ribbon;
  ctx.beginPath();
  ctx.arc(cx - 178, cy - 16, 15, 0, Math.PI * 2);
  ctx.arc(cx + 178, cy - 16, 15, 0, Math.PI * 2);
  ctx.fill();

  // School uniform collar & bow
  ctx.fillStyle = '#343E7C';
  ctx.beginPath();
  ctx.ellipse(cx, 318, 150, 72, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = skinSh;
  ctx.fillRect(cx - 28, cy + 78, 56, 40);
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.moveTo(cx - 66, 246);
  ctx.lineTo(cx + 66, 246);
  ctx.lineTo(cx, 286);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = ribbon;
  ctx.beginPath();
  ctx.moveTo(cx - 4, 256);
  ctx.lineTo(cx - 40, 272);
  ctx.lineTo(cx - 32, 294);
  ctx.closePath();
  ctx.moveTo(cx + 4, 256);
  ctx.lineTo(cx + 40, 272);
  ctx.lineTo(cx + 32, 294);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#FFC878';
  ctx.beginPath();
  ctx.arc(cx, 260, 8, 0, Math.PI * 2);
  ctx.fill();

  // Anime face shape (soft chin)
  ctx.fillStyle = ol;
  ctx.beginPath();
  ctx.ellipse(cx, cy, 130, 84, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(cx - 128, cy + 6);
  ctx.lineTo(cx + 128, cy + 6);
  ctx.lineTo(cx, cy + 104);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = skin;
  ctx.beginPath();
  ctx.ellipse(cx, cy - 2, 125, 80, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(cx - 123, cy + 4);
  ctx.lineTo(cx + 123, cy + 4);
  ctx.lineTo(cx, cy + 98);
  ctx.closePath();
  ctx.fill();

  // Big glossy anime eyes
  const blink = (t % 4100) < 110 && mood !== 'angry';
  const ey = cy + 6;
  for (const s of [-1, 1]) {
    const ex = cx + s * 60;
    if (mood === 'love') {
      drawHeart(ctx, ex, ey + 6, 26, '#F43F5E');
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
      ctx.ellipse(ex, ey + 2, 26, mood === 'bored' ? 14 : 30, 0, 0, Math.PI * 2);
      ctx.fill();
      const iris = ctx.createLinearGradient(ex, ey - 24, ex, ey + 26);
      iris.addColorStop(0, mood === 'angry' ? '#991B1B' : '#3B2878');
      iris.addColorStop(1, mood === 'angry' ? '#F87171' : '#C084FC');
      ctx.fillStyle = iris;
      ctx.beginPath();
      ctx.ellipse(ex, ey + 4, 21, mood === 'bored' ? 12 : 25, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(ex - 7, ey - 8, 8, 0, Math.PI * 2);
      ctx.arc(ex + 9, ey + 10, 4.5, 0, Math.PI * 2);
      ctx.fill();
      // Upper lash line
      ctx.strokeStyle = ol;
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.arc(ex, ey + 2, 27, Math.PI * 1.08, Math.PI * 1.92);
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

  // Blush with anime hatching lines
  ctx.fillStyle = mood === 'love' ? 'rgba(255,110,160,0.62)' : 'rgba(255,140,170,0.4)';
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(cx + s * 88, cy + 44, 26, 11, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(240,100,130,0.75)';
    ctx.lineWidth = 2.5;
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.moveTo(cx + s * (72 + i * 10) - 4, cy + 50);
      ctx.lineTo(cx + s * (72 + i * 10) + 4, cy + 38);
      ctx.stroke();
    }
  }

  // Mouth
  ctx.strokeStyle = ol;
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  if (mood === 'angry') {
    ctx.beginPath();
    ctx.moveTo(cx - 22, cy + 74);
    ctx.quadraticCurveTo(cx, cy + 58, cx + 22, cy + 74);
    ctx.stroke();
  } else if (mood === 'love' || mood === 'eating') {
    ctx.fillStyle = '#F472B6';
    ctx.beginPath();
    ctx.arc(cx, cy + 62, 16, 0, Math.PI);
    ctx.fill();
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.arc(cx, cy + 58, 16, Math.PI * 0.18, Math.PI * 0.82);
    ctx.stroke();
  }

  // Front bangs
  ctx.fillStyle = hair;
  ctx.beginPath();
  ctx.ellipse(cx, cy - 66, 142, 34, 0, 0, Math.PI * 2);
  ctx.fill();
  const bangTips = [-110, -70, -32, 4, 42, 80, 114];
  for (let i = 0; i < bangTips.length; i++) {
    ctx.beginPath();
    ctx.moveTo(cx + bangTips[i] - 26, cy - 68);
    ctx.lineTo(cx + bangTips[i] + 26, cy - 68);
    ctx.lineTo(cx + bangTips[i] + (i % 2 === 0 ? sway : -sway) * 0.5, cy - 12 + (i % 2) * 10);
    ctx.closePath();
    ctx.fill();
  }
  // Gloss highlight halo across hair
  ctx.strokeStyle = hairL;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(cx, cy - 58, 92, Math.PI * 1.15, Math.PI * 1.85);
  ctx.stroke();

  if (mood === 'angry') drawVeinMark(ctx, cx + 122, cy - 72, 26, '#DC2626');
  if (mood === 'eating' || state.feedProgress > 0.02) {
    // Sushi piece!
    const lift = Math.sin(t / 180) * 10;
    const sx = cx + 10;
    const sy = cy + 66 - lift;
    roundRect(ctx, sx - 28, sy - 8, 56, 26, 10);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    roundRect(ctx, sx - 32, sy - 20, 64, 18, 9);
    ctx.fillStyle = '#FB7185';
    ctx.fill();
    ctx.fillStyle = '#1E293B';
    ctx.fillRect(sx - 8, sy - 20, 16, 38);
  }

  ctx.restore();
}

// =========================================================================
// WORLD 4: CLASSIC MOCHI (warm pink bubbles + bow cat + strawberry cake)
// =========================================================================
function drawClassicWorld(ctx: CanvasRenderingContext2D, state: ScreenRenderState) {
  const t = state.timeMs;
  const mood = state.mood;
  const ink = '#4A2C3B';

  ctx.save();
  ctx.translate(0, 56);

  const bg = ctx.createLinearGradient(0, 0, 0, 320);
  if (mood === 'angry') {
    bg.addColorStop(0, '#BE3455');
    bg.addColorStop(1, '#F88A8A');
  } else if (mood === 'bored') {
    bg.addColorStop(0, '#8A6A82');
    bg.addColorStop(1, '#C4B0C0');
  } else {
    bg.addColorStop(0, '#FBCFE8');
    bg.addColorStop(0.6, '#FDF2F8');
    bg.addColorStop(1, '#F9A8D4');
  }
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, 320);

  // Floating pastel bubbles
  for (let i = 0; i < 10; i++) {
    const bx = 40 + ((i * 68) % 560);
    const by = 320 - ((t * 0.03 + i * 44) % 340);
    const br = 10 + (i % 4) * 8;
    ctx.fillStyle = 'rgba(255,255,255,0.42)';
    ctx.strokeStyle = 'rgba(255,255,255,0.75)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(bx, by, br, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  const shakeX = mood === 'angry' ? Math.sin(t / 28) * 7 : 0;
  const hopY = mood === 'love' ? -Math.abs(Math.sin(t / 180)) * 16 : Math.sin(t / 600) * 6;
  const cx = 320 + shakeX;
  const cy = 180 + hopY;

  // Cat ears
  ctx.fillStyle = '#FFFFFF';
  ctx.strokeStyle = ink;
  ctx.lineWidth = 7;
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(cx + s * 116, cy - 42);
    ctx.lineTo(cx + s * 144, cy - 128);
    ctx.lineTo(cx + s * 46, cy - 92);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#F9A8D4';
    ctx.beginPath();
    ctx.moveTo(cx + s * 106, cy - 52);
    ctx.lineTo(cx + s * 128, cy - 108);
    ctx.lineTo(cx + s * 62, cy - 82);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
  }

  // Plump Mochi body/head
  ctx.fillStyle = '#FFFFFF';
  ctx.strokeStyle = ink;
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.ellipse(cx, cy, 152, 114, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Signature Pink Bow on right ear
  ctx.save();
  ctx.translate(cx + 88, cy - 90);
  ctx.rotate(0.28);
  ctx.fillStyle = '#EC4899';
  ctx.strokeStyle = ink;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.ellipse(-20, 0, 20, 14, -0.2, 0, Math.PI * 2);
  ctx.ellipse(20, 0, 20, 14, 0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#F472B6';
  ctx.beginPath();
  ctx.arc(0, 0, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // Whiskers
  ctx.strokeStyle = 'rgba(74,44,59,0.45)';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(cx + s * 102, cy + 4);
    ctx.lineTo(cx + s * 138, cy - 4);
    ctx.moveTo(cx + s * 102, cy + 20);
    ctx.lineTo(cx + s * 140, cy + 26);
    ctx.stroke();
  }

  // Blush
  ctx.fillStyle = 'rgba(244,114,182,0.52)';
  ctx.beginPath();
  ctx.ellipse(cx - 78, cy + 16, 26, 13, 0, 0, Math.PI * 2);
  ctx.ellipse(cx + 78, cy + 16, 26, 13, 0, 0, Math.PI * 2);
  ctx.fill();

  // Eyes
  const blink = (t % 3700) < 110 && mood !== 'angry';
  for (const s of [-1, 1]) {
    const ex = cx + s * 52;
    const ey = cy - 12;
    if (mood === 'love') {
      drawHeart(ctx, ex, ey + 2, 22, '#E11D48');
    } else if (blink || mood === 'eating') {
      ctx.strokeStyle = ink;
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.arc(ex, ey + 6, 17, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();
    } else {
      ctx.fillStyle = ink;
      ctx.beginPath();
      ctx.ellipse(ex, ey, 16, mood === 'bored' ? 8 : 20, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(ex - 5, ey - 6, 6, 0, Math.PI * 2);
      ctx.fill();
      if (mood === 'angry') {
        ctx.strokeStyle = ink;
        ctx.lineWidth = 7;
        ctx.beginPath();
        ctx.moveTo(ex - s * 18, ey - 18);
        ctx.lineTo(ex + s * 18, ey - 30);
        ctx.stroke();
      }
    }
  }

  // Cute cat mouth 'w'
  ctx.strokeStyle = ink;
  ctx.lineWidth = 5;
  ctx.beginPath();
  if (mood === 'angry') {
    ctx.moveTo(cx - 20, cy + 28);
    ctx.quadraticCurveTo(cx, cy + 14, cx + 20, cy + 28);
  } else {
    ctx.arc(cx - 12, cy + 14, 12, 0, Math.PI);
    ctx.arc(cx + 12, cy + 14, 12, 0, Math.PI);
  }
  ctx.stroke();

  if (mood === 'angry') drawVeinMark(ctx, cx + 132, cy - 68, 28, '#DC2626');
  if (mood === 'eating' || state.feedProgress > 0.02) {
    // Strawberry shortcake slice
    const lift = Math.sin(t / 180) * 10;
    const kx = cx;
    const ky = cy + 62 - lift;
    roundRect(ctx, kx - 34, ky - 14, 68, 36, 8);
    ctx.fillStyle = '#FDE68A';
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(kx - 34, ky - 4, 68, 10);
    ctx.fillStyle = '#EC4899';
    ctx.fillRect(kx - 34, ky + 6, 68, 8);
    ctx.fillStyle = '#E11D48';
    ctx.beginPath();
    ctx.arc(kx, ky - 18, 11, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

// =========================================================================
// SCREEN MODE 2: SMART APP-AWARE STREAM DECK
// =========================================================================
function drawDeckScreen(ctx: CanvasRenderingContext2D, state: ScreenRenderState) {
  const profile = DECK_PROFILES[state.deckApp];
  ctx.fillStyle = '#090E17';
  ctx.fillRect(0, 0, W, H);

  // Header
  ctx.fillStyle = '#111827';
  ctx.fillRect(0, 0, W, 68);
  ctx.strokeStyle = profile.accent;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, 68);
  ctx.lineTo(W, 68);
  ctx.stroke();

  // App indicator badge
  roundRect(ctx, 24, 16, 170, 36, 10);
  ctx.fillStyle = `${profile.accent}26`;
  ctx.fill();
  ctx.strokeStyle = profile.accent;
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.font = '700 17px "JetBrains Mono", monospace';
  ctx.fillStyle = '#F5F2EA';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(profile.name, 109, 34);

  ctx.font = '700 19px "Cairo", sans-serif';
  ctx.fillStyle = '#F0C77B';
  ctx.textAlign = 'right';
  ctx.fillText(`ستريم ديك · ${profile.badge}`, W - 26, 34);

  // Side nav arrows
  for (const [x, sym] of [
    [26, '<'],
    [W - 26, '>'],
  ] as [number, string][]) {
    roundRect(ctx, x - 18, 224, 36, 76, 10);
    ctx.fillStyle = 'rgba(255,255,255,0.06)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.14)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.font = '700 22px "JetBrains Mono", monospace';
    ctx.fillStyle = '#F5F2EA';
    ctx.textAlign = 'center';
    ctx.fillText(sym, x, 262);
  }

  // 3x2 grid of large tactile keys
  const cols = 3;
  const startX = 64;
  const startY = 92;
  const kw = 158;
  const kh = 148;
  const gap = 19;

  profile.buttons.forEach((btn, idx) => {
    const col = idx % cols;
    const row = Math.floor(idx / cols);
    const x = startX + col * (kw + gap);
    const y = startY + row * (kh + gap);
    const flashed = state.deckFlashIndex === idx;

    roundRect(ctx, x, y, kw, kh, 22);
    ctx.fillStyle = flashed ? btn.color : '#141B29';
    ctx.fill();
    ctx.strokeStyle = flashed ? '#FFFFFF' : `${btn.color}AA`;
    ctx.lineWidth = flashed ? 3.5 : 2.5;
    ctx.stroke();

    // Inner glow strip
    roundRect(ctx, x + 24, y + 12, kw - 48, 5, 3);
    ctx.fillStyle = btn.color;
    ctx.fill();

    // Icon
    ctx.font = '800 38px "JetBrains Mono", monospace';
    ctx.fillStyle = flashed ? '#FFFFFF' : btn.color;
    ctx.textAlign = 'center';
    ctx.fillText(btn.icon, x + kw / 2, y + 58);

    // Label
    ctx.font = '800 20px "Cairo", sans-serif';
    ctx.fillStyle = '#F5F2EA';
    ctx.fillText(btn.label, x + kw / 2, y + 102);

    // Shortcut chip
    ctx.font = '600 13px "JetBrains Mono", monospace';
    ctx.fillStyle = flashed ? '#F8FAFC' : '#94A3B8';
    ctx.fillText(btn.shortcut, x + kw / 2, y + 129);
  });

  // Page dots footer
  for (let p = 0; p < 3; p++) {
    ctx.fillStyle = p === state.deckPage ? profile.accent : 'rgba(255,255,255,0.22)';
    ctx.beginPath();
    ctx.arc(W / 2 - 26 + p * 26, 444, p === state.deckPage ? 7 : 5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.font = '600 13px "JetBrains Mono", monospace';
  ctx.fillStyle = '#64748B';
  ctx.textAlign = 'right';
  ctx.fillText('AUTO-SWITCH · USB 115200', W - 26, 444);
}

// =========================================================================
// SCREEN MODE 3: TODAY'S USB TASKS
// =========================================================================
function drawTasksScreen(ctx: CanvasRenderingContext2D, state: ScreenRenderState) {
  ctx.fillStyle = '#080C15';
  ctx.fillRect(0, 0, W, H);

  drawTopBar(ctx, state, '#14B8A6');

  const doneCount = state.tasks.filter((item) => item.done).length;
  const totalCount = Math.max(1, state.tasks.length);

  ctx.textAlign = 'right';
  ctx.font = '800 28px "Cairo", sans-serif';
  ctx.fillStyle = '#F5F2EA';
  ctx.fillText('مهام اليوم · متزامنة عبر USB', W - 30, 96);

  ctx.textAlign = 'left';
  ctx.font = '700 16px "JetBrains Mono", monospace';
  ctx.fillStyle = '#14B8A6';
  ctx.fillText(`${doneCount}/${totalCount} DONE`, 30, 96);

  // Progress track
  roundRect(ctx, 30, 124, W - 60, 10, 5);
  ctx.fillStyle = 'rgba(255,255,255,0.1)';
  ctx.fill();
  roundRect(ctx, 30, 124, (W - 60) * (doneCount / totalCount), 10, 5);
  ctx.fillStyle = '#14B8A6';
  ctx.fill();

  state.tasks.slice(0, 4).forEach((task, i) => {
    const y = 154 + i * 68;
    roundRect(ctx, 28, y, W - 56, 56, 14);
    ctx.fillStyle = task.done ? 'rgba(20, 184, 166, 0.14)' : 'rgba(255,255,255,0.05)';
    ctx.fill();
    ctx.strokeStyle = task.done ? 'rgba(20, 184, 166, 0.55)' : 'rgba(255,255,255,0.09)';
    ctx.lineWidth = 1.8;
    ctx.stroke();

    // Checkbox on right (RTL)
    roundRect(ctx, W - 80, y + 13, 30, 30, 9);
    ctx.fillStyle = task.done ? '#14B8A6' : 'transparent';
    ctx.fill();
    ctx.strokeStyle = task.done ? '#14B8A6' : '#64748B';
    ctx.lineWidth = 2.4;
    ctx.stroke();
    if (task.done) {
      ctx.strokeStyle = '#071016';
      ctx.lineWidth = 3.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(W - 73, y + 28);
      ctx.lineTo(W - 67, y + 34);
      ctx.lineTo(W - 56, y + 21);
      ctx.stroke();
    }

    // Tag pill left
    roundRect(ctx, 44, y + 15, 76, 26, 8);
    ctx.fillStyle = 'rgba(214,162,76,0.16)';
    ctx.fill();
    ctx.font = '700 13px "Cairo", sans-serif';
    ctx.fillStyle = '#F0C77B';
    ctx.textAlign = 'center';
    ctx.fillText(task.tag, 82, y + 28);

    // Task text
    ctx.textAlign = 'right';
    ctx.font = '700 20px "Cairo", sans-serif';
    ctx.fillStyle = task.done ? '#94A3B8' : '#F5F2EA';
    ctx.fillText(task.text, W - 98, y + 28);
  });

  // Footer
  ctx.font = '600 13px "JetBrains Mono", monospace';
  ctx.fillStyle = '#64748B';
  ctx.textAlign = 'center';
  ctx.fillText('USB SERIAL SYNC · LIVE TWO-WAY CHECKLIST', W / 2, 448);
}

// =========================================================================
// SCREEN MODE 4: MEDIA & VOLUME CONTROL
// =========================================================================
function drawMediaScreen(ctx: CanvasRenderingContext2D, state: ScreenRenderState) {
  ctx.fillStyle = '#090D16';
  ctx.fillRect(0, 0, W, H);
  drawTopBar(ctx, state, '#D6A24C');

  // Album card + equalizer
  roundRect(ctx, 30, 82, W - 60, 178, 22);
  const cardGrad = ctx.createLinearGradient(30, 82, W - 30, 260);
  cardGrad.addColorStop(0, 'rgba(214, 162, 76, 0.16)');
  cardGrad.addColorStop(1, 'rgba(20, 184, 166, 0.14)');
  ctx.fillStyle = cardGrad;
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.12)';
  ctx.lineWidth = 1.8;
  ctx.stroke();

  // Animated Equalizer bars on left
  for (let i = 0; i < 6; i++) {
    const h = state.media.playing && !state.media.muted
      ? 18 + Math.abs(Math.sin(state.timeMs / (180 + i * 35) + i)) * 56
      : 10;
    roundRect(ctx, 64 + i * 16, 198 - h, 10, h, 4);
    ctx.fillStyle = i % 2 === 0 ? '#D6A24C' : '#14B8A6';
    ctx.fill();
  }

  // Silent mode chip
  if (state.media.silentMode) {
    roundRect(ctx, 48, 100, 128, 28, 9);
    ctx.fillStyle = 'rgba(239,68,68,0.22)';
    ctx.fill();
    ctx.strokeStyle = '#EF4444';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.font = '700 13px "Cairo", sans-serif';
    ctx.fillStyle = '#FCA5A5';
    ctx.textAlign = 'center';
    ctx.fillText('الوضع الصامت مفعّل', 112, 114);
  }

  // Track title & artist (Right aligned RTL)
  ctx.textAlign = 'right';
  ctx.font = '800 26px "Cairo", sans-serif';
  ctx.fillStyle = '#F5F2EA';
  ctx.fillText(state.media.title, W - 56, 134);
  ctx.font = '600 18px "Cairo", sans-serif';
  ctx.fillStyle = '#94A3B8';
  ctx.fillText(state.media.artist, W - 56, 170);

  // Scrubber bar
  roundRect(ctx, 56, 224, W - 112, 8, 4);
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  ctx.fill();
  roundRect(ctx, 56, 224, (W - 112) * Math.max(0.05, Math.min(1, state.media.progress)), 8, 4);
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
    ctx.font = '700 13px "Cairo", sans-serif';
    ctx.fillStyle = b.primary ? '#1A1308' : '#94A3B8';
    ctx.fillText(b.sub, bx + bw / 2, 358);
  });

  // Volume readout & Mute badge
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
    // Buddy + Pomodoro mode
    const accent =
      state.world === 'arabic'
        ? '#F0C77B'
        : state.world === 'pixel'
          ? '#FB923C'
          : state.world === 'anime'
            ? '#C084FC'
            : '#F472B6';

    if (state.world === 'arabic') {
      drawArabicWorld(ctx, state);
      drawTopBar(ctx, state, accent, false);
    } else if (state.world === 'pixel') {
      drawPixelWorld(ctx, state);
      drawTopBar(ctx, state, accent, false);
    } else if (state.world === 'anime') {
      drawAnimeWorld(ctx, state);
      drawTopBar(ctx, state, accent, false);
    } else {
      drawClassicWorld(ctx, state);
      drawTopBar(ctx, state, '#EC4899', true);
    }

    drawBottomPomodoro(ctx, state, accent);
  }
}
