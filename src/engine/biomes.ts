import type { Landmark, WorldLevel } from '../data/levels';
import type { Locale } from '../data/types';
import { drawCar, drawChest, drawPipe } from './sprites';
import { drawTile } from './assetLoader';
import { drawBiomeDetails } from './biome-details';
import { drawCelestial, drawCloudLayer, drawSkyGradient } from './celestial';
import { drawBackdrop, drawStreetlamps } from './scenery';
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

/** Multi-tone stepped Giza Plateau pyramids: warm sunrise peach-gold left face & shaded umber-terracotta right face. */
function drawPyramid(ctx: Ctx, item: Landmark, x: number) {
  const baseY = item.y + item.height;
  const apexX = x + item.width * 0.5;
  const apexY = item.y;

  // Companion distant pyramids (Khafre & Menkaure) stepped in warm sunrise rose-gold haze
  const drawCompanion = (cx: number, w: number, h: number, lit: string, shade: string, rim: string) => {
    const steps = 14;
    const sh = h / steps;
    for (let r = 0; r < steps; r++) {
      const y = baseY - h + r * sh;
      const half = ((r + 1) / steps) * (w / 2);
      fill(ctx, lit, cx - half, y, half, sh + 0.5);
      fill(ctx, shade, cx, y, half, sh + 0.5);
      fill(ctx, rim, cx - half, y, Math.max(2, half * 0.25), 1);
    }
  };
  drawCompanion(x + item.width * 0.9, item.width * 0.52, item.height * 0.62, '#ECC08E', '#C9906A', '#FFE3B0');
  drawCompanion(x + item.width * 0.1, item.width * 0.34, item.height * 0.42, '#E5B488', '#BE8566', '#FFD9A3');

  // Ground contact shadow
  fill(ctx, 'rgba(92, 54, 34, 0.24)', x - 14, baseY - 3, item.width + 28, 5);

  // Great Pyramid: 28 crisp stepped limestone courses bathed in sunrise peach-gold
  const rows = 28;
  const rowH = item.height / rows;
  for (let r = 0; r < rows; r++) {
    const y = apexY + r * rowH;
    const half = ((r + 1) / rows) * item.width * 0.5;
    const left = apexX - half;
    const band = r % 3;
    const leftColor = band === 0 ? '#F9DAA0' : band === 1 ? '#F2C98A' : '#EABB78';
    const rightColor = band === 0 ? '#C78A58' : band === 1 ? '#B87B4C' : '#A96F44';
    fill(ctx, leftColor, left, y, half, rowH + 0.5);
    fill(ctx, rightColor, apexX, y, half, rowH + 0.5);
    // Warm sunrise catchlight along the upper-left step edge
    fill(ctx, '#FFF0C8', left, y, Math.max(2, half * 0.48), 1);
    fill(ctx, 'rgba(255, 232, 182, 0.45)', left, y, 2, rowH);
    // Horizontal limestone course shadow seam
    fill(ctx, 'rgba(104, 62, 34, 0.28)', left, y + rowH - 1, half * 2, 1);
    // Staggered vertical stone masonry joints
    for (let j = left + 10 + (r % 2) * 10; j < apexX + half - 6; j += 20) {
      fill(ctx, j < apexX ? 'rgba(154, 102, 58, 0.34)' : 'rgba(84, 48, 28, 0.34)', j, y + 1, 1, Math.max(1, rowH - 2));
    }
  }
  // Crisp central ridge shadow & gilded capstone (pyramidion)
  fill(ctx, 'rgba(94, 54, 30, 0.38)', apexX - 1, apexY + 6, 2, item.height - 6);
  fill(ctx, '#FFE9A8', apexX - 4, apexY, 8, 6);
  fill(ctx, '#FFF9E2', apexX - 4, apexY, 3, 6);
}

