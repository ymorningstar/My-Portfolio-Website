type Ctx = CanvasRenderingContext2D;
type Shape = 'rect' | 'square' | 'diamond' | 'sparkle' | 'ribbon';

interface ConfettiPiece {
  x: number;
  y: number;
  vx: number;
  vy: number;
  w: number;
  h: number;
  color: string;
  shade: string;
  shape: Shape;
  phase: number;
  spin: number;
  swayFreq: number;
  swayAmp: number;
  drag: number;
  gravity: number;
  age: number;
  life: number;
  glint: boolean;
}

const COLORS: readonly { fill: string; shade: string }[] = [
  { fill: '#FFD84D', shade: '#C98A1A' }, // Gold
  { fill: '#FF5263', shade: '#B52436' }, // Crimson
  { fill: '#4EE2FF', shade: '#1D8EB8' }, // Electric Cyan
  { fill: '#4ADE80', shade: '#1E8A4C' }, // Emerald
  { fill: '#C084FC', shade: '#7E3CC2' }, // Lavender
  { fill: '#FF9E64', shade: '#C25B28' }, // Apricot Sunset
  { fill: '#FFF8E7', shade: '#D4C29A' }, // Warm Ivory
];

const SHAPES: readonly Shape[] = ['rect', 'rect', 'ribbon', 'ribbon', 'square', 'diamond', 'sparkle'];

const rand = (min: number, max: number) => min + Math.random() * (max - min);
const pick = <T,>(arr: readonly T[]): T => arr[Math.floor(Math.random() * arr.length)]!;

/**
 * Handcrafted Vanilla 8-bit Pixel Confetti Engine rendered on the crisp 240p integer grid:
 * - Tri-vector celebratory bursts (dual side-cannons + high center fountain arc)
 * - Curling animated 2-segment pixel ribbons, tumbling rectangles, crisp diamonds,
 *   and morphing `+`/`×` golden pixel sparkles with metallic specular glints
 * - 1px contrast drop-shadow so bright confetti pops cleanly against both sunrise & twilight skies
 * - Totally independent per-particle physics (zero synchronized wave rows!)
 */
export class PixelConfettiSystem {
  private pieces: ConfettiPiece[] = [];
  private sprinkleActive = false;
  private sprinkleAccum = 0;

  /** Fires a jubilant dual side-cannon + upper-fountain confetti burst (Flagpole, Chess Solve, 77/77 Coins). */
  burst(viewW: number, viewH = 240, countPerSide = 60) {
    const safeW = Math.max(110, viewW);
    const mobileScale = safeW < 180 ? 0.72 : 1;

    // 1. Dual angled side-cannons (left & right edges)
    for (let side = 0; side < 2; side++) {
      const fromLeft = side === 0;
      for (let i = 0; i < countPerSide; i++) {
        const shape = pick(SHAPES);
        const swatch = shape === 'sparkle'
          ? (Math.random() > 0.35 ? COLORS[0] : COLORS[6])
          : pick(COLORS);
        const angle = fromLeft ? rand(-1.28, -0.32) : rand(-Math.PI + 0.32, -Math.PI + 1.28);
        const power = rand(145, 325) * mobileScale;
        const isBig = Math.random() > 0.56;
        this.pieces.push({
          x: fromLeft ? rand(-4, 12) : rand(safeW - 12, safeW + 4),
          y: rand(viewH * 0.38, viewH * 0.76),
          vx: Math.cos(angle) * power,
          vy: Math.sin(angle) * power - rand(22, 72),
          w: shape === 'rect' ? (isBig ? 4 : 3) : shape === 'ribbon' ? 2 : shape === 'square' ? (isBig ? 3 : 2) : 3,
          h: shape === 'ribbon' ? (isBig ? 5 : 4) : shape === 'rect' ? 2 : shape === 'square' ? (isBig ? 3 : 2) : 3,
          color: swatch.fill,
          shade: swatch.shade,
          shape,
          phase: rand(0, Math.PI * 2),
          spin: rand(4.5, 11.8) * (Math.random() > 0.5 ? 1 : -1),
          swayFreq: rand(2.0, 4.9),
          swayAmp: rand(10, 26),
          drag: rand(1.15, 2.05),
          gravity: rand(52, 98),
          age: 0,
          life: rand(3.5, 5.8),
          glint: Math.random() > 0.45,
        });
      }
    }

    // 2. Subtle high-center celebratory fountain arc so the crown of the sky sparkles immediately
    const crownCount = Math.round(countPerSide * 0.36);
    for (let i = 0; i < crownCount; i++) {
      const shape = Math.random() > 0.42 ? 'sparkle' : pick(SHAPES);
      const swatch = shape === 'sparkle' ? COLORS[0] : pick(COLORS);
      const angle = rand(-Math.PI * 0.84, -Math.PI * 0.16);
      const power = rand(80, 175) * mobileScale;
      this.pieces.push({
        x: rand(safeW * 0.28, safeW * 0.72),
        y: rand(viewH * 0.22, viewH * 0.42),
        vx: Math.cos(angle) * power,
        vy: Math.sin(angle) * power - rand(15, 45),
        w: shape === 'rect' ? 3 : 2,
        h: shape === 'ribbon' ? 4 : 2,
        color: swatch.fill,
        shade: swatch.shade,
        shape,
        phase: rand(0, Math.PI * 2),
        spin: rand(5.2, 12.2) * (Math.random() > 0.5 ? 1 : -1),
        swayFreq: rand(2.2, 5.0),
        swayAmp: rand(8, 20),
        drag: rand(1.0, 1.8),
        gravity: rand(42, 82),
        age: 0,
        life: rand(3.0, 5.0),
        glint: true,
      });
    }

    if (this.pieces.length > 320) this.pieces = this.pieces.slice(-320);
  }

