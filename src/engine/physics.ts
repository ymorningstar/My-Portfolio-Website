import { levels } from '../data/levels';
import type { WorldId } from '../data/types';
import { bindSplitControls, type MoveDirection } from './controls';
import { PipeWarp } from './warp';

type Level = (typeof levels)[number];
type Rect = { x: number; y: number; width: number; height: number; id: string; block?: string; destination?: WorldId; isEntry?: boolean };
export type PhysicsSfx = 'jump' | 'coin' | 'pipe' | 'flagpole' | 'bump';
export interface ParticleEvent { readonly id: number; readonly kind: 'coin' | 'block-bounce' | 'firework'; readonly x: number; readonly y: number; readonly blockId?: string; readonly contentKey?: string }
export interface PhysicsSnapshot {
  readonly currentBiomeIndex: number;
  readonly worldId: WorldId;
  readonly player: Readonly<{ x: number; y: number; width: number; height: number; vx: number; vy: number; facing: -1 | 1; grounded: boolean }>;
  readonly animation: 'idle' | 'run' | 'jump' | 'pipe' | 'flagpole' | 'violin' | 'dizzy';
  readonly nearbyPortal: Readonly<{ id: string; kind: 'landmark' | 'project' | 'pipe' | 'chess' }> | null;
  readonly pipeWarp: Readonly<{ progress: number; phase: 'approach' | 'sink' | 'wipe' | 'emerge'; pipeTopY: number; clip: boolean; from: WorldId; to: WorldId }> | null;
  readonly isPlayingViolin: boolean;
  readonly direction: -1 | 0 | 1;
  readonly particles: readonly ParticleEvent[];
  readonly usedBlockIds: readonly string[];
  readonly coins: number;
  readonly flagpole: Readonly<{ active: boolean; progress: number; finished: boolean }>;
  readonly paused: boolean;
}
export interface PhysicsCallbacks {
  onSfx?: (name: PhysicsSfx) => void;
  onWorldChange?: (index: number) => void;
  onFinale?: () => void;
  onBlockHit?: (contentKey: string) => void;
}

const WIDTH = 32;
const HEIGHT = 48;
/** One fixed simulation step: 120 Hz, independent of display refresh rate. */
const FIXED_DT = 1 / 120;
const SPEED = 235;
const ACCEL = SPEED / 0.16; // ~160 ms from standstill to full run.
const DECEL = SPEED / 0.12; // ~120 ms from full run to a dead stop, no ice.
const TURN_ACCEL = ACCEL * 2.4; // Snappy direction flips without feeling robotic.
const GRAVITY = 1700;
const APEX_GRAVITY = GRAVITY * 0.72; // A short weightless hang at the crest.
const FALL_GRAVITY = GRAVITY * 1.35; // Confident, readable descent.
const JUMP_SPEED = 660;
const MAX_FALL = 980;
const COYOTE_TIME = 0.09;
const JUMP_BUFFER = 0.12;
const clamp = (value: number, min = 0, max = 1) => Math.max(min, Math.min(max, value));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const approach = (value: number, target: number, amount: number) => value < target ? Math.min(value + amount, target) : Math.max(value - amount, target);
const overlaps = (a: RectLike, b: RectLike) => a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;
type RectLike = { x: number; y: number; width: number; height: number };
type Player = { x: number; y: number; width: number; height: number; vx: number; vy: number; facing: -1 | 1; grounded: boolean };

export class PhysicsEngine {
  private index = 0;
  private player: Player = { x: 0, y: 0, width: WIDTH, height: HEIGHT, vx: 0, vy: 0, facing: 1, grounded: true };
  /** Position at the start of the last fixed step, used for render interpolation. */
  private previous = { x: 0, y: 0 };
  private accumulator = 0;
  private alpha = 0;
  private direction: MoveDirection = 0;
  private coyote = 0;
  private jumpBuffer = 0;
  private paused = false;
  private coins = 0;
  private eventId = 0;
  private particles: ParticleEvent[] = [];
  private used = new Map<WorldId, Set<string>>();
  private solidsByWorld = new Map<string, Rect[]>();
  private nearbyPortal: PhysicsSnapshot['nearbyPortal'] = null;
  private warp: PipeWarp | null = null;
  private dizzyTimer = 0;
  /** World 1-1 opening ramp: 65% run speed until Block 1, easing to 100% by Block 3 (first run only). */
  private introRamp = true;
  private flag = { elapsed: 0, active: false, finished: false, lastFirework: 0 };

