import type { Landmark, WorldLevel } from '../data/levels';
import { drawTile } from './assetLoader';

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

/** Multi-stop atmospheric gradient per world; hues follow each fixed palette. */
const SKY_STOPS: Record<string, readonly (readonly [number, string])[]> = {
  // 1-1: sunlit azure burning off into a warm desert horizon.
  origin: [[0, '#2E6BD6'], [0.3, '#4E8BF0'], [0.55, '#7FB3F2'], [0.72, '#B8D5F1'], [0.86, '#F5DDB4'], [1, '#EFC188']],
  // 1-2: deep luminous midnight indigo, crisp air above a teal horizon.
  'engine-room': [[0, '#04081A'], [0.36, '#0A1530'], [0.68, '#112C48'], [1, '#1A4A54']],
  // 1-3: rich dark-teal NES cavern.
  underground: [[0, '#04090A'], [0.42, '#081416'], [0.76, '#0C1F1E'], [1, '#123029']],
  // 1-4: royal twilight with a low golden bloom over the gallery.
  showcase: [[0, '#0C0822'], [0.4, '#161038'], [0.72, '#271C50'], [0.9, '#3B2A60'], [1, '#513A6B']],
  // 1-5: painterly golden hour, sun resting on the ridge.
  beyond: [[0, '#192544'], [0.3, '#313D69'], [0.52, '#6C5070'], [0.72, '#AE716E'], [0.87, '#E29B6C'], [1, '#F8C998']],
};

export function drawSkyGradient(ctx: Ctx, level: WorldLevel, width: number, height: number) {
  const sky = ctx.createLinearGradient(0, 0, 0, height);
  for (const [stop, color] of SKY_STOPS[level.id] ?? [[0, level.palette.sky], [1, level.palette.horizon]]) sky.addColorStop(stop, color);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, width, height);
}

function ring(ctx: Ctx, cx: number, cy: number, radius: number, color: string, alpha: number) {
  const halo = ctx.createRadialGradient(cx, cy, radius * 0.55, cx, cy, radius);
  halo.addColorStop(0, `rgba(${color}, ${alpha})`);
  halo.addColorStop(1, `rgba(${color}, 0)`);
  ctx.fillStyle = halo;
  ctx.fillRect(cx - radius, cy - radius, radius * 2, radius * 2);
}

/** World 1-1 morning sun: ivory core, golden disc, three bloom rings, slow light rays. */
function morningSun(ctx: Ctx, cx: number, cy: number, r: number, time: number) {
  ring(ctx, cx, cy, r * 2.6, '255, 223, 150', 0.07);
  ring(ctx, cx, cy, r * 1.9, '255, 219, 138', 0.12);
  ring(ctx, cx, cy, r * 1.35, '255, 227, 160', 0.18);
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(time * 0.045);
  ctx.fillStyle = 'rgba(255, 214, 140, 0.07)';
  for (let i = 0; i < 12; i++) {
    ctx.rotate(Math.PI / 6);
    ctx.beginPath();
    ctx.moveTo(r * 1.15, 0);
    ctx.lineTo(r * 1.8, r * 0.09);
    ctx.lineTo(r * 1.8, -r * 0.09);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
  const disc = ctx.createRadialGradient(cx - r * 0.28, cy - r * 0.3, r * 0.08, cx, cy, r);
  disc.addColorStop(0, '#FFFDF0');
  disc.addColorStop(0.55, '#FFD55A');
  disc.addColorStop(1, '#FFB53E');
  ctx.fillStyle = disc;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 246, 214, 0.5)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(cx, cy, r - 0.5, 0, Math.PI * 2);
  ctx.stroke();
}

/** World 1-5 setting sun: amber-coral, larger, low over the ridge, peach haze. */
function settingSun(ctx: Ctx, cx: number, cy: number, r: number) {
  ring(ctx, cx, cy, r * 2.8, '255, 168, 122', 0.09);
  ring(ctx, cx, cy, r * 2.0, '255, 178, 126', 0.14);
  ring(ctx, cx, cy, r * 1.4, '255, 196, 138', 0.2);
  const disc = ctx.createRadialGradient(cx - r * 0.2, cy - r * 0.24, r * 0.1, cx, cy, r);
  disc.addColorStop(0, '#FFF3D6');
  disc.addColorStop(0.42, '#FFC98A');
  disc.addColorStop(0.78, '#FF9E76');
  disc.addColorStop(1, '#F47C6B');
  ctx.fillStyle = disc;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();
  // Retro haze bands settling across the lower disc, like a sun touching the sea.
  ctx.fillStyle = 'rgba(244, 190, 140, 0.22)';
  for (let i = 0; i < 3; i++) ctx.fillRect(cx - r, cy + r * (0.12 + i * 0.26), r * 2, 2 + i * 1.5);
}

