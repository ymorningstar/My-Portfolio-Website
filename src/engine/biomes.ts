import type { Landmark, WorldLevel } from '../data/levels';
import { drawCar, drawChest, drawPipe } from './sprites';
import { drawTile } from './assetLoader';
import { drawBiomeDetails } from './biome-details';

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

function drawSky(ctx: Ctx, level: WorldLevel, width: number, height: number, cameraX: number, time: number) {
  const p = level.palette;
  const sky = ctx.createLinearGradient(0, 0, 0, height);
  sky.addColorStop(0, p.sky);
  sky.addColorStop(0.58, p.horizon);
  sky.addColorStop(1, p.far);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, width, height);
  if (level.id === 'origin') {
    const cloudShift = cameraX * 0.18;
    for (let i = 0; i < 8; i++) {
      const x = ((i * 317 - cloudShift) % (width + 220) + width + 220) % (width + 220) - 90;
      const y = 54 + (i % 3) * 47;
      const tiled = drawTile(ctx, 'cloud-left', x, y, time);
      if (tiled) {
        drawTile(ctx, 'cloud-middle', x + 16, y, time); drawTile(ctx, 'cloud-right', x + 32, y, time);
        drawTile(ctx, 'cloud-bottom-left', x, y + 16, time); drawTile(ctx, 'cloud-bottom-middle', x + 16, y + 16, time); drawTile(ctx, 'cloud-bottom-right', x + 32, y + 16, time);
      } else {
        fill(ctx, '#FFF8E7', x, y + 8, 74, 15);
        fill(ctx, '#FFF8E7', x + 18, y, 48, 22);
        fill(ctx, '#FFFFFF', x + 22, y + 3, 35, 7);
      }
    }
  }
  if (level.id === 'engine-room') {
    for (let i = 0; i < 10; i++) {
      const x = ((i * 139 - cameraX * 0.08) % (width + 60) + width + 60) % (width + 60);
      const y = 38 + hash(i) * height * 0.39;
      fill(ctx, i % 3 ? '#3DB7B3' : '#F59E0B', x, y, 2, 2);
    }
  }
  if (level.id === 'underground') {
    for (let i = 0; i < 18; i++) {
      const x = ((i * 83 - cameraX * 0.11) % (width + 20) + width + 20) % (width + 20);
      const y = 15 + hash(i + 21) * height * 0.49;
      fill(ctx, i % 5 === 0 ? '#EF4444' : '#10B981', x, y, 2, 7 + hash(i + 44) * 15);
    }
  }
  if (level.id === 'showcase') {
    for (let i = 0; i < 11; i++) {
      const x = ((i * 113 - cameraX * 0.07) % (width + 10) + width + 10) % (width + 10);
      fill(ctx, '#F4C95D', x, 35 + hash(i + 87) * height * 0.42, i % 3 === 0 ? 3 : 2, 2);
    }
  }
  if (level.id === 'beyond') {
    // Slow, sparse golden leaves: one restrained environmental motion cue.
    for (let i = 0; i < 8; i++) {
      const drift = (time * (8 + i % 3) + i * 137 - cameraX * 0.12) % (width + 40);
      const x = (drift + width + 40) % (width + 40) - 20;
      const y = 42 + ((i * 61 + time * 7) % Math.max(80, height * 0.55));
      fill(ctx, i % 2 ? '#E8C27A' : '#C99559', x, y, 4, 3);
      fill(ctx, '#9A7952', x + 2, y + 3, 1, 3);
    }
  }
  // A fixed distant skyline adds depth without changing any world palette.
  const skylineBase = height * 0.69;
  for (let i = -1; i < Math.ceil(width / 54) + 2; i++) {
    const x = i * 54 - (cameraX * 0.28 % 54);
    const buildingHeight = 20 + hash(i + level.width * 0.001) * 72;
    fill(ctx, level.id === 'origin' ? '#9C8476' : p.ground, x, skylineBase - buildingHeight, 45, buildingHeight);
    if (level.id !== 'origin' && level.id !== 'beyond') {
      for (let wy = skylineBase - buildingHeight + 10; wy < skylineBase - 4; wy += 14) {
        fill(ctx, level.id === 'underground' ? '#10B981' : level.id === 'showcase' ? '#7DD3FC' : '#F59E0B', x + 9, wy, 3, 3);
      }
    }
  }
}

