interface DustMote {
  x: number;
  y: number;
  vx: number;
  vy: number;
  born: number;
  life: number;
  w: number;
  h: number;
  alpha: number;
  warm: boolean;
}

const BAND_TOP = 152;
const BAND_BOTTOM = 8;
const MOTE_CAP = 56;

/**
 * Cinematic ambient air-speed motes & ultra-delicate micro-breeze wisps across Youssif's vertical band:
 * drifts smoothly ahead of and behind him while running, and fades out completely when standing still.
 */
export class SpeedAirParticles {
  private motes: DustMote[] = [];
  private spawnTimer = 0;
  private energy = 0;
  private seed = 17;

  reset() {
    this.motes = [];
    this.spawnTimer = 0;
    this.energy = 0;
  }

  private nextRand(): number {
    this.seed = (this.seed * 1664525 + 1013904223) >>> 0;
    return this.seed / 4294967296;
  }

  private spawnMote(cameraX: number, viewWidth: number, groundY: number, playerVx: number, time: number): DustMote {
    const angle = this.nextRand() * Math.PI * 2;
    const speed = 5 + this.nextRand() * 11;
    const bandSpan = BAND_TOP - BAND_BOTTOM;
    const kindRoll = this.nextRand();
    const isWisp = kindRoll > 0.90;
    const isMicro = kindRoll < 0.24;
    const w = isWisp ? (this.nextRand() > 0.5 ? 4 : 3) : isMicro ? 1 : 2;
    const h = isWisp ? 1 : w;
    return {
      x: cameraX - 24 + this.nextRand() * (viewWidth + 48),
      y: groundY - BAND_BOTTOM - this.nextRand() * bandSpan,
      vx: Math.cos(angle) * speed - playerVx * (isWisp ? 0.14 : 0.06),
      vy: Math.sin(angle) * (speed * 0.72) - 0.8,
      born: time,
      life: isWisp ? 0.65 + this.nextRand() * 0.45 : 1.15 + this.nextRand() * 0.95,
      w,
      h,
      alpha: isWisp ? 0.22 + this.nextRand() * 0.16 : 0.26 + this.nextRand() * 0.24,
      warm: this.nextRand() > 0.7,
    };
  }

  updateAndDraw(
    ctx: CanvasRenderingContext2D,
    playerVx: number,
    cameraX: number,
    viewWidth: number,
    groundY: number,
    scale: number,
    dt: number,
    time: number,
  ) {
    const speedRatio = Math.min(1, Math.abs(playerVx) / 235);
    const rate = speedRatio > this.energy ? 6.8 : 5.4;
    this.energy += (speedRatio - this.energy) * (1 - Math.exp(-dt * rate));

    if (speedRatio > 0.08 && this.energy > 0.08) {
      this.spawnTimer += dt;
      const interval = 0.052 - this.energy * 0.032;
      while (this.spawnTimer >= interval && this.motes.length < MOTE_CAP) {
        this.spawnTimer -= interval;
        this.motes.push(this.spawnMote(cameraX, viewWidth, groundY, playerVx, time));
      }
    } else {
      this.spawnTimer = 0;
    }

    this.motes = this.motes.filter((m) => time - m.born < m.life);
    if (this.energy < 0.015 && speedRatio < 0.05) {
      this.motes = [];
      return;
    }
    if (!this.motes.length) return;

    const minX = cameraX - 40;
    const maxX = cameraX + viewWidth + 40;
    const span = viewWidth + 80;

    ctx.save();
    for (const m of this.motes) {
      const age = time - m.born;
      const t = Math.max(0, Math.min(1, age / m.life));
      const envelope = Math.sin(t * Math.PI) * this.energy;
      if (envelope <= 0.01) continue;
      let wx = m.x + m.vx * age;
      if (wx < minX) {
        m.x += span;
        wx += span;
      } else if (wx > maxX) {
        m.x -= span;
        wx -= span;
      }
      const drawX = Math.round((wx - cameraX) * scale);
      const drawY = Math.round((m.y + m.vy * age) * scale);
      ctx.globalAlpha = m.alpha * envelope;
      ctx.fillStyle = m.warm ? '#ECE6D8' : '#E2E5EB';
      ctx.fillRect(drawX, drawY, m.w, m.h);
    }
    ctx.restore();
  }
}
