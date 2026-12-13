import type { WorldLevel } from '../data/levels';
import type { Locale } from '../data/types';
import { getLoadedAssets, type LivingAssets } from './assetLoader';
import { drawExtraWorldProps } from './living-worlds-extras';
import type { SfxName } from './audio';
import {
  createLateWorldState,
  drawCatCompanion,
  drawLateWorldProps,
  drawViolinBird,
  updateLateWorlds,
  updateViolinBird,
  type LateWorldState,
  type LivingHelpers,
  type LivingPopup,
  type LivingSpark,
} from './living-worlds-late';
import {
  checkLivingHover,
  drawEngineLivingProps,
  drawUndergroundLivingProps,
  handleLivingTap,
  type DroneState,
  type ShootingStar,
} from './living-worlds-mid';
import { createSignBirds, type TappableBird } from './living-taps';
import { createMomentsState, drawHyperloopBackdrop, drawMomentsSkyAndFloor, updateMoments, type MomentsState } from './living-moments';

type Ctx = CanvasRenderingContext2D;
const px = (n: number) => Math.round(n);
const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const onScreen = (x: number, w: number, viewW: number, pad = 220) => x + w >= -pad && x <= viewW + pad;

const APPLE_TREE_X = 3110;
const SAKURA_TREE_X = 3720;
const SCANNER_GATE_X = 760;

interface NewtonAppleState {
  phase: 'hanging' | 'falling' | 'done';
  x: number;
  y: number;
  vy: number;
}

interface AirplaneState {
  triggered: boolean;
  active: boolean;
  x: number;
  y: number;
  contrailTimer: number;
}

export interface LivingCallbacks {
  onSfx: (name: SfxName) => void;
  onDizzy: (duration: number) => void;
}

/**
 * Stateful micro-interaction controller for ALL 5 living worlds (25+ interactive props & companions).
 * Drawn in two passes: `drawBackgroundLayer` (behind character) and `drawForegroundLayer` (in front of character).
 */
export class LivingWorldController {
  private sparks: LivingSpark[] = [];
  private popups: LivingPopup[] = [];
  private birds: TappableBird[] = [];
  private apple: NewtonAppleState = { phase: 'hanging', x: APPLE_TREE_X, y: 356, vy: 0 };
  private airplane: AirplaneState = { triggered: false, active: false, x: 1800, y: 112, contrailTimer: 0 };
  private drone: DroneState = { phase: 'waiting', x: 2560, y: 120, timer: 0 };
  private stars: ShootingStar[] = [];
  private late: LateWorldState = createLateWorldState();
  private moments: MomentsState = createMomentsState();
  private sakuraBurstDone = false;
  private sakuraTimer = 0;
  private coffeeTimer = 0;
  private brainTimer = 0;
  private vendingTriggered = false;
  private telescopeTriggered = false;
  private scannerState: 'idle' | 'scanning' | 'ok' = 'idle';
  private scannerTimer = 0;
  private steamTimer = 0;
  private crystalTimer = 0;
  private lastWorld: WorldLevel['id'] = 'origin';

  constructor(private callbacks: LivingCallbacks) {
    this.reset();
  }

  reset() {
    this.sparks = [];
    this.popups = [];
    this.stars = [];
    this.apple = { phase: 'hanging', x: APPLE_TREE_X, y: 356, vy: 0 };
    this.airplane = { triggered: false, active: false, x: 1800, y: 112, contrailTimer: 0 };
    this.drone = { phase: 'waiting', x: 2560, y: 120, timer: 0 };
    this.late = createLateWorldState();
    this.moments = createMomentsState();
    this.sakuraBurstDone = false;
    this.vendingTriggered = false;
    this.telescopeTriggered = false;
    this.scannerState = 'idle';
    this.scannerTimer = 0;
    this.birds = createSignBirds();
  }

  private helpers(): LivingHelpers {
    return {
      drawGrounded: this.drawGrounded,
      drawOwlOnLamp: this.drawOwlOnLamp,
      emit: (p) => this.sparks.push({ ...p, age: 0 }),
      popup: (x, y, text, color = '#FFF4C2') => this.popups.push({ x, y, text, color, age: 0, life: 2.25 }),
      sfx: (name) => this.callbacks.onSfx(name),
    };
  }