  constructor(private callbacks: PhysicsCallbacks = {}) {
    for (const level of levels) this.solidsByWorld.set(level.id, this.buildSolids(level));
    this.placeAtSpawn();
  }

  getState(): PhysicsSnapshot {
    const level = levels[this.index];
    const p = this.player;
    const playingViolin = this.index === 4 && !this.direction && p.grounded && Math.abs(p.vx) < 1 && !this.warp && !this.flag.active && this.dizzyTimer <= 0;
    const flagWalking = this.flag.active && this.flag.elapsed >= 1.55;
    const animation = this.warp ? (this.warp.elapsed < 0.28 ? 'jump' : 'pipe') : this.flag.active ? (flagWalking ? 'run' : 'flagpole') : this.dizzyTimer > 0 ? 'dizzy' : playingViolin ? 'violin' : !p.grounded ? 'jump' : Math.abs(p.vx) > 8 ? 'run' : 'idle';
    return {
      currentBiomeIndex: this.index, worldId: level.id, animation,
      // Render one fixed step behind the simulation, between the last two states.
      player: { x: lerp(this.previous.x, p.x, this.alpha), y: lerp(this.previous.y, p.y, this.alpha), width: p.width, height: p.height, vx: p.vx, vy: p.vy, facing: p.facing, grounded: p.grounded },
      direction: this.direction,
      nearbyPortal: this.nearbyPortal ? { ...this.nearbyPortal } : null,
      pipeWarp: this.warp ? {
        progress: clamp(this.warp.elapsed / 1.4),
        phase: this.warp.elapsed < 0.28 ? 'approach' : this.warp.elapsed < 0.70 ? 'sink' : this.warp.elapsed < 0.98 ? 'wipe' : 'emerge',
        pipeTopY: this.warp.elapsed < 0.70 ? this.warp.pipeY : this.warp.destPipeY,
        clip: this.warp.elapsed >= 0.28 && this.warp.elapsed < 1.18,
        from: levels[this.warp.from].id, to: levels[this.warp.to].id,
      } : null,
      isPlayingViolin: playingViolin, particles: [...this.particles], usedBlockIds: [...(this.used.get(level.id) ?? [])],
      coins: this.coins, flagpole: { active: this.flag.active, progress: this.flag.finished ? 1 : clamp(this.flag.elapsed / 2.7), finished: this.flag.finished }, paused: this.paused,
    };
  }

  setDirection(direction: MoveDirection) { this.direction = direction; }
  jump() { if (!this.warp && !this.flag.active && !this.paused && this.dizzyTimer <= 0) this.jumpBuffer = JUMP_BUFFER; }
  triggerDizzy(duration = 1.15) {
    if (this.warp || this.flag.active) return;
    this.dizzyTimer = Math.max(this.dizzyTimer, duration);
    this.player.vx = 0;
    this.jumpBuffer = 0;
  }
  setPaused(paused: boolean) { this.paused = paused; if (paused) this.direction = 0; }
  bindControls(element: HTMLElement) {
    return bindSplitControls(element, { onDirection: (direction) => this.setDirection(direction), onJump: () => this.jump() });
  }

  /** Full Play-Again reset: restores all ? blocks, coins, flagpole, and returns to World 1-1. */
  resetRun() {
    this.used.clear();
    this.coins = 0;
    this.introRamp = true;
    this.teleport(0);
  }

