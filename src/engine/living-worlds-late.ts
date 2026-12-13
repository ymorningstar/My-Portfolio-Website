import type { WorldLevel } from '../data/levels';
import type { LivingAssets } from './assetLoader';
import { propTapBounce } from './living-taps';
import type { CatState, LateWorldState, LivingHelpers, LivingPopup, LivingSpark } from './living-types';

export type { CatState, LateWorldState, LivingHelpers, LivingPopup, LivingSpark };

type Ctx = CanvasRenderingContext2D;

const px = (n: number) => Math.round(n);
const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const onScreen = (x: number, w: number, viewW: number, pad = 220) => x + w >= -pad && x <= viewW + pad;

export function createLateWorldState(): LateWorldState {
  return {
    cat: { initialized: false, x: 86, vx: 0, facing: 1, idleTime: 0, hopTimer: 0 },
    violinBird: { phase: 'absent', x: 0, y: 0, vx: 0, vy: 0, facing: -1, playTimer: 0 },
    gramophoneTimer: 0,
    popcornTimer: 0,
    easelTimer: 0,
    clapperTriggered: false,
    trophyFlashAt: -10,
  };
}

/** Updates the tiny World 1-5 songbird that swoops down onto Youssif's violin scroll whenever he plays. */
export function updateViolinBird(
  state: LateWorldState,
  worldId: WorldLevel['id'],
  isPlayingViolin: boolean,
  playerX: number,
  playerFeetY: number,
  playerFacing: -1 | 1,
  dt: number,
) {
  const vb = state.violinBird;
  if (worldId !== 'beyond') {
    vb.phase = 'absent';
    vb.playTimer = 0;
    return;
  }
  const perchX = playerX + playerFacing * 23;
  const perchY = playerFeetY - 64;
  if (isPlayingViolin) {
    vb.playTimer += dt;
    if (vb.phase === 'absent' && vb.playTimer >= 0.45) {
      vb.phase = 'arriving';
      vb.x = perchX + playerFacing * 88;
      vb.y = perchY - 96;
      vb.facing = -playerFacing as -1 | 1;
    } else if (vb.phase === 'arriving') {
      const dx = perchX - vb.x;
      const dy = perchY - vb.y;
      const dist = Math.hypot(dx, dy);
      if (dist < 4) {
        vb.phase = 'perched';
        vb.x = perchX;
        vb.y = perchY;
      } else {
        const step = Math.min(dist, 165 * dt);
        vb.x += (dx / dist) * step;
        vb.y += (dy / dist) * step;
        vb.facing = dx >= 0 ? 1 : -1;
      }
    } else if (vb.phase === 'perched') {
      vb.x = perchX;
      vb.y = perchY;
      vb.facing = -playerFacing as -1 | 1;
    } else if (vb.phase === 'leaving') {
      vb.phase = 'arriving';
      vb.facing = -playerFacing as -1 | 1;
    }
  } else {
    vb.playTimer = 0;
    if (vb.phase === 'arriving' || vb.phase === 'perched') {
      vb.phase = 'leaving';
      vb.facing = playerFacing;
      vb.vx = playerFacing * 116;
      vb.vy = -108;
    } else if (vb.phase === 'leaving') {
      vb.x += vb.vx * dt;
      vb.y += vb.vy * dt;
      vb.vy = Math.max(-175, vb.vy - 18 * dt);
      if (vb.y < -70) vb.phase = 'absent';
    }
  }
}

/** Draws the songbird perched delicately on Youssif's violin scroll (or flying in/out) IN FRONT of Youssif. */
export function drawViolinBird(
  ctx: Ctx,
  assets: LivingAssets,
  state: LateWorldState,
  worldId: WorldLevel['id'],
  cameraX: number,
  width: number,
  time: number,
  helpers: LivingHelpers,
) {
  if (worldId !== 'beyond') return;
  const vb = state.violinBird;
  if (vb.phase === 'absent' || assets.birdFrames.length < 3) return;
  const sx = vb.x - cameraX;
  if (!onScreen(sx - 30, 60, width) || vb.y < -60) return;
  const flying = vb.phase !== 'perched';
  const idx = flying ? 1 + (Math.floor(time * 13) % 2) : 0;
  const swayY = vb.phase === 'perched' ? Math.round(Math.sin(time * 4.4) * 1.4) : 0;
  helpers.drawGrounded(ctx, assets.birdFrames[idx], sx, vb.y + swayY, flying ? 22 : 20, vb.facing < 0);
}

