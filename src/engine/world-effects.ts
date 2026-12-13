import type { WorldLevel } from '../data/levels';
import type { Locale } from '../data/types';
import { getTranslation } from '../data/i18n';
import { drawWorldSigns } from './signs';

type Ctx = CanvasRenderingContext2D;

const box = (ctx: Ctx, color: string, x: number, y: number, w: number, h: number) => {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
};
const clamp01 = (value: number) => Math.max(0, Math.min(1, value));
const ease = (value: number) => { const t = clamp01(value); return t * t * (3 - 2 * t); };
/** Spring overshoot (~8%) that settles: towers rise past their mark, then recover. */
const easeOutBack = (value: number) => { const t = clamp01(value); const c = 1.70158; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };
/** 0 far away → 1 standing right there, with a smooth cinematic ramp. */
const near = (playerX: number, x: number, range = 520) => ease(1 - clamp01(Math.abs(playerX - x) / range));
const onScreen = (x: number, w: number, width: number, pad = 420) => x + w >= -pad && x <= width + pad;

function label(ctx: Ctx, value: string, x: number, y: number, color: string, size: number, locale: Locale, alpha = 1) {
  if (alpha <= 0.02) return;
  const ar = locale === 'ar';
  ctx.globalAlpha = alpha;
  ctx.direction = ar ? 'rtl' : 'ltr';
  ctx.font = ar
    ? `700 ${Math.round(size * 1.6)}px "Cairo", "IBM Plex Sans Arabic", sans-serif`
    : `${size}px "Press Start 2P", monospace`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#101218';
  ctx.fillText(value, Math.round(x + 1), Math.round(y + 1));
  ctx.fillStyle = color;
  ctx.fillText(value, Math.round(x), Math.round(y));
  ctx.direction = 'ltr';
  ctx.globalAlpha = 1;
}

// ---- World 1-1: glowing language coins -------------------------------------

function originFx(ctx: Ctx, level: WorldLevel, cameraX: number, width: number, time: number, t: ReturnType<typeof getTranslation>, locale: Locale, used: readonly string[]) {
  for (const block of level.blocks) {
    if (!block.contentKey?.startsWith('langs.') || used.includes(block.id)) continue;
    const x = block.x - cameraX;
    if (!onScreen(x, block.width, width, 120)) continue;
    const pulse = 0.55 + 0.45 * Math.sin(time * 4 + block.x);
    box(ctx, `rgba(255, 233, 168, ${0.18 * pulse})`, x - 8, block.y - 8, block.width + 16, block.height + 16);
    label(ctx, t.langs[block.contentKey.slice(6) as keyof typeof t.langs] ?? '', x + block.width / 2, block.y - 16, '#FFE9A8', 6, locale, 0.95);
  }
}

// ---- World 1-2: rising skill towers + neural constellations ----------------

const TOWERS: readonly { id: string; key: 'ai' | 'fullstack' | 'devops'; color: string }[] = [
  { id: 'engine-ai', key: 'ai', color: '#F59E0B' },
  { id: 'engine-fullstack', key: 'fullstack', color: '#48C6C8' },
  { id: 'engine-shipping', key: 'devops', color: '#F59E0B' },
];
const TOWER_HEIGHTS = [96, 148, 196, 152, 116];

