import type { Locale } from '../data/types';
import { pixelLabel } from './world-effects';

type Ctx = CanvasRenderingContext2D;
export interface Spark { x: number; y: number; vx: number; vy: number; born: number; color: string; life: number }
export interface Floater { x: number; y: number; text: string; born: number; life: number; color: string; note: boolean }
const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));
const SCALE = 240 / 640;

export function drawFloaters(ctx: Ctx, items: readonly Floater[], cameraX: number, elapsed: number, locale: Locale) {
  for (const item of items) {
    const age = elapsed - item.born;
    if (item.note) {
      const x = item.x - cameraX + Math.sin(age * 3 + item.born) * 7;
      const y = item.y - age * 24;
      const grow = Math.min(age / 0.25, 1);
      ctx.globalAlpha = Math.min(age / 0.2, 1) * clamp((item.life - age) / 0.8, 0, 1);
      ctx.fillStyle = item.color;
      // An authored pixel eighth-note, not a Unicode music symbol.
      ctx.fillRect(Math.round(x + 3 * grow), Math.round(y - 13 * grow), Math.max(2, Math.round(3 * grow)), Math.round(14 * grow));
      ctx.fillRect(Math.round(x + 6 * grow), Math.round(y - 13 * grow), Math.round(7 * grow), Math.max(2, Math.round(3 * grow)));
      ctx.fillRect(Math.round(x), Math.round(y - 2 * grow), Math.round(8 * grow), Math.round(4 * grow));
    } else {
      const rise = 52 * (1 - Math.pow(1 - Math.min(age / 0.45, 1), 3));
      const alpha = clamp((item.life - age) / 0.55, 0, 1);
      pixelLabel(ctx, item.text, item.x - cameraX, item.y - rise, item.color, 8, locale, alpha);
    }
  }
  ctx.globalAlpha = 1;
}

/** Firework shards have two pixel layers; all coordinates snap to the pixel grid. */
export function drawParticles(ctx: Ctx, items: readonly Spark[], cameraX: number, elapsed: number) {
  for (const p of items) {
    const age = elapsed - p.born;
    const x = p.x + p.vx * age;
    const y = p.y + p.vy * age + 90 * age * age;
    const firework = p.life > 1;
    const size = firework ? 4 : 3;
    ctx.fillStyle = p.color;
    if (firework) {
      ctx.globalAlpha = Math.max(0, (1 - age / p.life) * 0.34);
      ctx.fillRect(Math.round((x - p.vx * 0.045 - cameraX) * SCALE), Math.round((y - p.vy * 0.045) * SCALE), 2, 2);
    }
    ctx.globalAlpha = Math.max(0, 1 - age / p.life);
    ctx.fillRect(Math.round((x - cameraX) * SCALE), Math.round(y * SCALE), size, size);
  }
  ctx.globalAlpha = 1;
}
