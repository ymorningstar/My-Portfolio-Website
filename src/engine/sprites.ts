import type { PhysicsSnapshot } from './physics';
import { getCharacterScale, getLoadedAssets, tileRect } from './assetLoader';

export type CarModel = 'bmw' | 'impala' | 'pontiac';
type Canvas = HTMLCanvasElement;
type Ctx = CanvasRenderingContext2D;
const cache = new Map<string, Canvas>();

function sprite(key: string, width: number, height: number, paint: (ctx: Ctx) => void): Canvas {
  const cached = cache.get(key);
  if (cached) return cached;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D is unavailable');
  ctx.imageSmoothingEnabled = false;
  paint(ctx);
  cache.set(key, canvas);
  return canvas;
}
const rect = (ctx: Ctx, color: string, x: number, y: number, w: number, h: number) => {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w, h);
};
const drawAtlas = (ctx: Ctx, name: string, x: number, y: number, width: number, height: number, time = 0) => {
  const image = getLoadedAssets().tiles;
  const point = tileRect(name, time);
  if (!image || !point) return false;
  ctx.drawImage(image, point.x * 16, point.y * 16, 16, 16, Math.round(x), Math.round(y), Math.round(width), Math.round(height));
  return true;
};

/** One idle-derived scale and feet anchoring for every supplied sprite frame. */
export function drawCharacter(ctx: Ctx, animation: PhysicsSnapshot['animation'], centerX: number, bottomY: number, facing: number, time: number, grounded: boolean, squash = 1) {
  const assets = getLoadedAssets();
  const runFrame = Math.floor(time * 10) % 4;
  const frameIndex = animation === 'violin' ? 5 : animation === 'jump' ? 4 : animation === 'run' ? runFrame + 1 : 0;
  const custom = assets.characterFrames[frameIndex];
  // The core loader gates the scene until all six real frames exist. Never
  // substitute a procedural silhouette during startup or a failed frame slice.
  if (!custom?.width || !custom.height) return;
  // The base scale never changes; squash only breathes ±5% around it and always
  // anchors at the soles, so the black shoes stay flush with the terrain.
  const scale = getCharacterScale();
  const drawWidth = Math.max(1, Math.round(custom.width * scale / Math.sqrt(squash)));
  const drawHeight = Math.max(1, Math.round(custom.height * scale * squash));
  const drawY = Math.round(bottomY - drawHeight + (grounded ? 1 : 0));
  ctx.save();
  ctx.translate(Math.round(centerX + (facing < 0 ? drawWidth / 2 : -drawWidth / 2)), drawY);
  ctx.scale(facing < 0 ? -1 : 1, 1);
  ctx.drawImage(custom, 0, 0, drawWidth, drawHeight);
  ctx.restore();
}