function engineFx(ctx: Ctx, level: WorldLevel, cameraX: number, width: number, time: number, playerX: number) {
  for (const tower of TOWERS) {
    const trigger = level.triggers.find((item) => item.id === tower.id);
    if (!trigger) continue;
    const centerX = trigger.x + trigger.width / 2 - cameraX;
    if (!onScreen(centerX - 150, 300, width)) continue;
    const raw = 1 - clamp01(Math.abs(playerX - (trigger.x + trigger.width / 2)) / 620);
    const rise = easeOutBack(raw);
    if (rise > 0.05) {
      const nodes = Array.from({ length: 7 }, (_, i) => ({
        nx: centerX - 120 + ((i * 53) % 240),
        ny: trigger.y - 60 + ((i * 37) % 90),
      }));
      ctx.save();
      ctx.globalAlpha = 0.4 * rise;
      ctx.strokeStyle = tower.color;
      ctx.lineWidth = 1;
      ctx.setLineDash([4, 6]);
      ctx.lineDashOffset = -time * 18;
      ctx.beginPath();
      nodes.forEach((node, i) => (i ? ctx.lineTo(node.nx, node.ny) : ctx.moveTo(node.nx, node.ny)));
      ctx.stroke();
      ctx.setLineDash([]);
      nodes.forEach((node, i) => {
        const glow = 0.5 + 0.5 * Math.sin(time * 3 + i * 1.7);
        box(ctx, tower.color, node.nx - 2, node.ny - 2, 4, 4);
        box(ctx, '#FFF7DC', node.nx - 1, node.ny - 1, 2, 2 * glow > 1 ? 2 : 1);
      });
      ctx.restore();
    }
    for (let i = 0; i < 5; i++) {
      const px = centerX - 68 + i * 34;
      const height = TOWER_HEIGHTS[i] * rise;
      box(ctx, '#0E1B22', px, 520 - height, 24, height);
      box(ctx, tower.color, px + 2, 520 - height, 20, Math.max(2, height));
      box(ctx, '#0B151B', px + 5, 520 - height + 4, 14, Math.max(0, height - 8));
      for (let ly = 520 - 16; ly > 520 - height; ly -= 18) {
        const lit = 0.35 + 0.65 * Math.max(0, Math.sin(time * 3.2 + i * 1.3 + ly * 0.05));
        box(ctx, `rgba(253, 230, 138, ${lit * rise})`, px + 8, ly, 8, 4);
      }
    }
  }
}

// ---- World 1-3: interactive treasure chest golden glint --------------------

function undergroundFx(ctx: Ctx, level: WorldLevel, cameraX: number, width: number, time: number, chestOpen: number) {
  const chest = level.landmarks.find((item) => item.kind === 'chest');
  if (!chest) return;
  const x = chest.x - cameraX;
  if (!onScreen(x, chest.width, width, 180)) return;
  // Closed chest: subtle inviting golden aura & periodic glint; open chest: radiant golden light spill!
  const cx = x + chest.width / 2;
  const cy = chest.y + chest.height * 0.45;
  const auraR = chestOpen > 0.1 ? 68 : 42;
  const auraAlpha = chestOpen > 0.1 ? 0.28 * chestOpen : 0.14 * (0.6 + 0.4 * Math.sin(time * 2.6));
  const halo = ctx.createRadialGradient(cx, cy, 4, cx, cy, auraR);
  halo.addColorStop(0, `rgba(255, 224, 130, ${auraAlpha})`);
  halo.addColorStop(1, 'rgba(255, 224, 130, 0)');
  ctx.fillStyle = halo;
  ctx.fillRect(Math.round(cx - auraR), Math.round(cy - auraR), auraR * 2, auraR * 2);

  // Soft golden glint stars shimmering above the closed or open chest
  const sparkleCount = chestOpen > 0.1 ? 5 : 3;
  for (let i = 0; i < sparkleCount; i++) {
    const phase = (time * 0.85 + i * (1 / sparkleCount)) % 1;
    const sx = x + chest.width * (0.15 + (0.7 * i) / Math.max(1, sparkleCount - 1)) + Math.sin(time * 2.2 + i) * 5;
    const sy = chest.y + 18 - phase * (chestOpen > 0.1 ? 52 : 28);
    const size = 2 + 4 * Math.sin(phase * Math.PI);
    const alpha = (chestOpen > 0.1 ? 0.95 : 0.65) * Math.sin(phase * Math.PI);
    box(ctx, `rgba(255, 240, 190, ${alpha})`, sx - size / 2, sy - 1, size, 2);
    box(ctx, `rgba(255, 240, 190, ${alpha})`, sx - 1, sy - size / 2, 2, size);
  }
}

// ---- World 1-4: portal floor pads, spotlight beams -------------------------

