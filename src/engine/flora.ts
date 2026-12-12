import type { Landmark, WorldLevel } from '../data/levels';

type Ctx = CanvasRenderingContext2D;
const px = (n: number) => Math.round(n);
const fill = (ctx: Ctx, color: string, x: number, y: number, w: number, h: number) => {
  ctx.fillStyle = color;
  ctx.fillRect(px(x), px(y), px(w), px(h));
};
const hash = (n: number) => {
  const v = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return v - Math.floor(v);
};
const shadow = (ctx: Ctx, x: number, base: number, w: number) => {
  fill(ctx, 'rgba(16, 20, 18, 0.28)', x - w / 2, base - 1, w, 2);
};

/** A wind-swayed bloom: petals, center, two leaves, base anchored at groundTopY. */
function flower(ctx: Ctx, x: number, base: number, height: number, petal: string, stem: string, time: number, phase: number) {
  const sway = Math.sin(time * 1.5 + phase) * 1.7;
  const tx = x + sway;
  const ty = base - height;
  fill(ctx, stem, x, ty, 2, height);
  fill(ctx, stem, x + 2, base - height * 0.4, 4, 2);
  fill(ctx, stem, x - 4, base - height * 0.58, 4, 2);
  fill(ctx, petal, tx - 2, ty - 2, 6, 2);
  fill(ctx, petal, tx - 2, ty + 2, 6, 2);
  fill(ctx, petal, tx - 4, ty - 2, 2, 6);
  fill(ctx, petal, tx + 4, ty - 2, 2, 6);
  fill(ctx, '#FFF3C8', tx, ty, 2, 2);
  shadow(ctx, x, base, 6);
}

/** Three-tone grass tuft with a gentle lean. */
function tuft(ctx: Ctx, x: number, base: number, dark: string, mid: string, light: string, time: number, phase: number) {
  const sway = Math.sin(time * 1.8 + phase) * 1.4;
  shadow(ctx, x, base, 10);
  for (let i = 0; i < 4; i++) {
    const h = 4 + hash(i * 3.1 + phase) * 8;
    const bx = x + i * 3;
    fill(ctx, i % 2 ? mid : dark, bx, base - h, 2, h);
    fill(ctx, light, bx + sway, base - h - 2, 2, 3);
  }
}

/** Stepped fern fronds, wider at the root. */
function fern(ctx: Ctx, x: number, base: number, dark: string, light: string, time: number, phase: number) {
  const sway = Math.sin(time * 1.2 + phase) * 1.2;
  shadow(ctx, x, base, 12);
  for (let i = 0; i < 3; i++) {
    const dir = i - 1;
    const h = 10 + hash(i + phase) * 6;
    for (let s = 0; s < 3; s++) fill(ctx, s === 2 ? light : dark, x + dir * (s * 3 + 2) + sway * (s / 2), base - h + s * (h / 3), 3, 2);
    fill(ctx, dark, x + dir * 2, base - h / 2, 2, h / 2);
  }
}

/** Mario-style highlighted bush, softly grounded. */
function bush(ctx: Ctx, x: number, base: number, width: number, dark: string, mid: string, light: string) {
  shadow(ctx, x + width / 2, base, width);
  fill(ctx, dark, x, base - 12, width, 12);
  fill(ctx, mid, x + 2, base - 14, width - 4, 13);
  fill(ctx, mid, x + width * 0.22, base - 18, width * 0.5, 6);
  fill(ctx, light, x + 5, base - 12, width * 0.42, 3);
  fill(ctx, light, x + width * 0.26, base - 16, width * 0.3, 2);
  fill(ctx, dark, x + 6, base - 4, 3, 3);
  fill(ctx, dark, x + width - 10, base - 6, 3, 3);
}

