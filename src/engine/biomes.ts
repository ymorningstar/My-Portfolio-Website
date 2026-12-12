import type { Landmark, WorldLevel } from '../data/levels';
import { drawCar, drawChest, drawPipe } from './sprites';
import { drawTile } from './assetLoader';
import { drawBiomeDetails } from './biome-details';
import { drawCelestial, drawCloudLayer, drawSkyGradient } from './celestial';
import { drawBackdrop } from './scenery';
import { drawCityLandmark, drawTowerLandmark } from './structures';
import { drawFlora, drawShadedTree } from './flora';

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

/** Giza limestone: stepped courses, sunlit west face, shaded east face, haze behind. */
function drawPyramid(ctx: Ctx, item: Landmark, x: number) {
  const baseY = item.y + item.height;
  const apexX = x + item.width * 0.5;
  const apexY = item.y;
  // A second, hazed pyramid further out on the plateau gives the scene real depth.
  const fw = item.width * 0.46, fh = item.height * 0.52, fx = x + item.width * 0.62;
  ctx.fillStyle = '#E2C69C';
  ctx.beginPath(); ctx.moveTo(px(fx), px(baseY)); ctx.lineTo(px(fx + fw * 0.5), px(baseY - fh)); ctx.lineTo(px(fx + fw), px(baseY)); ctx.fill();
  ctx.fillStyle = '#D3B189';
  ctx.beginPath(); ctx.moveTo(px(fx + fw * 0.5), px(baseY - fh)); ctx.lineTo(px(fx + fw), px(baseY)); ctx.lineTo(px(fx + fw * 0.52), px(baseY)); ctx.fill();
  fill(ctx, 'rgba(96, 66, 40, 0.2)', x - 14, baseY - 3, item.width + 28, 5);
  // Each course is its own stone band: the silhouette steps like real pixel art.
  const rows = 24;
  const rowH = item.height / rows;
  for (let r = 0; r < rows; r++) {
    const y = apexY + r * rowH;
    const half = ((r + 1) / rows) * item.width * 0.5;
    const left = apexX - half;
    const lip = r % 4 === 0;
    fill(ctx, lip ? '#E9C48D' : '#F0D09C', left, y, half, rowH);
    fill(ctx, lip ? '#BE9257' : '#C89D64', apexX, y, half, rowH);
    fill(ctx, 'rgba(255, 240, 205, 0.45)', left, y, half * 0.55, 1);
    fill(ctx, 'rgba(112, 76, 40, 0.26)', left, y + rowH - 1, half * 2, 1);
    for (let j = left + 10 + (r % 2) * 9; j < apexX + half - 6; j += 20) {
      fill(ctx, j < apexX ? 'rgba(150, 108, 62, 0.32)' : 'rgba(96, 62, 30, 0.32)', j, y + 1, 1, rowH - 2);
    }
  }
  fill(ctx, 'rgba(96, 64, 34, 0.35)', apexX - 1, apexY + 5, 2, item.height - 5);
  fill(ctx, '#F8E3B4', apexX - 3, apexY, 6, 5);
  fill(ctx, '#FFF6DC', apexX - 3, apexY, 2, 5);
}