function showcaseFx(ctx: Ctx, level: WorldLevel, cameraX: number, width: number, time: number, playerX: number) {
  for (const item of level.landmarks) {
    if (item.kind !== 'portal') continue;
    const x = item.x - cameraX;
    if (!onScreen(x, item.width, width, 260)) continue;
    const active = near(playerX, item.x + item.width / 2, 240);
    const accent = item.color ?? '#F4C95D';
    box(ctx, '#211A3D', x - 18, 514, item.width + 36, 6);
    box(ctx, '#4E3C68', x - 12, 508, item.width + 24, 6);
    box(ctx, '#8E744A', x - 12, 508, item.width + 24, 2);
    box(ctx, 'rgba(16, 14, 40, 0.8)', x - 14, 520 - 6, item.width + 28, 6);
    box(ctx, accent, x - 14, 520 - 6, item.width + 28, 2);
    if (active > 0.03) {
      const breathe = 0.8 + 0.05 * Math.sin(time * 2.4 + item.x);
      const beamH = (200 + item.height) * active;
      const topY = 520 - 6 - beamH;
      box(ctx, `rgba(244, 201, 93, ${0.10 * active})`, x + item.width * (1 - breathe) / 2, topY, item.width * breathe, beamH);
      box(ctx, `rgba(125, 211, 252, ${0.14 * active})`, x + item.width * 0.2, topY, item.width * 0.6, beamH);
      box(ctx, `rgba(255, 244, 194, ${0.5 * active})`, x - 14, 520 - 6, item.width + 28, 6);
    }
  }
}

// ---- World 1-5: projector cone, car gleams, chess monument -----------------

