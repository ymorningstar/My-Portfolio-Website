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

interface CityStyle {
  back: string;
  mid: string;
  front: string;
  rim: string;
  trim: string;
  lit: string;
  litAlt: string;
  dark: string;
  dome: boolean;
  glass: boolean;
  balcony: boolean;
}

const CITY_STYLES: Record<'cairo' | 'neon' | 'underground' | 'showcase', CityStyle> = {
  cairo: {
    back: '#CF9676', mid: '#C18468', front: '#B3765D', rim: '#FFE0A3',
    trim: '#F0C292', lit: '#FFE8A6', litAlt: '#FFD08A', dark: '#6E453B',
    dome: true, glass: false, balcony: true,
  },
  neon: {
    back: '#0A1E2E', mid: '#103248', front: '#0D273A', rim: '#37829B',
    trim: '#48B5C4', lit: '#7DEEF0', litAlt: '#F5B75C', dark: '#06131E',
    dome: false, glass: true, balcony: false,
  },
  underground: {
    back: '#0B1815', mid: '#122520', front: '#0F1E1A', rim: '#376759',
    trim: '#2F5A4D', lit: '#3ED598', litAlt: '#F59E0B', dark: '#07110E',
    dome: false, glass: false, balcony: false,
  },
  showcase: {
    back: '#221740', mid: '#2D2052', front: '#251A47', rim: '#61488C',
    trim: '#E0B85A', lit: '#FFE294', litAlt: '#7DD3FC', dark: '#150E2B',
    dome: true, glass: false, balcony: false,
  },
};

function styleForCity(id: string): CityStyle {
  if (id.startsWith('cairo')) return CITY_STYLES.cairo;
  if (id.startsWith('underground')) return CITY_STYLES.underground;
  if (id.startsWith('showcase')) return CITY_STYLES.showcase;
  return CITY_STYLES.neon;
}

function steppedDome(ctx: Ctx, cx: number, baseY: number, radius: number, body: string, rim: string, dark: string) {
  for (let dy = 0; dy < radius; dy += 3) {
    const half = Math.sqrt(Math.max(0, radius * radius - dy * dy));
    if (half < 1.5) continue;
    fill(ctx, body, cx - half, baseY - dy - 3, half * 2, 3);
    fill(ctx, rim, cx - half, baseY - dy - 3, Math.max(2, half * 0.45), 3);
    fill(ctx, dark, cx + half * 0.4, baseY - dy - 3, Math.max(2, half * 0.6), 3);
  }
}

/** Midground skylines: three depth rows, stepped rooflines, rim-lighting, recessed windows, domes & beacons. */
export function drawCityLandmark(ctx: Ctx, item: Landmark, x: number, time: number) {
  const style = styleForCity(item.id);
  const base = item.y + item.height;
  const count = Math.max(8, Math.round(item.width / 64));
  const unit = item.width / count;
  const rows = [
    [0, style.back, 0.62, unit * 0.44],
    [1, style.mid, 0.82, unit * 0.2],
    [2, style.front, 1, 0],
  ] as const;

  for (const [row, color, scale, inset] of rows) {
    for (let i = 0; i < count; i++) {
      const bx = x + i * unit + inset;
      const bw = unit - 6;
      const bh = item.height * scale * (0.44 + hash(item.x + i * 3 + row * 29) * 0.56);
      const by = base - bh;

      // Primary architectural volume: lit rim, body, shaded right return
      fill(ctx, color, bx, by, bw, bh);
      fill(ctx, style.rim, bx, by, row === 2 ? 3 : 2, bh);
      fill(ctx, style.dark, bx + bw - 8, by, 8, bh);
      // Stepped cornice & roof cap
      fill(ctx, style.dark, bx - 1, by, bw + 2, 3);
      fill(ctx, style.trim, bx - 1, by + 3, bw + 2, 2);

      // Rooftop silhouettes: stepped parapets, domes, minarets, water towers, beacons
      const roof = (i + row * 2) % 6;
      if (style.dome && roof === 1) {
        const dw = Math.max(16, bw - 14);
        fill(ctx, color, bx + (bw - dw) / 2, by - 8, dw, 8);
        steppedDome(ctx, bx + bw / 2, by - 8, dw * 0.46, style.trim, style.rim, style.dark);
        fill(ctx, style.lit, bx + bw / 2 - 1, by - 8 - dw * 0.46 - 5, 2, 5);
      } else if (style.dome && roof === 4) {
        const mx = bx + bw - 15;
        fill(ctx, color, mx, by - 48, 7, 48);
        fill(ctx, style.rim, mx, by - 48, 2, 48);
        fill(ctx, style.trim, mx - 3, by - 30, 13, 3);
        fill(ctx, style.trim, mx + 1, by - 58, 5, 10);
        fill(ctx, style.lit, mx + 3, by - 64, 2, 6);
      } else if (style.balcony && roof === 3) {
        // Cairo rooftop water tank on legs
        fill(ctx, style.dark, bx + 9, by - 8, 2, 8);
        fill(ctx, style.dark, bx + 21, by - 8, 2, 8);
        fill(ctx, color, bx + 7, by - 19, 18, 11);
        fill(ctx, style.rim, bx + 7, by - 19, 3, 11);
        fill(ctx, style.trim, bx + 6, by - 21, 20, 2);
      } else if (roof === 2) {
        fill(ctx, color, bx + 6, by - 8, bw - 12, 8);
        fill(ctx, style.rim, bx + 6, by - 8, 2, 8);
        fill(ctx, style.trim, bx + 6, by - 8, bw - 12, 2);
      } else if (!style.dome && roof === 0) {
        fill(ctx, style.dark, bx + bw * 0.48, by - 22, 2, 22);
        if (Math.sin(time * 2.2 + i + row) > 0.35) {
          fill(ctx, i % 2 ? '#FF6B5E' : style.lit, bx + bw * 0.48 - 1, by - 24, 4, 3);
        }
      }

      // Recessed windows, floor spandrels, and balconies
      const stepX = style.glass ? 9 : 13;
      for (let wy = by + 11; wy < base - 10; wy += 14) {
        if (style.glass) fill(ctx, 'rgba(255, 255, 255, 0.06)', bx + 3, wy - 4, bw - 11, 1);
        else if ((wy - by) % 28 === 11) fill(ctx, style.trim, bx + 3, wy - 4, bw - 11, 1);
        for (let wx = bx + 6; wx < bx + bw - 12; wx += stepX) {
          const roll = hash(wx * 0.37 + wy * 0.91 + row * 3);
          fill(ctx, style.dark, wx - 1, wy - 1, 6, 8);
          if (roll > 0.52) {
            const winColor = roll > 0.78 ? style.litAlt : style.lit;
            ctx.globalAlpha = row === 2 ? 0.78 + 0.22 * Math.sin(time * 0.6 + wx * 0.05 + wy * 0.03) : 0.72;
            fill(ctx, winColor, wx, wy, 4, 6);
            fill(ctx, 'rgba(255, 255, 255, 0.4)', wx, wy, 2, 2);
            ctx.globalAlpha = 1;
          } else {
            fill(ctx, style.dark, wx, wy, 4, 6);
          }
        }
        if (style.balcony && row === 2 && (wy - by) % 28 === 11) {
          fill(ctx, style.dark, bx + 4, wy + 6, bw - 14, 2);
        }
      }
    }
  }
}