  /** Enables or disables the gentle, totally randomized Finale sprinkle. */
  setSprinkle(active: boolean) {
    this.sprinkleActive = active;
  }

  clear() {
    this.pieces = [];
    this.sprinkleActive = false;
    this.sprinkleAccum = 0;
  }

  update(dt: number, viewW: number, viewH = 240) {
    if (this.sprinkleActive && viewW > 20) {
      // Spawn independent random single confetti pieces (never synchronized rows)
      this.sprinkleAccum += dt * (viewW < 180 ? 11 : 20);
      while (this.sprinkleAccum >= 1) {
        this.sprinkleAccum -= 1;
        if (this.pieces.length >= 180) break;
        const shape = pick(SHAPES);
        const swatch = shape === 'sparkle' ? COLORS[0] : pick(COLORS);
        this.pieces.push({
          x: rand(-6, viewW + 6),
          y: rand(-16, -4),
          vx: rand(-15, 15),
          vy: rand(16, 42),
          w: shape === 'rect' ? (Math.random() > 0.5 ? 4 : 3) : 2,
          h: shape === 'ribbon' ? 4 : 2,
          color: swatch.fill,
          shade: swatch.shade,
          shape,
          phase: rand(0, Math.PI * 2),
          spin: rand(3.2, 8.8) * (Math.random() > 0.5 ? 1 : -1),
          swayFreq: rand(1.7, 4.4),
          swayAmp: rand(10, 26),
          drag: 0.45,
          gravity: rand(9, 21),
          age: 0,
          life: rand(5.4, 8.8),
          glint: Math.random() > 0.55,
        });
      }
    }

    for (const p of this.pieces) {
      p.age += dt;
      const damp = Math.exp(-p.drag * dt);
      p.vx *= damp;
      // Aerodynamic paper-leaf flutter slows vertical fall when piece tilts flat
      const flutterLift = Math.abs(Math.cos(p.phase)) * 12;
      p.vy = Math.min(78, p.vy * (p.vy < 0 ? damp : 1) + Math.max(8, p.gravity - flutterLift) * dt);
      p.x += (p.vx + Math.sin(p.age * p.swayFreq + p.phase) * p.swayAmp) * dt;
      p.y += p.vy * dt;
      p.phase += p.spin * dt;
    }

    this.pieces = this.pieces.filter((p) => p.age < p.life && p.y < viewH + 18);
  }