/** Grand Budapest / Royal Twilight symmetrical palace landmark for World 1-4. */
function drawMuseumPalace(ctx: Ctx, item: Landmark, x: number, time: number) {
  const base = item.y + item.height;
  const w = item.width;
  const h = item.height;
  // Stepped mansard roof & crown pediment
  fill(ctx, '#473054', x + 28, item.y + 10, w - 56, 24);
  fill(ctx, '#684874', x + 32, item.y + 12, w - 64, 4);
  fill(ctx, '#E5BC5E', x + 24, item.y + 32, w - 48, 4);
  // Central clock / cupola gable
  fill(ctx, '#5A3D64', x + w / 2 - 28, item.y - 6, 56, 38);
  fill(ctx, '#E5BC5E', x + w / 2 - 30, item.y - 8, 60, 3);
  fill(ctx, '#FFF0B8', x + w / 2 - 10, item.y + 4, 20, 18);
  fill(ctx, '#2E1E3C', x + w / 2 - 7, item.y + 7, 14, 12);
  // Main palatial facade with sunlit left rim and shaded right wing
  fill(ctx, item.color ?? '#6A4A6E', x + 16, item.y + 36, w - 32, h - 36);
  fill(ctx, '#8F6A8C', x + 16, item.y + 36, 5, h - 36);
  fill(ctx, '#452E4D', x + w - 26, item.y + 36, 10, h - 36);
  // Decorative gold belt courses
  fill(ctx, '#E5BC5E', x + 12, item.y + 36, w - 24, 3);
  fill(ctx, '#C9A64B', x + 16, item.y + 112, w - 32, 3);
  fill(ctx, '#E5BC5E', x + 10, base - 16, w - 20, 4);
  // Two rows of arched warm-lit windows
  for (const wy of [item.y + 52, item.y + 132]) {
    for (let i = 0; i < 6; i++) {
      const wx = x + 32 + i * ((w - 84) / 5);
      const glow = 0.78 + 0.22 * Math.sin(time * 1.4 + i + wy);
      fill(ctx, '#281B38', wx - 2, wy - 2, 20, 44);
      ctx.globalAlpha = glow;
      fill(ctx, '#FFE296', wx, wy + 2, 16, 38);
      fill(ctx, '#FFF7D4', wx + 2, wy + 4, 5, 14);
      ctx.globalAlpha = 1;
      fill(ctx, '#4A325C', wx + 7, wy, 2, 40);
      fill(ctx, '#4A325C', wx, wy + 18, 16, 2);
      fill(ctx, '#E5BC5E', wx - 3, wy + 40, 22, 3);
    }
  }
}

