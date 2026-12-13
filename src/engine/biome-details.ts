import type { WorldLevel } from '../data/levels';
import type { Locale } from '../data/types';
import { getTranslation } from '../data/i18n';
import { drawTile } from './assetLoader';

type Ctx = CanvasRenderingContext2D;
const box = (ctx: Ctx, color: string, x: number, y: number, w: number, h: number) => {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
};
const label = (ctx: Ctx, value: string, x: number, y: number, color: string, size: number, locale: Locale, shadow = '#101218') => {
  const ar = locale === 'ar';
  ctx.font = ar ? `700 ${Math.round(size * 1.65)}px "Cairo", "IBM Plex Sans Arabic", sans-serif` : `${size}px "Press Start 2P", monospace`;
  ctx.direction = ar ? 'rtl' : 'ltr';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = shadow;
  ctx.fillText(value, Math.round(x + 1), Math.round(y + 1));
  ctx.fillStyle = color;
  ctx.fillText(value, Math.round(x), Math.round(y));
  ctx.direction = 'ltr';
};

/** World-space X anchor of the Final Castle Plaza (to the right of the flagpole). */
export const FINALE_CASTLE_OFFSET = 280;
export const FINALE_PLAZA_X = 6480 + FINALE_CASTLE_OFFSET + 80;

function drawCastle(ctx: Ctx, x: number, groundY: number, locale: Locale) {
  const top = groundY - 112;
  if (drawTile(ctx, 'castle-top', x, top)) {
    for (let col = 1; col < 10; col++) drawTile(ctx, 'brick-overworld', x + col * 16, top);
    for (let row = 1; row < 7; row++) {
      for (let col = 0; col < 10; col++) {
        const tile = col === 0 || col === 9 ? 'castle-window-left' : col === 4 || col === 5 ? 'castle-arch' : 'brick-overworld';
        drawTile(ctx, tile, x + col * 16, top + row * 16);
      }
    }
    for (let col = 0; col < 10; col++) drawTile(ctx, 'castle-top', x + col * 16, top - 16);
  } else {
    box(ctx, '#312B3A', x, top, 160, 112);
    box(ctx, '#705047', x + 9, top + 9, 142, 103);
  }
  label(ctx, getTranslation(locale).finale.title, x + 80, top + 22, '#FDE68A', 7, locale);
}

/** Waving pixel cloth flag with "YOU MADE IT!" / "وصلت للنهاية!" painted directly on the fabric. */
function flagpole(ctx: Ctx, level: WorldLevel, cameraX: number, time: number, progress: number, width: number, locale: Locale) {
  if (!level.flagpole) return;
  const x = level.flagpole.x - cameraX;
  if (x < -520 || x > width + 520) return;

  const y = level.flagpole.y;
  // Ground stone plinth under the flagpole
  box(ctx, '#2C2623', x - 14, level.groundY - 14, 34, 14);
  box(ctx, '#6E6459', x - 12, level.groundY - 12, 30, 10);
  box(ctx, '#A59A8B', x - 12, level.groundY - 12, 30, 3);

  // Pole shaft & golden crown finial
  const hasPoleAtlas = drawTile(ctx, 'flagpole-finial', x - 5, y - 16);
  for (let py = y; py < level.groundY - 12; py += 16) {
    if (!drawTile(ctx, py % 32 === 0 ? 'flagpole-white' : 'flagpole-green', x - 4, py)) {
      box(ctx, '#D9D9C6', x, py, 7, 16);
      box(ctx, '#FFF3BD', x + 1, py, 2, 16);
    }
  }
  if (!hasPoleAtlas) {
    box(ctx, '#8A5B1F', x - 6, y - 10, 18, 12);
    box(ctx, '#F7D269', x - 4, y - 8, 14, 8);
    box(ctx, '#FFF6CC', x - 2, y - 7, 5, 4);
  }

  // Large crisp waving flag cloth attached directly to the pole (no floating wooden box above!)
  const fy = y + 14 + progress * 224;
  const flagX = x + 6;
  const flagW = 192;
  const flagH = 56;
  const slices = 12;
  const sliceW = flagW / slices;

  // Cloth grommets fastening the flag to the pole
  box(ctx, '#5C4328', flagX - 3, fy + 6, 4, 4);
  box(ctx, '#5C4328', flagX - 3, fy + flagH - 10, 4, 4);

  // Render stepped cloth columns with gentle sinusoidal wave & subtle fold shading
  for (let s = 0; s < slices; s++) {
    const sx = flagX + s * sliceW;
    const wave = Math.round(Math.sin(time * 4.4 - s * 0.55) * (0.4 + s * 0.24));
    const sy = fy + wave;
    const foldDark = Math.cos(time * 4.4 - s * 0.55) < -0.25;
    const foldBright = Math.cos(time * 4.4 - s * 0.55) > 0.35;
    // Crisp dark pixel border
    box(ctx, '#362118', sx, sy - 2, sliceW + 1, flagH + 4);
    // Warm cream/gold banner fabric
    const cloth = foldDark ? '#E4CC8E' : foldBright ? '#FFF3CB' : '#F6E3AC';
    box(ctx, cloth, sx, sy, sliceW + 1, flagH);
    // Crimson stitched top & bottom borders
    box(ctx, foldDark ? '#8F332B' : '#B84237', sx, sy + 3, sliceW + 1, 6);
    box(ctx, foldDark ? '#8F332B' : '#B84237', sx, sy + flagH - 9, sliceW + 1, 6);
    // Gold stitching accent lines
    box(ctx, '#D9A74A', sx, sy + 10, sliceW + 1, 2);
    box(ctx, '#D9A74A', sx, sy + flagH - 12, sliceW + 1, 2);
  }
  // Right outer dark outline edge of the cloth
  const endWave = Math.round(Math.sin(time * 4.4 - (slices - 1) * 0.55) * (0.4 + (slices - 1) * 0.24));
  box(ctx, '#362118', flagX + flagW, fy + endWave - 2, 2, flagH + 4);

  // Paint "YOU MADE IT!" / "وصلت للنهاية!" directly ON the waving cloth fabric
  const midWave = Math.round(Math.sin(time * 4.4 - 3.0) * 1.7);
  const textX = flagX + flagW * 0.5;
  const textY = fy + flagH * 0.5 + midWave;
  const ar = locale === 'ar';
  ctx.save();
  ctx.direction = ar ? 'rtl' : 'ltr';
  ctx.font = ar
    ? '800 17px "Cairo", "IBM Plex Sans Arabic", sans-serif'
    : '10px "Press Start 2P", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const text = getTranslation(locale).finale.flag;
  // Crisp highlight + deep ink painted onto the cloth for razor-sharp contrast
  ctx.fillStyle = 'rgba(255, 250, 232, 0.75)';
  ctx.fillText(text, Math.round(textX + 1), Math.round(textY + 1.5));
  ctx.fillStyle = '#381B18';
  ctx.fillText(text, Math.round(textX), Math.round(textY));
  ctx.restore();

  // Final Castle anchored to the right of the Flagpole, forming the Castle Plaza
  drawCastle(ctx, x + FINALE_CASTLE_OFFSET, level.groundY, locale);
}

/** Only grounded, non-interactive set dressing; story content lives in signs.ts. */
export function drawBiomeDetails(ctx: Ctx, level: WorldLevel, cameraX: number, width: number, time: number, flagProgress = 0, locale: Locale = 'en') {
  flagpole(ctx, level, cameraX, time, flagProgress, width, locale);
}
