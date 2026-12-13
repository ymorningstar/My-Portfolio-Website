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

/** Pixel-stepped dome helper (no blurry vector edges). */
function pixelDome(ctx: Ctx, cx: number, baseY: number, radius: number, body: string, rim: string, shade: string) {
  const step = 3;
  for (let dy = 0; dy < radius; dy += step) {
    const half = Math.sqrt(Math.max(0, radius * radius - dy * dy));
    if (half < 1.5) continue;
    fill(ctx, body, cx - half, baseY - dy - step, half * 2, step);
    fill(ctx, rim, cx - half, baseY - dy - step, Math.max(2, half * 0.42), step);
    fill(ctx, shade, cx + half * 0.35, baseY - dy - step, Math.max(2, half * 0.65), step);
  }
}

/** World 1-1: Detailed Cairo sunrise skyline — stepped apartments, arches, balconies, domes, minarets & Cairo Tower. */
function cairoSkyline(ctx: Ctx, cameraX: number, width: number, base: number, time: number) {
  // Layer 1: Far rose-peach Cairo horizon silhouette
  const farDepth = 0.16;
  const farUnit = 68;
  const farStart = Math.floor((cameraX * farDepth - 140) / farUnit);
  const farEnd = Math.ceil((cameraX * farDepth + width + 140) / farUnit);
  for (let i = farStart; i <= farEnd; i++) {
    const x = i * farUnit - cameraX * farDepth;
    const w = farUnit - 6 + hash(i * 3.1) * 10;
    const h = 48 + hash(i * 1.9 + 5) * 68;
    const top = base - h;
    fill(ctx, '#D49A89', x, top, w, h);
    fill(ctx, '#F2BE98', x, top, 3, h);
    fill(ctx, '#B87F78', x + w - 8, top, 8, h);
    if (i % 5 === 1) {
      fill(ctx, '#C88E82', x + w * 0.25, top - 8, w * 0.5, 8);
      pixelDome(ctx, x + w * 0.5, top - 8, w * 0.22, '#CFA08E', '#F7C9A0', '#B07B74');
    } else if (i % 3 === 0) {
      fill(ctx, '#C88E82', x + 6, top - 6, w - 12, 6);
    }
  }

  // Layer 2: Rich handcrafted Cairo apartment & historic skyline catching warm sunrise rim-lighting
  const depth = 0.29;
  const unit = 96;
  const start = Math.floor((cameraX * depth - 180) / unit);
  const end = Math.ceil((cameraX * depth + width + 180) / unit);
  const palettes = [
    { body: '#CE9572', rim: '#FFE0A3', shade: '#966254', trim: '#EBB78A', win: '#5A3734' },
    { body: '#C28268', rim: '#FFD396', shade: '#8A544B', trim: '#E5A87E', win: '#4E2E2E' },
    { body: '#D9A77F', rim: '#FFE8B0', shade: '#A16F58', trim: '#F2C99A', win: '#623E35' },
  ] as const;

  for (let i = start; i <= end; i++) {
    const x = i * unit - cameraX * depth;
    const pal = palettes[((i % 3) + 3) % 3]!;
    const w = unit - 12 + Math.round(hash(i + 9) * 10);
    const h = 76 + Math.round(hash(i * 1.7 + 3) * 96);
    const top = base - h;

    // Main masonry mass with sunlit left rim and shaded right depth face
    fill(ctx, pal.body, x, top, w, h);
    fill(ctx, pal.rim, x, top, 4, h);
    fill(ctx, pal.shade, x + w - 11, top, 11, h);
    // Stepped cornice & rooftop parapet
    fill(ctx, pal.shade, x - 2, top, w + 4, 4);
    fill(ctx, pal.trim, x - 2, top + 4, w + 4, 2);
    for (let p = 0; p < w - 10; p += 14) {
      fill(ctx, pal.body, x + 3 + p, top - 5, 8, 5);
      fill(ctx, pal.rim, x + 3 + p, top - 5, 2, 5);
    }

    // Horizontal stone frieze bands every 2 stories
    for (let fy = top + 24; fy < base - 16; fy += 28) {
      fill(ctx, pal.trim, x + 2, fy, w - 12, 2);
      fill(ctx, pal.shade, x + w - 11, fy, 11, 2);
    }

    // Rooftop character: ribbed domes, slender minarets, water towers, penthouses
    const kind = ((i % 7) + 7) % 7;
    if (kind === 2) {
      // Mosque dome on octagonal drum with finial
      const dw = Math.min(w - 18, 46);
      const dx = x + (w - dw) / 2;
      fill(ctx, pal.body, dx, top - 11, dw, 11);
      fill(ctx, pal.rim, dx, top - 11, 3, 11);
      fill(ctx, pal.shade, dx + dw - 6, top - 11, 6, 11);
      pixelDome(ctx, dx + dw / 2, top - 11, dw * 0.48, pal.trim, '#FFF0BF', pal.shade);
      fill(ctx, '#FFE6A0', dx + dw / 2 - 1, top - 11 - dw * 0.48 - 7, 2, 7);
    } else if (kind === 4) {
      // Slender Cairo minaret with double balcony & tapered spire
      const mx = x + w - 22;
      fill(ctx, pal.body, mx, top - 66, 9, 66);
      fill(ctx, pal.rim, mx, top - 66, 2, 66);
      fill(ctx, pal.shade, mx + 6, top - 66, 3, 66);
      fill(ctx, pal.trim, mx - 4, top - 44, 17, 4);
      fill(ctx, pal.shade, mx - 4, top - 40, 17, 2);
      fill(ctx, pal.body, mx + 1, top - 82, 7, 16);
      fill(ctx, pal.trim, mx - 2, top - 68, 13, 3);
      pixelDome(ctx, mx + 4.5, top - 82, 5, pal.trim, '#FFF0BF', pal.shade);
      fill(ctx, '#FFE6A0', mx + 4, top - 94, 2, 7);
    } else if (kind === 5) {
      // Rooftop water tower on trestle legs
      const wx = x + 12;
      fill(ctx, pal.shade, wx + 2, top - 10, 2, 10);
      fill(ctx, pal.shade, wx + 16, top - 10, 2, 10);
      fill(ctx, '#A8745E', wx, top - 24, 20, 14);
      fill(ctx, pal.rim, wx, top - 24, 3, 14);
      fill(ctx, pal.shade, wx + 15, top - 24, 5, 14);
      fill(ctx, pal.trim, wx - 2, top - 27, 24, 3);
    } else if (kind === 0) {
      // Stepped Cairo apartment penthouse
      fill(ctx, pal.body, x + 12, top - 16, w - 28, 16);
      fill(ctx, pal.rim, x + 12, top - 16, 3, 16);
      fill(ctx, pal.shade, x + w - 22, top - 16, 6, 16);
      fill(ctx, pal.trim, x + 10, top - 18, w - 24, 2);
    }

    // Recessed arched windows, morning gold glass reflections & wrought-iron balconies
    for (let wy = top + 12; wy < base - 18; wy += 16) {
      const hasBalcony = ((wy - top) % 32 === 12) && h > 95;
      for (let wx = x + 9; wx < x + w - 20; wx += 16) {
        const roll = hash(wx * 0.71 + wy * 0.43 + i);
        // Window frame & recess
        fill(ctx, pal.shade, wx - 1, wy - 1, 8, 10);
        if (roll > 0.62) {
          const glint = 0.78 + 0.22 * Math.sin(time * 0.9 + wx * 0.06 + wy * 0.04);
          ctx.globalAlpha = glint;
          fill(ctx, '#FFE6A3', wx, wy, 6, 8);
          fill(ctx, '#FFF8DC', wx, wy, 2, 3);
          ctx.globalAlpha = 1;
        } else {
          fill(ctx, pal.win, wx, wy, 6, 8);
          fill(ctx, 'rgba(255, 210, 150, 0.25)', wx, wy, 2, 8);
        }
        // Subtle arch crown & sill
        fill(ctx, pal.trim, wx, wy - 2, 6, 1);
        fill(ctx, pal.trim, wx - 1, wy + 8, 8, 2);
      }
      if (hasBalcony) {
        fill(ctx, pal.shade, x + 6, wy + 7, w - 22, 3);
        for (let rx = x + 8; rx < x + w - 18; rx += 5) fill(ctx, pal.win, rx, wy + 3, 1, 4);
      }
    }
  }

  // Iconic Cairo Tower (repeats softly once in the far horizon of the extended world)
  for (const anchor of [1180, 2120]) {
    const tx = anchor - cameraX * depth;
    if (!visible(tx, 60, width, 220)) continue;
    // Stepped base pedestal
    fill(ctx, '#A5725C', tx + 8, base - 20, 32, 20);
    fill(ctx, '#FFD496', tx + 8, base - 20, 4, 20);
    // Tapered shaft with open pixel diamond lattice
    fill(ctx, '#C69174', tx + 16, base - 204, 16, 184);
    fill(ctx, '#FFE2A8', tx + 16, base - 204, 3, 184);
    fill(ctx, '#8F5E50', tx + 28, base - 204, 4, 184);
    for (let ly = base - 196; ly < base - 26; ly += 10) {
      const off = ((ly / 10) % 2) * 4;
      fill(ctx, 'rgba(72, 42, 38, 0.42)', tx + 19 + off, ly, 3, 4);
      fill(ctx, 'rgba(72, 42, 38, 0.42)', tx + 23 - off, ly + 4, 3, 4);
    }
    // Lotus observation crown & panoramic windows
    fill(ctx, '#B77E65', tx + 8, base - 178, 32, 8);
    fill(ctx, '#D8A37E', tx + 3, base - 192, 42, 14);
    fill(ctx, '#FFE2A8', tx + 3, base - 192, 42, 2);
    fill(ctx, '#8F5E50', tx + 3, base - 180, 42, 2);
    for (let gx = tx + 6; gx < tx + 42; gx += 6) fill(ctx, '#FFF0B8', gx, base - 188, 3, 5);
    // Antenna spire & sunlit tip
    fill(ctx, '#A5725C', tx + 21, base - 216, 6, 12);
    fill(ctx, '#7E5048', tx + 23, base - 238, 2, 22);
    fill(ctx, '#FFF2C2', tx + 23, base - 240, 2, 3);
  }
}