  isHoverInteractive(level: WorldLevel, wx: number, wy: number, playerX: number, playerY: number, isPlayingViolin: boolean): boolean {
    return checkLivingHover({ level, wx, wy, playerX, playerY, isPlayingViolin, airplane: this.airplane, drone: this.drone, late: this.late, moments: this.moments, birds: this.birds, stars: this.stars });
  }

  tryInteract(level: WorldLevel, wx: number, wy: number, playerX: number, playerY: number, isPlayingViolin: boolean, time = 0, locale: Locale = 'en'): 'cat' | 'other' | null {
    return handleLivingTap({ level, wx, wy, playerX, playerY, isPlayingViolin, locale, airplane: this.airplane, drone: this.drone, late: this.late, moments: this.moments, birds: this.birds, stars: this.stars }, time, this.helpers());
  }

  update(dt: number, time: number, level: WorldLevel, playerX: number, playerY: number, playerFacing: -1 | 1, playerVx: number, locale: Locale = 'en', isPlayingViolin = false) {
    if (level.id !== this.lastWorld) {
      this.lastWorld = level.id;
      this.sparks = [];
      this.popups = [];
      this.stars = [];
    }

    // Update bird flocks perched on signs — lift off in staggered organic waves when Youssif walks close!
    this.birds.forEach((bird, idx) => {
      if (bird.world !== level.id) return;
      if (!bird.flying && Math.abs(playerX - bird.perchX) < bird.triggerRange) {
        bird.flying = true;
        bird.facing = idx % 2 === 0 ? (playerX <= bird.perchX ? 1 : -1) : -1;
        if (idx % 3 === 0) bird.facing = 1;
        bird.vx = bird.facing * (112 + (idx % 4) * 24);
        bird.vy = -96 - (idx % 3) * 22;
        this.callbacks.onSfx('vine');
      }
      if (bird.flying) {
        bird.x += bird.vx * dt;
        bird.y += bird.vy * dt;
        bird.vy = Math.max(-175, bird.vy - 18 * dt);
      }
    });

    if (level.id === 'origin') this.updateOrigin(dt, time, playerX, playerY);
    else if (level.id === 'engine-room') this.updateEngineRoom(dt, time, playerX);
    else if (level.id === 'underground') this.updateUnderground(dt, time, playerX);
    else updateLateWorlds(this.late, level.id, dt, time, playerX, playerFacing, playerVx, this.helpers());
    updateViolinBird(this.late, level.id, isPlayingViolin, playerX, playerY, playerFacing, dt);

    updateMoments(this.moments, this.late, level, dt, time, playerX, locale, this.helpers());
    this.late.cat.pouncePhase = this.moments.catPounce;
    this.late.cat.pounceProgress = this.moments.catPounce === 'leap' ? Math.min(1, this.moments.catPounceTimer / 0.55) : 0;

    // Advance environmental particles & mini popups
    for (const s of this.sparks) {
      s.age += dt;
      s.vy += s.gravity * dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      if (s.kind === 'petal') s.x += Math.sin(time * 2.4 + s.y * 0.05) * 16 * dt;
    }
    this.sparks = this.sparks.filter((s) => s.age < s.life);
    for (const pop of this.popups) pop.age += dt;
    this.popups = this.popups.filter((pop) => pop.age < pop.life);
    for (const st of this.stars) {
      st.age += dt;
      st.x += st.vx * dt;
      st.y += st.vy * dt;
    }
    this.stars = this.stars.filter((st) => st.age < st.life);
  }