/** Midground landmarks only: celestial bodies and clouds have their own layers. */
function drawLandmark(ctx: Ctx, item: Landmark, cameraX: number, time: number, chestOpen: number) {
  const x = item.x - cameraX;
  const near = x + item.width >= -240 && x <= ctx.canvas.width + 240;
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
        ctx.fillStyle = 'rgba(255, 215, 170, 0.18)';
        ctx.beginPath(); ctx.moveTo(px(mx + item.width * 0.16), px(item.y + 10 + hash(i) * 44)); ctx.lineTo(px(mx + item.width * 0.2), px(item.y + item.height)); ctx.lineTo(px(mx + item.width * 0.12), px(item.y + item.height)); ctx.fill();
      }
      break;
    case 'museum': drawMuseumPalace(ctx, item, x, time); break;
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
      drawChest(ctx, x, item.y, item.width, item.height, chestOpen, time);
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
      fill(ctx, '#493545', x + 16, item.y + 22, item.width - 32, item.height - 22);
      fill(ctx, '#6E4F5E', x + 16, item.y + 22, 4, item.height - 22);
      fill(ctx, '#C89554', x + 8, item.y + 14, item.width - 16, 10);
      fill(ctx, '#30263E', x, item.y + 6, item.width, 10);
      fill(ctx, '#FFE0A0', x + 42, item.y + 54, item.width - 84, 84);
      fill(ctx, '#271F30', x + 50, item.y + 62, item.width - 100, 68);
      fill(ctx, '#F5C867', x + item.width / 2 - 2, item.y + 48, 4, 10);
      break;
    case 'books':
      ['#A9573B', '#D09A48', '#52716B', '#683B56', '#C6B06A'].forEach((color, i) => {
        fill(ctx, color, x + i * 25, item.y + (i % 2) * 6, 20, item.height - (i % 2) * 6);
        fill(ctx, '#F1D99A', x + i * 25 + 4, item.y + 18, 2, item.height - 36);
      });
      break;
    case 'knight': {
      // Prominent carved stone pedestal + unmistakable pixel Golden Chess Knight silhouette + warm sparkles
      const baseY = item.y + item.height;
      const cx = x + item.width / 2;
      const gleam = 0.55 + 0.45 * Math.sin(time * 3.1 + item.x);
      // Soft golden aura around the knight statue
      const aura = ctx.createRadialGradient(cx, item.y + 42, 4, cx, item.y + 42, 48);
      aura.addColorStop(0, `rgba(255, 224, 128, ${0.26 * gleam})`);
      aura.addColorStop(1, 'rgba(255, 224, 128, 0)');
      ctx.fillStyle = aura;
      ctx.fillRect(px(cx - 48), px(item.y - 6), 96, 96);
      // Ground shadow & stepped marble-stone pedestal
      fill(ctx, 'rgba(12, 10, 16, 0.4)', cx - 36, baseY - 4, 72, 4);
      fill(ctx, '#312A24', cx - 32, baseY - 20, 64, 20);
      fill(ctx, '#5C4F3E', cx - 28, baseY - 18, 56, 4);
      fill(ctx, '#473D32', cx - 24, baseY - 44, 48, 24);
      fill(ctx, '#73634C', cx - 22, baseY - 42, 10, 20);
      fill(ctx, '#D4AC4E', cx - 26, baseY - 48, 52, 5);
      fill(ctx, '#FFF0B4', cx - 26, baseY - 48, 52, 2);
      // Golden Knight chess piece (base collar, arched neck, mane crest, curved snout, ear & eye)
      const ky = baseY - 48;
      fill(ctx, '#8A6326', cx - 18, ky - 8, 36, 8);
      fill(ctx, '#D6AD53', cx - 15, ky - 14, 30, 6);
      fill(ctx, '#8A6326', cx - 12, ky - 46, 26, 32); // dark gold backing
      fill(ctx, '#E0B758', cx - 10, ky - 48, 22, 34); // torso & arched neck
      fill(ctx, '#F7DC88', cx - 8, ky - 48, 8, 28);   // sunlit chest/neck highlight
      fill(ctx, '#B38534', cx + 6, ky - 56, 9, 40);   // flowing mane crest on back
      fill(ctx, '#F2CE72', cx + 10, ky - 52, 4, 30);  // mane glint
      // Horse head & forward-facing snout (left-facing classic chess knight silhouette)
      fill(ctx, '#E0B758', cx - 20, ky - 62, 32, 18);
      fill(ctx, '#F7DC88', cx - 18, ky - 60, 14, 8);
      fill(ctx, '#D6AD53', cx - 24, ky - 54, 12, 11); // muzzle / snout
      fill(ctx, '#8A6326', cx - 24, ky - 45, 10, 3);  // jaw shadow
      // Pointed ears & dark glint eye
      fill(ctx, '#E0B758', cx - 4, ky - 70, 7, 10);
      fill(ctx, '#FFF0B4', cx - 3, ky - 69, 3, 6);
      fill(ctx, '#3B2816', cx - 12, ky - 56, 3, 3);
      fill(ctx, '#FFF9DE', cx - 12, ky - 56, 1, 1);
      // Periodic 4-point golden pixel sparkles around the Knight's crown
      const sparkAlpha = Math.max(0, Math.sin(time * 3.8));
      if (sparkAlpha > 0.15) {
        ctx.globalAlpha = sparkAlpha;
        fill(ctx, '#FFF8D6', cx - 22, ky - 68, 8, 2);
        fill(ctx, '#FFF8D6', cx - 19, ky - 71, 2, 8);
        fill(ctx, '#FFE48E', cx + 14, ky - 58, 6, 2);
        fill(ctx, '#FFE48E', cx + 16, ky - 60, 2, 6);
        ctx.globalAlpha = 1;
      }
      break;
    }
    case 'flags': {
      // Crisp nation flags matching the 4 languages (Egypt · AR, USA · EN, Spain · ES, Germany · DE)
      const w = 44, h = 30;
      const drawFlag = (fx: number, nation: 'eg' | 'us' | 'es' | 'de') => {
        const fy = item.y + 4;
        // Shadow, fluted pole, brass finial & stone socket
        fill(ctx, 'rgba(16, 12, 10, 0.28)', fx + 2, item.y + 2, 4, item.height - 2);
        fill(ctx, '#583A28', fx, item.y, 4, item.height);
        fill(ctx, '#A4774E', fx + 1, item.y + 1, 1, item.height - 4);
        fill(ctx, '#FFD26A', fx - 1, item.y - 4, 6, 4);
        fill(ctx, '#FFF5C4', fx, item.y - 3, 2, 2);
        fill(ctx, '#38302A', fx - 5, item.y + item.height - 8, 14, 8);
        fill(ctx, '#6E6153', fx - 4, item.y + item.height - 8, 12, 2);
        // Dark crisp flag cloth frame
        fill(ctx, '#261D18', fx + 3, fy - 1, w + 2, h + 2);
        if (nation === 'eg') {
          fill(ctx, '#CE1126', fx + 4, fy, w, 10);
          fill(ctx, '#FFFDF5', fx + 4, fy + 10, w, 10);
          fill(ctx, '#17191C', fx + 4, fy + 20, w, 10);
          // Golden Eagle of Saladin centered in white band
          fill(ctx, '#C89228', fx + 23, fy + 12, 6, 6);
          fill(ctx, '#FFD966', fx + 24, fy + 11, 4, 5);
          fill(ctx, '#B37B1A', fx + 21, fy + 13, 2, 3);
          fill(ctx, '#B37B1A', fx + 29, fy + 13, 2, 3);
        } else if (nation === 'us') {
          // 7 crisp alternating stripes + navy star canton
          const stripeH = [4, 4, 4, 4, 4, 5, 5];
          let sy = fy;
          stripeH.forEach((sh, j) => {
            fill(ctx, j % 2 === 0 ? '#C62828' : '#FFFDF5', fx + 4, sy, w, sh);
            sy += sh;
          });
          fill(ctx, '#1B3C82', fx + 4, fy, 19, 16);
          for (let r = 0; r < 3; r++) {
            for (let c = 0; c < 4; c++) {
              fill(ctx, '#FFFDF5', fx + 6 + c * 4 + (r % 2), fy + 2 + r * 5, 2, 2);
            }
          }
        } else if (nation === 'es') {
          fill(ctx, '#AA151B', fx + 4, fy, w, 7);
          fill(ctx, '#F1BF00', fx + 4, fy + 7, w, 16);
          fill(ctx, '#AA151B', fx + 4, fy + 23, w, 7);
          // Coat of arms emblem
          fill(ctx, '#8A241E', fx + 15, fy + 10, 7, 10);
          fill(ctx, '#D49A2A', fx + 16, fy + 11, 5, 8);
          fill(ctx, '#FFF2B2', fx + 17, fy + 9, 3, 2);
          fill(ctx, '#AA151B', fx + 17, fy + 13, 3, 3);
        } else {
          fill(ctx, '#17191C', fx + 4, fy, w, 10);
          fill(ctx, '#DD0000', fx + 4, fy + 10, w, 10);
          fill(ctx, '#FFCE00', fx + 4, fy + 20, w, 10);
        }
        // Subtle cloth sheen & bottom fold shadow for hand-crafted depth
        fill(ctx, 'rgba(255, 255, 240, 0.14)', fx + 4, fy, w, 3);
        fill(ctx, 'rgba(10, 12, 18, 0.16)', fx + w - 4, fy, 8, h);
      };
      (['eg', 'us', 'es', 'de'] as const).forEach((nation, i) => drawFlag(x + i * 76, nation));
      break;
    }
    case 'violin': break;
  }
}