export function drawCar(ctx: Ctx, model: CarModel, x: number, y: number, width = 190, height = 72) {
  const modelIndex = model === 'bmw' ? 0 : model === 'impala' ? 1 : 2;
  const custom = getLoadedAssets().carFrames[modelIndex];
  if (custom?.width) {
    const targetHeight = Math.max(1, Math.round(width * custom.height / custom.width));
    ctx.drawImage(custom, Math.round(x), Math.round(y + height - targetHeight), width, targetHeight);
    return;
  }
  const image = sprite(`car-${model}`, 200, 76, (c) => {
    const copper = model === 'bmw';
    const body = copper ? '#B8734B' : '#15191D';
    const light = copper ? '#E5A06D' : '#454B51';
    const chrome = '#D7E0DF';
    [42, 157].forEach((wx) => {
      rect(c, '#090B0D', wx - 14, 48, 28, 22);
      rect(c, '#2B3035', wx - 10, 51, 20, 18);
      rect(c, chrome, wx - 5, 56, 10, 9);
      rect(c, '#60686D', wx - 2, 58, 4, 5);
    });
    if (copper) {
      rect(c, body, 10, 41, 180, 17);
      rect(c, body, 35, 32, 125, 13);
      rect(c, body, 67, 24, 70, 10);
      rect(c, '#101D28', 77, 25, 52, 14);
      rect(c, '#5E8D9B', 82, 27, 43, 8);
      rect(c, body, 69, 23, 5, 20);
      rect(c, '#15191D', 12, 52, 178, 8);
      rect(c, '#E5A06D', 38, 35, 98, 3);
      rect(c, '#D5F4F1', 169, 42, 17, 4);
      rect(c, '#7FD4DA', 17, 44, 13, 3);
      rect(c, '#15191D', 123, 39, 5, 18);
      rect(c, chrome, 82, 42, 19, 2);
    } else {
      const convertible = model === 'pontiac';
      rect(c, body, 7, 40, 187, 20);
      rect(c, light, 9, 42, 184, 3);
      if (convertible) {
        rect(c, body, 48, 33, 103, 10);
        rect(c, '#263039', 84, 28, 52, 8);
        rect(c, chrome, 82, 26, 56, 2);
        rect(c, '#7B493B', 104, 34, 17, 8);
        rect(c, '#7B493B', 130, 34, 17, 8);
      } else {
        rect(c, body, 52, 26, 91, 16);
        rect(c, '#23323D', 64, 27, 65, 13);
        rect(c, chrome, 62, 25, 70, 2);
        rect(c, chrome, 97, 27, 2, 14);
        rect(c, body, 7, 28, 45, 16);
        rect(c, light, 8, 28, 45, 3);
        rect(c, '#B84035', 9, 34, 7, 5);
      }
      rect(c, chrome, 7, 55, 187, 3);
      rect(c, chrome, 177, 46, 17, 5);
      rect(c, '#F5E6B0', 183, 46, 9, 4);
      rect(c, chrome, 21, 59, 18, 3);
      rect(c, chrome, 161, 59, 27, 3);
    }
  });
  const targetHeight = Math.max(1, Math.round(width * image.height / image.width));
  ctx.drawImage(image, Math.round(x), Math.round(y + height - targetHeight), width, targetHeight);
}

export function drawPipe(ctx: Ctx, x: number, y: number, width: number, height: number, underground = false) {
  const prefix = underground ? 'underground' : 'overworld';
  if (drawAtlas(ctx, `pipe-top-left-${prefix}`, x, y, width / 2, 24)
    && drawAtlas(ctx, `pipe-top-right-${prefix}`, x + width / 2, y, width / 2, 24)) {
    const left = `pipe-left-${prefix}`;
    const right = `pipe-right-${prefix}`;
    for (let row = y + 24; row < y + height; row += 24) {
      drawAtlas(ctx, left, x, row, width / 2, Math.min(24, y + height - row));
      drawAtlas(ctx, right, x + width / 2, row, width / 2, Math.min(24, y + height - row));
    }
    return;
  }
  const image = sprite('warp-pipe', 64, 72, (c) => {
    rect(c, '#123D26', 8, 10, 48, 62);
    rect(c, '#2D8C46', 12, 10, 40, 62);
    rect(c, '#65C65B', 17, 10, 9, 62);
    rect(c, '#1B682F', 43, 10, 9, 62);
    rect(c, '#123D26', 2, 2, 60, 18);
    rect(c, '#3FA34D', 5, 5, 54, 12);
    rect(c, '#8ADE72', 11, 5, 12, 12);
    rect(c, '#1B682F', 47, 5, 12, 12);
  });
  ctx.drawImage(image, x, y, width, height);
}