  private updateOrigin(dt: number, time: number, playerX: number, playerY: number) {
    // 1. Flying passenger airplane overtaking Youssif across the upper sunrise sky!
    if (!this.airplane.triggered && playerX >= 2050) {
      this.airplane.triggered = true;
      this.airplane.active = true;
      this.airplane.x = playerX - 240;
      this.airplane.y = 148;
    }
    if (this.airplane.active) {
      this.airplane.x += 410 * dt;
      this.airplane.y = 148 + Math.sin(time * 1.6) * 3;
      this.airplane.contrailTimer += dt;
      if (this.airplane.contrailTimer > 0.045) {
        this.airplane.contrailTimer = 0;
        this.sparks.push({
          x: this.airplane.x - 62,
          y: this.airplane.y + 4,
          vx: -14,
          vy: (Math.sin(time * 7) * 3),
          color: '#FFF3DF',
          size: 4,
          age: 0,
          life: 1.65,
          gravity: 0,
          kind: 'contrail',
        });
      }
      if (this.airplane.x > 6600) this.airplane.active = false;
    }

    // 2. Steaming coffee mug on wooden crate (x = 1418): continuous rising 1px pixel steam wisps
    if (Math.abs(playerX - 1418) < 420) {
      this.coffeeTimer += dt;
      if (this.coffeeTimer > 0.28) {
        this.coffeeTimer = 0;
        this.sparks.push({
          x: 1418 + Math.sin(time * 5) * 4,
          y: 470,
          vx: Math.sin(time * 3) * 5,
          vy: -18,
          color: '#FFF8EE',
          size: 2,
          age: 0,
          life: 1.2,
          gravity: -4,
          kind: 'steam',
        });
      }
    }

    // 3. Newton's Apple Tree Gag (x = 3110): towering tree drops a red apple from the canopy onto the exact top of Youssif's head!
    if (this.apple.phase === 'hanging' && Math.abs(playerX - APPLE_TREE_X) < 76) {
      this.apple.phase = 'falling';
      this.apple.x = playerX + 26;
      this.apple.y = 282;
      this.apple.vy = 90;
    }
    if (this.apple.phase === 'falling') {
      this.apple.x += (playerX - this.apple.x) * Math.min(1, dt * 11);
      this.apple.vy += 980 * dt;
      this.apple.y += this.apple.vy * dt;
      const headY = playerY - 128; // Exact top of Youssif's hair in world units (52 screen px = 138.7 world units)
      if (this.apple.y >= headY) {
        this.apple.phase = 'done';
        this.callbacks.onSfx('bump');
        this.callbacks.onDizzy(1.15);
        this.popups.push({ x: playerX, y: headY - 46, text: '9.8 m/s²!', color: '#FFE680', age: 0, life: 1.55 });
        // Tiny pixel impact star burst + bouncing red apple!
        const starColors = ['#FFF8D6', '#FFD55A', '#FF7B6B'];
        for (let i = 0; i < 8; i++) {
          const ang = (i / 8) * Math.PI * 2;
          this.sparks.push({
            x: playerX,
            y: headY,
            vx: Math.cos(ang) * 75,
            vy: Math.sin(ang) * 65 - 20,
            color: starColors[i % starColors.length] ?? '#FFD55A',
            size: 4,
            age: 0,
            life: 0.55,
            gravity: 160,
            kind: 'pixel',
          });
        }
        // Bouncing apple shard that hops off his head and disappears cleanly
        this.sparks.push({
          x: playerX + 6,
          y: headY,
          vx: 64,
          vy: -135,
          color: '#E53935',
          size: 7,
          age: 0,
          life: 0.85,
          gravity: 520,
          kind: 'pixel',
        });
      }
    }

    // 4. Blooming Pink Sakura Tree (x = 3720): continuous drifting petals + romantic gust underneath!
    if (Math.abs(playerX - SAKURA_TREE_X) < 520) {
      this.sakuraTimer += dt;
      if (this.sakuraTimer > 0.16) {
        this.sakuraTimer = 0;
        const colors = ['#FFB7CE', '#FFDCE8', '#F48FB1', '#FFF0F5'];
        this.sparks.push({
          x: SAKURA_TREE_X + Math.sin(time * 3.7) * 68,
          y: 342 + Math.abs(Math.cos(time * 2.3)) * 56,
          vx: -26 - Math.abs(Math.sin(time * 5)) * 18,
          vy: 20 + Math.abs(Math.cos(time * 4)) * 14,
          color: colors[Math.floor(time * 11) % colors.length] ?? '#FFB7CE',
          size: 4,
          age: 0,
          life: 3.1,
          gravity: 3,
          kind: 'petal',
        });
      }
      if (!this.sakuraBurstDone && Math.abs(playerX - SAKURA_TREE_X) < 76) {
        this.sakuraBurstDone = true;
        const colors = ['#FFB7CE', '#FFDCE8', '#F48FB1', '#FFF0F5'];
        for (let i = 0; i < 18; i++) {
          this.sparks.push({
            x: SAKURA_TREE_X - 58 + (i * 19) % 116,
            y: 334 + (i * 23) % 62,
            vx: -38 + (i % 5) * 14,
            vy: 14 + (i % 4) * 11,
            color: colors[i % colors.length] ?? '#FFB7CE',
            size: 4,
            age: 0,
            life: 2.8 + (i % 3) * 0.4,
            gravity: 4,
            kind: 'petal',
          });
        }
      }
    }
  }

