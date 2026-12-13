import type { WorldLevel } from '../data/levels';
import type { Locale } from '../data/types';
import type { LivingAssets } from './assetLoader';
import { propTapBounce, recordPropTap } from './living-taps';
import type { LateWorldState, LivingHelpers } from './living-types';

type Ctx = CanvasRenderingContext2D;
const px = (n: number) => Math.round(n);
const onScreen = (x: number, w: number, viewW: number, pad = 260) => x + w >= -pad && x <= viewW + pad;

const HYPERLOOP_RAIL_Y = 204;
const NEON_404_X = 2795;
const META_ARCADE_X = 795;
const BUTTERFLY_HOME_X = 4295;
const CARPET_START_X = 240;
const CARPET_END_X = 700;

export interface CavernBat {
  perchX: number;
  perchY: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  launchVx: number;
  launchVy: number;
  targetVy: number;
  waveAmp: number;
  waveFreq: number;
  facing: -1 | 1;
  state: 'hanging' | 'queued' | 'flying';
  delay: number;
}

export interface MomentsState {
  trainActive: boolean;
  trainTriggered: boolean;
  trainX: number;
  trainCooldown: number;
  trainSparkTimer: number;
  trainBoostTimer: number;
  neonFixed: boolean;
  neonFlashTimer: number;
  bats: CavernBat[];
  carpetMaxX: number;
  carpetTipX: number;
  carpetSparkTimer: number;
  arcadeCoinTimer: number;
  butterflyX: number;
  butterflyY: number;
  butterflyFacing: -1 | 1;
  butterflyBoost: number;
  butterflyDustTimer: number;
  catPounce: 'idle' | 'crouch' | 'leap';
  catPounceTimer: number;
  catPounceCooldown: number;
}

const makeBats = (): CavernBat[] => [
  // Each bat scatters along a distinct path: left-high, steep-up, and low-fast right
  { perchX: 1350, perchY: 90, x: 1350, y: 90, vx: 0, vy: 0, launchVx: -185, launchVy: 24, targetVy: -84, waveAmp: 24, waveFreq: 11, facing: -1, state: 'hanging', delay: 0 },
  { perchX: 1408, perchY: 85, x: 1408, y: 85, vx: 0, vy: 0, launchVx: 112, launchVy: 38, targetVy: -116, waveAmp: 30, waveFreq: 14, facing: 1, state: 'hanging', delay: 0.08 },
  { perchX: 1466, perchY: 92, x: 1466, y: 92, vx: 0, vy: 0, launchVx: 235, launchVy: 30, targetVy: -38, waveAmp: 34, waveFreq: 16, facing: 1, state: 'hanging', delay: 0.16 },
];

export function createMomentsState(): MomentsState {
  return {
    trainActive: false,
    trainTriggered: false,
    trainX: -320,
    trainCooldown: 0,
    trainSparkTimer: 0,
    trainBoostTimer: 0,
    neonFixed: false,
    neonFlashTimer: 0,
    bats: makeBats(),
    carpetMaxX: 280,
    carpetTipX: 280,
    carpetSparkTimer: 0,
    arcadeCoinTimer: 0,
    butterflyX: BUTTERFLY_HOME_X,
    butterflyY: 462,
    butterflyFacing: 1,
    butterflyBoost: 0,
    butterflyDustTimer: 0,
    catPounce: 'idle',
    catPounceTimer: 0,
    catPounceCooldown: 0.8,
  };
}

function fixNeonSign(m: MomentsState, helpers: LivingHelpers, locale: Locale, gx: number, gY: number) {
  m.neonFixed = true;
  m.neonFlashTimer = 0.42;
  recordPropTap('neon-404');
  helpers.sfx('powerup');
  helpers.popup(gx, gY - 148, locale === 'ar' ? 'اتصلّحت — 200 OK' : 'Fixed! 200 OK', '#6EE7B7');
  const colors = ['#34D399', '#A7F3D0', '#67E8F9', '#FFF7DC'];
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2;
    helpers.emit({ x: gx, y: gY - 94, vx: Math.cos(a) * (48 + (i % 3) * 18), vy: Math.sin(a) * 44 - 16, color: colors[i % colors.length] ?? '#34D399', size: 4, life: 0.8, gravity: 20, kind: 'star' });
  }
}