  teleport(worldIndex: number, x?: number) {
    if (!Number.isInteger(worldIndex) || worldIndex < 0 || worldIndex >= levels.length) return;
    const changed = this.index !== worldIndex;
    this.index = worldIndex;
    this.warp = null;
    this.dizzyTimer = 0;
    this.flag = { elapsed: 0, active: false, finished: false, lastFirework: 0 };
    this.jumpBuffer = 0;
    this.coyote = 0;
    this.direction = 0;
    if (worldIndex !== 0) this.introRamp = false;
    this.placeAtSpawn();
    if (typeof x === 'number' && Number.isFinite(x)) {
      const level = levels[this.index];
      const maxWalkX = level.id === 'beyond' ? Math.min(level.width - WIDTH, 6950) : level.width - WIDTH;
      this.player.x = clamp(x, 0, maxWalkX);
      this.player.y = level.groundY - HEIGHT;
      this.player.grounded = true;
      this.snapInterpolation();
    }
    this.updateNearby();
    if (changed) this.callbacks.onWorldChange?.(worldIndex);
  }

  /** Contact shortcut: land directly in the Final Castle Plaza without replaying the flagpole slide. */
  warpToFinale() {
    const changed = this.index !== 4;
    this.index = 4;
    this.warp = null;
    this.dizzyTimer = 0;
    this.flag = { elapsed: 2.7, active: false, finished: true, lastFirework: 0 };
    this.jumpBuffer = 0;
    this.coyote = 0;
    this.direction = 0;
    const level = levels[4];
    Object.assign(this.player, { x: (level.flagpole?.x ?? 6480) + 338, y: level.groundY - HEIGHT, vx: 0, vy: 0, grounded: true, facing: 1 });
    this.snapInterpolation();
    this.updateNearby();
    if (changed) this.callbacks.onWorldChange?.(4);
  }

  update(deltaSeconds: number) {
    if (this.paused || !Number.isFinite(deltaSeconds) || deltaSeconds <= 0) return;
    this.accumulator += Math.min(deltaSeconds, 0.05);
    let stepped = false;
    while (this.accumulator >= FIXED_DT) {
      if (!stepped) { this.particles = []; stepped = true; }
      this.previous.x = this.player.x;
      this.previous.y = this.player.y;
      this.step(FIXED_DT);
      this.accumulator -= FIXED_DT;
    }
    this.alpha = this.accumulator / FIXED_DT;
  }

  private snapInterpolation() { this.previous.x = this.player.x; this.previous.y = this.player.y; }

  private placeAtSpawn() {
    const level = levels[this.index];
    Object.assign(this.player, { x: level.spawn.x, y: level.groundY - HEIGHT, vx: 0, vy: 0, grounded: true });
    this.snapInterpolation();
    this.nearbyPortal = null;
  }

  private buildSolids(level: Level): Rect[] {
    return [
      ...level.pipes.map((pipe) => ({ ...pipe, destination: pipe.destination as WorldId })),
      ...(level.entryPipe ? [{ ...level.entryPipe, destination: undefined, isEntry: true }] : []),
      ...level.blocks.filter((block) => block.kind !== 'coin').map((block) => ({ ...block, block: block.kind as string })),
    ];
  }
  private solids(level: Level): Rect[] { return this.solidsByWorld.get(level.id) ?? []; }