function moon(ctx: Ctx, cx: number, cy: number, r: number, color: string) {
  ring(ctx, cx, cy, r * 2.2, '245, 198, 122', 0.1);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(180, 138, 74, 0.32)';
  ctx.beginPath();
  ctx.arc(cx - r * 0.3, cy - r * 0.18, r * 0.24, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(cx + r * 0.28, cy + r * 0.3, r * 0.16, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#FFF3CE';
  ctx.beginPath();
  ctx.arc(cx + r * 0.18, cy - r * 0.34, r * 0.1, 0, Math.PI * 2);
  ctx.fill();
}

function star(ctx: Ctx, item: Landmark, x: number, time: number) {
  const twinkle = 0.55 + 0.45 * Math.sin(time * 2 + item.x * 0.05);
  const cx = x + item.width / 2;
  const cy = item.y + item.height / 2;
  ctx.globalAlpha = twinkle;
  fill(ctx, item.color ?? '#FFF0C2', cx - 1, cy - item.height * 0.5, 2, item.height);
  fill(ctx, item.color ?? '#FFF0C2', cx - item.width * 0.5, cy - 1, item.width, 2);
  fill(ctx, '#FFFDF2', cx - 2, cy - 2, 4, 4);
  ctx.globalAlpha = 1;
}

/** Background starlight only: sun, moon, stars — always behind clouds and skyline. */
export function drawCelestial(ctx: Ctx, level: WorldLevel, cameraX: number, width: number, height: number, time: number) {
  if (level.id === 'engine-room' || level.id === 'showcase' || level.id === 'beyond') {
    const count = level.id === 'showcase' ? 14 : level.id === 'engine-room' ? 32 : 22;
    for (let i = 0; i < count; i++) {
      const x = ((i * 137.3 - cameraX * 0.08 + time * 2) % (width + 40) + width + 40) % (width + 40) - 20;
      const y = 26 + hash(i * 3.1 + level.width) * height * 0.42;
      const twinkle = 0.25 + 0.55 * Math.abs(Math.sin(time * (0.7 + hash(i) * 1.4) + i));
      ctx.globalAlpha = twinkle;
      const size = i % 6 === 0 ? 3 : 2;
      fill(ctx, level.id === 'showcase' ? '#F4E3B0' : '#DCEAF2', x, y, size, size);
    }
    ctx.globalAlpha = 1;
  }
  for (const item of level.landmarks) {
    if (item.kind !== 'sun' && item.kind !== 'moon' && item.kind !== 'star') continue;
    const x = item.x - cameraX * 0.45;
    if (x + item.width < -80 || x > width + 80) continue;
    const cx = x + item.width / 2;
    const cy = item.y + item.height / 2;
    const r = Math.min(item.width, item.height) / 2;
    if (item.kind === 'sun' && level.id === 'beyond') settingSun(ctx, cx, cy, r);
    else if (item.kind === 'sun') morningSun(ctx, cx, cy, r, time);
    else if (item.kind === 'moon') moon(ctx, cx, cy, r, item.color ?? '#FFE3A1');
    else star(ctx, item, x, time);
  }
}

/** Clouds drift in front of the sun: plane three of the back-to-front order. */
export function drawCloudLayer(ctx: Ctx, level: WorldLevel, cameraX: number, width: number, time: number) {
  if (level.id === 'origin') {
    // Two depths of cumulus, every one of them in constant motion. Nothing is
    // world-anchored, so no cloud can hang frozen beneath the title.
    for (const [count, depth, speed, yBase, gap, small] of [[10, 0.12, 2.2, 42, 38, true], [7, 0.2, 3.4, 84, 52, false]] as const) {
      const span = width + 240;
      for (let i = 0; i < count; i++) {
        const x = ((i * 291 - cameraX * depth + time * speed) % span + span) % span - 100;
        const y = yBase + (i % 3) * gap + (hash(i * 5.3 + depth * 7) - 0.5) * 22;
        if (!drawTile(ctx, 'cloud-left', x, y, time)) {
          fill(ctx, '#FFF8E7', x, y + 8, 74, 15);
          fill(ctx, '#FFF8E7', x + 18, y, 48, 22);
          continue;
        }
        drawTile(ctx, 'cloud-middle', x + 16, y, time); drawTile(ctx, 'cloud-right', x + 32, y, time);
        if (small) continue;
        drawTile(ctx, 'cloud-bottom-left', x, y + 16, time); drawTile(ctx, 'cloud-bottom-middle', x + 16, y + 16, time); drawTile(ctx, 'cloud-bottom-right', x + 32, y + 16, time);
      }
    }
  }
  if (level.id === 'beyond') {
    // Warm twilight bands slipping across the setting sun at a slower depth.
    const span = width + 700;
    for (let i = 0; i < 6; i++) {
      const x = ((i * 430 - cameraX * 0.62 + time * (5 + (i % 3) * 2)) % span + span) % span - 350;
      const y = 296 + (i % 3) * 26 + (i > 2 ? 44 : 0);
      const w = 150 + (i % 4) * 46;
      ctx.globalAlpha = 0.32;
      fill(ctx, i % 2 ? '#F7C79A' : '#E8998A', x, y + 8, w, 7);
      fill(ctx, i % 2 ? '#FBD9B4' : '#F0AE9A', x + w * 0.16, y + 3, w * 0.62, 7);
      fill(ctx, '#FFE6C4', x + w * 0.3, y, w * 0.4, 5);
      ctx.globalAlpha = 1;
    }
    ctx.fillStyle = 'rgba(255, 183, 140, 0.10)';
    ctx.fillRect(0, 380, width, 110);
  }
}
