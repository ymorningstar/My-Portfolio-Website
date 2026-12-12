import { levels } from '../data/levels';
import type { WorldId } from '../data/types';
import { bindSplitControls, type MoveDirection } from './controls';

type Level = (typeof levels)[number];
type Rect = { x: number; y: number; width: number; height: number; id: string; block?: string; destination?: WorldId };
export type PhysicsSfx = 'jump' | 'coin' | 'pipe' | 'flagpole';
export interface ParticleEvent { readonly id: number; readonly kind: 'coin' | 'block-bounce' | 'firework'; readonly x: number; readonly y: number; readonly blockId?: string; readonly contentKey?: string }
export interface PhysicsSnapshot {
  readonly currentBiomeIndex: number;
  readonly worldId: WorldId;
  readonly player: Readonly<{ x: number; y: number; width: number; height: number; vx: number; vy: number; facing: -1 | 1; grounded: boolean }>;
  readonly animation: 'idle' | 'run' | 'jump' | 'pipe' | 'flagpole' | 'violin';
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
const SPEED = 235;
const ACCEL = 1700;
const GRAVITY = 1700;
const JUMP_SPEED = 660;
const clamp = (value: number, min = 0, max = 1) => Math.max(min, Math.min(max, value));
const ease = (value: number) => { const t = clamp(value); return t * t * (3 - 2 * t); };
const approach = (value: number, target: number, amount: number) => value < target ? Math.min(value + amount, target) : Math.max(value - amount, target);
const overlaps = (a: { x: number; y: number; width: number; height: number }, b: { x: number; y: number; width: number; height: number }) => a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;

export class PhysicsEngine {
  private index = 0;
  private player = { x: 0, y: 0, width: WIDTH, height: HEIGHT, vx: 0, vy: 0, facing: 1 as -1 | 1, grounded: true };
  private direction: MoveDirection = 0;
  private jumpQueued = false;
  private paused = false;
  private coins = 0;
  private eventId = 0;
  private particles: ParticleEvent[] = [];
  private used = new Map<WorldId, Set<string>>();
  private nearbyPortal: PhysicsSnapshot['nearbyPortal'] = null;
  private warp: { elapsed: number; from: number; to: number; startX: number; startY: number; targetX: number; pipeY: number; pipeSfx: boolean } | null = null;
  private flag = { elapsed: 0, active: false, finished: false, lastFirework: 0 };

  constructor(private callbacks: PhysicsCallbacks = {}) { this.placeAtSpawn(); }

  getState(): PhysicsSnapshot {
    const level = levels[this.index];
    const playingViolin = this.index === 4 && !this.direction && this.player.grounded && Math.abs(this.player.vx) < 1 && !this.warp && !this.flag.active && !this.flag.finished;
    const animation = this.warp ? (this.warp.elapsed < 0.28 ? 'jump' : 'pipe') : this.flag.active ? 'flagpole' : playingViolin ? 'violin' : !this.player.grounded ? 'jump' : Math.abs(this.player.vx) > 8 ? 'run' : 'idle';
    return {
      currentBiomeIndex: this.index, worldId: level.id, player: { ...this.player }, animation,
      direction: this.direction,
      nearbyPortal: this.nearbyPortal ? { ...this.nearbyPortal } : null,
      pipeWarp: this.warp ? {
        progress: clamp(this.warp.elapsed / 1.4),
        phase: this.warp.elapsed < 0.28 ? 'approach' : this.warp.elapsed < 0.70 ? 'sink' : this.warp.elapsed < 0.98 ? 'wipe' : 'emerge',
        pipeTopY: this.warp.elapsed < 0.70 ? this.warp.pipeY : (levels[this.index].entryPipe?.y ?? this.warp.pipeY),
        clip: (this.warp.elapsed >= 0.28 && this.warp.elapsed < 0.70) || (this.warp.elapsed >= 0.98 && this.warp.elapsed < 1.18),
        from: levels[this.warp.from].id,
        to: levels[this.warp.to].id,
      } : null,
      isPlayingViolin: playingViolin, particles: [...this.particles], usedBlockIds: [...(this.used.get(level.id) ?? [])],
      coins: this.coins, flagpole: { active: this.flag.active, progress: this.flag.finished ? 1 : clamp(this.flag.elapsed / 2.7), finished: this.flag.finished }, paused: this.paused,
    };
  }

