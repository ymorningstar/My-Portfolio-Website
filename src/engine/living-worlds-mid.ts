import type { WorldLevel } from '../data/levels';
import type { Locale } from '../data/types';
import type { LivingAssets } from './assetLoader';
import type { LateWorldState, LivingHelpers } from './living-types';
import { isMomentsHover, triggerMomentsTap, type MomentsState } from './living-moments';
import { matchPropZone, triggerPropZone, type TappableBird } from './living-taps';

export interface LivingTapContext {
  level: WorldLevel;
  wx: number;
  wy: number;
  playerX: number;
  playerY: number;
  isPlayingViolin: boolean;
  locale?: Locale;
  airplane: { active: boolean; x: number; y: number };
  drone: DroneState;
  late: LateWorldState;
  moments: MomentsState;
  birds: TappableBird[];
  stars: ShootingStar[];
}

/** Checks whether the pointer hovers over a tappable creature, trophy, vehicle, or showcase prop. */
export function checkLivingHover(c: LivingTapContext): boolean {
  const gY = c.level.groundY;
  if (c.level.id === 'beyond' && c.late.cat.initialized && Math.hypot(c.wx - c.late.cat.x, c.wy - (gY - 26)) <= 52) return true;
  const vb = c.late.violinBird;
  if (c.level.id === 'beyond' && vb.phase === 'perched' && Math.hypot(c.wx - vb.x, c.wy - (vb.y - 10)) <= 30) return true;
  if (c.level.id === 'beyond' && c.isPlayingViolin && Math.hypot(c.wx - c.playerX, c.wy - (c.playerY - 68)) <= 52) return true;
  if (c.level.id === 'engine-room' && (c.drone.phase === 'swoop' || c.drone.phase === 'scan' || c.drone.phase === 'zip') && Math.hypot(c.wx - c.drone.x, c.wy - c.drone.y) <= 54) return true;
  if (c.level.id === 'origin' && c.airplane.active && Math.hypot(c.wx - c.airplane.x, c.wy - c.airplane.y) <= 74) return true;
  if (c.birds.some((b) => b.world === c.level.id && !b.flying && Math.hypot(c.wx - b.x, c.wy - (b.y - 12)) <= 44)) return true;
  if (isMomentsHover(c.moments, c.level, c.wx, c.wy)) return true;
  return Boolean(matchPropZone(c.level.id, c.wx, c.wy));
}

