import type { PhysicsSnapshot } from './physics';
import { getCharacterScale, getLoadedAssets, TARGET_IDLE_HEIGHT, tileRect } from './assetLoader';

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

/** One idle-derived scale and feet anchoring for every supplied sprite frame (including 2-frame dizzy). */
export function drawCharacter(ctx: Ctx, animation: PhysicsSnapshot['animation'], centerX: number, bottomY: number, facing: number, time: number, grounded: boolean, squash = 1) {
  const assets = getLoadedAssets();
  if (animation === 'dizzy') {
    const dizzyFrames = assets.living.dizzyFrames;
    const frame = dizzyFrames[Math.floor(time * 5.5) % Math.max(1, dizzyFrames.length)];
    if (frame?.width && frame.height) {
      // Orbiting stars sit ~28% above Youssif's hair, so scaling total height by 1.28x keeps his body exact 1:1.
      const scale = (TARGET_IDLE_HEIGHT * 1.28) / frame.height;
      const drawWidth = Math.max(1, Math.round(frame.width * scale));
      const drawHeight = Math.max(1, Math.round(frame.height * scale));
      const drawY = Math.round(bottomY - drawHeight + (grounded ? 1 : 0));
      ctx.save();
      ctx.translate(Math.round(centerX + (facing < 0 ? drawWidth / 2 : -drawWidth / 2)), drawY);
      ctx.scale(facing < 0 ? -1 : 1, 1);
      ctx.drawImage(frame, 0, 0, drawWidth, drawHeight);
      ctx.restore();
      return;
    }
  }
  const runFrame = Math.floor(time * 10) % 4;
  const frameIndex = animation === 'violin' ? 5 : animation === 'jump' ? 4 : animation === 'run' ? runFrame + 1 : 0;
  const custom = assets.characterFrames[frameIndex];
  if (!custom?.width || !custom.height) return;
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

/** Crisp 16x16 authentic NES Mario empty beveled metallic-brown block with 4 balanced corner rivets. */
function getUsedBlockSprite(underground: boolean): Canvas {
  return sprite(`block-used-nes-${underground ? 'ug' : 'ow'}`, 16, 16, (c) => {
    const outline = underground ? '#0C1918' : '#26140C';
    const hi = underground ? '#578A79' : '#C8925C';
    const body = underground ? '#31584D' : '#8F5B34';
    const inner = underground ? '#284A40' : '#7E4E2B';
    const shade = underground ? '#17302A' : '#53301A';
    const rivetDark = underground ? '#0D1E1B' : '#331B0E';
    const rivetHi = underground ? '#7BB5A2' : '#E0B27E';

    // 1px outer pixel border
    rect(c, outline, 0, 0, 16, 16);
    // Main beveled plate
    rect(c, body, 1, 1, 14, 14);
    // Balanced top & left highlight bevel (never a single garish yellow bar!)
    rect(c, hi, 1, 1, 13, 1);
    rect(c, hi, 1, 1, 1, 13);
    // Balanced bottom & right shadow bevel
    rect(c, shade, 2, 14, 13, 1);
    rect(c, shade, 14, 2, 1, 13);
    // Subtle recessed central metallic panel
    rect(c, inner, 3, 3, 10, 10);
    rect(c, body, 4, 4, 8, 8);
    // Four perfectly balanced 2x2 corner rivets with specular catchlight
    const rivets: readonly [number, number][] = [[2, 2], [12, 2], [2, 12], [12, 12]];
    for (const [rx, ry] of rivets) {
      rect(c, rivetDark, rx, ry, 2, 2);
      rect(c, rivetHi, rx, ry, 1, 1);
    }
  });
}

export function drawBlock(ctx: Ctx, kind: 'brick' | 'question' | 'used', x: number, y: number, size: number, time: number, underground = false) {
  const prefix = underground ? 'underground' : 'overworld';
  if (kind === 'used') {
    ctx.drawImage(getUsedBlockSprite(underground), Math.round(x), Math.round(y), size, size);
    return;
  }
  if (kind === 'question' && drawAtlas(ctx, `question-${prefix}`, x, y, size, size, time)) return;
  if (kind === 'brick' && drawAtlas(ctx, `brick-${prefix}`, x, y, size, size)) return;
  const frame = kind === 'question' ? Math.floor(time * 3) % 2 : 0;
  const image = sprite(`block-${kind}-${frame}`, 16, 16, (c) => {
    const base = kind === 'brick' ? '#A64F32' : frame ? '#F6C94C' : '#D99628';
    rect(c, '#2E1A12', 0, 0, 16, 16);
    rect(c, base, 1, 1, 14, 14);
    rect(c, '#F7D286', 1, 1, 13, 1);
    rect(c, '#F7D286', 1, 1, 1, 13);
    rect(c, '#6E3C1C', 2, 14, 13, 1);
    rect(c, '#6E3C1C', 14, 2, 1, 13);
    if (kind === 'brick') {
      rect(c, '#4E2618', 1, 7, 14, 1);
      rect(c, '#4E2618', 1, 12, 14, 1);
      rect(c, '#4E2618', 7, 1, 1, 6);
      rect(c, '#4E2618', 4, 8, 1, 4);
      rect(c, '#4E2618', 11, 8, 1, 4);
    } else {
      [[2, 2], [12, 2], [2, 12], [12, 12]].forEach(([bx, by]) => rect(c, '#4F321B', bx ?? 0, by ?? 0, 2, 2));
      c.fillStyle = '#FFF6CE';
      c.font = 'bold 11px monospace';
      c.textAlign = 'center';
      c.fillText('?', 8, 12);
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

/** World 1-3 Treasure Chest: visibly closed with golden clasp glint, smoothly pops open when triggered. */
export function drawChest(ctx: Ctx, x: number, y: number, width: number, height: number, open = 0, time = 0) {
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y));
  ctx.scale(width / 48, height / 48);

  // Ground contact shadow
  rect(ctx, 'rgba(6, 10, 8, 0.4)', 2, 43, 44, 4);

  // Lower chest wooden body with riveted brass straps
  rect(ctx, '#2E1E14', 3, 21, 42, 24);
  rect(ctx, '#8F5626', 6, 23, 36, 20);
  rect(ctx, '#B97834', 6, 23, 36, 4);
  rect(ctx, '#6D3E1C', 6, 39, 36, 4);
  // Horizontal plank seam & iron bands
  rect(ctx, '#4C2B14', 6, 31, 36, 2);
  rect(ctx, '#D9A74E', 10, 23, 4, 20);
  rect(ctx, '#D9A74E', 34, 23, 4, 20);
  rect(ctx, '#F7D882', 10, 23, 2, 20);
  rect(ctx, '#F7D882', 34, 23, 2, 20);

  // Interior cavity & radiant gold treasure glow once lid lifts
  rect(ctx, '#20150E', 6, 18, 36, 6);
  if (open > 0.06) {
    rect(ctx, '#8B5A1E', 8, 18, 32, 5);
    rect(ctx, '#FFD55C', 10, 17, 28, 4);
    rect(ctx, '#FFF4C2', 14, 16, 20 * Math.min(1, open), 3);
  }

  // Hinged lid: rests flush when closed (open === 0), pivots cleanly up when open
  const eased = Math.min(1, open * 1.12);
  const lidY = Math.round(12 - eased * 13);
  const lidH = Math.max(5, Math.round(10 - eased * 4));
  rect(ctx, '#2E1E14', 3, lidY, 42, lidH + 3);
  rect(ctx, '#B97834', 6, lidY + 2, 36, lidH);
  rect(ctx, '#F2C66D', 8, lidY + 2, 32, 2);
  rect(ctx, '#D9A74E', 10, lidY + 2, 4, lidH);
  rect(ctx, '#D9A74E', 34, lidY + 2, 4, lidH);

  // Center golden lock plate & keyhole
  rect(ctx, '#3A2414', 19, 23, 10, 12);
  rect(ctx, '#F6D379', 20, 24, 8, 10);
  rect(ctx, '#FFF4C8', 21, 25, 3, 3);
  rect(ctx, '#3A2414', 23, 28, 2, 4);

  // Closed golden glint shimmer inviting visitors to walk close or tap
  if (open <= 0.08) {
    const glint = Math.max(0, Math.sin(time * 2.8));
    if (glint > 0.45) {
      ctx.globalAlpha = (glint - 0.45) * 1.8;
      rect(ctx, '#FFF9DC', 22, 13, 4, 2);
      rect(ctx, '#FFF9DC', 23, 11, 2, 6);
      ctx.globalAlpha = 1;
    }
  }
  ctx.restore();
}

function clearSpriteCache() { cache.clear(); }
void clearSpriteCache;
