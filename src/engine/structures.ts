import type { Landmark } from '../data/levels';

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

/** Midground city landmark: two silhouette rows, rooftop details, lit windows. */
export function drawCityLandmark(ctx: Ctx, item: Landmark, x: number, time: number) {
  const unit = item.width / 14;
  for (const [row, inset] of [[0, 12], [1, 0]] as const) {
    for (let i = 0; i < 14; i++) {
      const bx = x + i * unit + inset;
      const bh = item.height * (0.35 + hash(item.x + i + row * 17) * 0.56);
      const by = item.y + item.height - bh;
      fill(ctx, item.color ?? '#31516D', bx, by, unit - 3, bh);
      fill(ctx, 'rgba(8, 14, 22, 0.35)', bx, by, unit - 3, 3);
      fill(ctx, 'rgba(255, 255, 255, 0.08)', bx + unit * 0.16, by + 4, 2, bh - 8);
      if (row === 1) {
        for (let wy = by + 12; wy < item.y + item.height - 8; wy += 16) {
          for (let wx = bx + 5; wx < bx + unit - 7; wx += 11) {
            const lit = Math.sin(time * 0.8 + wx + wy) > -0.3;
            if (lit) fill(ctx, '#F7CF78', wx, wy, 2, 3);
          }
        }
        if (i % 4 === 1) {
          fill(ctx, '#1C2C3C', bx, by - 7, 3, 7);
          fill(ctx, '#2A3A4A', bx + unit * 0.5, by - 4, 2, 4);
        }
        if (i % 5 === 2) fill(ctx, '#25384A', bx + unit * 0.18, by - 5, unit * 0.56, 5);
      }
    }
  }
}

/** Midground tower landmark: paneled shaft, warm window bands, beacon spire. */
export function drawTowerLandmark(ctx: Ctx, item: Landmark, x: number, time: number) {
  const color = item.color ?? '#446A78';
  fill(ctx, color, x + item.width * 0.18, item.y + 24, item.width * 0.64, item.height - 24);
  fill(ctx, 'rgba(255, 255, 255, 0.08)', x + item.width * 0.22, item.y + 28, 3, item.height - 36);
  fill(ctx, 'rgba(0, 0, 0, 0.28)', x + item.width * 0.62, item.y + 24, item.width * 0.2, item.height - 24);
  fill(ctx, '#192634', x + item.width * 0.35, item.y + 12, item.width * 0.3, 14);
  fill(ctx, color, x + item.width * 0.43, item.y, item.width * 0.14, 16);
  const beacon = Math.sin(time * 2.6) > 0.2;
  if (beacon) fill(ctx, '#FF6B5E', x + item.width * 0.49, item.y - 3, 3, 3);
  for (let y = item.y + 44; y < item.y + item.height - 10; y += 22) {
    fill(ctx, '#0F202B', x + item.width * 0.32, y - 3, item.width * 0.36, 10);
    fill(ctx, '#F59E0B', x + item.width * 0.38, y, item.width * 0.24, 4);
    fill(ctx, 'rgba(253, 230, 138, 0.5)', x + item.width * 0.4, y + 1, item.width * 0.06, 2);
  }
  for (let y = item.y + 24; y < item.y + item.height; y += 16) fill(ctx, 'rgba(6, 12, 18, 0.18)', x + item.width * 0.18, y, item.width * 0.64, 1);
}
