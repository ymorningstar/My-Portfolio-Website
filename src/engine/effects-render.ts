import { levels, type WorldLevel } from '../data/levels';
import type { Locale } from '../data/types';
import type { PhysicsSnapshot } from './physics';
import { pixelLabel } from './world-effects';

export interface GameInteraction { id: string; contentKey: string; kind: 'chess' }

const overlapsRect = (x: number, y: number, item: { x: number; y: number; width: number; height: number }, pad = 0) =>
  x >= item.x - pad && x <= item.x + item.width + pad && y >= item.y - pad && y <= item.y + item.height + pad;

export function interactionAt(snapshot: PhysicsSnapshot, x: number, y: number): GameInteraction | null {
  const level = levels[snapshot.currentBiomeIndex];
  const chess = level.triggers.find((item) => item.kind === 'chess' && overlapsRect(x, y, item, 34));
  return chess ? { id: chess.id, contentKey: chess.contentKey, kind: 'chess' } : null;
}

export function chestHitAt(snapshot: PhysicsSnapshot, x: number, y: number): boolean {
  const level = levels[snapshot.currentBiomeIndex];
  if (level.id !== 'underground') return false;
  const chest = level.landmarks.find((item) => item.kind === 'chest');
  return Boolean(chest && overlapsRect(x, y, chest, 40));
}

/** Detects taps on any World 1-3 CRT console monitor or the Stacked Hacker CRT Desk (for the 3-tap CRT Mode Easter Egg). */
export function crtHitAt(snapshot: PhysicsSnapshot, x: number, y: number): boolean {
  const level = levels[snapshot.currentBiomeIndex];
  if (level.id !== 'underground') return false;
  const gY = level.groundY;
  // Stacked Hacker CRT Desk at x = 2300
  if (Math.abs(x - 2300) <= 78 && y >= gY - 135 && y <= gY + 12) return true;
  // 4 CRT security consoles in World 1-3 (screen sits at groundY - 275 .. groundY - 110, width 246)
  for (const tr of level.triggers) {
    if (tr.id === 'security-credentials') continue;
    const cx = tr.x + tr.width / 2;
    if (Math.abs(x - cx) <= 126 && y >= gY - 280 && y <= gY - 96) return true;
  }
  return false;
}

/** Raycast straight down from player center X to exact support surface below feet. */
export function raycastGroundY(level: WorldLevel, centerX: number, feetY: number): number {
  let surfaceY = level.groundY;
  for (const block of level.blocks) {
    if (block.kind === 'coin') continue;
    if (centerX >= block.x && centerX <= block.x + block.width && block.y >= feetY - 2 && block.y < surfaceY) {
      surfaceY = block.y;
    }
  }
  for (const pipe of level.pipes) {
    if (centerX >= pipe.x && centerX <= pipe.x + pipe.width && pipe.y >= feetY - 2 && pipe.y < surfaceY) {
      surfaceY = pipe.y;
    }
  }
  if (level.entryPipe) {
    const ep = level.entryPipe;
    if (centerX >= ep.x && centerX <= ep.x + ep.width && ep.y >= feetY - 2 && ep.y < surfaceY) {
      surfaceY = ep.y;
    }
  }
  return surfaceY;
}

type Ctx = CanvasRenderingContext2D;
export interface Spark { x: number; y: number; vx: number; vy: number; born: number; color: string; life: number; size?: number; streak?: boolean; alpha?: number }
export interface Floater { x: number; y: number; text: string; born: number; life: number; color: string; note: boolean }
const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));
const SCALE = 240 / 640;

/**
 * Draws floating stat/coin badges (`filter === 'text'`) or rising violin pixel notes (`filter === 'notes'`).
 * Separating notes allows violin notes to render IN FRONT of Youssif's sprite.
 */