/** Midground landmarks only: celestial bodies and clouds have their own layers. */
function drawLandmark(ctx: Ctx, item: Landmark, cameraX: number, time: number, playerX: number) {
  const x = item.x - cameraX;
  const near = x + item.width >= -220 && x <= ctx.canvas.width + 220;
  if (!near) return;
  switch (item.kind) {
    case 'sun': case 'moon': case 'star': case 'cloud': case 'car': break;
    case 'pyramid': drawPyramid(ctx, item, x); break;
    case 'city': drawCityLandmark(ctx, item, x, time); break;
    case 'tower': drawTowerLandmark(ctx, item, x, time); break;
    case 'tree': drawShadedTree(ctx, item, x, time); break;
    case 'mountain':
      for (let i = 0; i < 4; i++) {
        const mx = x + i * item.width * 0.24;
        ctx.fillStyle = i % 2 ? '#394A50' : item.color ?? '#49666A';
        ctx.beginPath(); ctx.moveTo(px(mx), px(item.y + item.height)); ctx.lineTo(px(mx + item.width * 0.16), px(item.y + 10 + hash(i) * 44)); ctx.lineTo(px(mx + item.width * 0.34), px(item.y + item.height)); ctx.fill();
        ctx.fillStyle = 'rgba(255, 215, 170, 0.16)';
        ctx.beginPath(); ctx.moveTo(px(mx + item.width * 0.16), px(item.y + 10 + hash(i) * 44)); ctx.lineTo(px(mx + item.width * 0.2), px(item.y + item.height)); ctx.lineTo(px(mx + item.width * 0.12), px(item.y + item.height)); ctx.fill();
      }
      break;
    case 'museum':
      fill(ctx, item.color ?? '#C66E72', x + 26, item.y + 50, item.width - 52, item.height - 50);
      fill(ctx, '#E4B66D', x + 12, item.y + 38, item.width - 24, 16);
      fill(ctx, '#533650', x, item.y + 25, item.width, 13);
      fill(ctx, '#8A5F70', x + 26, item.y + 50, 4, item.height - 50);
      for (let i = 0; i < 5; i++) {
        fill(ctx, '#F1D49C', x + 42 + i * (item.width - 80) / 4, item.y + 82, 12, 44);
        fill(ctx, '#493252', x + 43 + i * (item.width - 80) / 4, item.y + 80, 10, 8);
      }
      break;
    case 'neural':
      for (let i = 0; i < 13; i++) {
        const nx = x + hash(item.x + i) * item.width;
        const ny = item.y + hash(item.x + i + 19) * item.height;
        const pulse = 0.55 + 0.45 * Math.sin(time * 2 + i * 1.3);
        ctx.globalAlpha = pulse;
        fill(ctx, item.color ?? '#F59E0B', nx - 3, ny - 3, 7, 7);
        fill(ctx, '#FFE6A1', nx - 1, ny - 1, 3, 3);
        ctx.globalAlpha = 1;
      }
      break;
    case 'cables':
      for (let i = 0; i < 12; i++) {
        const cx = x + hash(i + item.x) * item.width;
        const cy = hash(i + item.x + 19) * item.height;
        fill(ctx, i % 5 === 0 ? '#B77762' : item.color ?? '#557A63', cx, cy, 3, 3);
      }
      break;
    case 'chest': {
      const open = Math.max(0, Math.min(1, 1 - Math.abs(playerX - item.x - item.width / 2) / 190));
      drawChest(ctx, x, item.y, item.width, item.height, open, time);
      break;
    }
    case 'portal': {
      fill(ctx, '#0E1124', x + 18, item.y + 8, item.width - 36, item.height - 8);
      fill(ctx, item.color ?? '#F4C95D', x + 9, item.y, item.width - 18, 8);
      fill(ctx, item.color ?? '#F4C95D', x + 9, item.y, 8, item.height);
      fill(ctx, item.color ?? '#F4C95D', x + item.width - 17, item.y, 8, item.height);
      fill(ctx, '#FFF7D0', x + 20, item.y + 14, 3, item.height - 20);
      fill(ctx, '#233C5B', x + 27, item.y + 18, item.width - 54, item.height - 26);
      break;
    }
    case 'lantern':
      for (let i = 0; i < 4; i++) {
        const sway = Math.sin(time * 1.4 + i * 1.1 + item.x * 0.01) * 3;
        const lx = x + 20 + i * (item.width - 40) / 3 + sway;
        const ly = item.y + 25 + (i % 2) * 18;
        fill(ctx, '#2E241C', lx + 9, ly - 14, 2, 12);
        fill(ctx, '#493526', lx + 5, ly, 14, 24);
        fill(ctx, '#FBBF24', lx + 7, ly + 3, 10, 17);
        fill(ctx, '#FFF2B0', lx + 10, ly + 5, 4, 10);
        fill(ctx, '#D08A28', lx + 3, ly - 3, 18, 4);
      }
      break;
    case 'cinema':
      fill(ctx, '#493545', x + 18, item.y + 25, item.width - 36, item.height - 25);
      fill(ctx, '#BC8A58', x + 8, item.y + 16, item.width - 16, 12);
      fill(ctx, '#30263E', x, item.y + 8, item.width, 10);
      fill(ctx, '#FFE0A0', x + 44, item.y + 59, item.width - 88, 80);
      fill(ctx, '#271F30', x + 52, item.y + 68, item.width - 104, 64);
      fill(ctx, '#F5C867', x + item.width / 2 - 2, item.y + 54, 4, 10);
      break;
    case 'books':
      ['#A9573B', '#D09A48', '#52716B', '#683B56', '#C6B06A'].forEach((color, i) => {
        fill(ctx, color, x + i * 25, item.y + (i % 2) * 6, 20, item.height - (i % 2) * 6);
        fill(ctx, '#F1D99A', x + i * 25 + 4, item.y + 18, 2, item.height - 36);
      });
      break;
    case 'knight': {
      fill(ctx, '#514332', x - 16, item.y + item.height - 18, item.width + 32, 18);
      fill(ctx, '#786443', x - 8, item.y + item.height - 13, item.width + 16, 8);
      fill(ctx, '#916D34', x + 9, item.y + 72, 28, 28);
      fill(ctx, item.color ?? '#D6AD53', x + 13, item.y + 24, 24, 56);
      fill(ctx, item.color ?? '#D6AD53', x + 9, item.y + 13, 29, 34);
      fill(ctx, '#E6C76F', x + 18, item.y + 7, 15, 18);
      fill(ctx, '#F7E6A7', x + 29, item.y + 12, 5, 4);
      fill(ctx, '#FFF1B4', x + 40 + Math.sin(time * 2 + item.x) * 3, item.y + 15, 2, 2);
      break;
    }
    case 'flags': {
      const colors = [['#D83B3B', '#FFF4E0', '#263E87'], ['#13864E', '#FFF4E0', '#C93434'], ['#E3B52F', '#BD3434', '#24549C'], ['#191919', '#E13838', '#E8D264']];
      colors.forEach((stripe, i) => {
        const fx = x + i * 46;
        fill(ctx, '#6B4934', fx, item.y, 3, item.height);
        stripe.forEach((color, j) => fill(ctx, color, fx + 3, item.y + j * 10, 32, 10));
        fill(ctx, '#E7C774', fx + 11, item.y + item.height - 9, 16, 3);
      });
      break;
    }
    case 'violin': break;
  }
}

