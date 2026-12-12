import type { WorldLevel } from '../data/levels';
import { drawTile } from './assetLoader';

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
const visible = (x: number, w: number, width: number, pad = 120) => x + w >= -pad && x <= width + pad;

/** Cairo domes, minarets and the Cairo Tower, dissolved in warm morning haze. */
function cairoSkyline(ctx: Ctx, cameraX: number, width: number, base: number) {
  const depth = 0.3;
  const unit = 86;
  const start = Math.floor((cameraX * depth - 160) / unit);
  const end = Math.ceil((cameraX * depth + width + 160) / unit);
  for (let i = start; i <= end; i++) {
    const x = i * unit - cameraX * depth;
    const h = 38 + hash(i) * 78;
    const w = unit - 20 + hash(i + 9) * 10;
    fill(ctx, '#C4A08C', x, base - h, w, h);
    fill(ctx, '#B08D7B', x, base - h, w, 3);
    fill(ctx, '#D4B39A', x + 3, base - h + 3, 2, h - 3);
    if (i % 7 === 2) {
      // Dome with its drum.
      fill(ctx, '#C9A791', x + 8, base - h - 8, w - 16, 9);
      ctx.fillStyle = '#CDAE96';
      ctx.beginPath(); ctx.arc(x + w / 2, base - h - 6, (w - 18) / 2, Math.PI, 0); ctx.fill();
      fill(ctx, '#D9BE9F', x + w / 2 - 1, base - h - 6 - (w - 18) / 2 - 3, 2, 4);
    }
    if (i % 6 === 4) {
      // Slender minaret with balcony and finial.
      const mx = x + w - 18;
      fill(ctx, '#B08D7B', mx, base - h - 66, 7, 66);
      fill(ctx, '#CDAE96', mx - 3, base - h - 44, 13, 4);
      fill(ctx, '#B08D7B', mx + 1, base - h - 80, 5, 16);
      ctx.fillStyle = '#CDAE96';
      ctx.beginPath(); ctx.moveTo(mx - 1, base - h - 80); ctx.lineTo(mx + 3.5, base - h - 92); ctx.lineTo(mx + 8, base - h - 80); ctx.fill();
    }
    for (let wy = base - h + 12; wy < base - 10; wy += 16) for (let wx = x + 10; wx < x + w - 10; wx += 16) {
      if (hash(wx * 0.7 + wy) > 0.72) fill(ctx, 'rgba(238, 211, 174, 0.55)', wx, wy, 3, 4);
    }
  }
  // The Cairo Tower: tapered lattice shaft, ring deck, antenna.
  const tx = 1400 - cameraX * depth;
  if (visible(tx, 40, width, 200)) {
    fill(ctx, '#B99C86', tx + 13, base - 200, 14, 200);
    fill(ctx, '#A88A76', tx + 10, base - 14, 20, 14);
    fill(ctx, '#CDB49B', tx + 15, base - 200, 3, 200);
    fill(ctx, '#B99C86', tx + 6, base - 148, 28, 8);
    fill(ctx, '#CDB49B', tx + 2, base - 160, 36, 12);
    fill(ctx, '#B99C86', tx + 18, base - 214, 4, 14);
    fill(ctx, '#8F7864', tx + 19, base - 222, 2, 10);
    for (let k = 0; k < 4; k++) fill(ctx, 'rgba(90, 70, 58, 0.35)', tx + 16 + k * 5, base - 196, 1, 40);
  }
}