/** Executes interactive delight taps: Cat, Violin, Drone, Airplane, Perched Birds, 6 Signature Moments, Golden Trophy & ALL world props! */
export function handleLivingTap(c: LivingTapContext, time: number, helpers: LivingHelpers): 'cat' | 'other' | null {
  const gY = c.level.groundY;
  const momentHit = triggerMomentsTap(c.moments, c.late, c.level, c.wx, c.wy, c.playerX, time, c.locale ?? 'en', helpers);
  if (momentHit) return momentHit;
  // 1. Pet the Orange Cat in World 1-5 -> joyful hop + pixel hearts + PURR!
  if (c.level.id === 'beyond' && c.late.cat.initialized && Math.hypot(c.wx - c.late.cat.x, c.wy - (gY - 26)) <= 54) {
    const cx = c.late.cat.x;
    c.late.cat.hopTimer = 0.44;
    helpers.sfx('vine');
    helpers.popup(cx, gY - 78, 'PURR!', '#FF9EC4');
    for (let i = 0; i < 5; i++) {
      helpers.emit({
        x: cx + (i - 2) * 11,
        y: gY - 46 - (i % 2) * 8,
        vx: (i - 2) * 14,
        vy: -44 - (i % 3) * 12,
        color: i % 2 ? '#FF5E8E' : '#FF9EC4',
        size: 6,
        life: 1.35 + (i % 2) * 0.2,
        gravity: -6,
        kind: 'heart',
      });
    }
    return 'cat';
  }
  // 2. Tap perched Violin Songbird or Violin Youssif in World 1-5 -> musical flourish!
  const vb = c.late.violinBird;
  if (c.level.id === 'beyond' && vb.phase === 'perched' && Math.hypot(c.wx - vb.x, c.wy - (vb.y - 10)) <= 32) {
    helpers.sfx('vine');
    helpers.popup(vb.x, vb.y - 26, c.locale === 'ar' ? 'إبداع!' : 'BRAVO!', '#FFF3C4');
    for (let i = 0; i < 3; i++) {
      helpers.emit({ x: vb.x + (i - 1) * 10, y: vb.y - 18, vx: (i - 1) * 14, vy: -32 - i * 4, color: '#FFD84D', size: 6, life: 1.5, gravity: -4, kind: 'note' });
    }
    return 'other';
  }
  if (c.level.id === 'beyond' && c.isPlayingViolin && Math.hypot(c.wx - c.playerX, c.wy - (c.playerY - 68)) <= 54) {
    helpers.sfx('vine');
    for (let i = 0; i < 4; i++) {
      helpers.emit({
        x: c.playerX + 16 + (i - 1.5) * 12,
        y: c.playerY - 96 - (i % 2) * 10,
        vx: (i - 1.5) * 16,
        vy: -36 - i * 6,
        color: i % 2 ? '#FFF3C4' : '#FFD84D',
        size: 6,
        life: 1.7,
        gravity: -4,
        kind: 'note',
      });
    }
    return 'other';
  }
  // 3. Tap hovering AI Scout Drone in World 1-2 -> friendly BEEP! + cyan star burst
  if (c.level.id === 'engine-room' && (c.drone.phase === 'swoop' || c.drone.phase === 'scan' || c.drone.phase === 'zip') && Math.hypot(c.wx - c.drone.x, c.wy - c.drone.y) <= 56) {
    helpers.sfx('kick');
    helpers.popup(c.drone.x, c.drone.y - 36, 'BEEP!', '#7EF7F7');
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      helpers.emit({ x: c.drone.x, y: c.drone.y, vx: Math.cos(a) * 60, vy: Math.sin(a) * 60, color: '#67E8F9', size: 6, life: 0.7, gravity: 0, kind: 'star' });
    }
    return 'other';
  }
  // 4. Tap Flying Airplane in World 1-1 -> wing star-flash + BON VOYAGE!
  if (c.level.id === 'origin' && c.airplane.active && Math.hypot(c.wx - c.airplane.x, c.wy - c.airplane.y) <= 76) {
    helpers.sfx('kick');
    helpers.popup(c.airplane.x, c.airplane.y - 28, 'BON VOYAGE!', '#FFE9A8');
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      helpers.emit({ x: c.airplane.x, y: c.airplane.y, vx: Math.cos(a) * 55, vy: Math.sin(a) * 55, color: '#FFF4C2', size: 6, life: 0.75, gravity: 0, kind: 'star' });
    }
    return 'other';
  }
  // 5. Tap any perched sign bird -> immediate takeoff + CHIRP!
  for (const b of c.birds) {
    if (b.world === c.level.id && !b.flying && Math.hypot(c.wx - b.x, c.wy - (b.y - 12)) <= 46) {
      b.flying = true;
      b.facing = c.wx <= b.x ? 1 : -1;
      b.vx = b.facing * (128 + (Math.round(b.perchX) % 28));
      b.vy = -124;
      helpers.sfx('vine');
      helpers.popup(b.x, b.y - 26, 'CHIRP!', '#FFE9A8');
      return 'other';
    }
  }
  // 6. Tap Trophy in 1-4 ("الكاس") or any grounded showcase/scenic prop across Worlds 1-1..1-5!
  const zone = matchPropZone(c.level.id, c.wx, c.wy);
  if (zone) {
    const id = triggerPropZone(zone, helpers, c.locale ?? 'en');
    if (id === 'trophy') c.late.trophyFlashAt = time;
    if (id === 'telescope') {
      c.stars.push({ x: 4650, y: 72, vx: 390, vy: 112, age: 0, life: 1.05 });
      c.stars.push({ x: 4725, y: 50, vx: 350, vy: 94, age: -0.18, life: 1.0 });
    }
    return 'other';
  }
  return null;
}

type Ctx = CanvasRenderingContext2D;
const px = (n: number) => Math.round(n);
const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const onScreen = (x: number, w: number, viewW: number, pad = 220) => x + w >= -pad && x <= viewW + pad;

export interface ShootingStar {
  x: number;
  y: number;
  vx: number;
  vy: number;
  age: number;
  life: number;
}

export interface DroneState {
  phase: 'waiting' | 'swoop' | 'scan' | 'zip' | 'done';
  x: number;
  y: number;
  timer: number;
}