export function drawFloaters(
  ctx: Ctx,
  items: readonly Floater[],
  cameraX: number,
  elapsed: number,
  locale: Locale,
  filter: 'all' | 'text' | 'notes' = 'all',
) {
  for (const item of items) {
    if (filter === 'text' && item.note) continue;
    if (filter === 'notes' && !item.note) continue;
    const age = elapsed - item.born;
    if (item.note) {
      const x = item.x - cameraX + Math.sin(age * 2.8 + item.born * 2) * 8;
      const y = item.y - age * 28;
      const grow = Math.min(age / 0.22, 1);
      const alpha = Math.min(age / 0.18, 1) * clamp((item.life - age) / 0.75, 0, 1);
      ctx.globalAlpha = alpha;
      const doubleNote = Math.floor(item.born * 10) % 2 === 0;
      const rx = Math.round(x);
      const ry = Math.round(y);
      const g = Math.max(0.48, grow * 0.8);
      // Dark pixel outline for clear legibility against both dusk sky & dark leather jacket
      const paintNote = (ox: number, oy: number, color: string) => {
        ctx.fillStyle = color;
        if (doubleNote) {
          ctx.fillRect(Math.round(rx + ox + 4 * g), Math.round(ry + oy - 13 * g), Math.max(2, Math.round(2 * g)), Math.round(13 * g));
          ctx.fillRect(Math.round(rx + ox + 12 * g), Math.round(ry + oy - 15 * g), Math.max(2, Math.round(2 * g)), Math.round(13 * g));
          ctx.fillRect(Math.round(rx + ox + 4 * g), Math.round(ry + oy - 15 * g), Math.round(10 * g), Math.max(2, Math.round(2.5 * g)));
          ctx.fillRect(Math.round(rx + ox), Math.round(ry + oy - 3 * g), Math.round(6 * g), Math.round(4 * g));
          ctx.fillRect(Math.round(rx + ox + 8 * g), Math.round(ry + oy - 5 * g), Math.round(6 * g), Math.round(4 * g));
        } else {
          ctx.fillRect(Math.round(rx + ox + 4 * g), Math.round(ry + oy - 13 * g), Math.max(2, Math.round(2.5 * g)), Math.round(13 * g));
          ctx.fillRect(Math.round(rx + ox + 6 * g), Math.round(ry + oy - 13 * g), Math.round(6 * g), Math.max(2, Math.round(2.5 * g)));
          ctx.fillRect(Math.round(rx + ox + 10 * g), Math.round(ry + oy - 10 * g), Math.round(2.5 * g), Math.round(2.5 * g));
          ctx.fillRect(Math.round(rx + ox), Math.round(ry + oy - 3 * g), Math.round(6 * g), Math.round(4 * g));
        }
      };
      paintNote(1, 1, 'rgba(18, 12, 22, 0.78)');
      paintNote(0, 0, item.color);
    } else {
      const rise = 52 * (1 - Math.pow(1 - Math.min(age / 0.45, 1), 3));
      const alpha = clamp((item.life - age) / 0.55, 0, 1);
      pixelLabel(ctx, item.text, item.x - cameraX, item.y - rise, item.color, 8, locale, alpha);
    }
  }
  ctx.globalAlpha = 1;
}

/** Generates the celebratory emerald & golden burst when the World 1-3 treasure chest opens. */
export function openChestSparks(chestX: number, chestY: number, chestW: number, elapsed: number): Spark[] {
  const cx = chestX + chestW / 2;
  const cy = chestY + 20;
  const colors = ['#FFF8DC', '#FFE38E', '#FFD25A', '#F5B841', '#A7F3D0'];
  return Array.from({ length: 22 }, (_, i) => {
    const angle = -Math.PI * 0.92 + (i / 21) * Math.PI * 0.84;
    const speed = 55 + (i % 5) * 22;
    return {
      x: cx + ((i % 5) - 2) * 5,
      y: cy,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 35,
      born: elapsed,
      color: colors[i % colors.length] ?? '#FFE38E',
      life: 0.95 + (i % 3) * 0.12,
    };
  });
}

/** Firework shards & running speed-dust trails; all coordinates snap cleanly to the pixel grid. */
export function drawParticles(ctx: Ctx, items: readonly Spark[], cameraX: number, elapsed: number) {
  for (const p of items) {
    const age = elapsed - p.born;
    const progress = Math.min(1, age / p.life);
    const x = p.x + p.vx * age;
    const y = p.y + p.vy * age + (p.streak ? 16 : 90) * age * age;
    const firework = p.life > 1;
    const baseSize = p.size ?? (firework ? 4 : 3);
    const fade = (1 - progress) * (p.alpha ?? 1);
    ctx.fillStyle = p.color;
    if (firework) {
      ctx.globalAlpha = Math.max(0, fade * 0.34);
      ctx.fillRect(Math.round((x - p.vx * 0.045 - cameraX) * SCALE), Math.round((y - p.vy * 0.045) * SCALE), 2, 2);
    }
    ctx.globalAlpha = Math.max(0, fade);
    if (p.streak) {
      const w = Math.max(2, Math.round(baseSize * (1 - progress * 0.45)));
      ctx.fillRect(Math.round((x - cameraX) * SCALE), Math.round(y * SCALE), w, 2);
    } else {
      const s = progress > 0.68 ? Math.max(2, baseSize - 1) : baseSize;
      ctx.fillRect(Math.round((x - cameraX) * SCALE), Math.round(y * SCALE), s, s);
    }
  }
  ctx.globalAlpha = 1;
}