  setDirection(direction: MoveDirection) { this.direction = direction; }
  jump() { if (!this.warp && !this.flag.active && !this.paused) this.jumpQueued = true; }
  setPaused(paused: boolean) { this.paused = paused; if (paused) this.direction = 0; }
  bindControls(element: HTMLElement) {
    return bindSplitControls(element, { onDirection: (direction) => this.setDirection(direction), onJump: () => this.jump() });
  }

  teleport(worldIndex: number) {
    if (!Number.isInteger(worldIndex) || worldIndex < 0 || worldIndex >= levels.length) return;
    const changed = this.index !== worldIndex;
    this.index = worldIndex;
    this.warp = null;
    this.flag = { elapsed: 0, active: false, finished: false, lastFirework: 0 };
    this.jumpQueued = false;
    this.direction = 0;
    this.placeAtSpawn();
    this.updateNearby();
    if (changed) this.callbacks.onWorldChange?.(worldIndex);
  }

  update(deltaSeconds: number) {
    if (this.paused || !Number.isFinite(deltaSeconds) || deltaSeconds <= 0) return;
    this.particles = [];
    let remaining = Math.min(deltaSeconds, 0.25);
    while (remaining > 0) {
      const dt = Math.min(remaining, 1 / 120);
      this.step(dt);
      remaining -= dt;
    }
  }

  private placeAtSpawn() {
    const level = levels[this.index];
    Object.assign(this.player, { x: level.spawn.x, y: level.groundY - HEIGHT, vx: 0, vy: 0, grounded: true });
    this.nearbyPortal = null;
  }

  private solids(level: Level): Rect[] {
    return [
      ...level.pipes.map((pipe) => ({ ...pipe, destination: pipe.destination as WorldId })),
      ...(level.entryPipe ? [{ ...level.entryPipe, destination: undefined }] : []),
      ...level.blocks.filter((block) => block.kind !== 'coin').map((block) => ({ ...block, block: block.kind as string })),
    ];
  }