  private updateEngineRoom(dt: number, time: number, playerX: number) {
    // 1. Holographic neural brain pedestal (x = 1415): crackling cyan synapse sparks
    if (Math.abs(playerX - 1415) < 260) {
      this.brainTimer += dt;
      if (this.brainTimer > 0.18) {
        this.brainTimer = 0;
        this.sparks.push({
          x: 1415 + Math.sin(time * 9) * 26,
          y: 404 + Math.cos(time * 7) * 16,
          vx: Math.sin(time * 13) * 22,
          vy: -24 - Math.abs(Math.cos(time * 5)) * 16,
          color: Math.sin(time * 11) > 0 ? '#7EF7F7' : '#FFF4C2',
          size: 3,
          age: 0,
          life: 0.7,
          gravity: 0,
          kind: 'pixel',
        });
      }
    }

    // 2. Hovering AI Scout Drone: swoops down, scans Youssif with translucent cyan cone, bobs, zips ahead!
    const d = this.drone;
    if (d.phase === 'waiting' && playerX >= 2200) {
      d.phase = 'swoop';
      d.x = playerX + 220;
      d.y = 140;
      d.timer = 0;
    } else if (d.phase === 'swoop') {
      d.timer += dt;
      const targetX = playerX + 26;
      const targetY = 304;
      d.x += (targetX - d.x) * Math.min(1, dt * 5.2);
      d.y += (targetY - d.y) * Math.min(1, dt * 4.5);
      if (d.timer > 0.65) {
        d.phase = 'scan';
        d.timer = 0;
        this.callbacks.onSfx('kick');
      }
    } else if (d.phase === 'scan') {
      d.timer += dt;
      d.x += ((playerX + 14) - d.x) * Math.min(1, dt * 8);
      d.y = 302 + Math.sin(d.timer * 10) * 4;
      if (d.timer > 0.95) {
        d.phase = 'zip';
        d.timer = 0;
      }
    } else if (d.phase === 'zip') {
      d.timer += dt;
      d.x += (440 + d.timer * 240) * dt;
      d.y -= 140 * dt;
      if (d.timer > 2.2) d.phase = 'done';
    }

    // 3. Cyberpunk vending machine (x = 3320): pops tiny glowing drink spark when Youssif passes
    if (!this.vendingTriggered && Math.abs(playerX - 3320) < 95) {
      this.vendingTriggered = true;
      this.callbacks.onSfx('kick');
      for (let i = 0; i < 7; i++) {
        this.sparks.push({
          x: 3320 + (i - 3) * 4,
          y: 472,
          vx: (i - 3) * 18,
          vy: -55 - (i % 3) * 16,
          color: i % 2 ? '#67E8F9' : '#FDE047',
          size: 3,
          age: 0,
          life: 0.75,
          gravity: 160,
          kind: 'pixel',
        });
      }
    }

    // 4. Astronomy telescope (x = 4780): triggers crisp shooting star streak overhead!
    if (!this.telescopeTriggered && Math.abs(playerX - 4780) < 160) {
      this.telescopeTriggered = true;
      this.stars.push({ x: 4660, y: 74, vx: 380, vy: 112, age: 0, life: 1.05 });
      this.stars.push({ x: 4740, y: 52, vx: 340, vy: 95, age: -0.22, life: 1.0 });
    }
  }

