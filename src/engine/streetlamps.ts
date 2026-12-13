import type { WorldLevel } from '../data/levels';

type Ctx = CanvasRenderingContext2D;
const px = (n: number) => Math.round(n);
const fill = (ctx: Ctx, color: string, x: number, y: number, w: number, h: number) => {
  ctx.fillStyle = color;
  ctx.fillRect(px(x), px(y), px(w), px(h));
};
const visible = (x: number, w: number, width: number, pad = 120) => x + w >= -pad && x <= width + pad;

interface LampStyle {
  pole: string;
  trim: string;
  housing: string;
  bulb: string;
  core: string;
  cone: string;
  halo: string;
  spacing: number;
  offset: number;
  height: number;
}

const LAMP_STYLES: Record<string, LampStyle> = {
  origin: {
    pole: '#3D2E28', trim: '#7A5D47', housing: '#563D2E', bulb: '#FFD878', core: '#FFF5D0',
    cone: '255, 226, 146', halo: '255, 214, 128', spacing: 780, offset: 480, height: 118,
  },
  'engine-room': {
    pole: '#183240', trim: '#468A96', housing: '#0E2430', bulb: '#7FE8E8', core: '#E4FFFF',
    cone: '126, 234, 236', halo: '100, 224, 232', spacing: 780, offset: 520, height: 126,
  },
  underground: {
    pole: '#1B2C28', trim: '#467465', housing: '#13221F', bulb: '#6EE7B7', core: '#E0FFF2',
    cone: '110, 231, 183', halo: '52, 211, 153', spacing: 760, offset: 540, height: 116,
  },
  showcase: {
    pole: '#2D2144', trim: '#D6AE52', housing: '#4A3466', bulb: '#FDE08D', core: '#FFF8D8',
    cone: '248, 210, 114', halo: '244, 201, 93', spacing: 760, offset: 560, height: 126,
  },
  beyond: {
    pole: '#2B2832', trim: '#6B5A4E', housing: '#493526', bulb: '#F7C86E', core: '#FFF1C4',
    cone: '255, 212, 138', halo: '255, 198, 120', spacing: 760, offset: 460, height: 120,
  },
};

/** Grounded pixel streetlamps across ALL 5 worlds with soft volumetric light cones (matching car headlights). */
export function drawStreetlamps(ctx: Ctx, level: WorldLevel, cameraX: number, width: number, time: number) {
  const s = LAMP_STYLES[level.id] ?? LAMP_STYLES.beyond!;
  const base = level.groundY;
  const first = Math.floor((cameraX - s.offset - 120) / s.spacing);
  const last = Math.ceil((cameraX + width - s.offset + 120) / s.spacing);

  const maxWorldX = level.id === 'beyond' ? Math.min(level.width - 360, 6960) : level.width - 360;
  for (let i = first; i <= last; i++) {
    const worldX = i * s.spacing + s.offset;
    if (worldX < 280 || worldX > maxWorldX) continue;
    const x = worldX - cameraX;
    if (!visible(x, 40, width, 120)) continue;
    const topY = base - s.height;
    const flicker = 0.9 + 0.1 * Math.sin(time * 3.1 + i * 2.3);
    const lx = x + 15;
    const ly = topY + 12;

    // 1. Soft volumetric downward light cone (same clean polygon technique as World 1-5 car headlights)
    const coneGrad = ctx.createLinearGradient(0, ly, 0, base);
    coneGrad.addColorStop(0, `rgba(${s.cone}, ${0.2 * flicker})`);
    coneGrad.addColorStop(0.55, `rgba(${s.cone}, ${0.09 * flicker})`);
    coneGrad.addColorStop(1, `rgba(${s.cone}, ${0.025 * flicker})`);
    ctx.fillStyle = coneGrad;
    ctx.beginPath();
    ctx.moveTo(px(lx - 4), px(ly + 2));
    ctx.lineTo(px(lx + 5), px(ly + 2));
    ctx.lineTo(px(lx + 46), px(base));
    ctx.lineTo(px(lx - 45), px(base));
    ctx.closePath();
    ctx.fill();

    // 2. Ground light pool
    ctx.fillStyle = `rgba(${s.cone}, ${0.13 * flicker})`;
    ctx.beginPath();
    ctx.ellipse(px(lx), px(base - 1), 44, 5, 0, 0, Math.PI * 2);
    ctx.fill();

    // 3. Soft radial halo right around the lantern bulb
    const halo = ctx.createRadialGradient(lx, ly, 2, lx, ly, 42);
    halo.addColorStop(0, `rgba(${s.halo}, ${0.28 * flicker})`);
    halo.addColorStop(1, `rgba(${s.halo}, 0)`);
    ctx.fillStyle = halo;
    ctx.fillRect(px(lx - 42), px(ly - 42), 84, 84);

    // 4. Grounded cast-iron plinth, fluted pole, scroll bracket & lantern housing
    fill(ctx, s.pole, x - 3, base - 10, 12, 10);
    fill(ctx, s.trim, x - 2, base - 10, 4, 2);
    fill(ctx, s.pole, x + 1, topY, 5, s.height - 10);
    fill(ctx, s.trim, x + 2, topY + 2, 1, s.height - 14);
    fill(ctx, s.trim, x - 1, topY + 24, 9, 3);
    fill(ctx, s.pole, x + 1, topY - 4, 16, 4);
    fill(ctx, s.trim, x + 2, topY - 4, 14, 1);
    fill(ctx, s.pole, x + 6, topY, 3, 6);
    fill(ctx, s.pole, x + 13, topY, 4, 6);
    fill(ctx, s.housing, lx - 7, ly - 8, 15, 3);
    fill(ctx, s.trim, lx - 4, ly - 10, 9, 2);
    fill(ctx, s.housing, lx - 5, ly - 5, 11, 13);
    fill(ctx, s.bulb, lx - 3, ly - 3, 7, 9);
    fill(ctx, s.core, lx - 2, ly - 2, 4, 5);
    fill(ctx, s.housing, lx - 4, ly + 8, 9, 2);
  }
}