/** Sleek, low-profile multi-toned pixel rolling hills that frame the ground without blocking Cairo or Giza. */
function drawCleanHills(ctx: Ctx, cameraX: number, width: number, groundY: number) {
  const layers = [
    { depth: 0.42, step: 260, minH: 26, maxH: 46, body: '#9BB07C', rim: '#C6CF8E', shade: '#7E9668' },
    { depth: 0.56, step: 210, minH: 14, maxH: 28, body: '#73985C', rim: '#A3BE77', shade: '#557A46' },
  ] as const;
  for (const layer of layers) {
    const start = Math.floor((cameraX * layer.depth - layer.step) / layer.step);
    const end = Math.ceil((cameraX * layer.depth + width + layer.step) / layer.step);
    for (let i = start; i <= end; i++) {
      const cx = i * layer.step + hash(i * 2.3) * layer.step * 0.35 - cameraX * layer.depth;
      const rx = layer.step * (0.58 + hash(i * 4.1) * 0.22);
      const peakH = layer.minH + hash(i * 1.7 + layer.depth * 10) * (layer.maxH - layer.minH);
      // Crisp 3px pixel-stepped gentle ridge contour
      for (let y = 0; y < peakH; y += 3) {
        const t = y / peakH;
        const halfW = rx * Math.sqrt(Math.max(0, 1 - t * t));
        const sy = groundY - y - 3;
        fill(ctx, layer.body, cx - halfW, sy, halfW * 2, 3);
        fill(ctx, layer.shade, cx + halfW * 0.28, sy, halfW * 0.72, 3);
        if (y >= peakH - 6 || t > 0.65) {
          fill(ctx, layer.rim, cx - halfW + 2, sy, halfW * 0.92, 3);
        }
      }
    }
  }
}

