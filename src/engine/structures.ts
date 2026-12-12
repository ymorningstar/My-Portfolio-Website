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

interface CityStyle { back: string; mid: string; front: string; trim: string; lit: string; dark: string; dome: boolean; glass: boolean }
const CITY_STYLES: Record<string, CityStyle> = {
  'cairo-skyline': { back: '#C7A288', mid: '#B78D72', front: '#A87F66', trim: '#EBCDA6', lit: 'rgba(255, 231, 186, 0.6)', dark: '#8A6752', dome: true, glass: false },
  'neon-city': { back: '#0A1F30', mid: '#10344A', front: '#0C2839', trim: '#2F6E88', lit: '#8FE8E2', dark: '#071724', dome: false, glass: true },
  'underground-city': { back: '#0D1A16', mid: '#142720', front: '#0F1E19', trim: '#2E5148', lit: '#3ED598', dark: '#081310', dome: false, glass: false },
  'showcase-city': { back: '#221840', mid: '#2C2050', front: '#241A46', trim: '#C9A64B', lit: '#F6CE74', dark: '#160F2E', dome: true, glass: false },
};

/** Midground skylines: three depth rows, real rooflines, individually lit panes. */
export function drawCityLandmark(ctx: Ctx, item: Landmark, x: number, time: number) {
  const style = CITY_STYLES[item.id] ?? CITY_STYLES['neon-city']!;
  const base = item.y + item.height;
  const unit = item.width / 12;
  const rows = [[0, style.back, 0.6, unit * 0.5], [1, style.mid, 0.8, unit * 0.24], [2, style.front, 1, 0]] as const;
  for (const [row, color, scale, inset] of rows) {
    for (let i = 0; i < 12; i++) {
      const bx = x + i * unit + inset;
      const bw = unit - 5;
      const bh = item.height * scale * (0.42 + hash(item.x + i * 3 + row * 29) * 0.58);
      const by = base - bh;
      fill(ctx, color, bx, by, bw, bh);
      fill(ctx, 'rgba(255, 255, 255, 0.07)', bx + 2, by, 2, bh);
      fill(ctx, 'rgba(0, 0, 0, 0.24)', bx + bw - 7, by, 7, bh);
      fill(ctx, style.dark, bx, by, bw, 3);
      fill(ctx, style.trim, bx, by + 3, bw, 1);
      // Rooflines: domes and minarets, stepped parapets, antenna masts.
      if (style.dome && i % 4 === 1) {
        fill(ctx, color, bx + 5, by - 7, bw - 10, 7);
        ctx.fillStyle = style.trim;
        ctx.beginPath(); ctx.arc(bx + bw / 2, by - 6, (bw - 12) / 2, Math.PI, 0); ctx.fill();
        fill(ctx, style.trim, bx + bw / 2 - 1, by - 6 - (bw - 12) / 2 - 4, 2, 5);
      } else if (i % 3 === 2) {
        fill(ctx, color, bx + 4, by - 6, bw - 8, 6);
        fill(ctx, style.trim, bx + 4, by - 6, bw - 8, 1);
      }
      if (style.dome && i % 6 === 3) {
        const mx = bx + bw - 13;
        fill(ctx, color, mx, by - 52, 6, 52);
        fill(ctx, style.trim, mx - 3, by - 32, 12, 3);
        fill(ctx, style.trim, mx + 1, by - 62, 4, 10);
        fill(ctx, style.lit, mx + 2, by - 26, 2, 6);
      }
      if (!style.dome && i % 4 === 0) {
        fill(ctx, style.dark, bx + bw * 0.5, by - 16, 2, 16);
        if (Math.sin(time * 2 + i) > 0.4) fill(ctx, style.lit, bx + bw * 0.5 - 1, by - 18, 4, 3);
      }
      // Individually lit panes over floor slabs, with mullions between floors.
      const stepX = style.glass ? 8 : 12;
      for (let wy = by + 11; wy < base - 7; wy += 13) {
        if (style.glass) fill(ctx, 'rgba(255, 255, 255, 0.05)', bx + 2, wy - 4, bw - 4, 1);
        for (let wx = bx + 5; wx < bx + bw - 7; wx += stepX) {
          const roll = hash(wx * 0.37 + wy * 0.91 + row * 3);
          if (roll < 0.4) fill(ctx, style.dark, wx, wy, 3, 5);
          else if (roll > 0.58) {
            ctx.globalAlpha = row === 2 ? 0.72 + 0.28 * Math.sin(time * 0.5 + wx * 0.05 + wy * 0.03) : 0.7;
            fill(ctx, style.lit, wx, wy, 3, 5);
            ctx.globalAlpha = 1;
          }
        }
      }
    }
  }
}