  private step(dt: number) {
    if (this.warp) { this.stepWarp(dt); return; }
    if (this.flag.active) { this.stepFlag(dt); return; }
    const level = levels[this.index];
    const solids = this.solids(level);
    const p = this.player;
    if (this.dizzyTimer > 0) this.dizzyTimer = Math.max(0, this.dizzyTimer - dt);
    const direction = this.dizzyTimer > 0 ? 0 : this.direction;
    this.coyote = p.grounded ? COYOTE_TIME : Math.max(0, this.coyote - dt);
    this.jumpBuffer = Math.max(0, this.jumpBuffer - dt);
    // Opening ramp: 65% up to Block 1 (x=185), easing to 100% by Block 3 (x=329), then never again.
    if (this.introRamp && this.index === 0 && p.x >= 330) this.introRamp = false;
    const speed = this.introRamp && this.index === 0 ? SPEED * (0.65 + 0.35 * clamp((p.x - 185) / 144)) : SPEED;
    if (direction) {
      // Turning against momentum bites harder than accelerating from rest.
      const turning = p.vx !== 0 && Math.sign(p.vx) !== direction;
      p.vx = approach(p.vx, direction * speed, (turning ? TURN_ACCEL : ACCEL) * dt);
      p.facing = direction;
    } else p.vx = approach(p.vx, 0, DECEL * dt);
    if (this.jumpBuffer > 0 && (p.grounded || this.coyote > 0)) this.startJump();
    else if (p.grounded && direction && this.shouldAutoJump(level, direction, solids)) this.startJump();
    const previous = { x: p.x, y: p.y, bottom: p.y + HEIGHT };
    const maxWalkX = level.id === 'beyond' ? Math.min(level.width - WIDTH, 6950) : level.width - WIDTH;
    p.x = clamp(p.x + p.vx * dt, 0, maxWalkX);
    const sweptLeft = Math.min(previous.x, p.x);
    const sweptRight = Math.max(previous.x, p.x) + WIDTH;
    for (const solid of solids) {
      if (solid.isEntry && this.index > 0 && direction === -1 && p.grounded && Math.abs(p.y + HEIGHT - solid.y) <= 4 && p.x + WIDTH > solid.x && p.x < solid.x + solid.width) {
        this.startBackWarp(solid);
        return;
      }
      if (!overlaps(p, solid)) continue;
      if (solid.destination && direction === 1 && p.grounded && previous.x + WIDTH <= solid.x + 5) { this.startWarp(solid); return; }
      if (solid.isEntry && this.index > 0 && direction === -1 && p.grounded && previous.x >= solid.x + solid.width - 5) {
        this.startBackWarp(solid);
        return;
      }
      if (p.vx > 0 && previous.x + WIDTH <= solid.x + 5) { p.x = solid.x - WIDTH; p.vx = 0; }
      else if (p.vx < 0 && previous.x >= solid.x + solid.width - 5) { p.x = solid.x + solid.width; p.vx = 0; }
    }
    // Asymmetric arc: brisk rise, a breath at the apex, a confident fall.
    const gravity = p.vy < 0 ? (Math.abs(p.vy) < 45 ? APEX_GRAVITY : GRAVITY) : FALL_GRAVITY;
    p.vy = Math.min(p.vy + gravity * dt, MAX_FALL);
    p.y += p.vy * dt;
    p.grounded = false;
    if (p.vy >= 0) {
      let floor: number = level.groundY;
      let landing: Rect | null = null;
      for (const solid of solids) {
        if (p.x + WIDTH > solid.x && p.x < solid.x + solid.width && previous.bottom <= solid.y + 8 && p.y + HEIGHT >= solid.y) {
          if (solid.y < floor) { floor = solid.y; landing = solid; }
        }
      }
      if (p.y + HEIGHT >= floor) {
        p.y = floor - HEIGHT;
        p.vy = 0;
        p.grounded = true;
        this.coyote = COYOTE_TIME;
        if (landing?.isEntry && this.index > 0 && direction === -1) {
          this.startBackWarp(landing);
          return;
        }
        if (landing?.block === 'question' && !this.isUsed(landing.id)) {
          const block = level.blocks.find((item) => item.id === landing?.id && item.kind === 'question');
          if (block) this.hitBlock(block as Extract<Level['blocks'][number], { kind: 'question' | 'brick' }>);
        }
      }
    } else {
      // Swept head check with NES-style center priority (prefers unused ? blocks over adjacent bricks).
      const playerCenter = p.x + WIDTH / 2;
      let hitCandidate: Extract<Level['blocks'][number], { kind: 'question' | 'brick' }> | null = null;
      let bestDist = Infinity;
      for (const block of level.blocks) {
        if (block.kind === 'coin' || sweptRight <= block.x || sweptLeft >= block.x + block.width) continue;
        if (previous.y >= block.y + block.height - 10 && p.y <= block.y + block.height) {
          const dist = Math.abs(playerCenter - (block.x + block.width / 2)) - (block.kind === 'question' && !this.isUsed(block.id) ? 18 : 0);
          if (dist < bestDist) {
            bestDist = dist;
            hitCandidate = block;
          }
        }
      }
      if (hitCandidate) {
        p.y = hitCandidate.y + hitCandidate.height;
        p.vy = 90;
        this.hitBlock(hitCandidate);
      }
    }
    if (p.y > level.groundY + 160) this.placeAtSpawn();
    for (const block of level.blocks) {
      const swept = {
        x: Math.min(previous.x, p.x) - 26, y: Math.min(previous.y, p.y) - 26,
        width: Math.abs(p.x - previous.x) + WIDTH + 52, height: Math.abs(p.y - previous.y) + HEIGHT + 52,
      };
      if (block.kind === 'coin' && !this.isUsed(block.id) && overlaps(swept, block)) {
        this.markUsed(block.id);
        this.coins += 1;
        this.emit({ kind: 'coin', x: block.x + block.width / 2, y: block.y, blockId: block.id, contentKey: 'contentKey' in block ? block.contentKey : undefined });
        this.callbacks.onSfx?.('coin');
      }
    }
    if (level.flagpole && !this.flag.finished && p.x + WIDTH >= level.flagpole.x) { this.startFlag(); return; }
    this.updateNearby();
  }