  private updateUnderground(dt: number, time: number, playerX: number) {
    // 1. Security Scanner Gate Arch (x = 760): sweeps laser, flips beacon to emerald, pops ACCESS OK!
    if (this.scannerState === 'idle' && Math.abs(playerX - SCANNER_GATE_X) < 58) {
      this.scannerState = 'scanning';
      this.scannerTimer = 0;
      this.callbacks.onSfx('powerup');
    } else if (this.scannerState === 'scanning') {
      this.scannerTimer += dt;
      if (this.scannerTimer >= 0.45) {
        this.scannerState = 'ok';
        this.popups.push({ x: SCANNER_GATE_X, y: 318, text: 'ACCESS OK', color: '#6EE7B7', age: 0, life: 1.7 });
      }
    }

    // 2. Industrial steam pipe valve (x = 1410): rhythmic upward white pixel steam puffs on pass
    if (Math.abs(playerX - 1410) < 240) {
      this.steamTimer += dt;
      if (this.steamTimer > 0.14) {
        this.steamTimer = 0;
        this.sparks.push({
          x: 1418 + Math.sin(time * 9) * 5,
          y: 422,
          vx: Math.sin(time * 7) * 14,
          vy: -58 - Math.abs(Math.cos(time * 5)) * 22,
          color: '#E8FFF6',
          size: 5,
          age: 0,
          life: 0.9,
          gravity: -12,
          kind: 'steam',
        });
      }
    }

    // 3. Glowing cyber crystal clusters (x = 3900 & 5480): rising emerald-cyan sparkles on proximity
    for (const cx of [3900, 5480]) {
      if (Math.abs(playerX - cx) < 260) {
        this.crystalTimer += dt;
        if (this.crystalTimer > 0.2) {
          this.crystalTimer = 0;
          this.sparks.push({
            x: cx + Math.sin(time * 8) * 30,
            y: 472 + Math.cos(time * 6) * 16,
            vx: Math.sin(time * 4) * 8,
            vy: -26 - Math.abs(Math.cos(time * 7)) * 12,
            color: Math.sin(time * 9) > 0 ? '#5EEAD4' : '#A7F3D0',
            size: 3,
            age: 0,
            life: 1.2,
            gravity: -4,
            kind: 'pixel',
          });
        }
      }
    }
  }

  private drawGrounded = (
    ctx: Ctx,
    img: HTMLCanvasElement | undefined | null,
    centerX: number,
    groundY: number,
    targetH: number,
    flipX = false,
    alpha = 1,
  ) => {
    if (!img?.width || !img.height) return;
    const drawH = Math.max(1, Math.round(targetH));
    const drawW = Math.max(1, Math.round((img.width / img.height) * drawH));
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    if (alpha < 1) ctx.globalAlpha = alpha;
    ctx.translate(px(centerX), px(groundY - drawH));
    if (flipX) ctx.scale(-1, 1);
    ctx.drawImage(img, px(-drawW / 2), 0, drawW, drawH);
    ctx.restore();
  };

  private drawOwlOnLamp = (
    ctx: Ctx,
    owlFrames: HTMLCanvasElement[],
    lampCenterX: number,
    capTopY: number,
    cameraX: number,
    width: number,
    time: number,
    seed: number,
  ) => {
    if (owlFrames.length < 2) return;
    const screenX = lampCenterX - cameraX;
    if (!onScreen(screenX - 30, 60, width)) return;
    const blinkCycle = (time + seed) % 3.8;
    const frame = blinkCycle > 3.58 ? owlFrames[1] : owlFrames[0];
    this.drawGrounded(ctx, frame, screenX, capTopY + 3, 34);
  };

  drawBackdropLayer(ctx: Ctx, level: WorldLevel, cameraX: number, width: number) {
    drawHyperloopBackdrop(ctx, this.moments, getLoadedAssets().living, level, cameraX, width, this.helpers());
  }

