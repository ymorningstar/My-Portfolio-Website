import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';
import { levels } from '../data/levels';
import { getTranslation } from '../data/i18n';
import type { Locale } from '../data/types';
import { audio } from './audio';
import { drawBiome } from './biomes';
import { loadCarAssets, loadGameAssets } from './assetLoader';
import { createPhysicsEngine, type PhysicsSnapshot } from './physics';
import { drawBlock, drawCharacter, drawCoin } from './sprites';
import { drawWorldEffects, pixelLabel } from './world-effects';

export interface GameInteraction {
  id: string;
  contentKey: string;
  kind: 'modal' | 'chess' | 'landmark';
}
interface GameCanvasProps {
  locale?: Locale;
  paused?: boolean;
  onInteraction?: (interaction: GameInteraction) => void;
  onFinale?: () => void;
  onWorldChange?: (index: number) => void;
  onJourneyStart?: () => void;
}
export interface GameCanvasHandle { teleport: (worldIndex: number) => void; setPaused: (paused: boolean) => void }
interface Camera { x: number; zoom: number; viewWidth: number }
interface Press { id: number; x: number; y: number; at: number; interaction: GameInteraction }
interface Spark { x: number; y: number; vx: number; vy: number; born: number; color: string; life: number }
interface Floater { x: number; y: number; text: string; born: number; life: number; color: string; note: boolean }
const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));
const WORLD_SCALE = 240 / 640;
const overlaps = (x: number, y: number, item: { x: number; y: number; width: number; height: number }, pad = 0) =>
  x >= item.x - pad && x <= item.x + item.width + pad && y >= item.y - pad && y <= item.y + item.height + pad;

function interactionAt(snapshot: PhysicsSnapshot, x: number, y: number): GameInteraction | null {
  const level = levels[snapshot.currentBiomeIndex];
  const chess = level.triggers.find((item) => item.kind === 'chess' && overlaps(x, y, item, 10));
  if (chess) return { id: chess.id, contentKey: chess.contentKey, kind: 'chess' };
  const modal = level.triggers.find((item) => item.kind === 'modal' && overlaps(x, y, item, 7));
  if (modal) return { id: modal.id, contentKey: modal.contentKey, kind: 'modal' };
  const landmark = level.landmarks.find((item) => item.kind === 'car' && overlaps(x, y, item, 5));
  if (landmark) return { id: landmark.id, contentKey: 'labelKey' in landmark ? landmark.labelKey : 'worlds.beyond.billboards.cars', kind: 'landmark' };
  return null;
}