  private shouldAutoJump(level: Level, direction: Exclude<MoveDirection, 0>, solids: Rect[]) {
    const p = this.player;
    const coinAhead = level.blocks.some((block) => {
      if (block.kind !== 'coin' || this.isUsed(block.id)) return false;
      const ahead = direction === 1 ? block.x - (p.x + WIDTH) : p.x - (block.x + block.width);
      return ahead >= -16 && ahead <= 60 && block.y + block.height < p.y && p.y - (block.y + block.height) < 160;
    });
    return coinAhead || solids.some((solid) => {
      if (solid.destination && direction === 1) return false;
      if (solid.isEntry && direction === -1) return false;
      const ahead = direction === 1 ? solid.x - (p.x + WIDTH) : p.x - (solid.x + solid.width);
      if (ahead < -24 || ahead > 56) return false;
      const wall = ahead >= -8 && solid.y < p.y + HEIGHT - 5 && solid.y + solid.height > p.y + 8;
      // Only auto-jump for unused ? blocks (never waste a jump bonking decorative bricks).
      const overhead = solid.block === 'question' && !this.isUsed(solid.id) && solid.y + solid.height < p.y && p.y - (solid.y + solid.height) < 155;
      return wall || (overhead && ahead <= 20);
    });
  }

  private startJump() {
    if (!this.player.grounded && this.coyote <= 0) return;
    this.player.vy = -JUMP_SPEED;
    this.player.grounded = false;
    this.coyote = 0;
    this.jumpBuffer = 0;
    this.callbacks.onSfx?.('jump');
  }

  private hitBlock(block: Extract<Level['blocks'][number], { kind: 'question' | 'brick' }>) {
    const contentKey = 'contentKey' in block ? block.contentKey : undefined;
    const fresh = block.kind === 'question' && !this.isUsed(block.id);
    if (fresh) { this.markUsed(block.id); this.coins += 1; }
    this.emit({ kind: 'block-bounce', x: block.x, y: block.y, blockId: block.id, contentKey });
    if (fresh) {
      this.emit({ kind: 'coin', x: block.x + block.width / 2, y: block.y, blockId: block.id, contentKey });
      this.callbacks.onSfx?.('coin');
      if (contentKey) this.callbacks.onBlockHit?.(contentKey);
    } else {
      this.callbacks.onSfx?.('bump');
    }
  }

  private startWarp(pipe: Rect) {
    if (!pipe.destination) return;
    const to = levels.findIndex((level) => level.id === pipe.destination);
    if (to < 0) return;
    this.warp = new PipeWarp(this.index, to, this.player.x, this.player.y, pipe.x + (pipe.width - WIDTH) / 2, pipe.y);
    this.player.vx = 0;
    this.player.vy = 0;
    this.nearbyPortal = null;
    this.callbacks.onSfx?.('jump');
  }

  private startBackWarp(entryPipe: Rect) {
    if (this.index <= 0) return;
    const to = this.index - 1;
    this.warp = new PipeWarp(this.index, to, this.player.x, this.player.y, entryPipe.x + (entryPipe.width - WIDTH) / 2, entryPipe.y);
    this.player.vx = 0;
    this.player.vy = 0;
    this.nearbyPortal = null;
    this.callbacks.onSfx?.('jump');
  }

