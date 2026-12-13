import type { WorldLevel } from '../data/levels';
import { getPaintingExtras, getWorldExtras, type ExtraWorldId } from './assetLoader';
import { PROP_ZONES, propTapBounce, type PropZone } from './living-taps';

type Ctx = CanvasRenderingContext2D;
const px = (n: number) => Math.round(n);
const onScreen = (x: number, w: number, viewW: number, pad = 260) => x + w >= -pad && x <= viewW + pad;
const TAU = Math.PI * 2;

function frameFor(z: PropZone, worldId: WorldLevel['id']): HTMLCanvasElement | undefined {
  if (z.sheet === 'paintings') return getPaintingExtras()[z.frame ?? 0];
  return getWorldExtras(worldId as ExtraWorldId)[z.frame ?? 0];
}

/** Pixel-crisp grounded blit: bottom-center anchored, height-driven, optional mirror. */
function blit(ctx: Ctx, img: HTMLCanvasElement, cx: number, bottom: number, h: number, flip = false, alpha = 1) {
  const drawH = Math.max(1, Math.round(h));
  const drawW = Math.max(1, Math.round((img.width / img.height) * drawH));
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  if (alpha < 1) ctx.globalAlpha = alpha;
  ctx.translate(px(cx), px(bottom - drawH));
  if (flip) ctx.scale(-1, 1);
  ctx.drawImage(img, px(-drawW / 2), 0, drawW, drawH);
  ctx.restore();
  return drawW;
}

/** Spins the whole sprite around its center (used by the cavern ventilation fan). */
function spin(ctx: Ctx, img: HTMLCanvasElement, cx: number, bottom: number, h: number, angle: number) {
  const drawH = Math.max(1, Math.round(h));
  const drawW = Math.max(1, Math.round((img.width / img.height) * drawH));
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.translate(px(cx), px(bottom - drawH / 2));
  ctx.rotate(angle);
  ctx.drawImage(img, px(-drawW / 2), px(-drawH / 2), drawW, drawH);
  ctx.restore();
}

function glow(ctx: Ctx, x: number, y: number, radius: number, inner: string) {
  const halo = ctx.createRadialGradient(x, y, 1, x, y, radius);
  halo.addColorStop(0, inner);
  halo.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = halo;
  ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
}

function pixel(ctx: Ctx, color: string, x: number, y: number, w = 2, h = 2, alpha = 1) {
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), w, h);
  ctx.globalAlpha = 1;
}

function tinyHeart(ctx: Ctx, x: number, y: number, color: string, alpha = 1) {
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x) - 2, Math.round(y) - 1, 2, 2);
  ctx.fillRect(Math.round(x) + 1, Math.round(y) - 1, 2, 2);
  ctx.fillRect(Math.round(x) - 2, Math.round(y) + 1, 5, 2);
  ctx.fillRect(Math.round(x) - 1, Math.round(y) + 3, 3, 1);
  ctx.fillRect(Math.round(x), Math.round(y) + 4, 1, 1);
  ctx.globalAlpha = 1;
}

