import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';
import { levels } from '../data/levels';
import { getTranslation } from '../data/i18n';
import type { Locale } from '../data/types';
import { audio } from './audio';
import { drawBiome } from './biomes';
import { loadCarAssets } from './assetLoader';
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
  ready?: boolean;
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

const GameCanvas = forwardRef<GameCanvasHandle, GameCanvasProps>(function GameCanvas({ locale = 'en', paused = false, ready = false, onInteraction, onFinale, onWorldChange, onJourneyStart }: GameCanvasProps, ref) {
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
    if (!ready) return;
    const canvas = canvasRef.current;
    const frame = frameRef.current;
    if (!canvas || !frame) return;
    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) return;
    let width = 1; let height = 1; let zoom = 1;
    let raf = 0;
    let last = performance.now();
    let cameraX = 0; let cameraVelocity = 0; let lookAhead = 0;
    let elapsed = 0;
    let press: Press | null = null;
    let particles: Spark[] = [];
    let floaters: Floater[] = [];
    let previousWorld = 0;
    let lastNote = 0;
    let lastParticleId = 0;
    let squash = 1;
    let stepTimer = 0;
    const blockBounce = new Map<string, number>();
    let wasGrounded = true; let previousVy = 0;
    let previousDirection: -1 | 0 | 1 = 0; let directionSince = 0;
    const camera: Camera = { x: 0, zoom: 1, viewWidth: 1 };
    const engine = createPhysicsEngine({
      onSfx: (name) => audio.playSfx(name),
      onWorldChange: (index) => {
        cameraX = levels[index]?.entryPipe ? 0 : levels[index]?.spawn.x ?? 0;
        cameraVelocity = 0;
        lookAhead = 0;
        audio.setWorldTrack(index);
        if (index === 4) void loadCarAssets();
        worldChangeRef.current?.(index);
      },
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
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      elapsed += dt;
      engine.update(dt);
      const state = engine.getState();
      const level = levels[state.currentBiomeIndex];
      const t = getTranslation(localeRef.current);
      if (!journeyFlagRef.current && state.player.x > level.spawn.x + 4) { journeyFlagRef.current = true; journeyStartRef.current?.(); }
      // Critically damped follow with a soft directional look-ahead: no lag spikes, no jitter.
      lookAhead += (state.direction * 46 - lookAhead) * (1 - Math.exp(-dt * 3.2));
      const target = clamp(state.player.x + 16 + lookAhead - camera.viewWidth * 0.36, 0, Math.max(0, level.width - camera.viewWidth));
      const omega = 9;
      cameraVelocity += (-2 * omega * cameraVelocity - omega * omega * (cameraX - target)) * dt;
      cameraX += cameraVelocity * dt;
      const limit = Math.max(0, level.width - camera.viewWidth);
      if (cameraX < 0 || cameraX > limit) { cameraX = clamp(cameraX, 0, limit); cameraVelocity = 0; }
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
        if (x + block.width < -220 || x > camera.viewWidth + 220) continue;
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
      // Landing juice: soft dust scaled by fall speed, plus a subtle anchored squash.
      if (!wasGrounded && state.player.grounded && previousVy > 240) {
        const strength = Math.min(1, previousVy / 760);
        squash = 1 - 0.055 * strength;
        const count = 4 + Math.round(strength * 4);
        for (let i = 0; i < count; i++) {
          const spread = (i - (count - 1) / 2) * 6;
          particles.push({ x: state.player.x + 16 + spread, y: state.player.y + state.player.height - 3, vx: spread * 3.4, vy: -12 - (i % 3) * 8, born: elapsed, color: '#E8E2D4', life: 0.4 + (i % 2) * 0.08 });
        }
      }
      // Takeoff stretch: the same feet-anchored sprite, momentarily tall and narrow.
      if (wasGrounded && !state.player.grounded && state.player.vy < 0) squash = 1.045;
      squash += (1 - squash) * (1 - Math.exp(-dt * 15));
      // Rhythmic footstep puffs while running; tied to ground speed, not frame rate.
      const speedRatio = Math.abs(state.player.vx) / 235;
      if (state.player.grounded && speedRatio > 0.25) {
        stepTimer += dt * (0.7 + speedRatio * 1.3);
        if (stepTimer > 0.24) {
          stepTimer = 0;
          particles.push({ x: state.player.x + 16 - state.player.facing * 12, y: state.player.y + state.player.height - 2, vx: -state.player.facing * 20, vy: -14, born: elapsed, color: '#E4DECF', life: 0.28 });
        }
      } else stepTimer = 0.24;
      wasGrounded = state.player.grounded;
      previousVy = state.player.vy;
      const newParticles = state.particles;
      for (const particle of newParticles) {
        if (particle.id <= lastParticleId) continue;
        lastParticleId = particle.id;
        if (particle.kind === 'firework') {
          const colors = ['#FDE68A', '#7DD3FC', '#F4C95D', '#FFF4C2', '#F472B6', '#A5F3FC', '#FDBA74'];
          for (let i = 0; i < 24; i++) {
            const angle = i / 24 * Math.PI * 2;
            const speed = 35 + (i % 5) * 15;
            particles.push({ x: particle.x, y: particle.y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, born: elapsed, color: colors[i % colors.length] ?? '#FFF4C2', life: 1.2 });
          }
        } else if (particle.kind === 'coin') {
          for (let i = 0; i < 7; i++) particles.push({ x: particle.x, y: particle.y, vx: (i - 3) * 19, vy: -80 - (i % 3) * 20, born: elapsed, color: '#FFD75A', life: 0.65 });
          const key = particle.contentKey;
          const text = key?.startsWith('stats.')
            ? t.stats[key.slice(6) as keyof typeof t.stats]
            : key?.startsWith('langs.')
              ? t.langs[key.slice(6) as keyof typeof t.langs]
              : (key && t.popups[key as keyof typeof t.popups]) || t.popups.coin;
          floaters.push({ x: particle.x, y: particle.y - 14, text, born: elapsed, life: 2.1, color: '#FFF4C2', note: false });
        } else if (particle.kind === 'block-bounce') {
          if (particle.blockId) blockBounce.set(particle.blockId, elapsed);
        }
      }
      // Violin performance: pixel notes drift upward from the instrument.
      if (state.isPlayingViolin && elapsed - lastNote > 0.5) {
        lastNote = elapsed;
        floaters.push({ x: state.player.x + 14, y: state.player.y - 6, text: 'note', born: elapsed, life: 2.6, color: '#F7D7A0', note: true });
      }
      floaters = floaters.filter((item) => elapsed - item.born < item.life);
      for (const item of floaters) {
        const age = elapsed - item.born;
        if (item.note) {
          const x = item.x - cameraX + Math.sin(age * 3 + item.born) * 7;
          const y = item.y - age * 24;
          const grow = Math.min(age / 0.25, 1);
          ctx.globalAlpha = Math.min(age / 0.2, 1) * clamp((item.life - age) / 0.8, 0, 1);
          ctx.fillStyle = item.color;
          // Pixel eighth-note, kept as geometry rather than a Unicode glyph.
          ctx.fillRect(Math.round(x + 3 * grow), Math.round(y - 13 * grow), Math.max(2, Math.round(3 * grow)), Math.round(14 * grow));
          ctx.fillRect(Math.round(x + 6 * grow), Math.round(y - 13 * grow), Math.round(7 * grow), Math.max(2, Math.round(3 * grow)));
          ctx.fillRect(Math.round(x), Math.round(y - 2 * grow), Math.round(8 * grow), Math.round(4 * grow));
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
      const warp = state.pipeWarp;
      const clipped = Boolean(warp?.clip);
      if (clipped && warp) {
        ctx.save();
        ctx.beginPath();
        ctx.rect(0, 0, camera.viewWidth * WORLD_SCALE, warp.pipeTopY * WORLD_SCALE);
        ctx.clip();
      }
      drawCharacter(ctx, state.animation, playerCenter, playerBottom, state.player.facing, elapsed, state.player.grounded, squash);
      if (clipped) ctx.restore();
      if (warp?.phase === 'wipe') {
        const t = Math.min(1, Math.max(0, (warp.progress * 1.4 - 0.70) / 0.28));
        const radius = Math.max(1, Math.hypot(width / zoom, 240) * Math.abs(t * 2 - 1));
        const cx = playerCenter;
        const cy = 240 * 0.62;
        ctx.fillStyle = '#071018';
        ctx.beginPath();
        ctx.rect(0, 0, camera.viewWidth * WORLD_SCALE, 240);
        ctx.arc(cx, cy, radius, 0, Math.PI * 2);
        ctx.fill('evenodd');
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
  }, [ready]);

  useEffect(() => { audio.setWorldTrack(0); }, []);
  useEffect(() => { engineRef.current?.setPaused(paused); }, [paused]);

  return (
    <div ref={frameRef} className="game-frame" dir="ltr">
      <canvas ref={canvasRef} className="game-canvas" dir="ltr" role="img" aria-label="Youssif Morningstar interactive pixel portfolio" />
    </div>
  );
});

export default GameCanvas;