  private stepWarp(dt: number) {
    const warp = this.warp;
    if (!warp) return;
    const result = warp.advance(dt, this.player, this.index, {
      onWorldChange: (index) => this.callbacks.onWorldChange?.(index),
      onPipeSfx: () => this.callbacks.onSfx?.('pipe'),
      onSnap: () => this.snapInterpolation(),
    });
    this.index = result.index;
    if (result.finished) { this.warp = null; this.updateNearby(); }
  }

  private startFlag() {
    this.flag = { elapsed: 0, active: true, finished: false, lastFirework: 0.65 };
    Object.assign(this.player, { x: (levels[4].flagpole?.x ?? this.player.x) - WIDTH / 2, vx: 0, vy: 0, grounded: false });
    this.nearbyPortal = null;
    this.snapInterpolation();
    this.callbacks.onSfx?.('flagpole');
  }

  private stepFlag(dt: number) {
    this.flag.elapsed += dt;
    const level = levels[4];
    const groundTop = level.groundY - HEIGHT;
    const flagX = level.flagpole?.x ?? this.player.x;
    const plazaTargetX = flagX + 338;

    // Phase 1 (0..1.55s): classic flagpole slide down to the base while flag waves & fireworks burst
    if (this.flag.elapsed < 1.55) {
      this.player.y += (groundTop - this.player.y) * Math.min(1, dt * 5.2);
      this.player.vx = 0;
    } else {
      // Phase 2 (1.55..3.1s): classic Mario stroll into the Final Castle Plaza beneath the Sky Contact Form
      this.player.y = groundTop;
      this.player.grounded = true;
      this.player.facing = 1;
      this.player.vx = 215;
      this.player.x = Math.min(plazaTargetX, this.player.x + 215 * dt);
    }

    if (this.flag.elapsed >= 0.5 && this.flag.elapsed < 2.6 && this.flag.elapsed - this.flag.lastFirework >= 0.2) {
      this.flag.lastFirework = this.flag.elapsed;
      const n = this.eventId;
      this.emit({ kind: 'firework', x: flagX - 180 + (Math.sin(n * 12.7) + 1) * 320, y: 76 + (Math.cos(n * 8.3) + 1) * 90 });
    }

    if (this.player.x >= plazaTargetX - 2 || this.flag.elapsed >= 3.35) {
      this.flag.active = false;
      this.flag.finished = true;
      this.player.grounded = true;
      this.player.vx = 0;
      this.player.y = groundTop;
      this.callbacks.onFinale?.();
    }
  }

  private updateNearby() {
    const level = levels[this.index];
    const center = this.player.x + WIDTH / 2;
    const portals = [
      ...level.landmarks.map((item) => ({ id: item.id, kind: 'landmark' as const, x: item.x + item.width / 2, range: item.width / 2 + 90 })),
      ...level.triggers.filter((item) => item.kind === 'chess').map((item) => ({ id: item.id, kind: 'chess' as const, x: item.x + item.width / 2, range: item.width / 2 + 65 })),
      ...level.pipes.map((item) => ({ id: item.id, kind: 'pipe' as const, x: item.x + item.width / 2, range: 150 })),
    ];
    const nearest = portals.filter((portal) => Math.abs(center - portal.x) <= portal.range).sort((a, b) => Math.abs(center - a.x) - Math.abs(center - b.x))[0];
    this.nearbyPortal = nearest ? { id: nearest.id, kind: nearest.kind } : null;
  }

  private isUsed(id: string) { return this.used.get(levels[this.index].id)?.has(id) ?? false; }
  private markUsed(id: string) {
    const world = levels[this.index].id;
    if (!this.used.has(world)) this.used.set(world, new Set());
    this.used.get(world)?.add(id);
  }
  private emit(event: Omit<ParticleEvent, 'id'>) { this.particles.push({ ...event, id: ++this.eventId }); }
}

export const createPhysicsEngine = (callbacks?: PhysicsCallbacks) => new PhysicsEngine(callbacks);