function originBackdrop(ctx: Ctx, cameraX: number, width: number, height: number) {
  const haze = ctx.createLinearGradient(0, height * 0.5, 0, height * 0.85);
  haze.addColorStop(0, 'rgba(255, 228, 181, 0)');
  haze.addColorStop(1, 'rgba(255, 228, 181, 0.42)');
  ctx.fillStyle = haze; ctx.fillRect(0, height * 0.5, width, height * 0.35);
  // Hazed desert plain so the far skyline sits on ground, never on open sky.
  const plain = ctx.createLinearGradient(0, height * 0.72, 0, height * 0.82);
  plain.addColorStop(0, 'rgba(240, 214, 176, 0)');
  plain.addColorStop(0.4, 'rgba(230, 198, 156, 0.5)');
  plain.addColorStop(1, 'rgba(230, 198, 156, 0.55)');
  ctx.fillStyle = plain; ctx.fillRect(0, height * 0.72, width, height * 0.1);
  cairoSkyline(ctx, cameraX, width, height * 0.76);
  // Layered sunlit hills, two depths, one quieter than the other.
  for (const [depth, base, radius, color, highlight] of [[0.42, height * 0.86, 190, '#A9C08A', '#BDD19C'], [0.58, height * 0.94, 150, '#8AAE6B', '#9FC488']] as const) {
    const step = radius * 1.4;
    const start = Math.floor((cameraX * depth - step - width) / step);
    const end = Math.ceil((cameraX * depth + width) / step);
    for (let i = start; i <= end; i++) {
      const x = i * step + hash(i * 2.7) * step * 0.4 - cameraX * depth;
      const r = radius * (0.72 + hash(i) * 0.5);
      // Stepped pixel mounds, lit along the upper-left contour — no vector blobs.
      for (let s = 0; s < r; s += 7) {
        const half = Math.sqrt(Math.max(0, r * r - s * s));
        fill(ctx, color, x - half, base - s - 7, half * 2, 7);
        if (s > r * 0.35) fill(ctx, highlight, x - half + 2, base - s - 7, half * 0.9, 7);
      }
    }
  }
}

