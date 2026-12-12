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
const line = (ctx: Ctx, color: string, points: readonly number[], width = 1) => {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.moveTo(points[0] ?? 0, points[1] ?? 0);
  for (let i = 2; i < points.length; i += 2) ctx.lineTo(points[i] ?? 0, points[i + 1] ?? 0);
  ctx.stroke();
};

function character(pose: string): Canvas {
  return sprite(`youssif-${pose}`, 32, 48, (ctx) => {
    const running = pose.startsWith('run');
    const frame = running ? Number(pose.slice(-1)) : 0;
    const violin = pose === 'violin';
    const pipe = pose === 'pipe';
    const jump = pose === 'jump';
    const flag = pose === 'flagpole';
    const skin = '#C98E68';
    const skinLight = '#E5B58C';
    const hair = '#17171B';
    const leather = '#171B22';
    // Shoes and dark denim: four distinct running silhouettes.
    rect(ctx, '#202733', 10, 31, 5, 12);
    rect(ctx, '#202733', 18, 31, 5, 12);
    if (running || jump) {
      const strides = [[-3, 3], [-1, 1], [3, -3], [1, -1]][frame] ?? [0, 0];
      rect(ctx, '#202733', 10 + strides[0], 32, 5, 10);
      rect(ctx, '#202733', 18 + strides[1], 32, 5, 10);
      rect(ctx, '#090B0D', 8 + strides[0], 42, 8, 3);
      rect(ctx, '#090B0D', 17 + strides[1], 42, 8, 3);
    } else if (flag) {
      rect(ctx, '#202733', 13, 31, 6, 12);
      rect(ctx, '#090B0D', 12, 42, 9, 3);
    } else {
      rect(ctx, '#090B0D', 8, 43, 9, 3);
      rect(ctx, '#090B0D', 17, 43, 9, 3);
    }
    // Leather jacket, white tee, seams and metallic zipper.
    rect(ctx, leather, 7, 16, 19, 17);
    rect(ctx, '#0D1016', 5, 18, 4, 14);
    rect(ctx, '#0D1016', 24, 18, 4, 14);
    rect(ctx, '#F5F1E8', 13, 17, 7, 13);
    rect(ctx, '#D8D5CF', 13, 28, 7, 2);
    rect(ctx, '#343B46', 8, 17, 4, 3);
    rect(ctx, '#343B46', 21, 17, 4, 3);
    rect(ctx, '#89919B', 12, 19, 1, 12);
    rect(ctx, '#89919B', 21, 19, 1, 12);
    rect(ctx, '#39424D', 8, 29, 3, 1);
    rect(ctx, '#39424D', 22, 29, 3, 1);
    // Hands and pose-specific arms.
    if (violin) {
      rect(ctx, leather, 4, 18, 9, 4);
      rect(ctx, skin, 3, 17, 4, 4);
      rect(ctx, leather, 23, 20, 6, 4);
      rect(ctx, skinLight, 27, 19, 4, 4);
      rect(ctx, '#7E3F26', 3, 14, 13, 5);
      rect(ctx, '#B66A3C', 4, 14, 8, 3);
      rect(ctx, '#281C18', 0, 15, 6, 2);
      rect(ctx, '#E4C99B', 8, 14, 1, 4);
      line(ctx, '#E8D9B9', [5, 10, 27, 25], 1);
    } else if (flag) {
      rect(ctx, skinLight, 25, 15, 4, 5);
      rect(ctx, skinLight, 24, 25, 4, 5);
    } else if (pipe) {
      rect(ctx, leather, 9, 13, 4, 7);
      rect(ctx, leather, 21, 13, 4, 7);
      rect(ctx, skinLight, 9, 12, 4, 3);
      rect(ctx, skinLight, 21, 12, 4, 3);
    } else {
      rect(ctx, skin, 5, 30, 4, 4);
      rect(ctx, skin, 24, 30, 4, 4);
    }
    // Clean-shaven face, sleek dark sport shades, and irregular curls.
    rect(ctx, skin, 9, 5, 16, 12);
    rect(ctx, skinLight, 11, 8, 11, 7);
    rect(ctx, hair, 8, 2, 18, 5);
    [[7, 3], [10, 0], [14, 1], [18, 0], [22, 2], [25, 4], [6, 6]].forEach(([x, y]) => rect(ctx, hair, x ?? 0, y ?? 0, 4, 4));
    rect(ctx, skinLight, 16, 12, 5, 1);
    rect(ctx, '#071018', 8, 7, 8, 4);
    rect(ctx, '#071018', 18, 7, 8, 4);
    rect(ctx, '#22404B', 9, 8, 6, 2);
    rect(ctx, '#22404B', 19, 8, 6, 2);
    rect(ctx, '#8FC9D4', 10, 8, 2, 1);
    rect(ctx, '#8FC9D4', 20, 8, 2, 1);
    rect(ctx, '#071018', 16, 8, 2, 1);
  });
}