/** Updates stateful World 1-4 & 1-5 interactions (gramophone, easel, trophy, popcorn, clapperboard, orange cat AI). */
export function updateLateWorlds(
  state: LateWorldState,
  worldId: WorldLevel['id'],
  dt: number,
  time: number,
  playerX: number,
  playerFacing: -1 | 1,
  playerVx: number,
  helpers: LivingHelpers,
) {
  if (worldId === 'showcase') {
    // Marble pedestal golden trophy star-shine flash on proximity
    if (Math.abs(playerX - 2120) < 150 && time - state.trophyFlashAt > 2.2) {
      state.trophyFlashAt = time;
      helpers.emit({ x: 2120, y: 404, vx: 0, vy: -8, color: '#FFF8D6', size: 10, life: 0.75, gravity: 0, kind: 'star' });
      helpers.sfx('kick');
    }
    // Artist easel canvas drifting pastel & gold sparkles
    if (Math.abs(playerX - 3440) < 280) {
      state.easelTimer += dt;
      if (state.easelTimer > 0.24) {
        state.easelTimer = 0;
        const colors = ['#FFE28A', '#F9A8D4', '#7DD3FC', '#FFF7D6'];
        const c = colors[Math.floor(time * 7) % colors.length] ?? '#FFE28A';
        helpers.emit({
          x: 3440 + (Math.sin(time * 5.3) * 26),
          y: 416 + (Math.cos(time * 3.1) * 14),
          vx: (Math.sin(time * 2.7) * 10),
          vy: -22 - (time % 1) * 12,
          color: c,
          size: 3,
          life: 1.4,
          gravity: -4,
          kind: 'pixel',
        });
      }
    }
    // Vintage brass gramophone releases floating golden musical notes on pass
    if (Math.abs(playerX - 4740) < 210) {
      state.gramophoneTimer += dt;
      if (state.gramophoneTimer > 0.55) {
        state.gramophoneTimer = 0;
        helpers.emit({
          x: 4722,
          y: 404,
          vx: -10 + Math.sin(time * 4) * 8,
          vy: -32,
          color: '#FFE38A',
          size: 6,
          life: 2.0,
          gravity: 0,
          kind: 'note',
        });
      }
    }
    return;
  }

  if (worldId === 'beyond') {
    // Orange ginger cat companion AI: follows ~54px behind Youssif, sits & licks paw when idle
    const cat = state.cat;
    if (cat.hopTimer > 0) cat.hopTimer = Math.max(0, cat.hopTimer - dt);
    if (!cat.initialized || Math.abs(cat.x - playerX) > 460) {
      cat.initialized = true;
      cat.x = Math.max(48, playerX - playerFacing * 56);
      cat.vx = 0;
      cat.facing = playerFacing;
      cat.idleTime = 0;
    }
    const desiredX = Math.max(44, playerX - playerFacing * 56);
    const diff = desiredX - cat.x;
    const playerMoving = Math.abs(playerVx) > 12;
    if (Math.abs(diff) > (playerMoving ? 8 : 6)) {
      const speed = Math.min(248, Math.max(115, Math.abs(diff) * 3.2));
      const dir = Math.sign(diff) as -1 | 1;
      const step = Math.min(Math.abs(diff), speed * dt);
      cat.x += dir * step;
      cat.vx = dir * (step / Math.max(dt, 0.001));
      cat.facing = dir;
      cat.idleTime = 0;
    } else {
      cat.vx = 0;
      cat.facing = playerFacing;
      cat.idleTime += dt;
    }

    // Cinema popcorn cart: pops crisp white pixel kernels when Youssif passes
    if (Math.abs(playerX - 1740) < 240) {
      state.popcornTimer += dt;
      if (state.popcornTimer > 0.16) {
        state.popcornTimer = 0;
        helpers.emit({
          x: 1740 + (Math.sin(time * 13) * 18),
          y: 432,
          vx: Math.sin(time * 19) * 28,
          vy: -76 - (Math.abs(Math.cos(time * 11)) * 38),
          color: '#FFFDF0',
          size: 4,
          life: 0.72,
          gravity: 240,
          kind: 'popcorn',
        });
      }
    }

    // Director's chair & clapperboard: crisp "ACTION!" blip when Youssif walks by
    if (!state.clapperTriggered && Math.abs(playerX - 2200) < 115) {
      state.clapperTriggered = true;
      helpers.popup(2224, 412, 'ACTION!', '#FFE49B');
      helpers.sfx('kick');
    }
  }
}