export function triggerMomentsTap(
  m: MomentsState,
  late: LateWorldState,
  level: WorldLevel,
  wx: number,
  wy: number,
  _playerX: number,
  time: number,
  locale: Locale,
  helpers: LivingHelpers,
): 'cat' | 'other' | null {
  const gY = level.groundY;

  if (level.id === 'engine-room') {
    if (m.trainActive && Math.abs(wx - m.trainX) <= 185 && Math.abs(wy - (HYPERLOOP_RAIL_Y - 26)) <= 46) {
      m.trainBoostTimer = 0.6;
      recordPropTap('hyperloop');
      helpers.sfx('powerup-appears');
      helpers.popup(m.trainX, HYPERLOOP_RAIL_Y - 62, locale === 'ar' ? 'بسرعة الضوء' : '0ms latency', '#67E8F9');
      for (let i = 0; i < 10; i++) {
        helpers.emit({ x: m.trainX - 80 + i * 16, y: HYPERLOOP_RAIL_Y - 22, vx: -90 - i * 12, vy: (i % 3 - 1) * 18, color: '#67E8F9', size: 5, life: 0.65, gravity: 0, kind: 'star' });
      }
      return 'other';
    }
    if (Math.abs(wx - NEON_404_X) <= 68 && wy >= gY - 144 && wy <= gY + 8) {
      if (!m.neonFixed) fixNeonSign(m, helpers, locale, NEON_404_X, gY);
      else {
        recordPropTap('neon-404');
        helpers.sfx('coin');
        helpers.popup(NEON_404_X, gY - 148, locale === 'ar' ? 'كله شغال 200 OK' : 'All systems 200 OK', '#6EE7B7');
        for (let i = 0; i < 7; i++) helpers.emit({ x: NEON_404_X + (i - 3) * 10, y: gY - 94, vx: (i - 3) * 14, vy: -32, color: '#6EE7B7', size: 4, life: 0.7, gravity: 15, kind: 'star' });
      }
      return 'other';
    }
  }

  if (level.id === 'underground') {
    for (const bat of m.bats) {
      if (bat.state !== 'flying' && Math.hypot(wx - bat.x, wy - (bat.y + 22)) <= 44) {
        bat.state = 'flying';
        bat.facing = bat.launchVx >= 0 ? 1 : -1;
        bat.vx = bat.launchVx;
        bat.vy = bat.launchVy;
        helpers.sfx('kick');
        helpers.popup(bat.x, bat.y + 42, locale === 'ar' ? 'شيفت ليلي' : 'Night shift', '#C4B5FD');
        return 'other';
      }
    }
  }

  if (level.id === 'showcase') {
    if (Math.abs(wx - META_ARCADE_X) <= 56 && wy >= gY - 160 && wy <= gY + 8) {
      recordPropTap('meta-arcade');
      helpers.sfx('coin');
      helpers.popup(META_ARCADE_X, gY - 168, locale === 'ar' ? 'لعبة جوا لعبة!' : 'Portfolio-ception!', '#FCD34D');
      for (let i = 0; i < 8; i++) {
        helpers.emit({ x: META_ARCADE_X + (i - 3.5) * 6, y: gY - 106, vx: (i - 3.5) * 18, vy: -64 - (i % 3) * 14, color: i % 2 ? '#FFD84D' : '#7DD3FC', size: 5, life: 0.85, gravity: 160, kind: 'pixel' });
      }
      return 'other';
    }
  }

  if (level.id === 'beyond') {
    const hitBf = Math.hypot(wx - m.butterflyX, wy - m.butterflyY) <= 44;
    const hitCatNearBf = late.cat.initialized && Math.abs(late.cat.x - BUTTERFLY_HOME_X) < 250 && Math.hypot(wx - late.cat.x, wy - (gY - 26)) <= 54;
    if (hitBf || hitCatNearBf) {
      m.butterflyBoost = 28;
      helpers.sfx('vine');
      helpers.popup(m.butterflyX, m.butterflyY - 24, locale === 'ar' ? 'كان هيجيبها!' : 'Almost got it!', '#FDE68A');
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        helpers.emit({ x: m.butterflyX, y: m.butterflyY, vx: Math.cos(a) * 34, vy: Math.sin(a) * 30 - 12, color: '#FFD84D', size: 4, life: 0.85, gravity: 10, kind: 'star' });
      }
      if (late.cat.initialized && Math.abs(late.cat.x - BUTTERFLY_HOME_X) < 250 && m.catPounce === 'idle') {
        m.catPounce = 'crouch';
        m.catPounceTimer = 0;
        m.catPounceCooldown = 4.6;
        late.cat.facing = m.butterflyX >= late.cat.x ? 1 : -1;
      }
      void time;
      return hitCatNearBf && !hitBf ? 'cat' : 'other';
    }
  }
  return null;
}