  /** Pass 1 (drawn BEHIND Youssif): grounded props, parked Cairo cars, trees, drone, cat companion, owls, shooting stars. */
  drawBackgroundLayer(ctx: Ctx, level: WorldLevel, cameraX: number, width: number, time: number, playerX: number) {
    const assets: LivingAssets = getLoadedAssets().living;
    const gY = level.groundY;

    if (level.id === 'origin') {
      const [airplane, sedan, appleTree, sakuraTree, palmTree] = assets.world1Props;
      const [bench, lantern, cactus, coffeeCrate] = assets.commonProps;

      // 1. Flying passenger airplane in upper sunrise sky
      if (this.airplane.active && airplane?.width) {
        const ax = this.airplane.x - cameraX;
        if (onScreen(ax - 90, 180, width)) {
          this.drawGrounded(ctx, airplane, ax, this.airplane.y + 34, 62);
        }
      }

      // 2. Retro parked classic cars tastefully grounded along the mid-background Cairo street line
      for (const carX of [1175, 2500, 5340]) {
        const screenX = carX - cameraX;
        if (!onScreen(screenX - 90, 180, width)) continue;
        ctx.fillStyle = 'rgba(28, 18, 16, 0.25)';
        ctx.fillRect(px(screenX - 66), px(gY - 5), 132, 4);
        this.drawGrounded(ctx, sedan, screenX, gY - 3, 62, carX === 2500, 0.92);
      }

      // 3. Egyptian date palm trees framing Giza & Language Coins
      for (const palmX of [855, 4310]) {
        const screenX = palmX - cameraX;
        if (onScreen(screenX - 110, 220, width)) this.drawGrounded(ctx, palmTree, screenX, gY + 2, 224);
      }

      // 4. Cairo street props: bench + steaming coffee crate, lantern signpost, potted cactus
      if (onScreen(1345 - cameraX - 60, 140, width)) this.drawGrounded(ctx, bench, 1345 - cameraX, gY + 1, 62);
      if (onScreen(1418 - cameraX - 40, 80, width)) this.drawGrounded(ctx, coffeeCrate, 1418 - cameraX, gY + 1, 56);
      if (onScreen(2165 - cameraX - 50, 100, width)) {
        const lx = 2165 - cameraX;
        const halo = ctx.createRadialGradient(lx + 14, gY - 78, 3, lx + 14, gY - 78, 42);
        halo.addColorStop(0, 'rgba(255, 218, 128, 0.34)');
        halo.addColorStop(1, 'rgba(255, 218, 128, 0)');
        ctx.fillStyle = halo;
        ctx.fillRect(px(lx - 28), px(gY - 120), 84, 84);
        this.drawGrounded(ctx, lantern, lx, gY + 1, 122);
      }
      if (onScreen(2650 - cameraX - 40, 80, width)) this.drawGrounded(ctx, cactus, 2650 - cameraX, gY + 1, 52);

      // 5. Towering Newton's Apple Tree (2.0x Youssif's height for realistic canopy drop!) & Blooming Pink Sakura Tree
      if (onScreen(APPLE_TREE_X - cameraX - 165, 330, width)) {
        this.drawGrounded(ctx, appleTree, APPLE_TREE_X - cameraX, gY + 3, 276);
      }
      if (onScreen(SAKURA_TREE_X - cameraX - 135, 270, width)) {
        this.drawGrounded(ctx, sakuraTree, SAKURA_TREE_X - cameraX, gY + 2, 232);
      }
    } else if (level.id === 'engine-room') {
      drawMomentsSkyAndFloor(ctx, this.moments, assets, level, cameraX, width, time, this.helpers());
      drawEngineLivingProps(ctx, level, assets, this.drone, this.stars, cameraX, width, time, playerX, this.helpers());
    } else if (level.id === 'underground') {
      drawMomentsSkyAndFloor(ctx, this.moments, assets, level, cameraX, width, time, this.helpers());
      drawUndergroundLivingProps(ctx, level, assets, SCANNER_GATE_X, this.scannerState, cameraX, width, time, playerX, this.helpers());
    } else {
      if (level.id === 'showcase') drawMomentsSkyAndFloor(ctx, this.moments, assets, level, cameraX, width, time, this.helpers());
      drawLateWorldProps(ctx, level, assets, this.late, cameraX, width, time, playerX, this.helpers());
      if (level.id === 'beyond') {
        drawCatCompanion(ctx, assets, this.late, cameraX, gY, width, time, this.helpers());
        drawMomentsSkyAndFloor(ctx, this.moments, assets, level, cameraX, width, time, this.helpers());
      }
    }

    // 28 extra handcrafted props (balloon, bookstand, rover, radars, paintings, garage props…)
    drawExtraWorldProps(ctx, level, cameraX, width, time, playerX);

    // Perched & flying sign birds (Worlds 1-1 & 1-5)
    const birds = assets.birdFrames;
    if (birds.length >= 3) {
      for (const b of this.birds) {
        if (b.world !== level.id) continue;
        const bx = b.x - cameraX;
        if (!onScreen(bx - 30, 60, width) || b.y < -60) continue;
        const idx = b.flying ? 1 + (Math.floor(time * 13) % 2) : 0;
        const perchedLook = !b.flying && Math.floor(time * 0.75 + b.perchX * 0.17) % 6 === 0 ? -b.facing : b.facing;
        const hopY = !b.flying && Math.floor(time * 2.5 + b.perchX * 0.31) % 14 === 0 ? -2 : 0;
        this.drawGrounded(ctx, birds[idx], bx, b.y + 2 + hopY, b.flying ? 26 : 24, perchedLook < 0);
      }
    }
  }