/** Renders World 1-2 (Engine Room) grounded props, blinking owls, shooting stars & AI scout drone. */
export function drawEngineLivingProps(
  ctx: Ctx,
  level: WorldLevel,
  assets: LivingAssets,
  drone: DroneState,
  stars: readonly ShootingStar[],
  cameraX: number,
  width: number,
  time: number,
  playerX: number,
  helpers: LivingHelpers,
) {
  const gY = level.groundY;
  const [droneImg, neuralBrain, dish, vending, telescope] = assets.world2Props;

  // Shooting stars triggered by the astronomy telescope
  for (const st of stars) {
    if (st.age < 0) continue;
    const sx = st.x - cameraX;
    const alpha = clamp01(1 - st.age / st.life);
    ctx.save();
    ctx.strokeStyle = `rgba(255, 246, 200, ${alpha})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(px(sx), px(st.y));
    ctx.lineTo(px(sx - st.vx * 0.14), px(st.y - st.vy * 0.14));
    ctx.stroke();
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(px(sx - 2), px(st.y - 2), 4, 4);
    ctx.restore();
  }

  // Holographic Neural Brain Pedestal (pulses brighter cyan on proximity)
  const brainX = 1415 - cameraX;
  if (onScreen(brainX - 70, 140, width)) {
    const prox = clamp01(1 - Math.abs(playerX - 1415) / 280);
    const halo = ctx.createRadialGradient(brainX, gY - 102, 6, brainX, gY - 102, 58 + prox * 24);
    halo.addColorStop(0, `rgba(94, 234, 212, ${0.22 + prox * 0.34})`);
    halo.addColorStop(1, 'rgba(94, 234, 212, 0)');
    ctx.fillStyle = halo;
    ctx.fillRect(px(brainX - 84), px(gY - 186), 168, 168);
    helpers.drawGrounded(ctx, neuralBrain, brainX, gY + 1, 142);
  }

  // Satellite dish transmitting expanding cyan pixel radio arcs diagonally into the night sky
  const dishX = 3755 - cameraX;
  if (onScreen(dishX - 80, 180, width)) {
    helpers.drawGrounded(ctx, dish, dishX, gY + 1, 134);
    for (let r = 0; r < 3; r++) {
      const phase = (time * 0.65 + r * 0.33) % 1;
      const radius = 18 + phase * 82;
      ctx.save();
      ctx.strokeStyle = `rgba(103, 232, 249, ${(1 - phase) * 0.55})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(px(dishX + 18), px(gY - 94), radius, -Math.PI * 0.45, -Math.PI * 0.05);
      ctx.stroke();
      ctx.restore();
    }
  }

  // Cyberpunk vending machine with warm neon glow flicker
  const vendX = 3320 - cameraX;
  if (onScreen(vendX - 70, 140, width)) {
    const flick = 0.8 + 0.2 * Math.sin(time * 9.5);
    const glow = ctx.createRadialGradient(vendX, gY - 76, 6, vendX, gY - 76, 62);
    glow.addColorStop(0, `rgba(103, 232, 249, ${0.22 * flick})`);
    glow.addColorStop(1, 'rgba(103, 232, 249, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(px(vendX - 62), px(gY - 138), 124, 124);
    helpers.drawGrounded(ctx, vending, vendX, gY + 1, 148);
  }

  // Astronomy telescope overlooking the midnight stars
  const telX = 4780 - cameraX;
  if (onScreen(telX - 70, 140, width)) helpers.drawGrounded(ctx, telescope, telX, gY + 1, 118);

  // Blinking owls perched cleanly on World 1-2 streetlamp caps
  helpers.drawOwlOnLamp(ctx, assets.owlFrames, 3655, gY - 124, cameraX, width, time, 0.7);
  helpers.drawOwlOnLamp(ctx, assets.owlFrames, 5215, gY - 124, cameraX, width, time, 2.9);

  // Hovering AI Scout Drone (swoop + translucent cyan scan cone + zip!)
  if (drone.phase !== 'waiting' && drone.phase !== 'done' && droneImg?.width) {
    const dx = drone.x - cameraX;
    const dy = drone.y;
    if (drone.phase === 'scan') {
      const scanAlpha = 0.2 + 0.1 * Math.sin(time * 18);
      const cone = ctx.createLinearGradient(0, dy + 16, 0, gY);
      cone.addColorStop(0, `rgba(103, 232, 249, ${scanAlpha})`);
      cone.addColorStop(1, 'rgba(103, 232, 249, 0.02)');
      ctx.fillStyle = cone;
      ctx.beginPath();
      ctx.moveTo(px(dx - 10), px(dy + 18));
      ctx.lineTo(px(dx + 10), px(dy + 18));
      ctx.lineTo(px(dx + 52), px(gY));
      ctx.lineTo(px(dx - 52), px(gY));
      ctx.closePath();
      ctx.fill();
    }
    helpers.drawGrounded(ctx, droneImg, dx, dy + 32, 64);
  }
}