export function isMomentsHover(m: MomentsState, level: WorldLevel, wx: number, wy: number): boolean {
  const gY = level.groundY;
  if (level.id === 'engine-room') {
    if (m.trainActive && Math.abs(wx - m.trainX) <= 185 && Math.abs(wy - (HYPERLOOP_RAIL_Y - 26)) <= 46) return true;
    if (Math.abs(wx - NEON_404_X) <= 68 && wy >= gY - 144 && wy <= gY + 8) return true;
  }
  if (level.id === 'underground' && m.bats.some((b) => b.state !== 'flying' && Math.hypot(wx - b.x, wy - (b.y + 22)) <= 44)) return true;
  if (level.id === 'showcase' && Math.abs(wx - META_ARCADE_X) <= 56 && wy >= gY - 160 && wy <= gY + 8) return true;
  if (level.id === 'beyond' && Math.hypot(wx - m.butterflyX, wy - m.butterflyY) <= 44) return true;
  return false;
}

export function updateMoments(
  m: MomentsState,
  late: LateWorldState,
  level: WorldLevel,
  dt: number,
  time: number,
  playerX: number,
  locale: Locale,
  helpers: LivingHelpers,
) {
  if (level.id === 'engine-room') {
    if (m.neonFlashTimer > 0) m.neonFlashTimer = Math.max(0, m.neonFlashTimer - dt);
    if (m.trainBoostTimer > 0) m.trainBoostTimer = Math.max(0, m.trainBoostTimer - dt);
    if (!m.neonFixed && Math.abs(playerX - NEON_404_X) < 95) {
      fixNeonSign(m, helpers, locale, NEON_404_X, level.groundY);
    }
    if (!m.neonFixed && Math.sin(time * 24) > 0.92 && Math.abs(playerX - NEON_404_X) < 420) {
      helpers.emit({ x: NEON_404_X + (Math.sin(time * 37) * 28), y: level.groundY - 96, vx: Math.sin(time * 19) * 30, vy: 28, color: '#FF4B5C', size: 2, life: 0.35, gravity: 200, kind: 'pixel' });
    }
    if (!m.trainActive) {
      m.trainCooldown += dt;
      if ((!m.trainTriggered && playerX >= 1050) || (m.trainTriggered && m.trainCooldown > 9.5)) {
        m.trainTriggered = true;
        m.trainActive = true;
        m.trainCooldown = 0;
        m.trainX = Math.max(-280, playerX - 720);
      }
    } else {
      m.trainX += (m.trainBoostTimer > 0 ? 1120 : 780) * dt;
      m.trainSparkTimer += dt;
      if (m.trainSparkTimer > 0.032) {
        m.trainSparkTimer = 0;
        helpers.emit({ x: m.trainX - 154, y: HYPERLOOP_RAIL_Y - 12, vx: -55, vy: 0, color: '#67E8F9', size: 3, life: 0.38, gravity: 0, kind: 'contrail' });
      }
      if (m.trainX > playerX + 1250 && m.trainX > level.width + 300) m.trainActive = false;
    }
  } else if (level.id === 'underground') {
    for (const bat of m.bats) {
      if (bat.state === 'hanging' && Math.abs(playerX - bat.perchX) < 135) {
        bat.state = 'queued';
      } else if (bat.state === 'queued') {
        bat.delay -= dt;
        if (bat.delay <= 0) {
          bat.state = 'flying';
          bat.facing = bat.launchVx >= 0 ? 1 : -1;
          bat.vx = bat.launchVx;
          bat.vy = bat.launchVy;
          helpers.sfx('kick');
        }
      } else if (bat.state === 'flying') {
        bat.vy += (bat.targetVy - bat.vy) * Math.min(1, dt * 3.4);
        bat.x += bat.vx * dt;
        bat.y += (bat.vy + Math.sin(time * bat.waveFreq + bat.perchX) * bat.waveAmp) * dt;
      }
    }
  } else if (level.id === 'showcase') {
    m.carpetMaxX = Math.min(CARPET_END_X, Math.max(m.carpetMaxX, playerX + 115));
    const prevTip = m.carpetTipX;
    if (m.carpetTipX < m.carpetMaxX) {
      m.carpetTipX = Math.min(m.carpetMaxX, m.carpetTipX + 540 * dt);
      if (m.carpetTipX - prevTip > 0.5) {
        m.carpetSparkTimer += dt;
        if (m.carpetSparkTimer > 0.075) {
          m.carpetSparkTimer = 0;
          helpers.emit({ x: m.carpetTipX, y: level.groundY - 4, vx: 18, vy: -34, color: '#FFD84D', size: 3, life: 0.55, gravity: 80, kind: 'pixel' });
        }
      }
    }
    if (Math.abs(playerX - META_ARCADE_X) < 340) {
      m.arcadeCoinTimer += dt;
      if (m.arcadeCoinTimer > 2.2) {
        m.arcadeCoinTimer = 0;
        helpers.emit({ x: META_ARCADE_X - 4, y: level.groundY - 102, vx: 4, vy: -46, color: '#FFD84D', size: 4, life: 0.72, gravity: 110, kind: 'pixel' });
      }
    }
  } else if (level.id === 'beyond') {
    const prevBx = m.butterflyX;
    m.butterflyBoost = Math.max(0, m.butterflyBoost - 24 * dt);
    m.butterflyX = BUTTERFLY_HOME_X + Math.sin(time * 1.05) * 56;
    m.butterflyY = level.groundY - 58 + Math.sin(time * 2.15) * 16 - m.butterflyBoost;
    m.butterflyFacing = m.butterflyX >= prevBx ? 1 : -1;
    if (Math.abs(playerX - BUTTERFLY_HOME_X) < 420) {
      m.butterflyDustTimer += dt;
      if (m.butterflyDustTimer > 0.19) {
        m.butterflyDustTimer = 0;
        helpers.emit({ x: m.butterflyX, y: m.butterflyY + 4, vx: -m.butterflyFacing * 10, vy: 12, color: '#FDE68A', size: 2, life: 0.75, gravity: 8, kind: 'pixel' });
      }
    }
    const cat = late.cat;
    if (m.catPounceCooldown > 0) m.catPounceCooldown = Math.max(0, m.catPounceCooldown - dt);
    const shouldAbort = !cat.initialized || Math.abs(playerX - cat.x) > 84 || Math.abs(cat.vx) > 18;
    if (shouldAbort && m.catPounce !== 'idle') {
      m.catPounce = 'idle';
      m.catPounceTimer = 0;
    } else if (m.catPounce === 'idle') {
      if (cat.initialized && !shouldAbort && Math.abs(playerX - BUTTERFLY_HOME_X) < 240 && Math.abs(cat.x - BUTTERFLY_HOME_X) < 245 && m.catPounceCooldown <= 0) {
        m.catPounce = 'crouch';
        m.catPounceTimer = 0;
        cat.facing = m.butterflyX >= cat.x ? 1 : -1;
      }
    } else if (m.catPounce === 'crouch') {
      m.catPounceTimer += dt;
      cat.facing = m.butterflyX >= cat.x ? 1 : -1;
      cat.idleTime = 0;
      if (m.catPounceTimer >= 0.45) {
        m.catPounce = 'leap';
        m.catPounceTimer = 0;
        m.butterflyBoost = 24;
        helpers.sfx('jump');
        for (let i = 0; i < 6; i++) helpers.emit({ x: m.butterflyX, y: m.butterflyY, vx: (i - 2.5) * 14, vy: -24, color: '#FFE38A', size: 3, life: 0.65, gravity: 15, kind: 'star' });
      }
    } else if (m.catPounce === 'leap') {
      m.catPounceTimer += dt;
      cat.facing = m.butterflyX >= cat.x ? 1 : -1;
      cat.idleTime = 0;
      if (m.catPounceTimer >= 0.55) {
        m.catPounce = 'idle';
        m.catPounceTimer = 0;
        m.catPounceCooldown = 4.6;
      }
    }
  }
}