const GameCanvas = forwardRef<GameCanvasHandle, GameCanvasProps>(function GameCanvas({ locale = 'en', paused = false, onInteraction, onFinale, onWorldChange, onJourneyStart }: GameCanvasProps, ref) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const engineRef = useRef<ReturnType<typeof createPhysicsEngine> | null>(null);
  const interactionRef = useRef(onInteraction);
  const finaleRef = useRef(onFinale);
  const worldChangeRef = useRef(onWorldChange);
  const journeyStartRef = useRef(onJourneyStart);
  const journeyFlagRef = useRef(false);
  const localeRef = useRef(locale);
  localeRef.current = locale;
  interactionRef.current = onInteraction;
  finaleRef.current = onFinale;
  worldChangeRef.current = onWorldChange;
  journeyStartRef.current = onJourneyStart;
  useImperativeHandle(ref, () => ({
    teleport: (worldIndex) => { journeyFlagRef.current = false; engineRef.current?.teleport(worldIndex); },
    setPaused: (nextPaused) => engineRef.current?.setPaused(nextPaused),
  }), []);

  useEffect(() => {
    const canvas = canvasRef.current;
    const frame = frameRef.current;
    if (!canvas || !frame) return;
    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) return;
    let width = 1;
    let height = 1;
    let zoom = 1;
    let raf = 0;
    let last = performance.now();
    let cameraX = 0;
    let elapsed = 0;
    let press: Press | null = null;
    let particles: Spark[] = [];
    let floaters: Floater[] = [];
    let previousWorld = 0;
    let lastNote = 0;
    const blockBounce = new Map<string, number>();
    let wasGrounded = true;
    let previousVy = 0;
    let previousDirection: -1 | 0 | 1 = 0;
    let directionSince = 0;
    const camera: Camera = { x: 0, zoom: 1, viewWidth: 1 };
    void loadGameAssets();
    const engine = createPhysicsEngine({
      onSfx: (name) => audio.playSfx(name),
      onWorldChange: (index) => { cameraX = levels[index]?.spawn.x ?? 0; audio.setWorldTrack(index); if (index === 4) void loadCarAssets(); worldChangeRef.current?.(index); },
      onFinale: () => finaleRef.current?.(),
    });
    engineRef.current = engine;
    engine.setPaused(paused);
    const resize = () => {
      const bounds = frame.getBoundingClientRect();
      width = Math.max(1, bounds.width);
      height = Math.max(1, bounds.height);
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      zoom = height / 240;
      camera.zoom = zoom;
      camera.viewWidth = width / (zoom * WORLD_SCALE);
      ctx.imageSmoothingEnabled = false;
    };
    const observer = new ResizeObserver(resize);
    observer.observe(frame);
    resize();
    const unbind = engine.bindControls(canvas);
    const keyUnlock = () => audio.unlock();
    window.addEventListener('keydown', keyUnlock, { once: true });
    const point = (event: PointerEvent) => {
      const bounds = canvas.getBoundingClientRect();
      return { x: cameraX + (event.clientX - bounds.left) / (zoom * WORLD_SCALE), y: (event.clientY - bounds.top) / (zoom * WORLD_SCALE) };
    };
    const pointerDown = (event: PointerEvent) => {
      audio.unlock();
      if ((event.pointerType === 'mouse' && event.button !== 0) || engine.getState().paused) return;
      const p = point(event);
      const interaction = interactionAt(engine.getState(), p.x, p.y);
      if (!interaction) return;
      press = { id: event.pointerId, x: event.clientX, y: event.clientY, at: performance.now(), interaction };
      frame.setPointerCapture(event.pointerId);
      event.preventDefault();
      event.stopPropagation();
    };
    const pointerUp = (event: PointerEvent) => {
      if (!press || press.id !== event.pointerId) return;
      const current = press;
      press = null;
      if (frame.hasPointerCapture(event.pointerId)) frame.releasePointerCapture(event.pointerId);
      const distance = Math.hypot(event.clientX - current.x, event.clientY - current.y);
      if (distance <= 16 && performance.now() - current.at < 700) interactionRef.current?.(current.interaction);
      event.preventDefault();
      event.stopPropagation();
    };
    const cancel = () => { press = null; };
    frame.addEventListener('pointerdown', pointerDown, true);
    frame.addEventListener('pointerup', pointerUp);
    frame.addEventListener('pointercancel', cancel);
    frame.addEventListener('lostpointercapture', cancel);

    const draw = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.1);
      last = now;
      elapsed += dt;
      engine.update(dt);
      const state = engine.getState();
      const level = levels[state.currentBiomeIndex];
      const t = getTranslation(localeRef.current);
      if (!journeyFlagRef.current && state.player.x > level.spawn.x + 4) { journeyFlagRef.current = true; journeyStartRef.current?.(); }
      const target = clamp(state.player.x + 16 - camera.viewWidth * 0.36, 0, Math.max(0, level.width - camera.viewWidth));
      cameraX += (target - cameraX) * (1 - Math.exp(-dt * 8));
      camera.x = cameraX;
      const dpr = canvas.width / width;
      ctx.setTransform(dpr * zoom, 0, 0, dpr * zoom, 0, 0);
      ctx.imageSmoothingEnabled = false;
      ctx.save();
      ctx.scale(WORLD_SCALE, WORLD_SCALE);
      drawBiome(ctx, level, cameraX, camera.viewWidth, 640, elapsed, state.flagpole.progress);
      drawWorldEffects(ctx, level, cameraX, camera.viewWidth, elapsed, state.player.x, state.usedBlockIds, localeRef.current);
      for (const block of level.blocks) {
        const x = block.x - cameraX;
        if (x + block.width < -50 || x > camera.viewWidth + 50) continue;
        const used = state.usedBlockIds.includes(block.id);
        if (block.kind === 'coin') { if (!used) drawCoin(ctx, x, block.y, block.width, elapsed, level.id === 'underground'); }
        else {
          // Squash-pop: fast overshoot hop, then settle back onto the row.
          const hitAt = blockBounce.get(block.id);
          let hop = 0;
          if (hitAt !== undefined) {
            const t = (elapsed - hitAt) / 0.38;
            if (t < 1) hop = -Math.sin(t * Math.PI) * (1 - t) * 14;
            else blockBounce.delete(block.id);
          }
          drawBlock(ctx, used ? 'used' : block.kind, x, block.y + hop, block.width, elapsed, level.id === 'underground');
        }
      }
      // Landing dust: impact strength scales with fall speed, never with art size.
      if (!wasGrounded && state.player.grounded && previousVy > 240) {
        for (let i = 0; i < 6; i++) particles.push({ x: state.player.x + 16 + (i - 2.5) * 7, y: state.player.y + state.player.height - 3, vx: (i - 2.5) * 26, vy: -16 - (i % 3) * 9, born: elapsed, color: '#E8E2D4', life: 0.45 });
      }
      wasGrounded = state.player.grounded;
      previousVy = state.player.vy;
      const newParticles = state.particles;
      for (const particle of newParticles) {
        if (particle.kind === 'firework') {
          const colors = ['#FDE68A', '#7DD3FC', '#F4C95D', '#FFF4C2', '#F472B6', '#A5F3FC', '#FDBA74'];
          for (let i = 0; i < 24; i++) {
            const angle = i / 24 * Math.PI * 2;
            const speed = 35 + (i % 5) * 15;
            particles.push({ x: particle.x, y: particle.y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, born: elapsed, color: colors[i % colors.length] ?? '#FFF4C2', life: 1.2 });
          }
        } else if (particle.kind === 'coin') {
          for (let i = 0; i < 7; i++) particles.push({ x: particle.x, y: particle.y, vx: (i - 3) * 19, vy: -80 - (i % 3) * 20, born: elapsed, color: '#FFD75A', life: 0.65 });
        } else if (particle.kind === 'block-bounce') {
          if (particle.blockId) blockBounce.set(particle.blockId, elapsed);
          if (particle.contentKey?.startsWith('stats.')) {
            const key = particle.contentKey.slice(6) as keyof typeof t.stats;
            floaters.push({ x: particle.x + 24, y: particle.y - 14, text: t.stats[key], born: elapsed, life: 2.3, color: '#FFF4C2', note: false });
          }
        }
      }
      // Violin performance: pixel notes drift upward from the instrument.
      if (state.isPlayingViolin && elapsed - lastNote > 0.5) {
        lastNote = elapsed;
        floaters.push({ x: state.player.x + 14, y: state.player.y - 6, text: Math.floor(elapsed * 2) % 2 ? '♫' : '♪', born: elapsed, life: 2.6, color: '#F7D7A0', note: true });
      }
      floaters = floaters.filter((item) => elapsed - item.born < item.life);
      for (const item of floaters) {
        const age = elapsed - item.born;
        if (item.note) {
          const x = item.x - cameraX + Math.sin(age * 3 + item.born) * 7;
          const y = item.y - age * 24;
          const grow = Math.min(age / 0.25, 1);
          ctx.globalAlpha = Math.min(age / 0.2, 1) * clamp((item.life - age) / 0.8, 0, 1);
          ctx.font = `${14 + 8 * grow}px "Instrument Serif", "Amiri", serif`;
          ctx.textAlign = 'center';
          ctx.fillStyle = item.color;
          ctx.fillText(item.text, Math.round(x), Math.round(y));
          ctx.globalAlpha = 1;
        } else {
          const rise = 52 * (1 - Math.pow(1 - Math.min(age / 0.45, 1), 3));
          const alpha = clamp((item.life - age) / 0.55, 0, 1);
          pixelLabel(ctx, item.text, item.x - cameraX, item.y - rise, item.color, 8, localeRef.current, alpha);
        }
      }
      ctx.restore();
      // Barely-there hold ripple: instant response on press, soft breathing pulse.
      if (state.direction !== 0 && !state.paused) {
        if (previousDirection === 0) directionSince = elapsed;
        const grow = 1 - Math.pow(1 - Math.min((elapsed - directionSince) / 0.22, 1), 3);
        const radius = (20 + 22 * grow) * (1 + 0.05 * Math.sin(elapsed * 5.5));
        const cx = state.direction > 0 ? width / zoom - 32 : 32;
        const cy = 240 * 0.74;
        const pulse = ctx.createRadialGradient(cx, cy, 0, cx, cy, radius);
        const alpha = Math.max(0.02, 0.06 + 0.025 * Math.sin(elapsed * 5.5));
        pulse.addColorStop(0, `rgba(255, 244, 194, ${alpha})`);
        pulse.addColorStop(1, 'rgba(255, 244, 194, 0)');
        ctx.fillStyle = pulse;
        ctx.fillRect(cx - radius, cy - radius, radius * 2, radius * 2);
      }
      previousDirection = state.direction;
      particles = particles.filter((p) => elapsed - p.born < p.life);
      for (const p of particles) {
        const age = elapsed - p.born;
        ctx.globalAlpha = 1 - age / p.life;
        const size = p.life > 1 ? 4 : 3;
        ctx.fillStyle = p.color;
        ctx.fillRect(Math.round((p.x + p.vx * age - cameraX) * WORLD_SCALE), Math.round((p.y + p.vy * age + 90 * age * age) * WORLD_SCALE), size, size);
      }
      ctx.globalAlpha = 1;
      const playerCenter = (state.player.x + state.player.width / 2 - cameraX) * WORLD_SCALE;
      const playerBottom = (state.player.y + state.player.height) * WORLD_SCALE;
      // Shadow hugs the actual support surface (blocks included), not always the ground.
      ctx.fillStyle = '#10121855';
      ctx.fillRect(Math.round(playerCenter - 14), Math.round(playerBottom - 2), 28, 3);
      drawCharacter(ctx, state.animation, playerCenter, playerBottom, state.player.facing, elapsed, state.player.grounded);
      if (state.pipeWarp) {
        ctx.fillStyle = '#071018';
        ctx.globalAlpha = Math.max(0, 1 - Math.abs(state.pipeWarp.progress - 0.5) * 5);
        ctx.fillRect(0, 0, camera.viewWidth * WORLD_SCALE, 240);
        ctx.globalAlpha = 1;
      }
      if (previousWorld !== state.currentBiomeIndex) { previousWorld = state.currentBiomeIndex; particles = []; floaters = []; }
      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(raf);
      observer.disconnect();
      unbind();
      engineRef.current = null;
      window.removeEventListener('keydown', keyUnlock);
      frame.removeEventListener('pointerdown', pointerDown, true);
      frame.removeEventListener('pointerup', pointerUp);
      frame.removeEventListener('pointercancel', cancel);
      frame.removeEventListener('lostpointercapture', cancel);
    };
  }, []);

  useEffect(() => { audio.setWorldTrack(0); }, []);
  useEffect(() => { engineRef.current?.setPaused(paused); }, [paused]);

  return (
    <div ref={frameRef} className="game-frame" dir="ltr">
      <canvas ref={canvasRef} className="game-canvas" dir="ltr" role="img" aria-label="Youssif Morningstar interactive pixel portfolio" />
    </div>
  );
});

export default GameCanvas;
