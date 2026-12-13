interface DustMote {
  x: number;
  y: number;
  vx: number;
  vy: number;
  born: number;
  life: number;
  size: number;
  alpha: number;
}

/**
 * Classic subtle pale-ash drifting air motes around/behind Youssif's vertical silhouette (~1.25x character height):
 * spawns gently while running in varied slow directions and fades out smoothly when standing still.
 */
export class SpeedAirParticles {
  private motes: DustMote[] = [];
  private spawnTimer = 0;
  private energy = 0;
  private seed = 1;

  reset() {
    this.motes = [];
    this.spawnTimer = 0;
    this.energy = 0;
  }

  private nextRand(): number {
    this.seed = (this.seed * 1664525 + 1013904223) >>> 0;
    return this.seed / 4294967296;
  }

  updateAndDraw(
    ctx: CanvasRenderingContext2D,
    playerX: number,
    playerY: number,
    playerHeight: number,
    playerVx: number,
    cameraX: number,
    dt: number,
    time: number,
  ) {
    const speedRatio = Math.min(1, Math.abs(playerVx) / 235);
    const rate = speedRatio > this.energy ? 5.5 : 3.2;
    this.energy += (speedRatio - this.energy) * (1 - Math.exp(-dt * rate));

    if (this.energy > 0.14) {
      this.spawnTimer += dt;
      const interval = 0.095 - this.energy * 0.055;
      while (this.spawnTimer >= interval && this.motes.length < 34) {
        this.spawnTimer -= interval;
        const angle = this.nextRand() * Math.PI * 2;
        const speed = 7 + this.nextRand() * 14;
        const bandHeight = playerHeight * 1.28;
        this.motes.push({
          x: playerX + 16 + (this.nextRand() - 0.5) * 78 - Math.sign(playerVx || 1) * (14 + this.nextRand() * 26),
          y: playerY + playerHeight - 10 - this.nextRand() * bandHeight,
          vx: Math.cos(angle) * speed - (playerVx * 0.06),
          vy: Math.sin(angle) * speed - 4,
          born: time,
          life: 0.72 + this.nextRand() * 0.58,
          size: this.nextRand() > 0.68 ? 3 : 2,
          alpha: 0.28 + this.energy * 0.34,
        });
      }
    }

    this.motes = this.motes.filter((m) => time - m.born < m.life);
    if (!this.motes.length) return;

    ctx.save();
    for (const m of this.motes) {
      const age = time - m.born;
      const t = age / m.life;
      const fadeIn = Math.min(1, t / 0.16);
      const fadeOut = Math.max(0, 1 - Math.pow(t, 1.35));
      const drawX = Math.round(m.x + m.vx * age - cameraX);
      const drawY = Math.round(m.y + m.vy * age);
      ctx.globalAlpha = m.alpha * fadeIn * fadeOut * (0.25 + this.energy * 0.75);
      ctx.fillStyle = '#D9DDE3';
      ctx.fillRect(drawX, drawY, m.size, m.size);
    }
    ctx.restore();
  }
}