function beyondFx(ctx: Ctx, level: WorldLevel, cameraX: number, width: number, time: number, playerX: number) {
  const cinema = level.landmarks.find((item) => item.kind === 'cinema');
  if (cinema) {
    const x = cinema.x - cameraX;
    if (onScreen(x, cinema.width, width, 300)) {
      const flicker = 0.82 + 0.18 * Math.sin(time * 17) * Math.sin(time * 5.3);
      const pxp = x + 34;
      const pyp = cinema.y + 158;
      ctx.fillStyle = `rgba(255, 233, 176, ${0.16 * flicker})`;
      ctx.beginPath();
      ctx.moveTo(pxp, pyp - 8);
      ctx.lineTo(pxp + cinema.width - 70, cinema.y + 62);
      ctx.lineTo(pxp + cinema.width - 70, cinema.y + 140);
      ctx.lineTo(pxp, pyp + 8);
      ctx.fill();
      box(ctx, 'rgba(255, 226, 150, 0.7)', pxp - 6, pyp - 10, 10, 20);
      box(ctx, '#302A29', pxp - 1, pyp + 10, 3, 38);
      box(ctx, '#302A29', pxp - 18, 516, 38, 4);
      for (let leg = 0; leg < 4; leg++) {
        box(ctx, '#4B3E34', pxp - 3 - leg * 4, pyp + 20 + leg * 8, 4, 9);
        box(ctx, '#4B3E34', pxp + 2 + leg * 4, pyp + 20 + leg * 8, 4, 9);
      }
    }
  }
  for (const item of level.landmarks) {
    if (item.kind !== 'car') continue;
    const x = item.x - cameraX;
    if (!onScreen(x, item.width, width, 220)) continue;
    const active = near(playerX, item.x + item.width / 2, 250);
    if (active > 0.03) {
      const hx = x + item.width - 16;
      const hy = item.y + item.height - 30;
      const pulse = 0.65 + 0.35 * Math.sin(time * 5 + item.x);
      box(ctx, `rgba(255, 243, 196, ${0.85 * active * pulse})`, hx - 3, hy - 3, 7, 7);
      ctx.fillStyle = `rgba(255, 243, 196, ${0.10 * active})`;
      ctx.beginPath();
      ctx.moveTo(hx, hy - 4);
      ctx.lineTo(hx + 74, hy - 26);
      ctx.lineTo(hx + 74, hy + 26);
      ctx.lineTo(hx, hy + 4);
      ctx.fill();
    }
  }
  const chess = level.triggers.find((item) => item.id === 'beyond-chess-rating');
  if (chess) {
    const x = chess.x - cameraX;
    if (onScreen(x, chess.width, width, 200)) {
      const cx = x + chess.width / 2;
      const baseY = 520;
      const wake = 0.35 + 0.65 * near(playerX, chess.x + chess.width / 2, 420);
      box(ctx, '#3A3226', cx - 52, baseY - 22, 104, 22);
      box(ctx, '#5C4E33', cx - 40, baseY - 16, 80, 6);
      box(ctx, '#8C6B35', cx - 20, baseY - 92, 40, 70);
      box(ctx, '#B08A42', cx - 14, baseY - 86, 28, 58);
      box(ctx, '#D6AD53', cx - 26, baseY - 116, 52, 26);
      box(ctx, '#D6AD53', cx - 7, baseY - 138, 14, 24);
      box(ctx, '#D6AD53', cx - 17, baseY - 146, 34, 10);
      box(ctx, '#D6AD53', cx - 4, baseY - 158, 8, 14);
      box(ctx, '#F7E6A7', cx - 2, baseY - 154, 4, 6);
      const shine = 0.5 + 0.5 * Math.sin(time * 2.6);
      box(ctx, `rgba(255, 241, 180, ${0.75 * shine * wake})`, cx - 4, baseY - 160, 8, 3);
    }
  }

  // Diegetic bobbing pixel "♘ ?" hint bubble above the Golden Chess Knight when Youssif approaches
  const knight = level.landmarks.find((item) => item.kind === 'knight');
  if (knight) {
    const knightCx = knight.x + knight.width / 2;
    const kx = knightCx - cameraX;
    const proximity = near(playerX, knightCx, 340);
    if (proximity > 0.06 && onScreen(kx - 40, 80, width, 100)) {
      const bob = Math.round(Math.sin(time * 3.8) * 4);
      const bx = Math.round(kx);
      const by = Math.round(knight.y - 44 + bob);
      const bw = 46;
      const bh = 24;
      ctx.save();
      ctx.globalAlpha = Math.min(1, proximity * 1.25);
      // Warm soft glow behind the hint bubble
      const glow = ctx.createRadialGradient(bx, by, 3, bx, by, 34);
      glow.addColorStop(0, 'rgba(255, 226, 138, 0.34)');
      glow.addColorStop(1, 'rgba(255, 226, 138, 0)');
      ctx.fillStyle = glow;
      ctx.fillRect(bx - 34, by - 34, 68, 68);
      // Pixel speech bubble shadow, border, parchment fill & downward pointer tail
      box(ctx, 'rgba(10, 12, 18, 0.45)', bx - bw / 2 + 2, by - bh / 2 + 2, bw, bh);
      box(ctx, '#382518', bx - bw / 2, by - bh / 2, bw, bh);
      box(ctx, '#FFF4D4', bx - bw / 2 + 2, by - bh / 2 + 2, bw - 4, bh - 4);
      box(ctx, '#FFE196', bx - bw / 2 + 2, by + bh / 2 - 5, bw - 4, 3);
      // Pointer triangle
      box(ctx, '#382518', bx - 4, by + bh / 2, 8, 4);
      box(ctx, '#382518', bx - 2, by + bh / 2 + 4, 4, 2);
      box(ctx, '#FFF4D4', bx - 2, by + bh / 2 - 1, 4, 4);
      // Crisp "♘ ?" glyph inside bubble
      ctx.direction = 'ltr';
      ctx.font = '700 13px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#3B2514';
      ctx.fillText('♘ ?', bx, by + 0.5);
      ctx.restore();
    }
  }
}

/** Shared pixel label, also used for floating stat badges in GameCanvas. */
export { label as pixelLabel };

/** Proximity-driven, per-world cinematic props. Drawn after static scenery. */
export function drawWorldEffects(
  ctx: Ctx,
  level: WorldLevel,
  cameraX: number,
  width: number,
  time: number,
  playerX: number,
  used: readonly string[],
  locale: Locale,
  chestOpen = 0,
) {
  const t = getTranslation(locale);
  switch (level.id) {
    case 'origin': originFx(ctx, level, cameraX, width, time, t, locale, used); break;
    case 'engine-room': engineFx(ctx, level, cameraX, width, time, playerX); break;
    case 'underground': undergroundFx(ctx, level, cameraX, width, time, chestOpen); break;
    case 'showcase': showcaseFx(ctx, level, cameraX, width, time, playerX); break;
    case 'beyond': beyondFx(ctx, level, cameraX, width, time, playerX); break;
  }
  drawWorldSigns(ctx, level, cameraX, width, time, locale, playerX, chestOpen);
}