/** Renders World 1-4 (Showcase) & World 1-5 (Beyond) grounded props and interactive visual layers. */
export function drawLateWorldProps(
  ctx: Ctx,
  level: WorldLevel,
  assets: LivingAssets,
  state: LateWorldState,
  cameraX: number,
  width: number,
  time: number,
  playerX: number,
  helpers: LivingHelpers,
) {
  const gY = level.groundY;

  if (level.id === 'showcase') {
    const [stanchions, trophy, uplight, easel, gramophone] = assets.world4Props;
    // Gold velvet rope stanchions flanking the main Arcade Project Gates
    for (const sx of [965, 1315, 2265, 2615, 3565, 3915]) {
      const screenX = sx - cameraX;
      if (onScreen(screenX - 40, 80, width)) {
        helpers.drawGrounded(ctx, stanchions, screenX, gY, 68);
      }
    }
    // Brass floor uplights casting clean golden volumetric beams (aligned directly inside brass barrel opening)
    for (const ux of [1415, 2715, 4015, 5315]) {
      const screenX = ux - cameraX;
      if (!onScreen(screenX - 60, 140, width)) continue;
      const prox = clamp01(1 - Math.abs(playerX - ux) / 280);
      const beamAlpha = 0.08 + prox * 0.16;
      const beam = ctx.createLinearGradient(screenX + 2, gY - 38, screenX + 64, gY - 188);
      beam.addColorStop(0, `rgba(255, 232, 152, ${beamAlpha})`);
      beam.addColorStop(1, 'rgba(255, 232, 152, 0)');
      ctx.fillStyle = beam;
      ctx.beginPath();
      ctx.moveTo(px(screenX - 2), px(gY - 40));
      ctx.lineTo(px(screenX + 12), px(gY - 26));
      ctx.lineTo(px(screenX + 98), px(gY - 184));
      ctx.lineTo(px(screenX + 28), px(gY - 200));
      ctx.closePath();
      ctx.fill();
      helpers.drawGrounded(ctx, uplight, screenX, gY, 58);
    }
    // Marble pedestal golden trophy with crisp 4-point pixel shine
    const trophyX = 2175 - cameraX;
    if (onScreen(trophyX - 50, 100, width)) {
      const tHop = propTapBounce('trophy');
      helpers.drawGrounded(ctx, trophy, trophyX, gY - tHop, 134);
      const pulse = 0.4 + 0.6 * Math.abs(Math.sin(time * 3.1));
      const glintBoost = time - state.trophyFlashAt < 0.9 ? 1 : 0.45 * pulse;
      ctx.globalAlpha = glintBoost;
      ctx.fillStyle = '#FFF9D8';
      ctx.fillRect(px(trophyX - 10), px(gY - 116 - tHop), 12, 2);
      ctx.fillRect(px(trophyX - 5), px(gY - 121 - tHop), 2, 12);
      ctx.globalAlpha = 1;
    }
    // Artist easel canvas
    const easelX = 3440 - cameraX;
    if (onScreen(easelX - 60, 120, width)) {
      helpers.drawGrounded(ctx, easel, easelX, gY - propTapBounce('easel'), 148);
    }
    // Vintage brass gramophone (subtly vibrates as Youssif walks past!)
    const gramX = 4740 - cameraX;
    if (onScreen(gramX - 60, 120, width)) {
      const active = Math.abs(playerX - 4740) < 210;
      const wobble = active ? Math.sin(time * 28) * 1.4 : 0;
      helpers.drawGrounded(ctx, gramophone, gramX + wobble, gY - propTapBounce('gramophone'), 132);
    }
    return;
  }

  if (level.id === 'beyond') {
    const [popcornCart, directorChair, gasPump, violinCase, catBed] = assets.world5Props;
    // Open violin case right beside the Violin Grove spot
    const vcX = 1155 - cameraX;
    if (onScreen(vcX - 60, 120, width)) {
      helpers.drawGrounded(ctx, violinCase, vcX, gY - propTapBounce('violin-case'), 56);
    }
    // Cinema popcorn cart
    const popX = 1740 - cameraX;
    if (onScreen(popX - 60, 120, width)) {
      helpers.drawGrounded(ctx, popcornCart, popX, gY - propTapBounce('popcorn'), 134);
    }
    // Director's chair & clapperboard
    const dirX = 2200 - cameraX;
    if (onScreen(dirX - 60, 120, width)) {
      helpers.drawGrounded(ctx, directorChair, dirX, gY - propTapBounce('clapper'), 96);
    }
    // Retro 1960s red gas pump beside the Pixel Garage apron with glowing glass globe halo
    const pumpX = 4215 - cameraX;
    if (onScreen(pumpX - 60, 120, width)) {
      const pHop = propTapBounce('gas-pump');
      const gx = pumpX;
      const gy = gY - 128 - pHop;
      const pulse = 0.85 + 0.15 * Math.sin(time * 2.4);
      const halo = ctx.createRadialGradient(gx, gy, 4, gx, gy, 48);
      halo.addColorStop(0, `rgba(255, 224, 152, ${0.38 * pulse})`);
      halo.addColorStop(1, 'rgba(255, 224, 152, 0)');
      ctx.fillStyle = halo;
      ctx.fillRect(px(gx - 48), px(gy - 48), 96, 96);
      helpers.drawGrounded(ctx, gasPump, pumpX, gY - pHop, 146);
    }
    // Cozy woven cat bed & milk bowl warmly placed beside the Final Castle steps
    const bedX = 6715 - cameraX;
    if (onScreen(bedX - 60, 120, width)) {
      helpers.drawGrounded(ctx, catBed, bedX, gY - propTapBounce('cat-bed'), 56);
    }
    // Blinking owls perched flush on twilight streetlamp caps (`offset 460 + i * 760 + 15`)
    helpers.drawOwlOnLamp(ctx, assets.owlFrames, 1235, gY - 118, cameraX, width, time, 1.3);
    helpers.drawOwlOnLamp(ctx, assets.owlFrames, 2755, gY - 118, cameraX, width, time, 4.1);
  }
}