  private step(dt: number) {
    if (this.warp) { this.stepWarp(dt); return; }
    if (this.flag.active) { this.stepFlag(dt); return; }
    const level = levels[this.index];
    const p = this.player;
    const direction = this.direction;
    if (direction) {
      p.vx = approach(p.vx, direction * SPEED, ACCEL * dt);
      p.facing = direction;
    } else p.vx = approach(p.vx, 0, ACCEL * 1.35 * dt);
    if (this.jumpQueued || (p.grounded && direction && this.shouldAutoJump(level, direction))) this.startJump();
    this.jumpQueued = false;
    const previous = { x: p.x, y: p.y, bottom: p.y + HEIGHT };
    p.x = clamp(p.x + p.vx * dt, 0, level.width - WIDTH);
    for (const solid of this.solids(level)) {
      if (!overlaps(p, solid)) continue;
      if (solid.destination && direction === 1 && p.grounded && previous.x + WIDTH <= solid.x + 5) { this.startWarp(solid); return; }
      if (p.vx > 0 && previous.x + WIDTH <= solid.x + 5) { p.x = solid.x - WIDTH; p.vx = 0; }
      else if (p.vx < 0 && previous.x >= solid.x + solid.width - 5) { p.x = solid.x + solid.width; p.vx = 0; }
    }
    p.vy = Math.min(p.vy + GRAVITY * dt, 950);
    p.y += p.vy * dt;
    p.grounded = false;
    if (p.vy >= 0) {
      let floor: number = level.groundY;
      let landing: Rect | null = null;
      for (const solid of this.solids(level)) {
        if (p.x + WIDTH > solid.x && p.x < solid.x + solid.width && previous.bottom <= solid.y + 8 && p.y + HEIGHT >= solid.y) {
          if (solid.y < floor) { floor = solid.y; landing = solid; }
        }
      }
      if (p.y + HEIGHT >= floor) {
        p.y = floor - HEIGHT;
        p.vy = 0;
        p.grounded = true;
        if (landing?.block === 'question' && !this.isUsed(landing.id)) {
          const block = level.blocks.find((item) => item.id === landing?.id && item.kind === 'question');
          if (block) this.hitBlock(block as Extract<Level['blocks'][number], { kind: 'question' | 'brick' }>);
        }
      }
    } else {
      for (const block of level.blocks) {
        if (block.kind === 'coin' || p.x + WIDTH <= block.x || p.x >= block.x + block.width) continue;
        if (previous.y >= block.y + block.height - 10 && p.y <= block.y + block.height) {
          p.y = block.y + block.height;
          p.vy = 90;
          this.hitBlock(block);
          break;
        }
      }
    }
    if (p.y > level.groundY + 160) this.placeAtSpawn();
    for (const block of level.blocks) {
      const swept = {
        x: Math.min(previous.x, p.x) - 26,
        y: Math.min(previous.y, p.y) - 26,
        width: Math.abs(p.x - previous.x) + WIDTH + 52,
        height: Math.abs(p.y - previous.y) + HEIGHT + 52,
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

  private shouldAutoJump(level: Level, direction: Exclude<MoveDirection, 0>) {
    const p = this.player;
    const coinAhead = level.blocks.some((block) => {
      if (block.kind !== 'coin' || this.isUsed(block.id)) return false;
      const ahead = direction === 1 ? block.x - (p.x + WIDTH) : p.x - (block.x + block.width);
      return ahead >= -8 && ahead <= 56 && block.y + block.height < p.y && p.y - block.y - block.height < 150;
    });
    return coinAhead || this.solids(level).some((solid) => {
      if (solid.destination && direction === 1) return false;
      const ahead = direction === 1 ? solid.x - (p.x + WIDTH) : p.x - (solid.x + solid.width);
      if (ahead < -8 || ahead > 56) return false;
      const wall = solid.y < p.y + HEIGHT - 5 && solid.y + solid.height > p.y + 8;
      const overhead = solid.block && solid.block !== 'used' && !this.isUsed(solid.id) && solid.y + solid.height < p.y && p.y - solid.y - solid.height < 155;
      // Jump late enough that the head meets the underside while the body is
      // already under the block. A wider window skips the bonk and lands on top.
      return wall || (Boolean(overhead) && ahead <= 38);
    });
  }

  private startJump() {
    if (!this.player.grounded) return;
    this.player.vy = -JUMP_SPEED;
    this.player.grounded = false;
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
    }
  }

  private startWarp(pipe: Rect) {
    if (!pipe.destination) return;
    const to = levels.findIndex((level) => level.id === pipe.destination);
    if (to < 0) return;
    this.warp = {
      elapsed: 0, from: this.index, to, startX: this.player.x, startY: this.player.y,
      targetX: pipe.x + (pipe.width - WIDTH) / 2, pipeY: pipe.y, pipeSfx: false,
    };
    this.player.vx = 0;
    this.player.vy = 0;
    this.nearbyPortal = null;
    this.callbacks.onSfx?.('jump');
  }

  private stepWarp(dt: number) {
    const warp = this.warp;
    if (!warp) return;
    warp.elapsed = Math.min(1.4, warp.elapsed + dt);
    const p = this.player;
    const entry = levels[warp.to].entryPipe;
    if (warp.elapsed < 0.28) {
      // Phase 1: a clean parabolic hop from the ground onto the pipe rim.
      const t = ease(warp.elapsed / 0.28);
      p.x = warp.startX + (warp.targetX - warp.startX) * t;
      p.y = warp.startY + (warp.pipeY - HEIGHT - warp.startY) * t - Math.sin((warp.elapsed / 0.28) * Math.PI) * 54;
      p.grounded = false;
    } else if (warp.elapsed < 0.70) {
      // Phase 2: sink into the pipe with the body clipped below the rim.
      const t = ease((warp.elapsed - 0.28) / 0.42);
      p.x = warp.targetX;
      p.y = warp.pipeY - HEIGHT + (HEIGHT + 36) * t;
      p.grounded = false;
      if (!warp.pipeSfx) { warp.pipeSfx = true; this.callbacks.onSfx?.('pipe'); }
    } else if (warp.elapsed < 0.98) {
      // Phase 3: the iris closes on the old world and opens inside the destination pipe.
      if (this.index !== warp.to) {
        this.index = warp.to;
        this.callbacks.onWorldChange?.(this.index);
      }
      p.x = (entry?.x ?? 0) + ((entry?.width ?? 104) - WIDTH) / 2;
      p.y = (entry?.y ?? 416) + 36;
      p.grounded = false;
    } else {
      // Phase 4: rise out of the destination pipe, then hop onto the ground.
      const entryX = entry?.x ?? 0;
      const entryY = entry?.y ?? 416;
      const entryW = entry?.width ?? 104;
      const center = entryX + (entryW - WIDTH) / 2;
      const local = (warp.elapsed - 0.98) / 0.42;
      if (local < 0.45) {
        const rise = ease(local / 0.45);
        p.x = center;
        p.y = entryY + 36 + (entryY - HEIGHT - (entryY + 36)) * rise;
      } else {
        const hop = ease((local - 0.45) / 0.55);
        const endX = entryX + entryW + 10;
        p.x = center + (endX - center) * hop;
        p.y = entryY - HEIGHT + (levels[this.index].groundY - entryY) * hop - Math.sin(hop * Math.PI) * 22;
      }
      p.grounded = false;
    }
    if (warp.elapsed >= 1.4) {
      this.warp = null;
      p.x = (entry?.x ?? 0) + (entry?.width ?? 104) + 10;
      p.y = levels[this.index].groundY - HEIGHT;
      p.grounded = true;
      this.updateNearby();
    }
  }

  private startFlag() {
    this.flag = { elapsed: 0, active: true, finished: false, lastFirework: 0.65 };
    Object.assign(this.player, { x: (levels[4].flagpole?.x ?? this.player.x) - WIDTH / 2, vx: 0, vy: 0, grounded: false });
    this.nearbyPortal = null;
    this.callbacks.onSfx?.('flagpole');
  }

  private stepFlag(dt: number) {
    this.flag.elapsed += dt;
    this.player.y += (levels[4].groundY - HEIGHT - this.player.y) * Math.min(1, dt * 5);
    if (this.flag.elapsed >= 0.75 && this.flag.elapsed < 2.45 && this.flag.elapsed - this.flag.lastFirework >= 0.17) {
      this.flag.lastFirework = this.flag.elapsed;
      const n = this.eventId;
      this.emit({ kind: 'firework', x: 6470 + (Math.sin(n * 12.7) + 1) * 160, y: 80 + (Math.cos(n * 8.3) + 1) * 95 });
    }
    if (this.flag.elapsed >= 2.7) {
      this.flag.active = false;
      this.flag.finished = true;
      this.player.grounded = true;
      this.player.y = levels[4].groundY - HEIGHT;
      this.callbacks.onFinale?.();
    }
  }

  private updateNearby() {
    const level = levels[this.index];
    const center = this.player.x + WIDTH / 2;
    const portals = [
      ...level.landmarks.map((item) => ({ id: item.id, kind: 'landmark' as const, x: item.x + item.width / 2, range: item.width / 2 + 90 })),
      ...level.triggers.filter((item) => item.kind === 'modal' || item.kind === 'chess').map((item) => ({ id: item.id, kind: item.kind === 'chess' ? 'chess' as const : 'project' as const, x: item.x + item.width / 2, range: item.width / 2 + 65 })),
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
