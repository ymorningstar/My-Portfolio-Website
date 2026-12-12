import type { WorldLevel } from '../data/levels';
import { drawTile } from './assetLoader';

type Ctx = CanvasRenderingContext2D;
const box = (ctx: Ctx, color: string, x: number, y: number, w: number, h: number) => {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
};
const label = (ctx: Ctx, value: string, x: number, y: number, color = '#FFF4D6', size = 8, align: CanvasTextAlign = 'center') => {
  ctx.font = `${size}px "Press Start 2P", monospace`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#101218';
  ctx.fillText(value, Math.round(x + 1), Math.round(y + 1));
  ctx.fillStyle = color;
  ctx.fillText(value, Math.round(x), Math.round(y));
};

function drawCastle(ctx: Ctx, x: number, groundY: number) {
  const top = groundY - 112;
  if (drawTile(ctx, 'castle-top', x, top)) {
    for (let col = 1; col < 10; col++) drawTile(ctx, 'brick-overworld', x + col * 16, top);
    for (let row = 1; row < 7; row++) for (let col = 0; col < 10; col++) {
      const tile = col === 0 || col === 9 ? 'castle-window-left' : col === 4 || col === 5 ? 'castle-arch' : 'brick-overworld';
      drawTile(ctx, tile, x + col * 16, top + row * 16);
    }
    for (let col = 0; col < 10; col++) drawTile(ctx, 'castle-top', x + col * 16, top - 16);
  } else {
    box(ctx, '#312B3A', x, top, 160, 112);
    box(ctx, '#705047', x + 9, top + 9, 142, 103);
  }
  label(ctx, 'CONTACT', x + 80, top + 22, '#FDE68A', 7);
}

function flagpole(ctx: Ctx, level: WorldLevel, cameraX: number, progress: number, width: number) {
  if (!level.flagpole) return;
  const x = level.flagpole.x - cameraX;
  if (x < -420 || x > width + 420) return;
  const y = level.flagpole.y;
  const hasPoleAtlas = drawTile(ctx, 'flagpole-finial', x - 5, y - 16);
  for (let py = y; py < level.groundY; py += 16) {
    if (!drawTile(ctx, py % 32 === 0 ? 'flagpole-white' : 'flagpole-green', x - 4, py)) {
      box(ctx, '#D9D9C6', x, py, 7, 16); box(ctx, '#FFF3BD', x + 1, py, 2, 16);
    }
  }
  if (!hasPoleAtlas) box(ctx, '#E8BC54', x - 5, y - 8, 17, 10);
  const fy = y + 15 + progress * 245;
  box(ctx, '#F5E6B0', x - 126, fy, 122, 48);
  box(ctx, '#A74B32', x - 126, fy + 40, 122, 8);
  label(ctx, 'LIV UR LYF', x - 65, fy + 22, '#402B32', 9);
  drawCastle(ctx, x + 138, level.groundY);
}

/** Only grounded, non-interactive set dressing. Text exhibits live above the action. */
export function drawBiomeDetails(ctx: Ctx, level: WorldLevel, cameraX: number, width: number, flagProgress = 0) {
  for (const item of level.landmarks) {
    const x = item.x - cameraX;
    if (x + item.width < 0 || x > width) continue;
    if (item.kind === 'portal') label(ctx, item.id.replace('portal-', '').toUpperCase(), x + item.width / 2, item.y - 18, item.color, 8);
  }
  flagpole(ctx, level, cameraX, flagProgress, width);
}