/** Draws the adorable Orange Ginger Cat companion in World 1-5 (grounded flush on `groundY`). */
export function drawCatCompanion(
  ctx: Ctx,
  assets: LivingAssets,
  state: LateWorldState,
  cameraX: number,
  groundY: number,
  width: number,
  time: number,
  helpers: LivingHelpers,
) {
  const frames = assets.catFrames;
  if (frames.length < 4 || !state.cat.initialized) return;
  const screenX = state.cat.x - cameraX;
  if (!onScreen(screenX - 40, 80, width)) return;

  const pouncePhase = state.cat.pouncePhase ?? 'idle';
  const leapLift = pouncePhase === 'leap' ? Math.sin((state.cat.pounceProgress ?? 0) * Math.PI) * 38 : 0;
  const petHop = state.cat.hopTimer > 0 ? Math.sin((1 - state.cat.hopTimer / 0.44) * Math.PI) * 26 : 0;
  const totalLift = Math.max(leapLift, petHop);
  const shadowScale = Math.max(0.5, 1 - totalLift / 62);

  // Soft ground shadow beneath the cat
  ctx.fillStyle = `rgba(16, 18, 24, ${(0.28 * shadowScale).toFixed(2)})`;
  ctx.fillRect(px(screenX - 16 * shadowScale), px(groundY - 2), Math.round(32 * shadowScale), 3);

  if (pouncePhase === 'crouch' && assets.catPounceFrames[0]?.width) {
    helpers.drawGrounded(ctx, assets.catPounceFrames[0], screenX, groundY + 1, 44, state.cat.facing < 0);
    return;
  }
  if (pouncePhase === 'leap' && assets.catPounceFrames[1]?.width) {
    const hopOffsetX = Math.sin((state.cat.pounceProgress ?? 0) * Math.PI) * 14 * state.cat.facing;
    helpers.drawGrounded(ctx, assets.catPounceFrames[1], screenX + hopOffsetX, groundY + 1 - totalLift, 60, state.cat.facing < 0);
    return;
  }

  const moving = Math.abs(state.cat.vx) > 16;
  let frameIndex = 0;
  if (moving) {
    frameIndex = 2 + (Math.floor(time * 9) % 2);
  } else {
    // Sit calmly (frame 0), periodically raising & licking its paw (frame 1)!
    const cycle = state.cat.idleTime % 4.4;
    frameIndex = cycle > 1.8 && cycle < 3.1 ? 1 : 0;
  }
  const targetH = moving ? 44 : 50;
  // Paw-lick frame has a curved tail tip extending lower than haunches, so +3 seats both feet flush on pavement
  const footSeat = frameIndex === 1 ? 3 : 1;
  helpers.drawGrounded(ctx, frames[frameIndex], screenX, groundY + footSeat - totalLift, targetH, state.cat.facing < 0);
}