/** Palette-mapped Mario terrain plus the origin's tiled shrubs. */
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
    const first = Math.floor(cameraX / 16) - 1;
    const last = Math.ceil((cameraX + width) / 16) + 1;
    for (let i = first; i <= last; i++) {
      const slot = ((i % 26) + 26) % 26;
      if (slot > 4) continue;
      drawTile(ctx, slot === 0 ? 'bush-left' : slot === 4 ? 'bush-right' : 'bush-middle', i * 16 - cameraX, groundScreenY - 16, time);
    }
  }
}

/** A grounded parking apron anchored dynamically under the three car landmarks. */
function drawGarage(ctx: Ctx, level: WorldLevel, cameraX: number, groundY: number) {
  const cars = level.landmarks.filter((item) => item.kind === 'car');
  if (!cars.length) return;
  const first = cars[0]!;
  const last = cars[cars.length - 1]!;
  const apronX = first.x - 80;
  const apronW = (last.x + last.width + 80) - apronX;
  const x = apronX - cameraX;
  fill(ctx, '#201F20', x, groundY - 15, apronW, 15);
  fill(ctx, '#444044', x, groundY - 15, apronW, 2);
  fill(ctx, '#C7B58C', x, groundY - 15, apronW, 1);
  for (const car of cars) {
    fill(ctx, '#8E805F', car.x + car.width / 2 - 28 - cameraX, groundY - 5, 56, 2);
  }
}

