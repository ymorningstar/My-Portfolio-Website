import { levels } from '../data/levels';

export const WARP_DURATION = 1.4;
export interface WarpBody { x: number; y: number; height: number; grounded: boolean; facing: -1 | 1 }
export interface WarpEvents {
  onWorldChange: (index: number) => void;
  onPipeSfx: () => void;
  /** Called whenever the body teleports, so render interpolation never streaks. */
  onSnap: () => void;
}
export interface WarpResult { index: number; finished: boolean }
const ease = (value: number) => { const t = Math.max(0, Math.min(1, value)); return t * t * (3 - 2 * t); };

/** The four-phase pipe cinematic: hop, sink, iris wipe, emerge (supports BOTH forward & backward warps!). */
export class PipeWarp {
  elapsed = 0;
  pipeSfx = false;
  readonly destPipeX: number;
  readonly destPipeY: number;
  readonly destPipeWidth: number;
  readonly landX: number;
  readonly landFacing: -1 | 1;

  constructor(
    public readonly from: number,
    public readonly to: number,
    private readonly startX: number,
    private readonly startY: number,
    private readonly targetX: number,
    public readonly pipeY: number,
  ) {
    const forward = to >= from;
    const destPipe = forward ? levels[to]?.entryPipe : levels[to]?.pipes[0];
    this.destPipeX = destPipe?.x ?? 0;
    this.destPipeY = destPipe?.y ?? 416;
    this.destPipeWidth = destPipe?.width ?? 104;
    this.landX = forward
      ? this.destPipeX + this.destPipeWidth + 10
      : this.destPipeX - 42;
    this.landFacing = forward ? 1 : -1;
  }

  advance(dt: number, body: WarpBody, index: number, events: WarpEvents): WarpResult {
    this.elapsed = Math.min(WARP_DURATION, this.elapsed + dt);
    const h = body.height;
    const center = this.destPipeX + (this.destPipeWidth - 32) / 2;

    if (this.elapsed < 0.28) {
      // Phase 1: a clean parabolic hop from ground/rim onto the pipe center.
      const t = ease(this.elapsed / 0.28);
      body.x = this.startX + (this.targetX - this.startX) * t;
      body.y = this.startY + (this.pipeY - h - this.startY) * t - Math.sin((this.elapsed / 0.28) * Math.PI) * 34;
    } else if (this.elapsed < 0.70) {
      // Phase 2: sink into the pipe with the body clipped below the rim.
      const t = ease((this.elapsed - 0.28) / 0.42);
      body.x = this.targetX;
      body.y = this.pipeY - h + (h + 36) * t;
      if (!this.pipeSfx) { this.pipeSfx = true; events.onPipeSfx(); }
    } else if (this.elapsed < 0.98) {
      // Phase 3: the iris closes on the old world and opens inside the destination pipe.
      if (index !== this.to) { index = this.to; events.onWorldChange(index); }
      body.x = center;
      body.y = this.destPipeY + 36;
      body.facing = this.landFacing;
      events.onSnap();
    } else {
      // Phase 4: rise out of the destination pipe, then hop cleanly onto the ground beside it.
      const local = (this.elapsed - 0.98) / 0.42;
      body.facing = this.landFacing;
      if (local < 0.45) {
        const rise = ease(local / 0.45);
        body.x = center;
        body.y = this.destPipeY + 36 + (this.destPipeY - h - (this.destPipeY + 36)) * rise;
      } else {
        const hop = ease((local - 0.45) / 0.55);
        body.x = center + (this.landX - center) * hop;
        body.y = this.destPipeY - h + (levels[index].groundY - this.destPipeY) * hop - Math.sin(hop * Math.PI) * 22;
      }
    }
    body.grounded = false;
    if (this.elapsed < WARP_DURATION) return { index, finished: false };
    body.x = this.landX;
    body.y = levels[index].groundY - h;
    body.facing = this.landFacing;
    body.grounded = true;
    events.onSnap();
    return { index, finished: true };
  }
}