  /** Pass 2 (drawn IN FRONT OF Youssif): falling Newton apple, scanner laser sweep, environmental particles & mini popups! */
  drawForegroundLayer(ctx: Ctx, level: WorldLevel, cameraX: number, width: number, time: number) {
    const assets: LivingAssets = getLoadedAssets().living;

    // Falling Newton red apple dropping directly onto Youssif's head
    if (level.id === 'origin' && this.apple.phase === 'falling') {
      const ax = this.apple.x - cameraX;
      if (assets.redApple?.width) {
        this.drawGrounded(ctx, assets.redApple, ax, this.apple.y + 12, 24);
      } else {
        ctx.fillStyle = '#D92D20';
        ctx.fillRect(px(ax - 7), px(this.apple.y - 7), 14, 14);
        ctx.fillStyle = '#FF9C8A';
        ctx.fillRect(px(ax - 4), px(this.apple.y - 4), 4, 4);
        ctx.fillStyle = '#4B7F38';
        ctx.fillRect(px(ax), px(this.apple.y - 11), 4, 4);
      }
    }

    // World 1-3 Security Scanner vertical laser sweep across Youssif as he walks through the arch
    if (level.id === 'underground' && this.scannerState === 'scanning') {
      const gx = SCANNER_GATE_X - cameraX;
      const sweepT = clamp01(this.scannerTimer / 0.45);
      const scanY = level.groundY - 148 + sweepT * 144;
      ctx.fillStyle = 'rgba(52, 211, 153, 0.24)';
      ctx.fillRect(px(gx - 38), px(level.groundY - 150), 76, 148);
      ctx.fillStyle = '#6EE7B7';
      ctx.fillRect(px(gx - 40), px(scanY), 80, 4);
      ctx.fillStyle = '#ECFDF5';
      ctx.fillRect(px(gx - 38), px(scanY + 1), 76, 2);
    }

    // Violin songbird perched on Youssif's violin scroll
    drawViolinBird(ctx, assets, this.late, level.id, cameraX, width, time, this.helpers());

    // Environmental micro-particles (sakura petals, contrail puffs, steam, popcorn, gramophone notes, sparks)
    for (const s of this.sparks) {
      const sx = s.x - cameraX;
      if (!onScreen(sx - 20, 40, width)) continue;
      const alpha = clamp01(1 - s.age / s.life);
      ctx.globalAlpha = s.kind === 'contrail' ? alpha * 0.55 : s.kind === 'steam' ? alpha * 0.65 : alpha;
      if (s.kind === 'note') {
        ctx.fillStyle = 'rgba(18, 12, 22, 0.72)';
        ctx.fillRect(px(sx + 4), px(s.y - 10), 2, 11);
        ctx.fillRect(px(sx + 1), px(s.y - 2), 6, 4);
        ctx.fillStyle = s.color;
        ctx.fillRect(px(sx + 3), px(s.y - 11), 2, 11);
        ctx.fillRect(px(sx + 5), px(s.y - 11), 5, 2);
        ctx.fillRect(px(sx), px(s.y - 3), 6, 4);
      } else if (s.kind === 'heart') {
        // Crisp 7x6 pixel-art heart (Pet the Cat!)
        ctx.fillStyle = 'rgba(22, 10, 18, 0.72)';
        ctx.fillRect(px(sx - 3), px(s.y - 2), 7, 4);
        ctx.fillRect(px(sx - 2), px(s.y + 2), 5, 2);
        ctx.fillRect(px(sx - 1), px(s.y + 4), 3, 1);
        ctx.fillStyle = s.color;
        ctx.fillRect(px(sx - 3), px(s.y - 3), 2, 2);
        ctx.fillRect(px(sx + 1), px(s.y - 3), 2, 2);
        ctx.fillRect(px(sx - 3), px(s.y - 1), 6, 2);
        ctx.fillRect(px(sx - 2), px(s.y + 1), 4, 2);
        ctx.fillRect(px(sx - 1), px(s.y + 3), 2, 1);
        ctx.fillStyle = '#FFE4EE';
        ctx.fillRect(px(sx - 2), px(s.y - 2), 1, 1);
      } else if (s.kind === 'star') {
        const r = s.size * (0.6 + 0.5 * Math.sin((s.age / s.life) * Math.PI));
        ctx.fillStyle = s.color;
        ctx.fillRect(px(sx - r), px(s.y - 1), px(r * 2), 2);
        ctx.fillRect(px(sx - 1), px(s.y - r), 2, px(r * 2));
      } else if (s.kind === 'petal') {
        const rot = Math.sin(time * 5 + s.y * 0.1) > 0;
        ctx.fillStyle = s.color;
        ctx.fillRect(px(sx), px(s.y), rot ? 5 : 4, rot ? 3 : 4);
      } else {
        ctx.fillStyle = s.color;
        ctx.fillRect(px(sx - s.size / 2), px(s.y - s.size / 2), px(s.size), px(s.size));
      }
    }
    ctx.globalAlpha = 1;

    // Crisp mini pixel popups ("9.8 m/s²!", "ACCESS OK", "ACTION!") with high-contrast pixel pill
    for (const pop of this.popups) {
      const sx = pop.x - cameraX;
      const rise = 34 * (1 - Math.pow(1 - Math.min(pop.age / 0.35, 1), 3));
      const py = pop.y - rise;
      const alpha = clamp01((pop.life - pop.age) / 0.45);
      const arabic = /[؀-ۿ]/.test(pop.text);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.direction = arabic ? 'rtl' : 'ltr';
      ctx.font = arabic
        ? '700 12px "Cairo", "IBM Plex Sans Arabic", sans-serif'
        : '8px "Press Start 2P", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const tw = ctx.measureText(pop.text).width;
      const bw = Math.ceil(tw + 14);
      const bh = 18;
      ctx.fillStyle = 'rgba(14, 12, 22, 0.84)';
      ctx.fillRect(px(sx - bw / 2), px(py - bh / 2), bw, bh);
      ctx.strokeStyle = pop.color;
      ctx.lineWidth = 1;
      ctx.strokeRect(px(sx - bw / 2) + 0.5, px(py - bh / 2) + 0.5, bw - 1, bh - 1);
      ctx.fillStyle = '#121018';
      ctx.fillText(pop.text, px(sx + 1), px(py + 1.5));
      ctx.fillStyle = pop.color;
      ctx.fillText(pop.text, px(sx), px(py + 0.5));
      ctx.restore();
    }
  }
}