function engineBackdrop(ctx: Ctx, cameraX: number, width: number, height: number, time: number) {
  // Constellation beams ripple between far nodes, as in a slow data plot.
  const nodes = Array.from({ length: 7 }, (_, i) => ({ x: ((i * 211 - cameraX * 0.1) % (width + 200) + width + 200) % (width + 200) - 100, y: 40 + hash(i + 31) * height * 0.32 }));
  ctx.save();
  ctx.strokeStyle = 'rgba(72, 198, 200, 0.28)';
  ctx.lineWidth = 1;
  ctx.setLineDash([3, 9]);
  ctx.lineDashOffset = -time * 16;
  ctx.beginPath();
  nodes.forEach((node, i) => (i ? ctx.lineTo(node.x, node.y) : ctx.moveTo(node.x, node.y)));
  ctx.stroke();
  ctx.restore();
  nodes.forEach((node, i) => {
    ctx.globalAlpha = 0.4 + 0.6 * Math.abs(Math.sin(time * 1.6 + i));
    fill(ctx, '#9FE8E2', node.x - 1, node.y - 1, 3, 3);
    ctx.globalAlpha = 1;
  });
  // Far spires, then the lit glass skyline.
  for (const [depth, base, color, windowColor, lit] of [[0.18, height * 0.8, '#0A1B28', '#2E5F75', 0.22], [0.42, height * 0.825, '#123043', null, 0]] as const) {
    const unit = depth > 0.3 ? 105 : 92;
    const start = Math.floor((cameraX * depth - 200) / unit);
    const end = Math.ceil((cameraX * depth + width + 200) / unit);
    for (let i = start; i <= end; i++) {
      const x = i * unit - cameraX * depth;
      const w = unit - 14 + hash(i + 5) * 8;
      const h = (depth > 0.3 ? 120 : 90) + hash(i * 1.7) * 220;
      fill(ctx, color, x, base - h, w, h);
      fill(ctx, 'rgba(0, 0, 0, 0.28)', x, base - h, w, 4);
      if (depth > 0.3) {
        fill(ctx, 'rgba(27, 69, 96, 0.85)', x + w * 0.62, base - h + 8, w * 0.2, h - 8);
        for (let wy = base - h + 14; wy < base - 12; wy += 13) for (let wx = x + 6; wx < x + w - 8; wx += 11) {
          const roll = hash(wx * 0.31 + wy * 0.77 + i);
          if (roll > 0.44) fill(ctx, roll > 0.72 ? 'rgba(245, 183, 92, 0.72)' : 'rgba(111, 216, 222, 0.62)', wx, wy, 3, 4);
        }
        if (i % 4 === 1) {
          fill(ctx, '#0E2735', x + w / 2 - 1, base - h - 26, 2, 26);
          if (Math.sin(time * 2.4 + i) > 0.55) fill(ctx, '#FF6B5E', x + w / 2 - 1.5, base - h - 27, 3, 3);
        }
        fill(ctx, '#0D2331', x + 5, base - h - 10, w * 0.36, 10);
      } else {
        for (let wy = base - h + 12; wy < base - 8; wy += 16) for (let wx = x + 8; wx < x + w - 8; wx += 14) {
          if (windowColor && hash(wx + wy * 1.3 + lit) > 0.8) fill(ctx, windowColor, wx, wy, 2, 3);
        }
      }
    }
  }
  const glow = ctx.createLinearGradient(0, height * 0.6, 0, height);
  glow.addColorStop(0, 'rgba(18, 62, 74, 0)');
  glow.addColorStop(1, 'rgba(18, 62, 74, 0.35)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, height * 0.6, width, height * 0.4);
}

function undergroundBackdrop(ctx: Ctx, cameraX: number, width: number, height: number, time: number) {
  // Recessed server bays with blinking status LEDs on the back wall.
  for (let i = Math.floor(cameraX * 0.5 / 230) - 1; i <= Math.ceil((cameraX * 0.5 + width) / 230); i++) {
    const x = i * 230 - cameraX * 0.5;
    fill(ctx, '#0B1116', x, height * 0.44, 168, height * 0.36);
    fill(ctx, '#111C22', x + 5, height * 0.44 + 5, 158, height * 0.36 - 10);
    for (let row = 0; row < 9; row++) {
      fill(ctx, '#16262B', x + 12, height * 0.46 + row * 20, 144, 14);
      for (let dot = 0; dot < 3; dot++) {
        const lit = Math.sin(time * (1.2 + dot * 0.7) + i + row * 0.9) > (dot === 1 ? -0.2 : 0.35);
        fill(ctx, lit ? (dot === 1 ? '#F59E0B' : '#10B981') : '#0D1B1E', x + 124 + dot * 9, height * 0.46 + row * 20 + 5, 3, 3);
      }
    }
  }
  // Ceiling brick courses and overhead conduits.
  for (let row = 0; row < 3; row++) for (let x = -((cameraX % 16) + 16) % 16; x < width + 16; x += 16) {
    drawTile(ctx, 'brick-underground', x, row * 16, 0, 'underground');
  }
  const ceilingShade = ctx.createLinearGradient(0, 48, 0, 96);
  ceilingShade.addColorStop(0, 'rgba(5, 8, 10, 0.55)');
  ceilingShade.addColorStop(1, 'rgba(5, 8, 10, 0)');
  ctx.fillStyle = ceilingShade;
  ctx.fillRect(0, 48, width, 48);
  for (const y of [76, 102]) {
    fill(ctx, '#132025', 0, y, width, 9);
    fill(ctx, '#23363A', 0, y + 1, width, 2);
    fill(ctx, '#0B1417', 0, y + 7, width, 2);
    const start = Math.floor(cameraX / 180);
    for (let i = start; i <= start + Math.ceil(width / 180) + 1; i++) fill(ctx, '#31474A', i * 180 - cameraX - 3, y - 1, 6, 11);
  }
  // Vaulted arches bridging the columns.
  for (let i = Math.floor(cameraX / 360) - 1; i <= Math.ceil((cameraX + width) / 360); i++) {
    const x = i * 360 - cameraX + 22;
    ctx.save();
    ctx.strokeStyle = '#182B29';
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.arc(x + 158, 244, 158, Math.PI, 0);
    ctx.stroke();
    ctx.strokeStyle = '#2E5148';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x + 158, 240, 152, Math.PI, 0);
    ctx.stroke();
    ctx.restore();
    fill(ctx, '#294741', x + 150, 76, 16, 12);
  }
  // Grounded stone columns with capitals and plinths.
  for (let i = Math.floor(cameraX / 360) - 1; i <= Math.ceil((cameraX + width) / 360); i++) {
    const x = i * 360 - cameraX;
    if (!visible(x, 44, width)) continue;
    fill(ctx, '#0F1D1E', x, 74, 44, height - 74);
    fill(ctx, '#1E3634', x + 4, 74, 30, height - 74);
    fill(ctx, '#2E5148', x + 6, 78, 4, height - 86);
    fill(ctx, '#0F1D1E', x - 8, 74, 60, 18);
    fill(ctx, '#294741', x - 8, 74, 60, 4);
    fill(ctx, '#0F1D1E', x - 10, height - 40, 64, 24);
    fill(ctx, '#294741', x - 10, height - 40, 64, 4);
    for (let y = 110; y < height - 48; y += 46) fill(ctx, 'rgba(8, 15, 16, 0.4)', x + 4, y, 30, 2);
  }
  // Digital rain, restrained, behind everything else in this layer.
  for (let i = 0; i < 16; i++) {
    const x = ((i * 83 - cameraX * 0.11 + time * 4) % (width + 24) + width + 24) % (width + 24) - 12;
    const y = 120 + hash(i + 21) * height * 0.45;
    ctx.globalAlpha = 0.22;
    fill(ctx, i % 5 === 0 ? '#EF4444' : '#10B981', x, y, 2, 8 + hash(i + 44) * 14);
    ctx.globalAlpha = 1;
  }
}