export function drawHyperloopBackdrop(
  ctx: Ctx,
  m: MomentsState,
  assets: LivingAssets,
  level: WorldLevel,
  cameraX: number,
  width: number,
  helpers: LivingHelpers,
) {
  if (level.id !== 'engine-room') return;
  const gY = level.groundY;
  ctx.save();
  for (let x = 240; x < level.width; x += 260) {
    const sx = x - cameraX;
    if (!onScreen(sx - 10, 20, width)) continue;
    ctx.fillStyle = 'rgba(18, 42, 56, 0.36)';
    ctx.fillRect(px(sx - 4), HYPERLOOP_RAIL_Y + 4, 8, gY - HYPERLOOP_RAIL_Y - 4);
    ctx.fillStyle = 'rgba(72, 229, 236, 0.18)';
    ctx.fillRect(px(sx - 2), HYPERLOOP_RAIL_Y + 6, 2, gY - HYPERLOOP_RAIL_Y - 12);
  }
  ctx.fillStyle = 'rgba(125, 228, 248, 0.14)';
  ctx.fillRect(0, HYPERLOOP_RAIL_Y - 2, width, 6);
  ctx.fillStyle = 'rgba(103, 232, 249, 0.44)';
  ctx.fillRect(0, HYPERLOOP_RAIL_Y, width, 2);

  if (m.trainActive && assets.hyperloopTrain?.width) {
    const tx = m.trainX - cameraX;
    if (onScreen(tx - 240, 480, width)) {
      const railGlow = ctx.createRadialGradient(tx, HYPERLOOP_RAIL_Y + 1, 6, tx, HYPERLOOP_RAIL_Y + 1, 180);
      railGlow.addColorStop(0, 'rgba(103, 232, 249, 0.55)');
      railGlow.addColorStop(1, 'rgba(103, 232, 249, 0)');
      ctx.fillStyle = railGlow;
      ctx.fillRect(px(tx - 180), HYPERLOOP_RAIL_Y - 12, 360, 28);
      for (let s = 1; s <= 4; s++) {
        ctx.fillStyle = `rgba(103, 232, 249, ${(0.42 - s * 0.08).toFixed(2)})`;
        ctx.fillRect(px(tx - 150 - s * 36), HYPERLOOP_RAIL_Y - 14 - (s % 2) * 8, 32, 2);
      }
      helpers.drawGrounded(ctx, assets.hyperloopTrain, tx, HYPERLOOP_RAIL_Y + 1 - propTapBounce('hyperloop', 4), 76);
    }
  }
  ctx.restore();
}

