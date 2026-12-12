import type { TriggerZone, WorldLevel } from '../data/levels';
import { drawTile } from './assetLoader';
import { EFFECT_TRIGGERS } from './world-effects';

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
const SIGNS: Record<string, readonly [string, string, string]> = {
  'origin-identity': ['YOUSSIF', 'MORNINGSTAR', 'CAIRO, EGYPT'],
  'origin-story': ['CURIOSITY TO CRAFT', 'PRECISION · HUMANITY', 'BUILDING FROM ZERO'],
  'origin-status': ['● OPEN TO GLOBAL', 'REMOTE ROLES', '& SELECT BUILDS'],
  'origin-languages': ['LANGUAGES', 'AR · EN · ES · DE', 'NATIVE · B1'],
  'origin-business': ['FOUNDER MINDSET', 'PRODUCT · COMMERCE', 'REAL PLATFORMS'],
  'engine-reasoning': ['DEEP REASONING', 'AST ANALYSIS', 'Z3 SMT PROOFS'],
  'engine-experience': ['VOIDEX AI · FOUNDER', 'CODEPULSE · CREATOR', 'DEALERSHIP · FULL-STACK'],
  'security-credentials': ['CREDENTIALS', 'CONTINUOUS', 'LEARNING'],
  'beyond-violin': ['VIOLIN & MUSIC', 'A DIFFERENT KIND', 'OF LANGUAGE'],
  'beyond-books': ['BOOKS & PHILOSOPHY', 'BETTER QUESTIONS', 'DEEPER ANSWERS'],
};

function billboard(ctx: Ctx, trigger: TriggerZone, x: number, world: WorldLevel, time: number) {
  const sign = SIGNS[trigger.id];
  if (!sign) return;
  const compact = trigger.width < 200;
  const y = trigger.kind === 'modal' && trigger.id === 'security-credentials' ? trigger.y - 75 : trigger.y;
  const h = compact ? 82 : Math.min(trigger.height, 112);
  const dark = world.id === 'origin' ? '#4C3529' : world.id === 'showcase' ? '#17132C' : '#101B22';
  const edge = world.id === 'origin' ? '#C28C4D' : world.palette.accent;
  box(ctx, '#16151A', x + 9, y + h, 8, Math.max(0, trigger.y + trigger.height - y - h));
  box(ctx, '#16151A', x + trigger.width - 17, y + h, 8, Math.max(0, trigger.y + trigger.height - y - h));
  box(ctx, '#141219', x - 5, y - 5, trigger.width + 10, h + 10);
  box(ctx, edge, x - 2, y - 2, trigger.width + 4, h + 4);
  box(ctx, dark, x + 3, y + 3, trigger.width - 6, h - 6);
  if (world.id === 'underground') box(ctx, '#10B981', x + 8, y + 9, 4, 4);
  label(ctx, sign[0], x + trigger.width / 2, y + 22, world.palette.glow, compact ? 7 : 9);
  label(ctx, sign[1], x + trigger.width / 2, y + 46, '#E6DFCE', compact ? 6 : 7);
  label(ctx, sign[2], x + trigger.width / 2, y + 65, world.id === 'underground' ? '#A7F3D0' : '#D7C7A4', compact ? 6 : 7);
  if (trigger.kind === 'modal') {
    const pulse = Math.sin(time * 4) > 0 ? 1 : 0;
    label(ctx, 'TAP TO OPEN', x + trigger.width / 2, y + h - 11 + pulse, world.palette.glow, 6);
  }
}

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

/** Static in-world typography and props; cinematic effects live in world-effects.ts. */
export function drawBiomeDetails(ctx: Ctx, level: WorldLevel, cameraX: number, width: number, time: number, flagProgress = 0) {
  for (const trigger of level.triggers) {
    const x = trigger.x - cameraX;
    if (x + trigger.width < -50 || x > width + 50 || trigger.kind === 'chess' || trigger.kind === 'finale') continue;
    if (EFFECT_TRIGGERS.has(trigger.id)) continue;
    const visualWidth = Math.min(trigger.width, width * 0.88);
    const visualX = x + (trigger.width - visualWidth) / 2;
    billboard(ctx, { ...trigger, width: visualWidth }, visualX, level, time);
  }
  for (const item of level.landmarks) {
    const x = item.x - cameraX;
    if (x + item.width < 0 || x > width) continue;
    if (item.kind === 'portal') label(ctx, item.id.replace('portal-', '').toUpperCase(), x + item.width / 2, item.y - 18, item.color, 8);
  }
  flagpole(ctx, level, cameraX, flagProgress, width);
}