/** Back-to-front: sky → celestial → skyline → clouds → landmarks → terrain → flora → streetlamps → set-pieces. */
export function drawBiome(
  ctx: Ctx,
  level: WorldLevel,
  cameraX: number,
  width: number,
  height: number,
  time: number,
  flagProgress = 0,
  chestOpen = 0,
  locale: Locale = 'en',
  onMidBackdrop?: () => void,
) {
  ctx.imageSmoothingEnabled = false;
  drawSkyGradient(ctx, level, width, height);
  drawCelestial(ctx, level, cameraX, width, height, time);
  drawBackdrop(ctx, level, cameraX, width, height, time, onMidBackdrop);
  drawCloudLayer(ctx, level, cameraX, width, time);
  for (const landmark of level.landmarks) drawLandmark(ctx, landmark, cameraX, time, chestOpen);
  drawTerrain(ctx, level, cameraX, width, height, time);
  drawFlora(ctx, level, cameraX, width, time);
  drawStreetlamps(ctx, level, cameraX, width, time);
  if (level.id === 'beyond') drawGarage(ctx, level, cameraX, level.groundY);
  drawBiomeDetails(ctx, level, cameraX, width, time, flagProgress, locale);
  for (const landmark of level.landmarks) {
    if (landmark.kind !== 'car') continue;
    const x = landmark.x - cameraX;
    if (x + landmark.width < -80 || x > width + 80) continue;
    drawCar(ctx, landmark.id.endsWith('one') ? 'bmw' : landmark.id.endsWith('two') ? 'impala' : 'pontiac', x, landmark.y, landmark.width, landmark.height);
  }
  for (const pipe of level.pipes) drawPipe(ctx, pipe.x - cameraX, pipe.y, pipe.width, pipe.height, level.id === 'underground');
  if (level.entryPipe) drawPipe(ctx, level.entryPipe.x - cameraX, level.entryPipe.y, level.entryPipe.width, level.entryPipe.height, level.id === 'underground');
  fill(ctx, 'rgba(16, 18, 23, 0.4)', 0, level.groundY - 1, width, 2);
}