export function drawMomentsSkyAndFloor(
  ctx: Ctx,
  m: MomentsState,
  assets: LivingAssets,
  level: WorldLevel,
  cameraX: number,
  width: number,
  time: number,
  helpers: LivingHelpers,
) {
  const gY = level.groundY;

  if (level.id === 'engine-room') {

    // 404 ERROR -> 200 OK Standing Neon Sign
    const nx = NEON_404_X - cameraX;
    if (onScreen(nx - 70, 140, width)) {
      const nHop = propTapBounce('neon-404');
      const flick = !m.neonFixed && Math.sin(time * 31) > 0.78 ? 0.35 : 0.9;
      const halo = ctx.createRadialGradient(nx, gY - 94, 8, nx, gY - 94, 68);
      halo.addColorStop(0, m.neonFixed ? 'rgba(52, 211, 153, 0.34)' : `rgba(255, 75, 92, ${0.32 * flick})`);
      halo.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = halo;
      ctx.fillRect(px(nx - 68), px(gY - 162), 136, 136);
      const frame = m.neonFixed ? assets.neon404Frames[1] : assets.neon404Frames[0];
      helpers.drawGrounded(ctx, frame, nx, gY + 1 - nHop, 138, false, m.neonFixed ? 1 : Math.sin(time * 28) > 0.9 ? 0.55 : 1);
      if (m.neonFlashTimer > 0) {
        ctx.fillStyle = `rgba(167, 243, 208, ${(m.neonFlashTimer / 0.42) * 0.55})`;
        ctx.fillRect(px(nx - 46), px(gY - 134), 92, 76);
      }
    }
  } else if (level.id === 'underground' && assets.batFrames.length >= 3) {
    for (const bat of m.bats) {
      const bx = bat.x - cameraX;
      if (!onScreen(bx - 40, 80, width) || bat.y < -80) continue;
      if (bat.state !== 'flying') {
        const sway = Math.round(Math.sin(time * 2.2 + bat.perchX * 0.1));
        helpers.drawGrounded(ctx, assets.batFrames[0], bx + sway, bat.y + 52, 54);
      } else {
        const frame = assets.batFrames[1 + (Math.floor(time * 14) % 2)];
        helpers.drawGrounded(ctx, frame, bx, bat.y + 48, 56, bat.facing < 0);
      }
    }
  } else if (level.id === 'showcase') {
    // Procedural Unrolling Royal Red Carpet (drawn under Youssif, shadows, and gallery props!)
    const startX = CARPET_START_X - cameraX;
    const tipX = m.carpetTipX - cameraX;
    const drawStart = Math.max(-4, startX);
    const drawEnd = Math.min(width + 4, tipX);
    if (drawEnd > drawStart) {
      const cw = px(drawEnd - drawStart);
      ctx.fillStyle = '#E8B949';
      ctx.fillRect(px(drawStart), gY - 3, cw, 1);
      ctx.fillStyle = '#9B1B30';
      ctx.fillRect(px(drawStart), gY - 2, cw, 6);
      ctx.fillStyle = '#C4253F';
      ctx.fillRect(px(drawStart), gY - 1, cw, 3);
      ctx.fillStyle = '#E8B949';
      ctx.fillRect(px(drawStart), gY + 3, cw, 1);
      // Tailored gold fringe caps on start/end edges
      if (startX >= -8 && startX <= width + 8) {
        ctx.fillStyle = '#FFE48E';
        ctx.fillRect(px(startX - 2), gY - 2, 2, 5);
      }
      if (m.carpetTipX >= CARPET_END_X - 4 && tipX >= -8 && tipX <= width + 8) {
        ctx.fillStyle = '#FFE48E';
        ctx.fillRect(px(tipX), gY - 2, 2, 5);
      }
      for (let gx = Math.ceil((drawStart + cameraX) / 28) * 28; gx < m.carpetTipX - 8; gx += 28) {
        const sx = px(gx - cameraX);
        if (sx >= 0 && sx <= width) {
          ctx.fillStyle = '#F7D875';
          ctx.fillRect(sx, gY, 3, 2);
        }
      }
    }
    if (m.carpetTipX < CARPET_END_X - 4 && tipX >= -24 && tipX <= width + 24) {
      const progress = (m.carpetTipX - CARPET_START_X) / (CARPET_END_X - CARPET_START_X);
      const r = Math.max(5, Math.round(11 - progress * 6));
      const rx = px(tipX);
      const ry = gY - r + 2;
      ctx.fillStyle = '#731122';
      ctx.fillRect(rx - r, ry - r, r * 2, r * 2);
      ctx.fillStyle = '#C4253F';
      ctx.fillRect(rx - r + 2, ry - r + 2, r * 2 - 4, r * 2 - 4);
      ctx.fillStyle = '#E8B949';
      ctx.fillRect(rx - 2, ry - 2, 4, 4);
    }

    // Meta Arcade Cabinet (Portfolio-ception!)
    const ax = META_ARCADE_X - cameraX;
    if (onScreen(ax - 70, 140, width) && assets.metaArcade?.width) {
      const aHop = propTapBounce('meta-arcade');
      const pulse = 0.8 + 0.2 * Math.sin(time * 5.2);
      const halo = ctx.createRadialGradient(ax, gY - 94 - aHop, 6, ax, gY - 94 - aHop, 54);
      halo.addColorStop(0, `rgba(125, 211, 252, ${0.28 * pulse})`);
      halo.addColorStop(1, 'rgba(125, 211, 252, 0)');
      ctx.fillStyle = halo;
      ctx.fillRect(px(ax - 54), px(gY - 148 - aHop), 108, 108);
      helpers.drawGrounded(ctx, assets.metaArcade, ax, gY + 1 - aHop, 156);
      // Tiny live screen scan shimmer + blinking arcade button LEDs
      if (Math.floor(time * 6) % 2 === 0) {
        ctx.fillStyle = 'rgba(255, 232, 140, 0.72)';
        ctx.fillRect(px(ax - 10), px(gY - 104 - aHop), 4, 4);
      }
      ctx.fillStyle = Math.sin(time * 7) > 0 ? '#4ADE80' : '#F43F5E';
      ctx.fillRect(px(ax + 12), px(gY - 76 - aHop), 4, 2);
    }
  } else if (level.id === 'beyond' && assets.butterflyFrames.length >= 2) {
    const bx = m.butterflyX - cameraX;
    if (onScreen(bx - 40, 80, width)) {
      const glow = ctx.createRadialGradient(bx, m.butterflyY, 1, bx, m.butterflyY, 14);
      glow.addColorStop(0, 'rgba(255, 216, 77, 0.34)');
      glow.addColorStop(1, 'rgba(255, 216, 77, 0)');
      ctx.fillStyle = glow;
      ctx.fillRect(px(bx - 14), px(m.butterflyY - 14), 28, 28);
      const bfFrame = assets.butterflyFrames[Math.floor(time * 7.5) % 2];
      helpers.drawGrounded(ctx, bfFrame, bx, m.butterflyY + 7, 13, m.butterflyFacing < 0);
    }
  }
}