function drawSun(ctx: Ctx, item: Landmark, cameraX: number) {
  const x = item.x - cameraX * 0.45;
  const cx = x + item.width / 2;
  const cy = item.y + item.height / 2;
  const radius = Math.min(item.width, item.height) / 2;
  // A round sun with a radial halo and one highlight: no square, bar, or plaque.
  const halo = ctx.createRadialGradient(cx, cy, radius * .5, cx, cy, radius * 1.7);
  halo.addColorStop(0, 'rgba(255, 244, 205, .35)');
  halo.addColorStop(1, 'rgba(255, 244, 205, 0)');
  ctx.fillStyle = halo;
  ctx.fillRect(cx - radius * 1.7, cy - radius * 1.7, radius * 3.4, radius * 3.4);
  ctx.fillStyle = item.color ?? '#FFF1A8';
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#FFF7D6';
  ctx.beginPath();
  ctx.arc(cx - radius * .22, cy - radius * .24, radius * .22, 0, Math.PI * 2);
  ctx.fill();
}
function drawPyramid(ctx: Ctx, item: Landmark, x: number) {
  const y = item.y, w = item.width, h = item.height;
  ctx.fillStyle = item.color ?? '#D6A15F';
  ctx.beginPath(); ctx.moveTo(px(x), px(y + h)); ctx.lineTo(px(x + w * 0.5), px(y)); ctx.lineTo(px(x + w), px(y + h)); ctx.fill();
  ctx.fillStyle = '#A8754C';
  ctx.beginPath(); ctx.moveTo(px(x + w * 0.5), px(y)); ctx.lineTo(px(x + w), px(y + h)); ctx.lineTo(px(x + w * 0.53), px(y + h)); ctx.fill();
  for (let row = 1; row < 7; row++) fill(ctx, '#815C45', x + row * 15, y + h - row * 25, w - row * 30, 2);
}
function drawTree(ctx: Ctx, item: Landmark, x: number) {
  fill(ctx, '#392D28', x + item.width * 0.43, item.y + item.height * 0.45, item.width * 0.14, item.height * 0.55);
  for (let i = 0; i < 7; i++) {
    const cx = x + item.width * 0.12 + hash(i + item.x) * item.width * 0.68;
    const cy = item.y + item.height * 0.12 + hash(i + 43) * item.height * 0.45;
    fill(ctx, item.color ?? '#39704C', cx, cy, item.width * 0.28, item.height * 0.22);
    fill(ctx, '#689451', cx + 4, cy + 3, item.width * 0.1, 4);
  }
}
function drawCity(ctx: Ctx, item: Landmark, x: number) {
  const unit = item.width / 14;
  for (let i = 0; i < 14; i++) {
    const bh = item.height * (0.35 + hash(item.x + i) * 0.56);
    const bx = x + i * unit;
    fill(ctx, item.color ?? '#31516D', bx, item.y + item.height - bh, unit - 3, bh);
    if (i % 4 === 1) fill(ctx, '#F59E0B', bx + unit * 0.38, item.y + item.height - bh - 7, 3, 7);
    for (let wy = item.y + item.height - bh + 12; wy < item.y + item.height - 8; wy += 18) {
      fill(ctx, '#F7CF78', bx + 5, wy, 3, 4);
      fill(ctx, '#83D7D2', bx + unit * 0.55, wy, 3, 4);
    }
  }
}
function drawTower(ctx: Ctx, item: Landmark, x: number) {
  fill(ctx, item.color ?? '#446A78', x + item.width * 0.18, item.y + 24, item.width * 0.64, item.height - 24);
  fill(ctx, '#192634', x + item.width * 0.35, item.y + 12, item.width * 0.3, 14);
  fill(ctx, item.color ?? '#446A78', x + item.width * 0.43, item.y, item.width * 0.14, 16);
  for (let y = item.y + 44; y < item.y + item.height - 10; y += 24) fill(ctx, '#F59E0B', x + item.width * 0.4, y, item.width * 0.2, 5);
}
function drawLandmark(ctx: Ctx, item: Landmark, cameraX: number, time: number) {
  const x = item.x - cameraX;
  const near = x + item.width >= -220 && x <= ctx.canvas.width + 220;
  if (!near) return;
  switch (item.kind) {
    case 'sun': case 'moon': drawSun(ctx, item, cameraX); break;
    case 'star': {
      const flicker = Math.sin(time * 2 + item.x) > 0.25 ? 1 : 0;
      fill(ctx, item.color ?? '#FFF0C2', x + (flicker ? 0 : item.width * 0.25), item.y + (flicker ? 0 : item.height * 0.25), item.width * (flicker ? 0.5 : 0.35), item.height * (flicker ? 0.5 : 0.35));
      break;
    }
    case 'cloud': {
      for (let col = 0; col < Math.ceil(item.width / 48); col++) {
        const cx = x + col * 48;
        if (!drawTile(ctx, 'cloud-left', cx, item.y, time)) {
          fill(ctx, '#F4E9D8', cx, item.y + 25, 46, 25);
          fill(ctx, '#FFF8E7', cx + 5, item.y + 6, 36, 32);
        } else {
          drawTile(ctx, 'cloud-middle', cx + 16, item.y, time); drawTile(ctx, 'cloud-right', cx + 32, item.y, time);
          drawTile(ctx, 'cloud-bottom-left', cx, item.y + 16, time); drawTile(ctx, 'cloud-bottom-middle', cx + 16, item.y + 16, time); drawTile(ctx, 'cloud-bottom-right', cx + 32, item.y + 16, time);
        }
      }
      break;
    }
    case 'pyramid': drawPyramid(ctx, item, x); break;
    case 'city': drawCity(ctx, item, x); break;
    case 'tower': drawTower(ctx, item, x); break;
    case 'mountain':
      for (let i = 0; i < 4; i++) {
        const mx = x + i * item.width * 0.24;
        ctx.fillStyle = i % 2 ? '#394A50' : item.color ?? '#49666A';
        ctx.beginPath(); ctx.moveTo(px(mx), px(item.y + item.height)); ctx.lineTo(px(mx + item.width * 0.16), px(item.y + 10 + hash(i) * 44)); ctx.lineTo(px(mx + item.width * 0.34), px(item.y + item.height)); ctx.fill();
      }
      break;
    case 'tree': drawTree(ctx, item, x); break;
    case 'museum':
      fill(ctx, item.color ?? '#C66E72', x + 26, item.y + 50, item.width - 52, item.height - 50);
      fill(ctx, '#E4B66D', x + 12, item.y + 38, item.width - 24, 16);
      fill(ctx, '#533650', x, item.y + 25, item.width, 13);
      for (let i = 0; i < 5; i++) {
        fill(ctx, '#F1D49C', x + 42 + i * (item.width - 80) / 4, item.y + 82, 12, 44);
        fill(ctx, '#493252', x + 43 + i * (item.width - 80) / 4, item.y + 80, 10, 8);
      }
      break;
    case 'neural':
      for (let i = 0; i < 13; i++) {
        const nx = x + hash(item.x + i) * item.width;
        const ny = item.y + hash(item.x + i + 19) * item.height;
        fill(ctx, item.color ?? '#F59E0B', nx - 3, ny - 3, 7, 7);
        fill(ctx, '#FFE6A1', nx - 1, ny - 1, 3, 3);
      }
      break;
    case 'cables':
      for (let i = 0; i < 12; i++) {
        const cx = x + hash(i + item.x) * item.width;
        const cy = hash(i + item.x + 19) * item.height;
        fill(ctx, i % 5 === 0 ? '#B77762' : item.color ?? '#557A63', cx, cy, 3, 3);
      }
      break;
    case 'chest': drawChest(ctx, x, item.y, item.width, item.height); break;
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
        // Gentle pendulum sway: the whole lantern hangs from its top hook.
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
    case 'car':
      drawCar(ctx, item.id.endsWith('one') ? 'bmw' : item.id.endsWith('two') ? 'impala' : 'pontiac', x, item.y, item.width, item.height);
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

/** Draws the fixed-palette parallax sky, terrain, and world landmarks in logical pixels. */
export function drawBiome(ctx: Ctx, level: WorldLevel, cameraX: number, width: number, height: number, time: number, flagProgress = 0) {
  ctx.imageSmoothingEnabled = false;
  drawSky(ctx, level, width, height, cameraX, time);
  const groundScreenY = level.groundY;
  // Authentic 16×16 Super Mario atlas tiles, tinted to each fixed biome.
  fill(ctx, level.palette.ground, 0, groundScreenY, width, height - groundScreenY);
  const start = -((cameraX % 16) + 16) % 16;
  for (let x = start; x < width + 16; x += 16) {
    const worldX = x + cameraX;
    const grassName = x < 16 ? 'grass-left' : x + 32 > width ? 'grass-right' : 'grass-middle';
    const groundName = level.id === 'underground' ? 'ground-underground' : 'ground-overworld';
    const grass = drawTile(ctx, grassName, x, groundScreenY, time);
    if (!grass) {
      fill(ctx, level.palette.groundTop, x, groundScreenY, 16, 8);
      fill(ctx, '#171B20', x + 4, groundScreenY + 35, 12, 8);
    } else if (level.id !== 'origin') {
      ctx.save(); ctx.globalAlpha = 0.35; ctx.globalCompositeOperation = 'source-atop';
      fill(ctx, level.palette.groundTop, x, groundScreenY, 16, 16); ctx.restore();
    }
    for (let y = groundScreenY + 16; y < height; y += 16) {
      if (!drawTile(ctx, groundName, x, y, time)) fill(ctx, level.palette.ground, x, y, 16, Math.min(16, height - y));
    }
    if (worldX % 160 === 0) fill(ctx, level.palette.groundTop, x + 5, groundScreenY + 30, 3, 3);
  }
  if (level.id === 'origin') {
    const sceneryX = -((cameraX * 0.22) % 16);
    for (let i = -1; i < Math.ceil(width / 16) + 2; i++) {
      const sx = sceneryX + i * 16;
      if (i % 18 < 6) drawTile(ctx, i % 18 === 0 ? 'hill-left' : i % 18 === 5 ? 'hill-right' : 'hill-top', sx, groundScreenY - 48, time);
      if (i % 15 >= 2 && i % 15 <= 4) drawTile(ctx, i % 15 === 2 ? 'bush-left' : i % 15 === 4 ? 'bush-right' : 'bush-middle', sx, groundScreenY - 16, time);
    }
  }
  for (const landmark of level.landmarks) drawLandmark(ctx, landmark, cameraX, time);
  drawBiomeDetails(ctx, level, cameraX, width, time, flagProgress);
  for (const pipe of level.pipes) drawPipe(ctx, pipe.x - cameraX, pipe.y, pipe.width, pipe.height, level.id === 'underground');
  if (level.entryPipe) drawPipe(ctx, level.entryPipe.x - cameraX, level.entryPipe.y, level.entryPipe.width, level.entryPipe.height, level.id === 'underground');
  // A grounded shadow gives the character a readable position in each palette.
  fill(ctx, '#101217', 0, groundScreenY - 1, width, 2);
}