/** Fiber-optic sprout for the underground cavern. */
function fiber(ctx: Ctx, x: number, base: number, time: number, phase: number) {
  const sway = Math.sin(time * 1.1 + phase) * 1.5;
  shadow(ctx, x, base, 8);
  fill(ctx, '#1E3634', x, base - 12, 2, 12);
  fill(ctx, '#2E5148', x + sway, base - 14, 2, 4);
  const blink = 0.45 + 0.55 * Math.abs(Math.sin(time * 2.2 + phase));
  ctx.globalAlpha = blink;
  fill(ctx, phase % 3 > 1.5 ? '#48C6C8' : '#10B981', x + sway - 1, base - 17, 4, 4);
  fill(ctx, '#E7FFF3', x + sway, base - 16, 2, 2);
  ctx.globalAlpha = 1;
}

/** Damp moss clump. */
function moss(ctx: Ctx, x: number, base: number, phase: number) {
  const w = 14 + hash(phase) * 14;
  shadow(ctx, x + w / 2, base, w);
  fill(ctx, '#2E4A3A', x, base - 4, w, 4);
  fill(ctx, '#3E5A43', x + 2, base - 6, w * 0.6, 3);
  fill(ctx, '#4E7050', x + 4, base - 7, w * 0.3, 2);
}

/** Trimmed royal hedge for the twilight gallery. */
function hedge(ctx: Ctx, x: number, base: number) {
  shadow(ctx, x + 14, base, 30);
  fill(ctx, '#2E3A4A', x, base - 14, 28, 14);
  fill(ctx, '#3E4E5E', x + 2, base - 16, 24, 14);
  fill(ctx, '#546A78', x + 4, base - 16, 18, 3);
  fill(ctx, '#C9A64B', x + 2, base - 3, 24, 1);
}

/** 3-tone shaded tree with highlight canopy clumps and a contact shadow. */
export function drawShadedTree(ctx: Ctx, item: Landmark, x: number, time: number) {
  const base = item.y + item.height;
  const trunkX = x + item.width * 0.44;
  const trunkW = item.width * 0.13;
  const trunkH = item.height * 0.6;
  shadow(ctx, x + item.width * 0.5, base, item.width * 0.62);
  fill(ctx, '#2E241E', trunkX, base - trunkH, trunkW, trunkH);
  fill(ctx, '#4A372B', trunkX + 1, base - trunkH, trunkW * 0.55, trunkH);
  fill(ctx, '#6B4D34', trunkX + 2, base - trunkH, 2, trunkH - 4);
  fill(ctx, '#2E241E', trunkX - trunkW * 0.4, base - 6, trunkW * 1.8, 6);
  const canopy = item.color ?? '#39704C';
  for (let i = 0; i < 9; i++) {
    const cx = x + item.width * 0.06 + hash(i + item.x) * item.width * 0.74;
    const cy = item.y + item.height * 0.06 + hash(i * 1.7 + 43) * item.height * 0.42;
    const w = item.width * (0.22 + hash(i * 2.1) * 0.12);
    const h = item.height * (0.18 + hash(i * 3.3) * 0.08);
    const sway = Math.sin(time * 0.9 + i * 0.8 + item.x * 0.01) * 2;
    fill(ctx, 'rgba(16, 32, 20, 0.45)', cx + sway, cy + h - 3, w, 4);
    fill(ctx, canopy, cx + sway, cy, w, h);
    fill(ctx, 'rgba(140, 176, 96, 0.75)', cx + sway + 3, cy + 2, w * 0.5, 3);
    fill(ctx, 'rgba(200, 224, 150, 0.5)', cx + sway + 5, cy + 2, w * 0.2, 2);
  }
}