interface TowerStyle { body: string; side: string; trim: string; lit: string; core?: string }
const TOWER_STYLES: Record<string, TowerStyle> = {
  'reactor-tower': { body: '#14344A', side: '#0A1E2C', trim: '#2F6E88', lit: '#F5B75C', core: '#7FE3E0' },
  'security-tower': { body: '#16281F', side: '#0B1613', trim: '#2E5148', lit: '#3ED598' },
  'inception-spire': { body: '#2C2050', side: '#1A1234', trim: '#C9A64B', lit: '#F6CE74' },
};

/** Midground tower: telescoping tiers, cornices, lit panes, crown mast, beacon. */
export function drawTowerLandmark(ctx: Ctx, item: Landmark, x: number, time: number) {
  const style = TOWER_STYLES[item.id] ?? TOWER_STYLES['reactor-tower']!;
  const base = item.y + item.height;
  const w = item.width;
  const tiers = [
    { top: base - item.height * 0.58, w: w * 0.78 },
    { top: base - item.height * 0.86, w: w * 0.56 },
    { top: base - item.height, w: w * 0.34 },
  ];
  let bottom = base;
  for (const tier of tiers) {
    const tx = x + (w - tier.w) / 2;
    const th = bottom - tier.top;
    fill(ctx, style.body, tx, tier.top, tier.w, th);
    fill(ctx, 'rgba(255, 255, 255, 0.07)', tx + 3, tier.top, 3, th);
    fill(ctx, style.side, tx + tier.w * 0.66, tier.top, tier.w * 0.34, th);
    fill(ctx, style.trim, tx - 3, tier.top, tier.w + 6, 3);
    fill(ctx, style.side, tx - 3, tier.top + 3, tier.w + 6, 2);
    for (let wy = tier.top + 12; wy < bottom - 8; wy += 16) {
      for (let wx = tx + 8; wx < tx + tier.w - 10; wx += 12) {
        const roll = hash(wx * 0.7 + wy * 1.3);
        fill(ctx, roll > 0.45 ? style.lit : style.side, wx, wy, 4, 6);
        if (roll > 0.45) fill(ctx, 'rgba(255, 255, 255, 0.35)', wx, wy, 4, 1);
      }
      fill(ctx, 'rgba(0, 0, 0, 0.18)', tx, wy + 9, tier.w, 1);
    }
    bottom = tier.top;
  }
  // Each world's tower keeps one living detail: reactor core, scanner, or none.
  if (style.core) {
    const cx = x + w / 2;
    fill(ctx, style.side, cx - 5, base - item.height * 0.55, 10, item.height * 0.5);
    for (let y = base - item.height * 0.53; y < base - 12; y += 10) {
      ctx.globalAlpha = 0.45 + 0.55 * Math.abs(Math.sin(time * 1.8 + y * 0.05));
      fill(ctx, style.core, cx - 2, y, 4, 6);
      ctx.globalAlpha = 1;
    }
  }
  const cx = x + w / 2;
  fill(ctx, style.side, cx - w * 0.08, item.y - 10, w * 0.16, 10);
  fill(ctx, style.trim, cx - 1, item.y - 30, 2, 22);
  if (Math.sin(time * 2.6) > 0.1) fill(ctx, '#FF6B5E', cx - 2, item.y - 33, 4, 4);
  fill(ctx, style.side, x + w * 0.06, base - 8, w * 0.88, 8);
}