function originBackdrop(ctx: Ctx, cameraX: number, width: number, height: number, time: number, groundY: number) {
  // Warm golden-apricot atmospheric glow rising above the horizon
  const haze = ctx.createLinearGradient(0, height * 0.44, 0, groundY);
  haze.addColorStop(0, 'rgba(255, 208, 138, 0)');
  haze.addColorStop(0.6, 'rgba(255, 214, 150, 0.22)');
  haze.addColorStop(1, 'rgba(255, 233, 184, 0.44)');
  ctx.fillStyle = haze;
  ctx.fillRect(0, height * 0.44, width, groundY - height * 0.44);

  cairoSkyline(ctx, cameraX, width, groundY, time);
  drawCleanHills(ctx, cameraX, width, groundY);
}

/** World 1-2: Midnight Tech Metropolis — stepped glass-and-steel skyscrapers, cyan/amber window grids & beacons. */
function engineBackdrop(ctx: Ctx, cameraX: number, width: number, height: number, time: number, groundY: number, onMidBackdrop?: () => void) {
  // Constellation data beams rippling across the upper sky
  const nodes = Array.from({ length: 7 }, (_, i) => ({
    x: ((i * 211 - cameraX * 0.1) % (width + 200) + width + 200) % (width + 200) - 100,
    y: 38 + hash(i + 31) * height * 0.3,
  }));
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

  // Far deep-indigo megastructure silhouettes
  const farDepth = 0.17;
  const farUnit = 88;
  for (let i = Math.floor((cameraX * farDepth - 180) / farUnit); i <= Math.ceil((cameraX * farDepth + width + 180) / farUnit); i++) {
    const x = i * farUnit - cameraX * farDepth;
    const w = farUnit - 10 + hash(i + 3) * 8;
    const h = 110 + hash(i * 1.9) * 195;
    const top = groundY - h;
    fill(ctx, '#091826', x, top, w, h);
    fill(ctx, '#133146', x, top, 2, h);
    // Stepped crown setback
    fill(ctx, '#0B1E2E', x + w * 0.18, top - 18, w * 0.64, 18);
    if (i % 3 === 0) fill(ctx, '#183C52', x + w * 0.5 - 1, top - 44, 2, 26);
    for (let wy = top + 14; wy < groundY - 14; wy += 16) {
      for (let wx = x + 8; wx < x + w - 10; wx += 13) {
        if (hash(wx + wy * 1.3) > 0.78) fill(ctx, '#28647A', wx, wy, 3, 3);
      }
    }
  }
  onMidBackdrop?.();

  // Midground architectural glass-and-steel skyscrapers
  const midDepth = 0.36;
  const midUnit = 116;
  for (let i = Math.floor((cameraX * midDepth - 220) / midUnit); i <= Math.ceil((cameraX * midDepth + width + 220) / midUnit); i++) {
    const x = i * midUnit - cameraX * midDepth;
    const w = midUnit - 14 + Math.round(hash(i + 7) * 10);
    const h = 138 + Math.round(hash(i * 2.3) * 200);
    const top = groundY - h;
    const variant = ((i % 4) + 4) % 4;

    // Primary steel-glass body with left specular rim & right shadow face
    fill(ctx, '#0F2A3C', x, top, w, h);
    fill(ctx, '#265E77', x, top, 3, h);
    fill(ctx, '#081824', x + w - 14, top, 14, h);
    // Subtle vertical glass sheen panel
    fill(ctx, 'rgba(72, 186, 208, 0.14)', x + Math.round(w * 0.52), top + 6, Math.round(w * 0.22), h - 6);
    // Horizontal structural floor spandrels
    for (let sy = top + 20; sy < groundY - 8; sy += 24) {
      fill(ctx, '#184259', x + 2, sy, w - 16, 2);
    }

    // Varied architectural crowns
    if (variant === 0) {
      // Art-Deco twin stepped setback + tall mast
      fill(ctx, '#14374C', x + 10, top - 16, w - 20, 16);
      fill(ctx, '#38859E', x + 10, top - 16, w - 20, 2);
      fill(ctx, '#1A445C', x + 24, top - 30, w - 48, 14);
      fill(ctx, '#58B9C7', x + 24, top - 30, w - 48, 2);
      fill(ctx, '#24586E', x + w / 2 - 1, top - 62, 2, 32);
      if (Math.sin(time * 2.4 + i) > 0.35) fill(ctx, '#FF5C58', x + w / 2 - 2, top - 65, 4, 4);
    } else if (variant === 1) {
      // Slanted cyberpunk rooftop deck + cyan neon trim
      for (let s = 0; s < 5; s++) {
        fill(ctx, '#13354A', x + s * 6, top - 20 + s * 4, w - s * 10, 4);
      }
      fill(ctx, '#48C6C8', x + 2, top - 2, w - 14, 2);
      fill(ctx, '#0B202E', x + w - 28, top - 12, 16, 12);
    } else if (variant === 2) {
      // Crown parapet with twin aviation beacons
      fill(ctx, '#173E54', x - 2, top - 6, w + 4, 6);
      fill(ctx, '#F59E0B', x + 4, top - 3, w - 20, 1);
      fill(ctx, '#1E4E68', x + 10, top - 26, 2, 20);
      fill(ctx, '#1E4E68', x + w - 20, top - 26, 2, 20);
      if (Math.sin(time * 2.8 + i) > 0.2) {
        fill(ctx, '#5EEAD4', x + 9, top - 28, 4, 3);
        fill(ctx, '#FF6B5E', x + w - 21, top - 28, 4, 3);
      }
    } else {
      // Mechanical penthouse + glowing cyan strip
      fill(ctx, '#14384E', x + 14, top - 14, w - 34, 14);
      fill(ctx, '#2F728A', x + 14, top - 14, w - 34, 2);
      fill(ctx, '#7FE3E0', x + 18, top - 8, w - 42, 2);
    }

    // Structured pixel office window grids (cyan & warm amber)
    for (let wy = top + 10; wy < groundY - 12; wy += 12) {
      const bandOn = hash(i * 11 + wy * 0.31) > 0.28;
      for (let wx = x + 7; wx < x + w - 18; wx += 10) {
        const roll = hash(wx * 0.31 + wy * 0.77 + i);
        if (bandOn && roll > 0.42) {
          const isAmber = roll > 0.74;
          fill(ctx, isAmber ? 'rgba(245, 183, 92, 0.82)' : 'rgba(104, 224, 232, 0.72)', wx, wy, 5, 5);
          fill(ctx, isAmber ? '#FFF3C4' : '#D8FFFF', wx, wy, 2, 2);
        } else {
          fill(ctx, '#091A26', wx, wy, 5, 5);
        }
      }
    }
  }

  const glow = ctx.createLinearGradient(0, height * 0.62, 0, groundY);
  glow.addColorStop(0, 'rgba(18, 62, 74, 0)');
  glow.addColorStop(1, 'rgba(22, 86, 98, 0.36)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, height * 0.62, width, groundY - height * 0.62);
}

/** World 1-3: Cyber Underground Vaults — pixel brick arches, industrial steel columns, server racks & conduits. */
function undergroundBackdrop(ctx: Ctx, cameraX: number, width: number, time: number, groundY: number) {
  // Back wall recessed server vaults with rack units, louvers & blinking emerald/amber LEDs
  const rackUnit = 220;
  for (let i = Math.floor((cameraX * 0.48 - rackUnit) / rackUnit); i <= Math.ceil((cameraX * 0.48 + width + rackUnit) / rackUnit); i++) {
    const x = i * rackUnit - cameraX * 0.48;
    const rackTop = 210;
    const rackH = groundY - rackTop;
    fill(ctx, '#091115', x, rackTop, 164, rackH);
    fill(ctx, '#111E23', x + 4, rackTop + 4, 156, rackH - 8);
    fill(ctx, '#1E3438', x + 4, rackTop + 4, 156, 3);
    // Vertical rack mounting rails
    fill(ctx, '#1C3033', x + 8, rackTop + 10, 4, rackH - 18);
    fill(ctx, '#1C3033', x + 152, rackTop + 10, 4, rackH - 18);
    for (let row = 0; row < 12; row++) {
      const ry = rackTop + 14 + row * 24;
      if (ry + 18 > groundY - 8) break;
      fill(ctx, '#15252A', x + 14, ry, 136, 18);
      fill(ctx, '#21393E', x + 14, ry, 136, 2);
      // Louver ventilation slots
      for (let vx = x + 20; vx < x + 98; vx += 8) fill(ctx, '#0B161A', vx, ry + 5, 4, 8);
      // Status LED cluster
      for (let dot = 0; dot < 4; dot++) {
        const lit = Math.sin(time * (1.3 + dot * 0.8) + i * 2 + row * 0.9) > (dot === 2 ? -0.15 : 0.3);
        const ledColor = dot === 2 ? '#F59E0B' : dot === 3 ? '#EF4444' : '#10B981';
        fill(ctx, lit ? ledColor : '#0B181A', x + 112 + dot * 8, ry + 7, 4, 4);
      }
    }
  }

  // Subtle vertical Matrix digital rain behind columns
  for (let i = 0; i < 18; i++) {
    const x = ((i * 83 - cameraX * 0.14 + time * 3) % (width + 24) + width + 24) % (width + 24) - 12;
    const y = 96 + ((hash(i + 21) * 300 + time * (14 + (i % 4) * 5)) % 340);
    ctx.globalAlpha = 0.24;
    fill(ctx, i % 5 === 0 ? '#EF4444' : '#10B981', x, y, 2, 10 + hash(i + 44) * 16);
    fill(ctx, '#A7F3D0', x, y + 8, 2, 2);
    ctx.globalAlpha = 1;
  }

  // Ceiling NES underground brick courses
  for (let row = 0; row < 3; row++) {
    for (let x = -((cameraX % 16) + 16) % 16; x < width + 16; x += 16) {
      drawTile(ctx, 'brick-underground', x, row * 16, 0, 'underground');
    }
  }
  const ceilingShade = ctx.createLinearGradient(0, 48, 0, 104);
  ceilingShade.addColorStop(0, 'rgba(4, 8, 10, 0.62)');
  ceilingShade.addColorStop(1, 'rgba(4, 8, 10, 0)');
  ctx.fillStyle = ceilingShade;
  ctx.fillRect(0, 48, width, 56);

  // Overhead pixel conduits with bolted collar flanges
  for (const [y, h] of [[68, 10], [92, 8], [112, 6]] as const) {
    fill(ctx, '#122126', 0, y, width, h);
    fill(ctx, '#284548', 0, y + 1, width, 2);
    fill(ctx, '#091215', 0, y + h - 2, width, 2);
    const step = 160;
    const start = Math.floor(cameraX / step);
    for (let i = start; i <= start + Math.ceil(width / step) + 1; i++) {
      const fx = i * step - cameraX - 4;
      fill(ctx, '#355A56', fx, y - 2, 8, h + 4);
      fill(ctx, '#122126', fx + 3, y - 2, 2, h + 4);
    }
  }

  // Pixel-stepped vaulted NES brick arches + reinforced industrial steel I-beam columns
  const span = 380;
  for (let i = Math.floor(cameraX / span) - 1; i <= Math.ceil((cameraX + width) / span); i++) {
    const x = i * span - cameraX;
    // Pixel-stepped arch between columns
    const archCx = x + span / 2 + 22;
    const archR = (span - 44) / 2;
    const archBaseY = 232;
    for (let deg = 0; deg <= 180; deg += 5) {
      const rad = (deg * Math.PI) / 180;
      const ax = archCx - Math.cos(rad) * archR;
      const ay = archBaseY - Math.sin(rad) * 114;
      fill(ctx, '#0F1F20', ax - 8, ay - 8, 16, 16);
      fill(ctx, '#1E3936', ax - 6, ay - 6, 12, 12);
      fill(ctx, '#315C52', ax - 5, ay - 6, 10, 3);
    }
    // Keystone block at arch apex
    fill(ctx, '#0F1F20', archCx - 12, archBaseY - 124, 24, 22);
    fill(ctx, '#2E564D', archCx - 9, archBaseY - 121, 18, 16);
    fill(ctx, '#4B8273', archCx - 9, archBaseY - 121, 18, 3);

    // Reinforced riveted industrial steel column
    if (!visible(x, 48, width)) continue;
    fill(ctx, '#0B1618', x, 64, 44, groundY - 64);
    fill(ctx, '#1B3232', x + 4, 64, 34, groundY - 64);
    fill(ctx, '#2F554E', x + 6, 68, 5, groundY - 76);
    fill(ctx, '#122425', x + 26, 68, 12, groundY - 76);
    // Steel cross-brace plates & rivets
    for (let y = 104; y < groundY - 36; y += 52) {
      fill(ctx, '#0B1618', x + 2, y, 40, 10);
      fill(ctx, '#294945', x + 4, y + 2, 36, 6);
      fill(ctx, '#4D8275', x + 7, y + 4, 3, 2);
      fill(ctx, '#4D8275', x + 34, y + 4, 3, 2);
    }
    // Capital & grounded base plate
    fill(ctx, '#0B1618', x - 8, 64, 60, 18);
    fill(ctx, '#2E534C', x - 6, 66, 56, 5);
    fill(ctx, '#0B1618', x - 10, groundY - 22, 64, 22);
    fill(ctx, '#2E534C', x - 8, groundY - 20, 60, 5);
  }
}

/** World 1-4: Royal Twilight Gallery — classical arched colonnades, domes, carved cornices & gold trim. */
function showcaseBackdrop(ctx: Ctx, cameraX: number, width: number, height: number, time: number, groundY: number) {
  const glow = ctx.createRadialGradient(width * 0.5, groundY, 24, width * 0.5, groundY, width * 0.58);
  glow.addColorStop(0, 'rgba(244, 201, 93, 0.18)');
  glow.addColorStop(1, 'rgba(244, 201, 93, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, width, height);

  // Far palatial domes, drums, and bell spires
  const farDepth = 0.21;
  const farUnit = 160;
  for (let i = Math.floor((cameraX * farDepth - farUnit) / farUnit); i <= Math.ceil((cameraX * farDepth + width + farUnit) / farUnit); i++) {
    const x = i * farUnit - cameraX * farDepth;
    const h = 112 + hash(i + 4) * 118;
    const top = groundY - h;
    fill(ctx, '#221840', x, top, 128, h);
    fill(ctx, '#312358', x + 4, top, 4, h);
    fill(ctx, '#181030', x + 114, top, 14, h);
    fill(ctx, '#8F7342', x, top, 128, 2);
    if (i % 2 === 0) {
      fill(ctx, '#2A1E4E', x + 28, top - 14, 72, 14);
      fill(ctx, '#A8894B', x + 26, top - 15, 76, 2);
      pixelDome(ctx, x + 64, top - 14, 32, '#2F2258', '#523C7E', '#1B1236');
      fill(ctx, '#E5BC5E', x + 62, top - 56, 4, 12);
    } else {
      // Twin stepped corner pavilions
      fill(ctx, '#2A1E4E', x + 10, top - 18, 26, 18);
      fill(ctx, '#2A1E4E', x + 92, top - 18, 26, 18);
      fill(ctx, '#A8894B', x + 8, top - 20, 30, 2);
      fill(ctx, '#A8894B', x + 90, top - 20, 30, 2);
    }
  }

  // Grand classical arched colonnade with fluted pilasters, balustrades & glowing gallery windows
  const depth = 0.46;
  const unit = 164;
  const start = Math.floor((cameraX * depth - unit) / unit);
  const end = Math.ceil((cameraX * depth + width + unit) / unit);
  const top = groundY - 236;
  for (let i = start; i <= end; i++) {
    const x = i * unit - cameraX * depth;
    // Main gallery facade bay
    fill(ctx, '#31224F', x, top, unit - 10, 236);
    fill(ctx, '#23173B', x + unit - 10, top, 10, 236);
    // Carved multi-tier cornice & gold architectural moldings
    fill(ctx, '#47336D', x - 3, top - 6, unit + 2, 10);
    fill(ctx, '#E5BC5E', x - 3, top + 4, unit + 2, 3);
    fill(ctx, '#201536', x, top + 7, unit - 10, 3);
    fill(ctx, '#C9A64B', x, top + 20, unit - 10, 2);
    // Rooftop balustrade + occasional cupola dome
    for (let b = 0; b < 5; b++) {
      fill(ctx, '#443168', x + 12 + b * 28, top - 18, 12, 12);
      fill(ctx, '#634A8F', x + 12 + b * 28, top - 18, 3, 12);
    }
    fill(ctx, '#533C7A', x + 6, top - 21, unit - 22, 3);
    fill(ctx, '#D4AE52', x + 6, top - 21, unit - 22, 1);
    if (i % 3 === 1) {
      pixelDome(ctx, x + (unit - 10) / 2, top - 21, 28, '#3B295E', '#644B90', '#23173D');
      fill(ctx, '#F4C95D', x + (unit - 10) / 2 - 1, top - 58, 3, 10);
    }

    // Fluted classical pilasters flanking each bay
    for (const pxOff of [4, unit - 26]) {
      fill(ctx, '#46336B', x + pxOff, top + 22, 14, 214);
      fill(ctx, '#624A8D', x + pxOff + 2, top + 24, 2, 210);
      fill(ctx, '#261A40', x + pxOff + 10, top + 24, 4, 210);
      fill(ctx, '#E5BC5E', x + pxOff - 2, top + 22, 18, 4);
      fill(ctx, '#E5BC5E', x + pxOff - 2, groundY - 12, 18, 4);
    }

    // Warm-lit arched gallery window with mullions
    const ax = x + 28;
    const aw = unit - 66;
    const archY = top + 78;
    fill(ctx, '#1A1132', ax, archY, aw, groundY - archY - 14);
    pixelDome(ctx, ax + aw / 2, archY, aw / 2, '#1A1132', '#1A1132', '#1A1132');
    const shimmer = 0.28 + 0.08 * Math.sin(time * 1.4 + i);
    const windowGlow = ctx.createLinearGradient(0, archY - aw / 2, 0, groundY - 14);
    windowGlow.addColorStop(0, `rgba(255, 218, 128, ${shimmer + 0.14})`);
    windowGlow.addColorStop(1, `rgba(244, 201, 93, ${shimmer * 0.45})`);
    ctx.fillStyle = windowGlow;
    ctx.fillRect(px(ax + 6), px(archY), px(aw - 12), px(groundY - archY - 20));
    pixelDome(ctx, ax + aw / 2, archY, aw / 2 - 6, 'rgba(255, 218, 128, 0.36)', 'rgba(255, 236, 174, 0.42)', 'rgba(218, 168, 72, 0.25)');
    // Window mullions & arched gold keystone
    fill(ctx, '#3A285C', ax + aw / 2 - 2, archY - aw / 2 + 6, 4, groundY - archY + aw / 2 - 26);
    fill(ctx, '#3A285C', ax + 4, archY + 34, aw - 8, 3);
    fill(ctx, '#3A285C', ax + 4, archY + 86, aw - 8, 3);
    fill(ctx, '#E5BC5E', ax + aw / 2 - 4, archY - aw / 2 - 5, 8, 6);
  }
}

/** World 1-5: Golden-Hour Ruins & Twilight Silhouette — layered ridges, Mediterranean twilight roofs & ivy arches. */
function beyondBackdrop(ctx: Ctx, cameraX: number, width: number, time: number, groundY: number) {
  // Layer 1: Pixel-stepped distant sunset ridges catching amber twilight glow
  const ridges = [
    { depth: 0.16, step: 300, minH: 90, maxH: 175, body: '#6D4C64', rim: '#D98E76', shade: '#563B52' },
    { depth: 0.28, step: 250, minH: 55, maxH: 112, body: '#523B54', rim: '#B47269', shade: '#3E2C42' },
  ] as const;
  for (const ridge of ridges) {
    const start = Math.floor((cameraX * ridge.depth - ridge.step) / ridge.step);
    const end = Math.ceil((cameraX * ridge.depth + width + ridge.step) / ridge.step);
    for (let i = start; i <= end; i++) {
      const cx = i * ridge.step - cameraX * ridge.depth;
      const rx = ridge.step * (0.65 + hash(i * 1.9) * 0.25);
      const peakH = ridge.minH + hash(i * 2.7 + ridge.depth * 10) * (ridge.maxH - ridge.minH);
      for (let y = 0; y < peakH; y += 5) {
        const t = y / peakH;
        const halfW = rx * Math.sqrt(Math.max(0, 1 - t * t));
        const sy = groundY - y - 5;
        fill(ctx, ridge.body, cx - halfW, sy, halfW * 2, 5);
        fill(ctx, ridge.shade, cx + halfW * 0.2, sy, halfW * 0.8, 5);
        if (y >= peakH - 10) fill(ctx, ridge.rim, cx - halfW + 4, sy, halfW * 0.9, 3);
      }
    }
  }

  // Layer 2: Mediterranean / European twilight town silhouettes catching the warm amber sunset rim
  const townDepth = 0.38;
  const townUnit = 112;
  for (let i = Math.floor((cameraX * townDepth - 180) / townUnit); i <= Math.ceil((cameraX * townDepth + width + 180) / townUnit); i++) {
    const x = i * townUnit - cameraX * townDepth;
    const w = townUnit - 16 + Math.round(hash(i * 3.3) * 14);
    const h = 58 + Math.round(hash(i * 2.1 + 7) * 68);
    const top = groundY - h;
    fill(ctx, '#423045', x, top, w, h);
    fill(ctx, '#EC9E6E', x, top, 3, h); // Warm golden sunset rim on left edge
    fill(ctx, '#2E2133', x + w - 12, top, 12, h);

    if (i % 4 === 2) {
      // Slender twilight bell tower / campanile with warm belfry arch
      const tx = x + 16;
      const tw = 28;
      fill(ctx, '#3D2B40', tx, top - 52, tw, 52);
      fill(ctx, '#F2AE78', tx, top - 52, 3, 52);
      fill(ctx, '#F8C98A', tx + 8, top - 38, 12, 16);
      fill(ctx, '#583848', tx - 4, top - 58, tw + 8, 6);
      fill(ctx, '#F2AE78', tx - 4, top - 58, tw + 8, 2);
    } else {
      // Stepped Mediterranean pitched gable roof
      for (let r = 0; r < 5; r++) {
        fill(ctx, '#523447', x - 3 + r * 6, top - 4 - r * 3, w + 6 - r * 12, 3);
        fill(ctx, '#EE9F70', x - 3 + r * 6, top - 4 - r * 3, 6, 3);
      }
    }
    // Tiny warm glowing evening windows
    for (let wy = top + 14; wy < groundY - 22; wy += 20) {
      for (let wx = x + 12; wx < x + w - 18; wx += 18) {
        if (hash(wx + wy * 0.7 + i) > 0.56) {
          fill(ctx, '#FFD38A', wx, wy, 5, 7);
          fill(ctx, '#FFF4C8', wx + 1, wy + 1, 2, 3);
        } else {
          fill(ctx, '#281C2E', wx, wy, 5, 7);
        }
      }
    }
    // Slender dark cypress tree silhouette between villas
    if (i % 2 === 0) {
      const cyX = x + w + 2;
      fill(ctx, '#2C3330', cyX, groundY - 62, 10, 62);
      fill(ctx, '#3F4B3B', cyX + 2, groundY - 78, 6, 20);
      fill(ctx, '#2C3330', cyX + 4, groundY - 88, 2, 12);
    }
  }

  // Layer 3: Atmospheric ivy-draped stone arches & ruined colonnades
  const ruinSpan = 340;
  for (let i = Math.floor((cameraX * 0.56 - ruinSpan) / ruinSpan); i <= Math.ceil((cameraX * 0.56 + width + ruinSpan) / ruinSpan); i++) {
    const x = i * ruinSpan - cameraX * 0.56;
    if (!visible(x, 120, width)) continue;
    const h = 112 + Math.round(hash(i + 8) * 64);
    const broken = i % 3 === 0;
    const drawPillar = (px0: number, ph: number, isBroken: boolean) => {
      fill(ctx, '#584752', px0, groundY - ph, 38, ph);
      fill(ctx, '#7B6164', px0 + 3, groundY - ph, 22, ph);
      fill(ctx, '#B98C72', px0 + 3, groundY - ph, 4, ph - 4); // Sunset rim light
      fill(ctx, 'rgba(26, 20, 26, 0.45)', px0 + 25, groundY - ph, 11, ph);
      // Weathered stone masonry joints
      for (let my = groundY - ph + 18; my < groundY - 12; my += 22) {
        fill(ctx, 'rgba(34, 24, 30, 0.35)', px0 + 2, my, 34, 2);
      }
      if (!isBroken) {
        fill(ctx, '#584752', px0 - 6, groundY - ph - 12, 50, 12);
        fill(ctx, '#B98C72', px0 - 6, groundY - ph - 12, 50, 3);
      } else {
        fill(ctx, '#584752', px0 + 20, groundY - ph - 5, 18, 9);
        fill(ctx, '#7B6164', px0 + 4, groundY - ph - 3, 12, 6);
      }
      // Clinging moss & swaying pixel ivy vines
      fill(ctx, '#485A34', px0 + 6, groundY - ph + 10, 12, 5);
      fill(ctx, '#687C42', px0 + 12, groundY - ph + 32, 9, 5);
      for (let v = 0; v < 3; v++) {
        const vx = px0 + 6 + v * 9;
        const len = 22 + hash(i * 3 + v) * 56;
        const sway = Math.sin(time * 0.9 + i + v) * 1.6;
        fill(ctx, v % 2 ? '#52683B' : '#657C42', vx + sway, groundY - ph + 8, 2, len);
        fill(ctx, '#81984E', vx + sway - 1, groundY - ph + 8 + len * 0.55, 4, 3);
      }
    };
    drawPillar(x, h, broken);
    // Pair every other pillar with a stone arch bridge!
    if (!broken && i % 2 === 1) {
      const twinX = x + 116;
      drawPillar(twinX, h, false);
      const archCx = x + 19 + 58;
      const archBase = groundY - h - 4;
      for (let deg = 0; deg <= 180; deg += 9) {
        const rad = (deg * Math.PI) / 180;
        const ax = archCx - Math.cos(rad) * 58;
        const ay = archBase - Math.sin(rad) * 34;
        fill(ctx, '#584752', ax - 6, ay - 6, 12, 12);
        fill(ctx, '#9F7A6A', ax - 5, ay - 6, 10, 3);
      }
      // Hanging ivy from the stone arch
      for (let iv = 0; iv < 4; iv++) {
        const ix = x + 44 + iv * 22;
        const ilen = 18 + hash(i + iv * 5) * 32;
        const sway = Math.sin(time * 1.1 + i + iv) * 2;
        fill(ctx, '#546A3C', ix + sway, archBase - 14, 2, ilen);
        fill(ctx, '#7F964E', ix + sway - 1, archBase - 14 + ilen - 6, 4, 3);
      }
    }
  }
}

export { drawStreetlamps } from './streetlamps';

/** Far and mid parallax architecture, behind landmarks, flora and terrain. */
export function drawBackdrop(ctx: Ctx, level: WorldLevel, cameraX: number, width: number, height: number, time: number, onMidBackdrop?: () => void) {
  ctx.imageSmoothingEnabled = false;
  switch (level.id) {
    case 'origin': originBackdrop(ctx, cameraX, width, height, time, level.groundY); break;
    case 'engine-room': engineBackdrop(ctx, cameraX, width, height, time, level.groundY, onMidBackdrop); break;
    case 'underground': undergroundBackdrop(ctx, cameraX, width, time, level.groundY); break;
    case 'showcase': showcaseBackdrop(ctx, cameraX, width, height, time, level.groundY); break;
    case 'beyond': beyondBackdrop(ctx, cameraX, width, time, level.groundY); break;
  }
}