interface TowerStyle { body: string; rim: string; side: string; trim: string; lit: string; core?: string }
const TOWER_STYLES: Record<'reactor' | 'security' | 'inception', TowerStyle> = {
  reactor: { body: '#14344A', rim: '#3D8EA6', side: '#0A1E2C', trim: '#48B5C4', lit: '#F5B75C', core: '#7FE3E0' },
  security: { body: '#16281F', rim: '#488872', side: '#0B1613', trim: '#2E5148', lit: '#3ED598' },
  inception: { body: '#2C2050', rim: '#694F99', side: '#1A1234', trim: '#E0B85A', lit: '#FFE08A' },
};

function styleForTower(id: string): TowerStyle {
  if (id.startsWith('security')) return TOWER_STYLES.security;
  if (id.startsWith('inception')) return TOWER_STYLES.inception;
  return TOWER_STYLES.reactor;
}

/** Midground tower: telescoping tiers, cornices, lit panes, crown mast, beacon. */
export function drawTowerLandmark(ctx: Ctx, item: Landmark, x: number, time: number) {
  const style = styleForTower(item.id);
  const base = item.y + item.height;
  const w = item.width;
  const tiers = [
    { top: base - item.height * 0.58, w: w * 0.8 },
    { top: base - item.height * 0.86, w: w * 0.56 },
    { top: base - item.height, w: w * 0.34 },
  ];
  let bottom = base;
  for (const tier of tiers) {
    const tx = x + (w - tier.w) / 2;
    const th = bottom - tier.top;
    fill(ctx, style.body, tx, tier.top, tier.w, th);
    fill(ctx, style.rim, tx, tier.top, 4, th);
    fill(ctx, style.side, tx + tier.w * 0.68, tier.top, tier.w * 0.32, th);
    fill(ctx, style.trim, tx - 4, tier.top, tier.w + 8, 4);
    fill(ctx, style.side, tx - 4, tier.top + 4, tier.w + 8, 2);
    for (let wy = tier.top + 12; wy < bottom - 8; wy += 16) {
      for (let wx = tx + 8; wx < tx + tier.w - 10; wx += 12) {
        const roll = hash(wx * 0.7 + wy * 1.3);
        fill(ctx, roll > 0.44 ? style.lit : style.side, wx, wy, 4, 6);
        if (roll > 0.44) fill(ctx, 'rgba(255, 255, 255, 0.4)', wx, wy, 4, 1);
      }
      fill(ctx, 'rgba(0, 0, 0, 0.2)', tx, wy + 9, tier.w, 1);
    }
    bottom = tier.top;
  }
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
  fill(ctx, style.trim, cx - 1, item.y - 32, 2, 24);
  if (Math.sin(time * 2.6) > 0.1) fill(ctx, '#FF6B5E', cx - 2, item.y - 35, 4, 4);
  fill(ctx, style.side, x + w * 0.06, base - 8, w * 0.88, 8);
}