  /** Renders crisp integer-pixel shapes with subtle drop-shadows & metallic specular glints. */
  draw(ctx: Ctx) {
    if (!this.pieces.length) return;
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    for (const p of this.pieces) {
      const fadeOut = p.age > p.life - 0.75 ? Math.max(0, (p.life - p.age) / 0.75) : 1;
      const rx = Math.round(p.x);
      const ry = Math.round(p.y);
      const flip = Math.cos(p.phase);
      const absFlip = Math.abs(flip);
      const isBackface = flip < 0;
      const isGlinting = p.glint && absFlip > 0.92;
      const mainColor = isGlinting ? '#FFFDF5' : isBackface ? p.shade : p.color;

      if (p.shape === 'rect') {
        const rw = Math.max(1, Math.round(p.w * (0.35 + 0.65 * absFlip)));
        const rh = Math.max(1, Math.round(p.h * (0.45 + 0.55 * Math.abs(Math.sin(p.phase)))));
        const lx = rx - Math.floor(rw / 2);
        const ly = ry - Math.floor(rh / 2);
        ctx.globalAlpha = fadeOut * 0.34;
        ctx.fillStyle = '#0A0D18';
        ctx.fillRect(lx + 1, ly + 1, rw, rh);
        ctx.globalAlpha = fadeOut;
        ctx.fillStyle = mainColor;
        ctx.fillRect(lx, ly, rw, rh);
      } else if (p.shape === 'ribbon') {
        // Animated curling 2-segment pixel streamer!
        const bend = Math.round(Math.sin(p.phase) * 1.4);
        const segH = Math.max(2, Math.floor(p.h / 2));
        ctx.globalAlpha = fadeOut * 0.32;
        ctx.fillStyle = '#0A0D18';
        ctx.fillRect(rx + 1, ry - segH + 1, 2, segH);
        ctx.fillRect(rx + bend + 1, ry + 1, 2, segH);
        ctx.globalAlpha = fadeOut;
        ctx.fillStyle = mainColor;
        ctx.fillRect(rx, ry - segH, 2, segH);
        ctx.fillStyle = isBackface ? p.color : p.shade;
        ctx.fillRect(rx + bend, ry, 2, segH);
      } else if (p.shape === 'square') {
        const s = absFlip > 0.35 ? p.w : Math.max(1, p.w - 1);
        ctx.globalAlpha = fadeOut;
        ctx.fillStyle = mainColor;
        ctx.fillRect(rx - Math.floor(s / 2), ry - Math.floor(s / 2), s, s);
      } else if (p.shape === 'diamond') {
        ctx.globalAlpha = fadeOut * 0.32;
        ctx.fillStyle = '#0A0D18';
        ctx.fillRect(rx + 1, ry, 1, 3);
        ctx.fillRect(rx, ry + 1, 3, 1);
        ctx.globalAlpha = fadeOut;
        ctx.fillStyle = mainColor;
        ctx.fillRect(rx, ry - 1, 1, 3);
        ctx.fillRect(rx - 1, ry, 3, 1);
        if (isGlinting) {
          ctx.fillStyle = '#FFFDF5';
          ctx.fillRect(rx, ry, 1, 1);
        }
      } else {
        // Twinkling 8-bit star morphing smoothly between crisp `+` and `×`
        const twinkle = 0.55 + 0.45 * absFlip;
        ctx.globalAlpha = fadeOut * twinkle;
        ctx.fillStyle = p.color;
        if (Math.sin(p.phase * 0.65) >= 0) {
          const arm = twinkle > 0.78 ? 2 : 1;
          ctx.fillRect(rx - arm, ry, arm * 2 + 1, 1);
          ctx.fillRect(rx, ry - arm, 1, arm * 2 + 1);
        } else {
          ctx.fillRect(rx - 1, ry - 1, 1, 1);
          ctx.fillRect(rx + 1, ry - 1, 1, 1);
          ctx.fillRect(rx - 1, ry + 1, 1, 1);
          ctx.fillRect(rx + 1, ry + 1, 1, 1);
        }
        ctx.fillStyle = '#FFFDF5';
        ctx.fillRect(rx, ry, 1, 1);
      }
    }
    ctx.restore();
  }
}
