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

/** Multi-stop atmospheric gradient per world; hues follow each fixed palette. */
const SKY_STOPS: Record<string, readonly (readonly [number, string])[]> = {
  // 1-1: warm Cairo sunrise — periwinkle zenith into rose-pink, apricot-orange, and golden horizon glow.
  origin: [
    [0, '#4B74C8'],
    [0.24, '#8A7AB8'],
    [0.44, '#C97FA6'],
    [0.65, '#F39B6D'],
    [0.83, '#FFD08A'],
    [1, '#FFE9B8'],
  ],
  // 1-2: deep luminous midnight indigo, crisp air above a cyan-teal horizon.
  'engine-room': [[0, '#04081A'], [0.36, '#0A1530'], [0.68, '#112C48'], [1, '#1A4A54']],
  // 1-3: rich dark-teal NES cyber vault.
  underground: [[0, '#04090A'], [0.42, '#081416'], [0.76, '#0C1F1E'], [1, '#123029']],
  // 1-4: royal twilight with a low golden bloom over the gallery.
  showcase: [[0, '#0C0822'], [0.4, '#161038'], [0.72, '#271C50'], [0.9, '#3D2B62'], [1, '#583E6E']],
  // 1-5: painterly golden hour, sun resting on the ridge.
  beyond: [[0, '#192544'], [0.28, '#343F6E'], [0.5, '#725173'], [0.7, '#B6726D'], [0.86, '#E89B6B'], [1, '#FAD09C']],
};

export function drawSkyGradient(ctx: Ctx, level: WorldLevel, width: number, height: number) {
  const sky = ctx.createLinearGradient(0, 0, 0, height);
  for (const [stop, color] of SKY_STOPS[level.id] ?? [[0, level.palette.sky], [1, level.palette.horizon]]) {
    sky.addColorStop(stop, color);
  }
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, width, height);
  // Subtle warm sunrise horizon bloom for World 1-1 so the Cairo skyline glows.
  if (level.id === 'origin') {
    const horizonGlow = ctx.createRadialGradient(width * 0.52, height * 0.78, 24, width * 0.52, height * 0.78, width * 0.75);
    horizonGlow.addColorStop(0, 'rgba(255, 224, 152, 0.28)');
    horizonGlow.addColorStop(0.55, 'rgba(243, 155, 109, 0.12)');
    horizonGlow.addColorStop(1, 'rgba(243, 155, 109, 0)');
    ctx.fillStyle = horizonGlow;
    ctx.fillRect(0, height * 0.25, width, height * 0.65);
  }
}

function ring(ctx: Ctx, cx: number, cy: number, radius: number, color: string, alpha: number) {
  const halo = ctx.createRadialGradient(cx, cy, radius * 0.45, cx, cy, radius);
  halo.addColorStop(0, `rgba(${color}, ${alpha})`);
  halo.addColorStop(1, `rgba(${color}, 0)`);
  ctx.fillStyle = halo;
  ctx.fillRect(cx - radius, cy - radius, radius * 2, radius * 2);
}