/** Palette-mapped Mario terrain plus the origin's tiled hills and bushes. */
function drawTerrain(ctx: Ctx, level: WorldLevel, cameraX: number, width: number, height: number, time: number) {
  const groundScreenY = level.groundY;
  const biome = level.id === 'origin' ? undefined : level.id;
  fill(ctx, level.palette.ground, 0, groundScreenY, width, height - groundScreenY);
  const start = -((cameraX % 16) + 16) % 16;
  for (let x = start; x < width + 16; x += 16) {
    const worldX = x + cameraX;
    const grassName = x < 16 ? 'grass-left' : x + 32 > width ? 'grass-right' : 'grass-middle';
    const groundName = level.id === 'underground' ? 'ground-underground' : 'ground-overworld';
    const grass = drawTile(ctx, grassName, x, groundScreenY, time, biome);
    if (!grass) {
      fill(ctx, level.palette.groundTop, x, groundScreenY, 16, 8);
      fill(ctx, '#171B20', x + 4, groundScreenY + 35, 12, 8);
    }
    for (let y = groundScreenY + 16; y < height; y += 16) {
      if (!drawTile(ctx, groundName, x, y, time, biome)) fill(ctx, level.palette.ground, x, y, 16, Math.min(16, height - y));
    }
    if (worldX % 160 === 0) fill(ctx, level.palette.groundTop, x + 5, groundScreenY + 30, 3, 3);
  }
  if (level.id === 'origin') {
    // Ground-locked Mario shrubs: complete clusters only, flush on the grass line.
    // No floating hill strips, no half-tile bush edges clipped along the terrain.
    const first = Math.floor(cameraX / 16) - 1;
    const last = Math.ceil((cameraX + width) / 16) + 1;
    for (let i = first; i <= last; i++) {
      const slot = ((i % 26) + 26) % 26;
      if (slot > 4) continue;
      drawTile(ctx, slot === 0 ? 'bush-left' : slot === 4 ? 'bush-right' : 'bush-middle', i * 16 - cameraX, groundScreenY - 16, time);
    }
  }
}

/** A grounded, restrained parking apron under the three unscaled-ratio car PNGs. */
function drawGarage(ctx: Ctx, cameraX: number, groundY: number) {
  const x = 2180 - cameraX;
  fill(ctx, '#201F20', x, groundY - 15, 960, 15);
  fill(ctx, '#444044', x, groundY - 15, 960, 2);
  fill(ctx, '#C7B58C', x, groundY - 15, 960, 1);
  for (let bay = 0; bay < 4; bay++) {
    const bx = x + 55 + bay * 300;
    fill(ctx, '#8E805F', bx, groundY - 5, 54, 2);
  }
}

/** Back-to-front: sky → celestial → skyline → clouds → landmarks → terrain → flora → set-pieces. */
export function drawBiome(ctx: Ctx, level: WorldLevel, cameraX: number, width: number, height: number, time: number, flagProgress = 0, playerX = 0) {
  ctx.imageSmoothingEnabled = false;
  drawSkyGradient(ctx, level, width, height);
  drawCelestial(ctx, level, cameraX, width, height, time);
  drawBackdrop(ctx, level, cameraX, width, height, time);
  drawCloudLayer(ctx, level, cameraX, width, time);
  for (const landmark of level.landmarks) drawLandmark(ctx, landmark, cameraX, time, playerX);
  drawTerrain(ctx, level, cameraX, width, height, time);
  drawFlora(ctx, level, cameraX, width, time);
  if (level.id === 'beyond') drawGarage(ctx, cameraX, level.groundY);
  drawBiomeDetails(ctx, level, cameraX, width, flagProgress);
  for (const landmark of level.landmarks) {
    if (landmark.kind !== 'car') continue;
    const x = landmark.x - cameraX;
    if (x + landmark.width < -80 || x > width + 80) continue;
    drawCar(ctx, landmark.id.endsWith('one') ? 'bmw' : landmark.id.endsWith('two') ? 'impala' : 'pontiac', x, landmark.y, landmark.width, landmark.height);
  }
  for (const pipe of level.pipes) drawPipe(ctx, pipe.x - cameraX, pipe.y, pipe.width, pipe.height, level.id === 'underground');
  if (level.entryPipe) drawPipe(ctx, level.entryPipe.x - cameraX, level.entryPipe.y, level.entryPipe.width, level.entryPipe.height, level.id === 'underground');
  // A grounded shadow line keeps the grass edge readable in every palette.
  fill(ctx, 'rgba(16, 18, 23, 0.4)', 0, level.groundY - 1, width, 2);
}