/** Renders World 1-3 (Underground) scanner gate arch, steam valve, hacker CRT desk, tracking CCTV & cyber crystals. */
export function drawUndergroundLivingProps(
  ctx: Ctx,
  level: WorldLevel,
  assets: LivingAssets,
  scannerGateX: number,
  scannerState: 'idle' | 'scanning' | 'ok',
  cameraX: number,
  width: number,
  time: number,
  playerX: number,
  helpers: LivingHelpers,
) {
  const gY = level.groundY;
  const [scannerGate, steamValve, hackerDesk, cctv, crystals] = assets.world3Props;

  // 1. Security Scanner Gate Arch (back pass so Youssif walks cleanly through!)
  const gateX = scannerGateX - cameraX;
  if (onScreen(gateX - 90, 180, width)) {
    helpers.drawGrounded(ctx, scannerGate, gateX, gY + 2, 188);
    const ok = scannerState === 'ok';
    const beaconColor = ok ? '#34D399' : '#F59E0B';
    const halo = ctx.createRadialGradient(gateX, gY - 172, 2, gateX, gY - 172, ok ? 34 : 20);
    halo.addColorStop(0, ok ? 'rgba(52, 211, 153, 0.65)' : 'rgba(245, 158, 11, 0.45)');
    halo.addColorStop(1, 'rgba(52, 211, 153, 0)');
    ctx.fillStyle = halo;
    ctx.fillRect(px(gateX - 36), px(gY - 208), 72, 72);
    ctx.fillStyle = beaconColor;
    ctx.fillRect(px(gateX - 6), px(gY - 177), 12, 9);
  }

  // 2. Industrial steam pipe valve
  const valveX = 1410 - cameraX;
  if (onScreen(valveX - 70, 140, width)) helpers.drawGrounded(ctx, steamValve, valveX, gY + 1, 114);

  // 3. Stacked hacker CRT desk with flickering matrix-green screen glow
  const deskX = 2300 - cameraX;
  if (onScreen(deskX - 70, 140, width)) {
    const flick = 0.78 + 0.22 * Math.sin(time * 11);
    const halo = ctx.createRadialGradient(deskX, gY - 76, 4, deskX, gY - 76, 56);
    halo.addColorStop(0, `rgba(16, 185, 129, ${0.24 * flick})`);
    halo.addColorStop(1, 'rgba(16, 185, 129, 0)');
    ctx.fillStyle = halo;
    ctx.fillRect(px(deskX - 56), px(gY - 132), 112, 112);
    helpers.drawGrounded(ctx, hackerDesk, deskX, gY + 1, 118);
  }

  // 4. Wall-mounted CCTV camera tracking Youssif's side with blinking red REC LED
  const camX = 2660 - cameraX;
  if (onScreen(camX - 60, 120, width)) {
    const lookRight = playerX > 2660;
    helpers.drawGrounded(ctx, cctv, camX, 318, 64, lookRight);
    if (Math.sin(time * 4.5) > 0) {
      ctx.fillStyle = '#FF3B30';
      ctx.fillRect(px(camX + (lookRight ? 10 : -14)), 282, 4, 4);
    }
  }

  // 5. Glowing cyber crystal clusters
  for (const cx of [3900, 5480]) {
    const screenX = cx - cameraX;
    if (!onScreen(screenX - 60, 120, width)) continue;
    const prox = clamp01(1 - Math.abs(playerX - cx) / 260);
    const halo = ctx.createRadialGradient(screenX, gY - 40, 4, screenX, gY - 40, 52 + prox * 20);
    halo.addColorStop(0, `rgba(45, 212, 191, ${0.24 + prox * 0.28})`);
    halo.addColorStop(1, 'rgba(45, 212, 191, 0)');
    ctx.fillStyle = halo;
    ctx.fillRect(px(screenX - 72), px(gY - 112), 144, 112);
    helpers.drawGrounded(ctx, crystals, screenX, gY + 2, 92);
  }
}
