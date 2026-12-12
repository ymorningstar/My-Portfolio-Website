import { levels } from '../data/levels';

export const WARP_DURATION = 1.4;
export interface WarpBody { x: number; y: number; height: number; grounded: boolean }
export interface WarpEvents {
  onWorldChange: (index: number) => void;
  onPipeSfx: () => void;
  /** Called whenever the body teleports, so render interpolation never streaks. */
  onSnap: () => void;
}
export interface WarpResult { index: number; finished: boolean }
const ease = (value: number) => { const t = Math.max(0, Math.min(1, value)); return t * t * (3 - 2 * t); };

/** The four-phase pipe cinematic: hop, sink, iris wipe, emerge. Fixed-step driven. */
export class PipeWarp {
  elapsed = 0;
  pipeSfx = false;

  constructor(
    public readonly from: number,
    public readonly to: number,
    private readonly startX: number,
    private readonly startY: number,
    private readonly targetX: number,
    public readonly pipeY: number,
  ) {}

  advance(dt: number, body: WarpBody, index: number, events: WarpEvents): WarpResult {
    this.elapsed = Math.min(WARP_DURATION, this.elapsed + dt);
    const entry = levels[this.to].entryPipe;
    const h = body.height;
    if (this.elapsed < 0.28) {
      // Phase 1: a clean parabolic hop from the ground onto the pipe rim.
      const t = ease(this.elapsed / 0.28);
      body.x = this.startX + (this.targetX - this.startX) * t;
      body.y = this.startY + (this.pipeY - h - this.startY) * t - Math.sin((this.elapsed / 0.28) * Math.PI) * 54;
    } else if (this.elapsed < 0.70) {
      // Phase 2: sink into the pipe with the body clipped below the rim.
      const t = ease((this.elapsed - 0.28) / 0.42);
      body.x = this.targetX;
      body.y = this.pipeY - h + (h + 36) * t;
      if (!this.pipeSfx) { this.pipeSfx = true; events.onPipeSfx(); }
    } else if (this.elapsed < 0.98) {
      // Phase 3: the iris closes on the old world and opens inside the destination pipe.
      if (index !== this.to) { index = this.to; events.onWorldChange(index); }
      body.x = (entry?.x ?? 0) + ((entry?.width ?? 104) - 32) / 2;
      body.y = (entry?.y ?? 416) + 36;
      events.onSnap();
    } else {
      // Phase 4: rise out of the destination pipe, then hop onto the ground.
      const entryX = entry?.x ?? 0, entryY = entry?.y ?? 416, entryW = entry?.width ?? 104;
      const center = entryX + (entryW - 32) / 2;
      const local = (this.elapsed - 0.98) / 0.42;
      if (local < 0.45) {
        const rise = ease(local / 0.45);
        body.x = center;
        body.y = entryY + 36 + (entryY - h - (entryY + 36)) * rise;
      } else {
        const hop = ease((local - 0.45) / 0.55);
        const endX = entryX + entryW + 10;
        body.x = center + (endX - center) * hop;
        body.y = entryY - h + (levels[index].groundY - entryY) * hop - Math.sin(hop * Math.PI) * 22;
      }
    }
    body.grounded = false;
    if (this.elapsed < WARP_DURATION) return { index, finished: false };
    body.x = (entry?.x ?? 0) + (entry?.width ?? 104) + 10;
    body.y = levels[index].groundY - h;
    body.grounded = true;
    events.onSnap();
    return { index, finished: true };
  }
}