/** Grounded flora across the whole level, drawn only inside the camera window. */
export function drawFlora(ctx: Ctx, level: WorldLevel, cameraX: number, width: number, time: number) {
  const base = level.groundY + 1;
  const step = 44;
  const seed = level.width * 0.013;
  const start = Math.floor((cameraX - 60) / step);
  const end = Math.ceil((cameraX + width + 60) / step);
  const warm = level.id === 'beyond';
  for (let i = start; i <= end; i++) {
    const phase = hash(i * 1.7 + seed) * 40;
    const x = i * step + phase * 0.6 - cameraX;
    const roll = hash(i * 3.3 + seed);
    const h = 9 + hash(i * 5.1 + seed) * 9;
    if (level.id === 'origin' || warm) {
      const petals = warm
        ? ['#E8C66E', '#C9A6E8', '#F4E3B0', '#D88F6E']
        : ['#FFD95E', '#FFF8EA', '#F2765C', '#7FB7F2'];
      const color = petals[Math.floor(hash(i * 7.7 + seed) * petals.length)] ?? '#FFD95E';
      if (roll < 0.52) flower(ctx, x, base, h, color, warm ? '#5A5A38' : '#3E6B35', time, phase);
      else if (roll < 0.8) tuft(ctx, x, base, warm ? '#4A4E30' : '#3F5F35', warm ? '#78845D' : '#5E8F46', warm ? '#A9B079' : '#86B25C', time, phase);
      else if (roll < 0.9) fern(ctx, x, base, warm ? '#4A4E30' : '#3F5F35', warm ? '#A9B079' : '#86B25C', time, phase);
      // 1-1 uses the authentic atlas shrubs; the meadow adds only soft ground flora.
      else if (warm) bush(ctx, x - 12, base, 30, '#3F4A30', '#78845D', '#B9BC84');
      else fern(ctx, x, base, '#3F5F35', '#86B25C', time, phase);
    } else if (level.id === 'underground') {
      if (roll < 0.5) moss(ctx, x - 10, base, phase);
      else if (roll < 0.74) fiber(ctx, x, base, time, phase);
      else if (roll < 0.86) fern(ctx, x, base, '#22453A', '#5FA37E', time, phase);
    } else if (level.id === 'showcase') {
      if (roll < 0.3) hedge(ctx, x - 14, base);
      else if (roll < 0.58) tuft(ctx, x, base, '#2E3450', '#4A4A6E', '#7E7EA8', time, phase);
      else if (roll < 0.74) flower(ctx, x, base, 9 + hash(i) * 6, '#E8D9B0', '#3E4660', time, phase);
    } else if (level.id === 'engine-room') {
      if (roll < 0.42) tuft(ctx, x, base, '#122C36', '#1E4E5E', '#3E8E96', time, phase);
      else if (roll < 0.54) {
        shadow(ctx, x, base, 6);
        fill(ctx, '#1E4E5E', x, base - 5, 2, 5);
        const blink = 0.3 + 0.5 * Math.abs(Math.sin(time * 2 + phase));
        ctx.globalAlpha = blink;
        fill(ctx, '#F5B75C', x - 1, base - 7, 4, 3);
        ctx.globalAlpha = 1;
      }
    }
  }
  if (warm) {
    // Fireflies drifting low over the grove, never blocking the character.
    for (let i = 0; i < 12; i++) {
      const span = width + 100;
      const x = ((i * 213 - cameraX + time * (3 + i % 3)) % span + span) % span - 50;
      const y = 400 + hash(i * 4.4) * 80 + Math.sin(time * 0.8 + i * 1.3) * 16;
      const pulse = 0.35 + 0.65 * Math.abs(Math.sin(time * 1.6 + i * 2.1));
      ctx.globalAlpha = pulse * 0.5;
      fill(ctx, '#FFD98C', x - 2, y - 2, 5, 5);
      ctx.globalAlpha = pulse;
      fill(ctx, '#FFF0C2', x, y, 2, 2);
      ctx.globalAlpha = 1;
    }
    // Slow golden leaves: one restrained motion cue for the closing world.
    for (let i = 0; i < 8; i++) {
      const span = width + 60;
      const drift = (time * (8 + i % 3) + i * 137 - cameraX * 0.3) % span;
      const x = (drift + span) % span - 30;
      const y = 300 + ((i * 61 + time * 9) % 200);
      ctx.globalAlpha = 0.75;
      fill(ctx, i % 2 ? '#E8C27A' : '#C99559', x, y, 4, 3);
      fill(ctx, '#9A7952', x + 2, y + 3, 1, 3);
      ctx.globalAlpha = 1;
    }
  }
}