export function drawBlock(ctx: Ctx, kind: 'brick' | 'question' | 'used', x: number, y: number, size: number, time: number, underground = false) {
  const prefix = underground ? 'underground' : 'overworld';
  if (kind === 'question' && drawAtlas(ctx, `question-${prefix}`, x, y, size, size, time)) return;
  if (kind === 'brick' && drawAtlas(ctx, `brick-${prefix}`, x, y, size, size)) return;
  const frame = kind === 'question' ? Math.floor(time * 3) % 2 : 0;
  const image = sprite(`block-${kind}-${frame}`, 24, 24, (c) => {
    const base = kind === 'brick' ? '#A64F32' : kind === 'used' ? '#75614C' : frame ? '#F6C94C' : '#D99628';
    rect(c, '#382A27', 0, 0, 24, 24);
    rect(c, base, 2, 2, 20, 20);
    rect(c, '#F4C779', 3, 3, 18, 2);
    if (kind === 'brick') {
      rect(c, '#552D28', 2, 10, 20, 2);
      rect(c, '#552D28', 2, 18, 20, 2);
      rect(c, '#552D28', 10, 2, 2, 8);
      rect(c, '#552D28', 6, 12, 2, 6);
      rect(c, '#552D28', 16, 12, 2, 6);
    } else {
      [[4, 4], [18, 4], [4, 18], [18, 18]].forEach(([bx, by]) => rect(c, '#4F3929', bx ?? 0, by ?? 0, 2, 2));
      if (kind === 'question') {
        c.fillStyle = '#FFF4C2';
        c.font = 'bold 18px monospace';
        c.textAlign = 'center';
        c.fillText('?', 12, 18);
      }
    }
  });
  ctx.drawImage(image, Math.round(x), Math.round(y), size, size);
}

export function drawCoin(ctx: Ctx, x: number, y: number, size: number, time: number, underground = false) {
  const coinIndex = Math.floor(time / 0.16) % 5;
  if (drawAtlas(ctx, underground ? `coin-underground-${coinIndex}` : `coin-overworld-${coinIndex}`, x, y, size * 0.7, size)) return;
  const frame = Math.floor(time * 8) % 4;
  const widths = [12, 7, 3, 7];
  const image = sprite(`coin-${frame}`, 12, 20, (c) => {
    const w = widths[frame] ?? 12;
    rect(c, '#9A5C16', 6 - w / 2, 1, w, 18);
    rect(c, '#FFD75A', 6 - w / 2 + 1, 2, Math.max(1, w - 2), 15);
    if (w > 5) rect(c, '#FFF4A8', 4, 4, 2, 10);
  });
  ctx.drawImage(image, Math.round(x + (size * 0.3) / 2), Math.round(y), size * 0.7, size);
}

export function drawChest(ctx: Ctx, x: number, y: number, width: number, height: number, open = 0, time = 0) {
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y));
  ctx.scale(width / 48, height / 48);
  // The body stays planted; only the hinged lid travels, with a short overshoot.
  const eased = Math.min(1, open * 1.14);
  const lidY = 12 - eased * 15;
  const lidH = 9 - eased * 5;
  rect(ctx, '#3B281D', 3, 19, 42, 25);
  rect(ctx, '#A96B31', 6, 21, 36, 20);
  rect(ctx, '#D59B48', 6, 21, 36, 4);
  rect(ctx, '#F2C66D', 9, 22, 30, 2);
  rect(ctx, '#2B2118', 6, 17, 36, 6);
  if (open > 0.08) {
    rect(ctx, '#6E4B1F', 9, 18, 30, 4);
    rect(ctx, '#FFD976', 12, 18, 24 * open, 2);
  }
  rect(ctx, '#3B281D', 3, lidY, 42, lidH + 3);
  rect(ctx, '#C08338', 6, lidY + 2, 36, lidH);
  rect(ctx, '#F2C66D', 9, lidY + 2, 30, 2);
  rect(ctx, '#563820', 6, 29, 36, 3);
  rect(ctx, '#F7D989', 21, 25, 7, 12);
  rect(ctx, '#49321E', 23, 28, 3, 5);
  if (open > 0.12) {
    for (let i = 0; i < 5; i++) {
      const phase = (time * 0.85 + i * 0.21) % 1;
      const sx = 9 + i * 7 + Math.sin(time * 2 + i) * 3;
      const sy = 16 - phase * 25;
      const size = 1 + Math.sin(phase * Math.PI) * 2;
      ctx.globalAlpha = open * Math.sin(phase * Math.PI);
      rect(ctx, '#FFE59B', sx - size / 2, sy, size, 1);
      rect(ctx, '#FFF4C7', sx, sy - size / 2, 1, size);
    }
    ctx.globalAlpha = 1;
  }
  ctx.restore();
}

export function clearSpriteCache() { cache.clear(); }