function showcaseBackdrop(ctx: Ctx, cameraX: number, width: number, height: number) {
  const glow = ctx.createRadialGradient(width * 0.5, height * 0.82, 20, width * 0.5, height * 0.82, width * 0.55);
  glow.addColorStop(0, 'rgba(244, 201, 93, 0.16)');
  glow.addColorStop(1, 'rgba(244, 201, 93, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, width, height);
  // Far domes and spires.
  for (let i = Math.floor(cameraX * 0.22 / 150) - 1; i <= Math.ceil((cameraX * 0.22 + width) / 150); i++) {
    const x = i * 150 - cameraX * 0.22;
    const h = 90 + hash(i + 4) * 130;
    const base = height * 0.795;
    fill(ctx, '#241A44', x, base - h, 118, h);
    fill(ctx, '#2C2153', x + 4, base - h + 4, 4, h - 4);
    if (i % 3 === 0) {
      fill(ctx, '#2C2153', x + 30, base - h - 10, 58, 11);
      ctx.fillStyle = '#2C2153';
      ctx.beginPath(); ctx.arc(x + 59, base - h - 8, 29, Math.PI, 0); ctx.fill();
      fill(ctx, '#3B2C67', x + 58, base - h - 44, 3, 14);
    }
  }
  // Symmetrical royal gallery: arches, warm windows, gold cornices.
  const unit = 150;
  const start = Math.floor((cameraX * 0.52 - 160) / unit);
  const end = Math.ceil((cameraX * 0.52 + width + 160) / unit);
  const base = height * 0.825;
  for (let i = start; i <= end; i++) {
    const x = i * unit - cameraX * 0.52;
    const top = base - 220;
    fill(ctx, '#33244F', x, top, unit - 18, 220);
    fill(ctx, '#3E2C5E', x, top, unit - 18, 6);
    fill(ctx, '#C9A64B', x, top + 6, unit - 18, 2);
    const ax = x + 18;
    const aw = unit - 54;
    ctx.fillStyle = '#1B1233';
    ctx.beginPath();
    ctx.moveTo(ax, base);
    ctx.lineTo(ax, top + 52);
    ctx.arc(ax + aw / 2, top + 52, aw / 2, Math.PI, 0);
    ctx.lineTo(ax + aw, base);
    ctx.fill();
    const windowGlow = ctx.createLinearGradient(0, top + 60, 0, base);
    windowGlow.addColorStop(0, 'rgba(244, 201, 93, 0.34)');
    windowGlow.addColorStop(1, 'rgba(244, 201, 93, 0.08)');
    ctx.fillStyle = windowGlow;
    ctx.beginPath();
    ctx.moveTo(ax + 8, base - 12);
    ctx.lineTo(ax + 8, top + 58);
    ctx.arc(ax + aw / 2, top + 58, aw / 2 - 8, Math.PI, 0);
    ctx.lineTo(ax + aw - 8, base - 12);
    ctx.fill();
    fill(ctx, '#3E2C5E', ax + aw / 2 - 1, top + 26, 2, base - top - 38);
    fill(ctx, '#3E2C5E', ax, top + 92, aw, 2);
    fill(ctx, '#4A3870', x + unit - 22, top - 8, 4, 228);
    fill(ctx, '#C9A64B', x + unit - 24, top - 10, 8, 3);
    for (let b = 0; b < 4; b++) fill(ctx, '#3E2C5E', x + 6 + b * 28, top - 14, 12, 8);
  }
}

function beyondBackdrop(ctx: Ctx, level: WorldLevel, cameraX: number, width: number, time: number) {
  const ground = level.groundY;
  // Sunset ridges in two quiet depths, flat sides buried at the terrain line.
  for (const [depth, base, color, step, size] of [[0.2, ground, '#6E4E63', 300, 210], [0.4, ground + 12, '#563F58', 260, 160]] as const) {
    const start = Math.floor((cameraX * depth - step) / step);
    const end = Math.ceil((cameraX * depth + width + step) / step);
    for (let i = start; i <= end; i++) {
      const x = i * step - cameraX * depth;
      const r = size * (0.7 + hash(i * 1.3) * 0.45);
      ctx.fillStyle = color;
      ctx.beginPath(); ctx.arc(x, base, r, Math.PI, 0); ctx.fill();
    }
  }
  // Ivy-draped ruined colonnade.
  for (let i = Math.floor(cameraX * 0.55 / 310) - 1; i <= Math.ceil((cameraX * 0.55 + width) / 310); i++) {
    const x = i * 310 - cameraX * 0.55;
    if (!visible(x, 46, width)) continue;
    const base = ground;
    const h = 100 + hash(i + 8) * 80;
    const broken = i % 3 === 0;
    fill(ctx, '#5B4A55', x, base - h, 40, h);
    fill(ctx, '#7A5F63', x + 3, base - h, 24, h);
    fill(ctx, '#9A7A6B', x + 6, base - h, 4, h - 6);
    fill(ctx, 'rgba(30, 24, 28, 0.45)', x + 26, base - h, 10, h);
    if (!broken) {
      fill(ctx, '#5B4A55', x - 6, base - h - 12, 52, 12);
      fill(ctx, '#9A7A6B', x - 6, base - h - 12, 52, 3);
    } else {
      fill(ctx, '#5B4A55', x + 22, base - h, 18, 9);
      fill(ctx, '#563F58', x + 4, base - h + 3, 12, 6);
    }
    fill(ctx, '#4A5B36', x + 8, base - h + 12, 10, 5);
    fill(ctx, '#6B7A42', x + 12, base - h + 34, 8, 5);
    for (let v = 0; v < 3; v++) {
      const vx = x + 6 + v * 9;
      const len = 18 + hash(i * 3 + v) * 52;
      const sway = Math.sin(time * 0.9 + i + v) * 1.5;
      fill(ctx, v % 2 ? '#54683C' : '#647840', vx + sway, base - h + 10, 2, len);
      fill(ctx, '#7A8A4A', vx + sway, base - h + 10 + len * 0.6, 2, 3);
    }
  }
  // Warm streetlamps, grounded, casting a soft pool of light.
  for (let i = Math.floor(cameraX / 640) - 1; i <= Math.ceil((cameraX + width) / 640); i++) {
    const x = i * 640 + 260 - cameraX;
    if (!visible(x, 30, width)) continue;
    const base = ground;
    fill(ctx, '#2C2A33', x + 3, base - 118, 4, 118);
    fill(ctx, '#3C3A44', x + 3, base - 118, 1, 118);
    fill(ctx, '#2C2A33', x + 3, base - 122, 12, 4);
    fill(ctx, '#2C2A33', x + 11, base - 122, 3, 8);
    const glow = ctx.createRadialGradient(x + 13, base - 108, 2, x + 13, base - 108, 54);
    glow.addColorStop(0, 'rgba(255, 205, 130, 0.30)');
    glow.addColorStop(1, 'rgba(255, 205, 130, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(x - 41, base - 162, 108, 108);
    fill(ctx, '#493526', x + 8, base - 116, 10, 12);
    fill(ctx, '#F7C86E', x + 10, base - 114, 6, 8);
    fill(ctx, '#FFF0C2', x + 11, base - 113, 3, 5);
    ctx.fillStyle = 'rgba(255, 205, 130, 0.10)';
    ctx.beginPath();
    ctx.ellipse(x + 13, base, 42, 6, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

/** Far and mid parallax architecture, behind landmarks, flora and terrain. */
export function drawBackdrop(ctx: Ctx, level: WorldLevel, cameraX: number, width: number, height: number, time: number) {
  ctx.imageSmoothingEnabled = false;
  switch (level.id) {
    case 'origin': originBackdrop(ctx, cameraX, width, height); break;
    case 'engine-room': engineBackdrop(ctx, cameraX, width, height, time); break;
    case 'underground': undergroundBackdrop(ctx, cameraX, width, height, time); break;
    case 'showcase': showcaseBackdrop(ctx, cameraX, width, height); break;
    case 'beyond': beyondBackdrop(ctx, level, cameraX, width, time); break;
  }
}