/** One bespoke, always-alive detail per standout prop (balloon flame, rover patrol, radar sweep, candles…). */
function animateProp(ctx: Ctx, z: PropZone, img: HTMLCanvasElement, cx: number, bottom: number, time: number, playerX: number) {
  const h = z.h ?? 60;
  switch (z.id) {
    case 'x-balloon': {
      const sx = cx + Math.sin(time * 0.3) * 22;
      const by = bottom + Math.sin(time * 0.9) * 6;
      glow(ctx, sx, by - 22, 26, `rgba(255, 196, 92, ${0.10 + 0.05 * Math.sin(time * 3.2)})`);
      blit(ctx, img, sx, by, h);
      const flame = 0.5 + 0.5 * Math.sin(time * 3.2);
      pixel(ctx, '#FDE68A', sx - 3, by - 26, 6, 5, 0.35 + flame * 0.4);
      pixel(ctx, '#F97316', sx - 2, by - 25, 4, 3, 0.3 + flame * 0.35);
      break;
    }
    case 'x-rover': {
      const sx = cx + Math.sin(time * 0.6) * 34;
      const facing = Math.cos(time * 0.6) >= 0 ? 1 : -1;
      blit(ctx, img, sx, bottom, h, facing < 0);
      if (Math.abs(playerX - z.x) < 240) {
        const eyeX = sx + facing * 5;
        pixel(ctx, '#7EF7F7', eyeX - 4, bottom - h * 0.72, 3, 3, 0.55 + 0.45 * Math.abs(Math.sin(time * 6)));
      }
      break;
    }
    case 'x-arm': {
      blit(ctx, img, cx, bottom, h);
      const burst = (time % 2.1) < 0.16;
      if (burst) {
        const tipX = cx + h * 0.24, tipY = bottom - h * 0.8;
        pixel(ctx, '#E0F2FE', tipX, tipY, 3, 2);
        pixel(ctx, '#93C5FD', tipX - 3, tipY + 2, 2, 2);
        pixel(ctx, '#FFFFFF', tipX + 3, tipY - 2, 2, 2);
      }
      break;
    }
    case 'x-server': {
      blit(ctx, img, cx, bottom, h);
      for (let i = 0; i < 10; i++) {
        const lx = cx + h * 0.03 + (i % 2) * 4;
        const ly = bottom - h * 0.68 + Math.floor(i / 2) * (h * 0.12);
        const on = Math.sin(time * 5 + i * 1.7) > 0;
        pixel(ctx, on ? (i % 3 === 0 ? '#FDE047' : '#67E8F9') : '#0F2A3A', lx, ly, 3, 3, on ? 0.9 : 0.5);
      }
      break;
    }
    case 'x-core': {
      glow(ctx, cx, bottom - h * 0.45, h * 0.55, `rgba(125, 211, 252, ${0.10 + 0.05 * Math.sin(time * 2)})`);
      blit(ctx, img, cx, bottom, h);
      for (let i = 0; i < 3; i++) {
        const t = (time * 0.6 + i / 3) % 1;
        pixel(ctx, '#BAE6FD', cx - h * 0.14 + Math.sin(time * 2 + i * 2) * 4, bottom - h * 0.2 - t * h * 0.6, 2, 3, (1 - t) * 0.85);
      }
      break;
    }
    case 'x-holo': {
      glow(ctx, cx, bottom - h * 0.3, h * 1.2, `rgba(103, 232, 249, ${0.10 + 0.05 * Math.sin(time * 2.4 + z.x)})`);
      blit(ctx, img, cx, bottom, h);
      for (let i = 0; i < 3; i++) {
        const x = cx - h * 0.6 + ((time * 14 + i * 30) % (h * 1.2));
        pixel(ctx, '#A5F3FC', x, bottom - h * 0.6 - Math.sin(time * 3 + i) * 4, 2, 2, 0.5);
      }
      break;
    }
    case 'x-fan': {
      spin(ctx, img, cx, bottom, h, time * 2.6);
      for (let i = 0; i < 3; i++) {
        const off = ((time * 40 + i * 22) % 60);
        pixel(ctx, '#F1F5F9', cx + h * 0.5 + off, bottom - h * 0.5 - i * 6, 6, 1, 0.16);
      }
      break;
    }
    case 'x-radar': {
      blit(ctx, img, cx, bottom, h);
      const rx = cx + h * 0.02, ry = bottom - h * 0.62, r = h * 0.23;
      ctx.save();
      ctx.beginPath();
      ctx.arc(rx, ry, r, 0, TAU);
      ctx.clip();
      const a = time * 1.7;
      ctx.strokeStyle = 'rgba(52, 211, 153, 0.9)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx + Math.cos(a) * r, ry + Math.sin(a) * r);
      ctx.stroke();
      ctx.fillStyle = 'rgba(52, 211, 153, 0.16)';
      ctx.beginPath();
      ctx.moveTo(rx, ry);
      ctx.arc(rx, ry, r, a - 0.6, a);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
      break;
    }
    case 'x-breaker': {
      blit(ctx, img, cx, bottom, h);
      if ((time % 3.4) < 0.12) {
        pixel(ctx, '#93C5FD', cx - 2, bottom - h * 0.6, 3, 3);
        pixel(ctx, '#FCD34D', cx + 2, bottom - h * 0.55, 2, 2);
      }
      break;
    }
    case 'x-vault': {
      blit(ctx, img, cx, bottom, h);
      const w = (img.width / img.height) * h;
      const sweep = cx - w / 2 + ((time * 34) % w);
      ctx.save();
      ctx.beginPath();
      ctx.rect(cx - w / 2, bottom - h, w, h);
      ctx.clip();
      pixel(ctx, '#FFFFFF', sweep, bottom - h, 2, h, 0.12);
      ctx.restore();
      break;
    }
    case 'x-paint-pyramids': {
      blit(ctx, img, cx, bottom, h);
      for (let i = 0; i < 3; i++) {
        const tw = 0.5 + 0.5 * Math.sin(time * 2.2 + i * 2.1);
        pixel(ctx, '#FDE68A', cx - h * 0.22 + i * h * 0.2, bottom - h * 0.62 + Math.sin(time + i) * 3, 2, 2, 0.35 + tw * 0.6);
      }
      break;
    }
    case 'x-paint-wave': {
      blit(ctx, img, cx, bottom, h);
      for (let i = 0; i < 4; i++) {
        const drift = ((time * 12 + i * 19) % 34) - 17;
        pixel(ctx, '#F0F9FF', cx + drift, bottom - h * 0.58 + Math.sin(time * 2 + i) * 5, 2, 2, 0.35);
      }
      break;
    }
    case 'x-paint-mona': {
      blit(ctx, img, cx, bottom, h);
      const t = (time * 0.5) % 1;
      tinyHeart(ctx, cx + 6 + Math.sin(time + 1) * 5, bottom - h * 0.5 - t * 26, '#F9A8D4', 0.55 * (1 - t));
      break;
    }
    case 'x-bust': {
      blit(ctx, img, cx, bottom, h);
      const glint = Math.max(0, Math.sin(time * 1.6 + 1));
      pixel(ctx, '#FCD34D', cx - h * 0.12, bottom - h * 0.86, 3, 2, glint * 0.6);
      break;
    }
    case 'x-candelabra': {
      blit(ctx, img, cx, bottom, h);
      const w = (img.width / img.height) * h;
      for (let i = 0; i < 5; i++) {
        const fx = cx - w * 0.3 + i * w * 0.15;
        const fy = bottom - h * 0.9;
        const flicker = 0.5 + 0.5 * Math.sin(time * 6 + i * 1.9);
        glow(ctx, fx, fy, 9, `rgba(253, 186, 116, ${0.10 + flicker * 0.10})`);
        pixel(ctx, '#FFF4C2', fx - 1, fy - 3, 2, 4, 0.6 + flicker * 0.4);
      }
      break;
    }
    case 'x-fountain': {
      blit(ctx, img, cx, bottom, h);
      for (let i = 0; i < 5; i++) {
        const t = ((time * 1.1 + i * 0.2) % 1);
        const x = cx - h * 0.28 + i * h * 0.14;
        const y = bottom - h * 0.86 + t * h * 0.55;
        pixel(ctx, '#BAE6FD', x, y, 2, 2, 0.7 * (1 - t * 0.5));
        pixel(ctx, '#E0F2FE', x + 2, y + 4, 1, 2, 0.4 * (1 - t * 0.5));
      }
      break;
    }
    case 'x-hourglass': {
      blit(ctx, img, cx, bottom, h);
      for (let i = 0; i < 3; i++) {
        const t = ((time * 0.7 + i / 3) % 1);
        pixel(ctx, '#FCD34D', cx - 1, bottom - h * 0.72 + t * h * 0.44, 2, 2, 0.75);
      }
      break;
    }
    case 'x-globe': {
      blit(ctx, img, cx, bottom, h);
      const a = time * 1.2;
      pixel(ctx, '#FDE68A', cx + Math.cos(a) * h * 0.2, bottom - h * 0.66 + Math.sin(a) * h * 0.2, 2, 2, 0.7);
      break;
    }
    case 'x-traffic': {
      blit(ctx, img, cx, bottom, h);
      const dist = playerX - z.x;
      const lens = dist > -12 ? 2 : dist > -150 ? 1 : 0;
      const ys = [bottom - h * 0.78, bottom - h * 0.62, bottom - h * 0.46];
      const colors = ['rgba(239, 68, 68, 0.55)', 'rgba(251, 191, 36, 0.55)', 'rgba(74, 222, 128, 0.6)'];
      glow(ctx, cx + h * 0.02, ys[lens] ?? ys[0], 16, colors[lens] ?? colors[0]);
      break;
    }
    case 'x-toolbox': {
      blit(ctx, img, cx, bottom, h);
      const gleam = Math.max(0, Math.sin(time * 2.4 + z.x));
      pixel(ctx, '#FCD34D', cx + h * 0.2, bottom - h * 0.7, 3, 2, gleam * 0.6);
      break;
    }
    case 'x-musicstand': {
      blit(ctx, img, cx, bottom, h);
      for (let i = 0; i < 3; i++) {
        const t = ((time * 0.7 + i / 3) % 1);
        const x = cx + Math.sin(time * 1.8 + i * 2) * 8;
        const y = bottom - h * 0.95 - t * 26;
        pixel(ctx, '#FCD34D', x, y, 2, 2, (1 - t) * 0.8);
      }
      break;
    }
    case 'x-reel': {
      blit(ctx, img, cx, bottom, h);
      for (let i = 0; i < 4; i++) {
        const x = cx - h * 0.3 + ((time * 9 + i * 17) % (h * 0.6));
        pixel(ctx, '#FFE9B0', x, bottom - h * 0.65 + Math.sin(time * 1.4 + i) * 8, 1, 3, 0.25);
      }
      break;
    }
    case 'x-chesstable': {
      blit(ctx, img, cx, bottom, h);
      const hop = Math.max(0, Math.sin(time * 1.8 + 2)) * 3;
      pixel(ctx, '#FDE68A', cx + h * 0.22, bottom - h * 0.86 - hop, 3, 2, 0.55);
      break;
    }
    case 'x-bookstand': {
      blit(ctx, img, cx, bottom, h);
      for (let i = 0; i < 3; i++) {
        const t = ((time * 0.5 + i / 3) % 1);
        pixel(ctx, i % 2 ? '#F472B6' : '#5EEAD4', cx - 10 + i * 10 + Math.sin(time * 2 + i) * 4, bottom - h - 6 - t * 22, 3, 2, (1 - t) * 0.7);
      }
      break;
    }
    case 'x-bicycle': {
      blit(ctx, img, cx, bottom, h);
      const sparkle = Math.max(0, Math.sin(time * 1.5 + z.x));
      pixel(ctx, '#FDE68A', cx + h * 0.42, bottom - h * 0.55, 2, 2, sparkle * 0.6);
      break;
    }
    case 'x-clock': {
      blit(ctx, img, cx, bottom, h);
      const w = (img.width / img.height) * h;
      const faceX = cx - w * 0.015, faceY = bottom - h * 0.775, faceR = h * 0.115;
      // Cover the static painted 10:10 dial center cleanly so real visitor hands stand alone
      ctx.save();
      ctx.fillStyle = '#F6EAC8';
      ctx.beginPath();
      ctx.arc(faceX, faceY, faceR * 0.88, 0, TAU);
      ctx.fill();
      // 12 / 3 / 6 / 9 crisp brass hour pips
      ctx.fillStyle = '#5C4426';
      ctx.fillRect(Math.round(faceX - 1), Math.round(faceY - faceR * 0.82), 2, 2);
      ctx.fillRect(Math.round(faceX + faceR * 0.68), Math.round(faceY - 1), 2, 2);
      ctx.fillRect(Math.round(faceX - 1), Math.round(faceY + faceR * 0.68), 2, 2);
      ctx.fillRect(Math.round(faceX - faceR * 0.82), Math.round(faceY - 1), 2, 2);
      const now = new Date();
      const secs = now.getSeconds() + now.getMilliseconds() / 1000;
      const mins = now.getMinutes() + secs / 60;
      const hrs = (now.getHours() % 12) + mins / 60;
      const secAngle = (secs / 60) * TAU - Math.PI / 2;
      const minAngle = (mins / 60) * TAU - Math.PI / 2;
      const hourAngle = (hrs / 12) * TAU - Math.PI / 2;
      // Hour hand
      ctx.strokeStyle = '#1E1810';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(faceX, faceY);
      ctx.lineTo(faceX + Math.cos(hourAngle) * faceR * 0.5, faceY + Math.sin(hourAngle) * faceR * 0.5);
      ctx.stroke();
      // Minute hand
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(faceX, faceY);
      ctx.lineTo(faceX + Math.cos(minAngle) * faceR * 0.72, faceY + Math.sin(minAngle) * faceR * 0.72);
      ctx.stroke();
      // Ticking crimson second hand + brass pin
      ctx.strokeStyle = '#C93434';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(faceX, faceY);
      ctx.lineTo(faceX + Math.cos(secAngle) * faceR * 0.78, faceY + Math.sin(secAngle) * faceR * 0.78);
      ctx.stroke();
      ctx.fillStyle = '#3A2814';
      ctx.fillRect(Math.round(faceX - 1.5), Math.round(faceY - 1.5), 3, 3);
      ctx.restore();
      break;
    }
    case 'x-mailbox': {
      blit(ctx, img, cx, bottom, h);
      const t = (time * 0.4) % 1;
      if (t < 0.8) {
        const y = bottom - h - 4 - t * 26;
        pixel(ctx, '#F8FAFC', cx + 3, y, 7, 5, 0.85 * (1 - t));
        pixel(ctx, '#EF4444', cx + 8, y + 1, 2, 2, 0.9 * (1 - t));
      }
      break;
    }
    case 'x-penguin': {
      const hop = Math.sin(time * 2.2) > 0.97 ? -3 : 0;
      blit(ctx, img, cx, bottom + hop, h);
      const s = Math.max(0, Math.sin(time * 1.4));
      pixel(ctx, '#A7F3D0', cx + h * 0.3, bottom - h * 0.7, 2, 2, s * 0.5);
      break;
    }
    default: {
      // Simple props keep a barely-there breathing bob so they still feel alive.
      const bob = Math.round(Math.sin(time * 1.4 + z.x * 0.03) * 0.6);
      blit(ctx, img, cx, bottom + bob, h);
    }
  }
}

/** Draws every extra prop for this world, only when its lazy sheet has finished slicing. */
export function drawExtraWorldProps(ctx: Ctx, level: WorldLevel, cameraX: number, width: number, time: number, playerX: number) {
  for (const z of PROP_ZONES) {
    if (z.world !== level.id || typeof z.h !== 'number') continue;
    const img = frameFor(z, level.id);
    if (!img?.width || !img.height) continue;
    const cx = z.x - cameraX;
    const drawW = (img.width / img.height) * z.h;
    if (!onScreen(cx - drawW / 2, drawW, width)) continue;
    const tapHop = propTapBounce(z.id);
    animateProp(ctx, z, img, cx, (z.wallY ?? level.groundY + 1) - tapHop, time, playerX);
  }
}