/** World 1-1 radiant golden-amber morning sun: ivory core, warm amber disc, bloom rings, slow light rays. */
function morningSun(ctx: Ctx, cx: number, cy: number, r: number, time: number) {
  ring(ctx, cx, cy, r * 3.1, '255, 198, 126', 0.11);
  ring(ctx, cx, cy, r * 2.15, '255, 212, 132', 0.16);
  ring(ctx, cx, cy, r * 1.45, '255, 228, 156', 0.24);
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(time * 0.04);
  ctx.fillStyle = 'rgba(255, 222, 148, 0.09)';
  for (let i = 0; i < 12; i++) {
    ctx.rotate(Math.PI / 6);
    ctx.beginPath();
    ctx.moveTo(r * 1.12, 0);
    ctx.lineTo(r * 2.05, r * 0.1);
    ctx.lineTo(r * 2.05, -r * 0.1);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
  const disc = ctx.createRadialGradient(cx - r * 0.24, cy - r * 0.28, r * 0.08, cx, cy, r);
  disc.addColorStop(0, '#FFFDF2');
  disc.addColorStop(0.45, '#FFE07A');
  disc.addColorStop(0.82, '#FFB347');
  disc.addColorStop(1, '#F28A3C');
  ctx.fillStyle = disc;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 248, 220, 0.6)';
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

/** Pixel-stepped sunlit sunrise cloud with ivory crest, apricot mid-body, and rose-violet belly. */
function drawSunlitCloud(ctx: Ctx, x: number, y: number, w: number, h: number, nearLayer: boolean) {
  const top = nearLayer ? '#FFF5DE' : '#FDE7C8';
  const mid = nearLayer ? '#FBCFA8' : '#F2B89F';
  const belly = nearLayer ? '#D6909C' : '#C3859E';
  const rim = '#FFFBF0';
  const u = Math.max(3, Math.round(h / 5));
  // Soft rose underbelly base
  fill(ctx, belly, x + u, y + h - u, w - u * 2, u);
  fill(ctx, mid, x, y + h - u * 2, w, u * 1.4);
  // Puffy pixel domes
  fill(ctx, mid, x + u * 2, y + u, w - u * 4, h - u * 2);
  fill(ctx, top, x + u * 3, y, w * 0.42, h - u * 2);
  fill(ctx, top, x + w * 0.46, y + u, w * 0.32, h - u * 2.5);
  // Crisp warm sunlit rim along the upper crown
  fill(ctx, rim, x + u * 4, y, w * 0.36, Math.max(2, Math.round(u * 0.6)));
  fill(ctx, rim, x + w * 0.5, y + u, w * 0.24, Math.max(2, Math.round(u * 0.5)));
  fill(ctx, top, x + u, y + h - u * 2, w * 0.28, Math.max(2, Math.round(u * 0.5)));
}

/** Background starlight only: sun, moon, stars — always behind clouds and skyline. */
export function drawCelestial(ctx: Ctx, level: WorldLevel, cameraX: number, width: number, height: number, time: number) {
  if (level.id === 'origin') {
    // Faint lingering morning stars high in the periwinkle zenith.
    for (let i = 0; i < 10; i++) {
      const x = ((i * 193.7 - cameraX * 0.04) % (width + 40) + width + 40) % (width + 40) - 20;
      const y = 18 + hash(i * 4.7) * height * 0.16;
      const twinkle = 0.14 + 0.26 * Math.abs(Math.sin(time * (0.6 + hash(i) * 0.8) + i));
      ctx.globalAlpha = twinkle;
      fill(ctx, '#FFF4DA', x, y, 2, 2);
    }
    ctx.globalAlpha = 1;
  }
  if (level.id === 'engine-room' || level.id === 'showcase' || level.id === 'beyond') {
    const count = level.id === 'showcase' ? 16 : level.id === 'engine-room' ? 32 : 22;
    for (let i = 0; i < count; i++) {
      const x = ((i * 137.3 - cameraX * 0.08 + time * 2) % (width + 40) + width + 40) % (width + 40) - 20;
      const y = 24 + hash(i * 3.1 + level.width) * height * 0.42;
      const twinkle = 0.25 + 0.55 * Math.abs(Math.sin(time * (0.7 + hash(i) * 1.4) + i));
      ctx.globalAlpha = twinkle;
      const size = i % 6 === 0 ? 3 : 2;
      fill(ctx, level.id === 'showcase' ? '#F4E3B0' : '#DCEAF2', x, y, size, size);
    }
    ctx.globalAlpha = 1;
  }
  for (const item of level.landmarks) {
    if (item.kind !== 'sun' && item.kind !== 'moon' && item.kind !== 'star') continue;
    const parallax = item.kind === 'sun' && level.id === 'origin' ? 0.14 : 0.35;
    const x = item.x - cameraX * parallax;
    if (x + item.width < -120 || x > width + 120) continue;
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
    // Two parallax depths of warm sunlit pixel clouds, always drifting gently.
    for (const [count, depth, speed, yBase, gap, nearLayer] of [
      [8, 0.09, 2.4, 46, 36, false],
      [6, 0.17, 4.0, 92, 46, true],
    ] as const) {
      const span = width + 320;
      for (let i = 0; i < count; i++) {
        const x = ((i * 277 - cameraX * depth + time * speed) % span + span) % span - 140;
        const y = yBase + (i % 3) * gap + (hash(i * 5.3 + depth * 7) - 0.5) * 20;
        const cw = (nearLayer ? 72 : 54) + Math.round(hash(i * 2.9) * 34);
        const ch = nearLayer ? 22 : 16;
        ctx.globalAlpha = nearLayer ? 0.92 : 0.72;
        drawSunlitCloud(ctx, x, y, cw, ch, nearLayer);
      }
    }
    ctx.globalAlpha = 1;
  }
  if (level.id === 'beyond') {
    // Warm twilight bands slipping across the setting sun at a slower depth.
    const span = width + 700;
    for (let i = 0; i < 6; i++) {
      const x = ((i * 430 - cameraX * 0.52 + time * (5 + (i % 3) * 2)) % span + span) % span - 350;
      const y = 278 + (i % 3) * 26 + (i > 2 ? 42 : 0);
      const w = 150 + (i % 4) * 46;
      ctx.globalAlpha = 0.34;
      fill(ctx, i % 2 ? '#F7C79A' : '#E8998A', x, y + 8, w, 7);
      fill(ctx, i % 2 ? '#FBD9B4' : '#F0AE9A', x + w * 0.16, y + 3, w * 0.62, 7);
      fill(ctx, '#FFE6C4', x + w * 0.3, y, w * 0.4, 5);
      ctx.globalAlpha = 1;
    }
    ctx.fillStyle = 'rgba(255, 183, 140, 0.10)';
    ctx.fillRect(0, 380, width, 110);
  }
}