/**
 * Feet-anchored drawing: one idle-derived scale for every frame, so head/jacket/glasses
 * never change size between poses. Feet stay pinned to the support surface; only the
 * silhouette above them changes. Horizontal center tracks the collision body, so
 * per-frame width differences never cause lateral sliding.
 */
export function drawCharacter(ctx: Ctx, animation: PhysicsSnapshot['animation'], centerX: number, bottomY: number, facing: number, time: number, grounded: boolean) {
  const assets = getLoadedAssets();
  const runFrame = Math.floor(time * 10) % 4;
  const frameIndex = animation === 'violin' ? 5 : animation === 'jump' ? 4 : animation === 'run' ? runFrame + 1 : 0;
  const custom = assets.characterFrames[frameIndex];
  const image = custom?.width ? custom : character(animation === 'run' ? `run${runFrame}` : animation);
  const scale = getCharacterScale();
  const drawWidth = custom?.width ? Math.max(1, Math.round(custom.width * scale)) : 32;
  const drawHeight = custom?.height ? Math.max(1, Math.round(custom.height * scale)) : 52;
  const drawY = Math.round(bottomY - drawHeight + (grounded ? 1 : 0));
  ctx.save();
  ctx.translate(Math.round(centerX + (facing < 0 ? drawWidth / 2 : -drawWidth / 2)), drawY);
  ctx.scale(facing < 0 ? -1 : 1, 1);
  ctx.drawImage(image, 0, 0, drawWidth, drawHeight);
  ctx.restore();
}

export function drawCar(ctx: Ctx, model: CarModel, x: number, y: number, width = 190, height = 72) {
  const modelIndex = model === 'bmw' ? 0 : model === 'impala' ? 1 : 2;
  const custom = getLoadedAssets().carFrames[modelIndex];
  if (custom?.width) {
    // Width-driven, aspect-preserved: wheels stay circular, cars fit their garage
    // spot exactly, and tires sit flush on the ground line.
    const targetHeight = Math.max(1, Math.round(width * custom.height / custom.width));
    ctx.drawImage(custom, Math.round(x), Math.round(y + height - targetHeight), width, targetHeight);
    return;
  }
  const image = sprite(`car-${model}`, 200, 76, (c) => {
    const copper = model === 'bmw';
    const body = copper ? '#B8734B' : '#15191D';
    const light = copper ? '#E5A06D' : '#454B51';
    const chrome = '#D7E0DF';
    // Two-pixel wheels with bright hubs keep the silhouette legible.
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
        // The 1959 coupe's dramatic horizontal tailfins.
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

export function drawChest(ctx: Ctx, x: number, y: number, width: number, height: number) {
  const image = sprite('credentials-chest', 48, 48, (c) => {
    rect(c, '#3B281D', 3, 12, 42, 32);
    rect(c, '#A96B31', 6, 16, 36, 25);
    rect(c, '#D59B48', 6, 12, 36, 9);
    rect(c, '#F2C66D', 9, 13, 30, 3);
    rect(c, '#563820', 6, 25, 36, 3);
    rect(c, '#F7D989', 21, 21, 7, 12);
    rect(c, '#49321E', 23, 24, 3, 5);
  });
  ctx.drawImage(image, x, y, width, height);
}

export function clearSpriteCache() { cache.clear(); }
