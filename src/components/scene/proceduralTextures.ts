import * as THREE from 'three';

export function createMatteGrainTexture(baseColor = '#808080'): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = baseColor;
  ctx.fillRect(0, 0, size, size);

  // Subtle FDM / MJF micro-layer lines + fine bead-blasted noise
  for (let y = 0; y < size; y += 2) {
    const shade = 122 + Math.floor(Math.sin(y * 0.7) * 6);
    ctx.fillStyle = `rgb(${shade},${shade},${shade})`;
    ctx.fillRect(0, y, size, 1);
  }
  const img = ctx.getImageData(0, 0, size, size);
  for (let i = 0; i < img.data.length; i += 4) {
    const n = (Math.random() - 0.5) * 18;
    img.data[i] = Math.max(0, Math.min(255, img.data[i] + n));
    img.data[i + 1] = Math.max(0, Math.min(255, img.data[i + 1] + n));
    img.data[i + 2] = Math.max(0, Math.min(255, img.data[i + 2] + n));
  }
  ctx.putImageData(img, 0, 0);

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  return tex;
}

export function createWalnutDeskTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#2A1B12';
  ctx.fillRect(0, 0, 512, 512);

  for (let y = 0; y < 512; y++) {
    const wave = Math.sin(y * 0.045) * 12 + Math.sin(y * 0.14) * 5;
    const shade = Math.max(0, Math.min(255, 42 + Math.sin((y + wave) * 0.11) * 12));
    ctx.fillStyle = `rgb(${shade + 12}, ${Math.floor(shade * 0.7)}, ${Math.floor(shade * 0.45)})`;
    ctx.fillRect(0, y, 512, 1);
  }
  // Fine horizontal grain streaks
  ctx.strokeStyle = 'rgba(15, 8, 4, 0.25)';
  ctx.lineWidth = 1;
  for (let i = 0; i < 65; i++) {
    const y0 = Math.random() * 512;
    ctx.beginPath();
    ctx.moveTo(0, y0);
    ctx.bezierCurveTo(170, y0 + (Math.random() - 0.5) * 16, 340, y0 + (Math.random() - 0.5) * 16, 512, y0);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2.2, 1.5);
  return tex;
}

export function createPcbTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 384;
  const ctx = canvas.getContext('2d')!;

  // Matte deep obsidian-emerald PCB soldermask
  ctx.fillStyle = '#0D2622';
  ctx.fillRect(0, 0, 512, 384);

  // Subtle copper traces
  ctx.strokeStyle = '#1E5B4E';
  ctx.lineWidth = 2.5;
  for (let i = 0; i < 24; i++) {
    const y = 30 + i * 14;
    ctx.beginPath();
    ctx.moveTo(20, y);
    ctx.lineTo(140 + (i % 5) * 24, y);
    ctx.lineTo(180 + (i % 5) * 24, y + (i % 2 === 0 ? 18 : -18));
    ctx.lineTo(480, y + (i % 2 === 0 ? 18 : -18));
    ctx.stroke();
  }

  // Gold edge pads & vias
  ctx.fillStyle = '#D6A24C';
  for (let x = 40; x < 470; x += 28) {
    ctx.fillRect(x, 10, 12, 18);
    ctx.fillRect(x, 356, 12, 18);
  }
  for (let i = 0; i < 28; i++) {
    ctx.beginPath();
    ctx.arc(40 + ((i * 89) % 430), 60 + ((i * 53) % 260), 4, 0, Math.PI * 2);
    ctx.fill();
  }

  // Silkscreen markings
  ctx.strokeStyle = 'rgba(255,255,255,0.45)';
  ctx.lineWidth = 2;
  ctx.strokeRect(18, 22, 476, 340);
  ctx.font = 'bold 20px monospace';
  ctx.fillStyle = 'rgba(245,242,234,0.88)';
  ctx.fillText('NAWAH · ESP32-CYD V1.1', 42, 62);
  ctx.font = '14px monospace';
  ctx.fillStyle = '#D6A24C';
  ctx.fillText('CH340 · 115200 · USB-C', 42, 86);
  ctx.fillText('REV 2026.1', 380, 340);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
