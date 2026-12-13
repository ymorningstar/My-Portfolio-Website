import { forwardRef, useEffect, useImperativeHandle, useRef, useState, type RefObject } from 'react';
import { levels, TOTAL_COINS } from '../data/levels';
import { exhibitAt, type Exhibit } from '../data/exhibits';
import { getTranslation } from '../data/i18n';
import type { Locale } from '../data/types';
import Icon from '../components/Icon';
import type { SecretId } from '../components/SecretToast';
import { audio } from './audio';
import { drawBiome } from './biomes';
import { FINALE_PLAZA_X } from './biome-details';
import { PixelConfettiSystem } from './confetti';
import { loadCarAssets, loadWorldExtras, type ExtraWorldId } from './assetLoader';
import { createPhysicsEngine } from './physics';
import { drawBlock, drawCharacter, drawCoin } from './sprites';
import { drawWorldEffects } from './world-effects';
import { chestHitAt, crtHitAt, drawFloaters, drawParticles, interactionAt, raycastGroundY, type Floater, type GameInteraction, type Spark } from './effects-render';
import { LivingWorldController } from './living-worlds';

export type { GameInteraction };
interface GameCanvasProps {
  locale?: Locale;
  paused?: boolean;
  ready?: boolean;
  chessOpen?: boolean;
  finaleAnchorRef?: RefObject<HTMLDivElement | null>;
  progressBarRef?: RefObject<HTMLDivElement | null>;
  onInteraction?: (interaction: GameInteraction) => void;
  onChessWalkAway?: () => void;
  onFinale?: () => void;
  onWorldChange?: (index: number) => void;
  onCoinsChange?: (coins: number) => void;
  onJourneyStart?: () => void;
  onSecret?: (secret: SecretId) => void;
  onToggleCrt?: () => void;
}
export interface GameCanvasHandle {
  teleport: (worldIndex: number) => void;
  warpToFinale: () => void;
  fireConfetti: () => void;
  setPaused: (paused: boolean) => void;
}
interface Camera { x: number; zoom: number; viewWidth: number }
interface Press { id: number; x: number; y: number; wx: number; wy: number; at: number; kind: 'chess' | 'chest' | 'living' | 'crt'; interaction?: GameInteraction }
const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));
const WORLD_SCALE = 240 / 640;
const EXTRA_WORLD_ORDER: readonly ExtraWorldId[] = ['origin', 'engine-room', 'underground', 'showcase', 'beyond'];

const GameCanvas = forwardRef<GameCanvasHandle, GameCanvasProps>(function GameCanvas({ locale = 'en', paused = false, ready = false, chessOpen = false, finaleAnchorRef, progressBarRef, onInteraction, onChessWalkAway, onFinale, onWorldChange, onCoinsChange, onJourneyStart, onSecret, onToggleCrt }: GameCanvasProps, ref) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const gateRef = useRef<HTMLDivElement>(null);
  const engineRef = useRef<ReturnType<typeof createPhysicsEngine> | null>(null);
  const chestResetRef = useRef<(() => void) | null>(null);
  const confettiBurstRef = useRef<(() => void) | null>(null);
  const [gate, setGate] = useState<Exhibit | null>(null);
  const [gateActive, setGateActive] = useState(false);
  const cbRef = useRef({ onInteraction, onChessWalkAway, onFinale, onWorldChange, onCoinsChange, onJourneyStart, onSecret, onToggleCrt });
  cbRef.current = { onInteraction, onChessWalkAway, onFinale, onWorldChange, onCoinsChange, onJourneyStart, onSecret, onToggleCrt };
  const journeyFlagRef = useRef(false);
  const cameraWarpRef = useRef(false);
  const localeRef = useRef(locale);
  const chessOpenRef = useRef(chessOpen);
  const finaleAnchorPropRef = useRef(finaleAnchorRef);
  const progressBarPropRef = useRef(progressBarRef);
  localeRef.current = locale;
  chessOpenRef.current = chessOpen;
  finaleAnchorPropRef.current = finaleAnchorRef;
  progressBarPropRef.current = progressBarRef;

  useImperativeHandle(ref, () => ({
    teleport: (worldIndex) => {
      journeyFlagRef.current = false;
      cameraWarpRef.current = true;
      if (worldIndex === 0) {
        chestResetRef.current?.();
        engineRef.current?.resetRun();
      } else {
        engineRef.current?.teleport(worldIndex);
      }
    },
    warpToFinale: () => {
      journeyFlagRef.current = true;
      cameraWarpRef.current = true;
      engineRef.current?.warpToFinale();
      void loadCarAssets();
    },
    fireConfetti: () => {
      confettiBurstRef.current?.();
    },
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
    let lastGateId = '';
    let lastGateActive = false;
    let wasCelebrating = false;
    let lastParticleId = 0;
    let lastNote = 0;
    let squash = 1;
    let stepTimer = 0;
    let chestOpened = false;
    let chestOpenProgress = 0;
    let langOneUpPlayed = false;
    let allCoinsCelebrated = false;
    let lastCoins = 0;
    let violinVinePlayed = false;
    const towerSfxPlayed = new Set<string>();
    let garageSfxPlayed = false;
    const blockBounce = new Map<string, number>();
    let wasGrounded = true; let previousVy = 0;
    let previousDirection: -1 | 0 | 1 = 0; let directionSince = 0;
    const camera: Camera = { x: 0, zoom: 1, viewWidth: 1 };

    const confetti = new PixelConfettiSystem();
    chestResetRef.current = () => {
      chestOpened = false;
      chestOpenProgress = 0;
      langOneUpPlayed = false;
      allCoinsCelebrated = false;
      lastCoins = 0;
      cbRef.current.onCoinsChange?.(0);
      violinVinePlayed = false;
      towerSfxPlayed.clear();
      garageSfxPlayed = false;
      living.reset();
      confetti.clear();
    };
    confettiBurstRef.current = () => {
      confetti.burst(width / Math.max(zoom, 0.1), 240, 62);
      audio.playSfx('fireworks');
    };

    const openChest = (chestX: number, chestY: number, chestW: number) => {
      if (chestOpened) return;
      chestOpened = true;
      audio.playSfx('powerup-appears');
      cbRef.current.onSecret?.('hacker');
      const cx = chestX + chestW / 2;
      const cy = chestY + 20;
      const colors = ['#FFF8DC', '#FFE38E', '#FFD25A', '#F5B841', '#A7F3D0'];
      for (let i = 0; i < 22; i++) {
        const angle = -Math.PI * 0.92 + (i / 21) * Math.PI * 0.84;
        const speed = 55 + (i % 5) * 22;
        particles.push({
          x: cx + ((i % 5) - 2) * 5,
          y: cy,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 35,
          born: elapsed,
          color: colors[i % colors.length] ?? '#FFE38E',
          life: 0.95 + (i % 3) * 0.12,
        });
      }
    };

    const engine = createPhysicsEngine({
      onSfx: (name) => audio.playSfx(name),
      onWorldChange: (index) => {
        cameraWarpRef.current = true;
        cameraVelocity = 0;
        lookAhead = 0;
        audio.setWorldTrack(index);
        if (index === 4) void loadCarAssets();
        void loadWorldExtras(EXTRA_WORLD_ORDER[index] ?? 'origin');
        cbRef.current.onWorldChange?.(index);
      },
      onFinale: () => {
        audio.playSfx('stage-clear');
        cbRef.current.onFinale?.();
      },
    });
    engineRef.current = engine;
    engine.setPaused(paused);
    void loadWorldExtras(EXTRA_WORLD_ORDER[engine.getState().currentBiomeIndex] ?? 'origin');
    const living = new LivingWorldController({
      onSfx: (name) => audio.playSfx(name),
      onDizzy: (duration) => engine.triggerDizzy(duration),
    });

    // Optional URL deep-link (?w=1..5&x=...) for direct world inspection without affecting default `/` visits.
    const params = new URLSearchParams(window.location.search);
    const paramWorld = Number(params.get('w'));
    const paramX = params.has('x') ? Number(params.get('x')) : undefined;
    if (Number.isInteger(paramWorld) && paramWorld >= 1 && paramWorld <= levels.length) {
      const targetIndex = paramWorld - 1;
      engine.teleport(targetIndex, Number.isFinite(paramX) ? paramX : undefined);
      journeyFlagRef.current = targetIndex > 0 || (typeof paramX === 'number' && paramX > 120);
      if (journeyFlagRef.current) cbRef.current.onJourneyStart?.();
      cameraWarpRef.current = true;
      if (targetIndex === 4) void loadCarAssets();
    }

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
    let hiddenPaused = document.hidden;
    const onVisibilityChange = () => {
      hiddenPaused = document.hidden;
      audio.setVisibilityPaused(hiddenPaused);
      engine.setPaused(hiddenPaused || paused);
      last = performance.now();
    };
    document.addEventListener('visibilitychange', onVisibilityChange);

    const crtTapTimes: number[] = [];
    const point = (event: PointerEvent) => {
      const bounds = canvas.getBoundingClientRect();
      return { x: cameraX + (event.clientX - bounds.left) / (zoom * WORLD_SCALE), y: (event.clientY - bounds.top) / (zoom * WORLD_SCALE) };
    };
    const claimTap = (event: PointerEvent, next: Press) => {
      press = next;
      engine.setDirection(0);
      try { frame.setPointerCapture(event.pointerId); } catch { /* ignore synthetic pointer */ }
      event.preventDefault();
      event.stopPropagation();
    };
    const pointerDown = (event: PointerEvent) => {
      audio.unlock();
      if ((event.pointerType === 'mouse' && event.button !== 0) || engine.getState().paused) return;
      if (event.target instanceof Element && event.target.closest('button, a, input, textarea, select')) return;
      const snapshot = engine.getState();
      const lvl = levels[snapshot.currentBiomeIndex];
      const p = point(event);
      if (!chestOpened && chestHitAt(snapshot, p.x, p.y)) {
        claimTap(event, { id: event.pointerId, x: event.clientX, y: event.clientY, wx: p.x, wy: p.y, at: performance.now(), kind: 'chest' });
        return;
      }
      const interaction = interactionAt(snapshot, p.x, p.y);
      if (interaction) {
        claimTap(event, { id: event.pointerId, x: event.clientX, y: event.clientY, wx: p.x, wy: p.y, at: performance.now(), kind: 'chess', interaction });
        return;
      }
      if (living.isHoverInteractive(lvl, p.x, p.y, snapshot.player.x + snapshot.player.width / 2, snapshot.player.y + snapshot.player.height, snapshot.isPlayingViolin)) {
        claimTap(event, { id: event.pointerId, x: event.clientX, y: event.clientY, wx: p.x, wy: p.y, at: performance.now(), kind: 'living' });
        return;
      }
      // Passive CRT 3-tap tracker: never blocks walk-holds on mobile, only counts quick taps on release!
      if (crtHitAt(snapshot, p.x, p.y)) {
        press = { id: event.pointerId, x: event.clientX, y: event.clientY, wx: p.x, wy: p.y, at: performance.now(), kind: 'crt' };
      }
    };
    const pointerUp = (event: PointerEvent) => {
      if (!press || press.id !== event.pointerId) return;
      const current = press;
      press = null;
      const isPassiveCrt = current.kind === 'crt';
      if (!isPassiveCrt) {
        try { if (frame.hasPointerCapture(event.pointerId)) frame.releasePointerCapture(event.pointerId); } catch { /* ignore */ }
      }
      const distance = Math.hypot(event.clientX - current.x, event.clientY - current.y);
      const dur = performance.now() - current.at;
      if (isPassiveCrt) {
        if (distance <= 28 && dur < 320) {
          const now = performance.now();
          crtTapTimes.push(now);
          while (crtTapTimes.length && now - crtTapTimes[0] > 2400) crtTapTimes.shift();
          for (let i = 0; i < 6; i++) {
            const a = (i / 6) * Math.PI * 2;
            particles.push({ x: current.wx, y: current.wy, vx: Math.cos(a) * 42, vy: Math.sin(a) * 42, born: elapsed, color: '#34D399', life: 0.45 });
          }
          if (crtTapTimes.length >= 3) {
            crtTapTimes.length = 0;
            cbRef.current.onToggleCrt?.();
          } else {
            audio.playSfx('kick');
          }
        }
        return;
      }
      if (distance <= 36 && dur < 720) {
        if (current.kind === 'chest') {
          const chest = levels[2]?.landmarks.find((item) => item.kind === 'chest');
          if (chest) openChest(chest.x, chest.y, chest.width);
        } else if (current.kind === 'living') {
          const snap = engine.getState();
          const hit = living.tryInteract(levels[snap.currentBiomeIndex], current.wx, current.wy, snap.player.x + snap.player.width / 2, snap.player.y + snap.player.height, snap.isPlayingViolin, elapsed, localeRef.current);
          if (hit === 'cat') cbRef.current.onSecret?.('cat');
        } else if (current.interaction) {
          cbRef.current.onInteraction?.(current.interaction);
        }
      }
      event.preventDefault();
      event.stopPropagation();
    };
    const pointerMove = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse') return;
      const snapshot = engine.getState();
      const lvl = levels[snapshot.currentBiomeIndex];
      const p = point(event);
      const clickable = Boolean(
        interactionAt(snapshot, p.x, p.y)
        || (!chestOpened && chestHitAt(snapshot, p.x, p.y))
        || crtHitAt(snapshot, p.x, p.y)
        || living.isHoverInteractive(lvl, p.x, p.y, snapshot.player.x + snapshot.player.width / 2, snapshot.player.y + snapshot.player.height, snapshot.isPlayingViolin),
      );
      canvas.style.cursor = clickable ? 'pointer' : '';
    };
    const cancel = () => { press = null; };
    frame.addEventListener('pointerdown', pointerDown, true);
    frame.addEventListener('pointermove', pointerMove);
    frame.addEventListener('pointerup', pointerUp, true);
    frame.addEventListener('pointercancel', cancel, true);
    frame.addEventListener('lostpointercapture', cancel);

    const draw = (now: number) => {
      if (hiddenPaused) {
        last = now;
        raf = requestAnimationFrame(draw);
        return;
      }
      const dt = Math.min(Math.max(0, (now - last) / 1000), 0.05);
      last = now;
      elapsed += dt;
      engine.update(dt);
      const state = engine.getState();
      const level = levels[state.currentBiomeIndex];
      const t = getTranslation(localeRef.current);
      if (!journeyFlagRef.current && state.player.x > level.spawn.x + 4) { journeyFlagRef.current = true; cbRef.current.onJourneyStart?.(); }

      // Lazily warm next world's custom-looped MP3 soundtrack once Youssif passes 55% of current world
      const playerCenterX = state.player.x + state.player.width / 2;
      if (playerCenterX >= level.width * 0.55 && state.currentBiomeIndex + 1 < levels.length) {
        audio.warmWorldTrack(state.currentBiomeIndex + 1);
      }

      // World 1-1: 1-UP fanfare when all 4 Language Coins (AR, EN, ES, DE) are collected!
      if (state.worldId === 'origin' && !langOneUpPlayed) {
        const langIds = level.blocks.filter((b) => 'contentKey' in b && b.contentKey?.startsWith('langs.')).map((b) => b.id);
        if (langIds.length === 4 && langIds.every((id) => state.usedBlockIds.includes(id))) {
          langOneUpPlayed = true;
          audio.playSfx('oneup');
        }
      }

      // World 1-2: powerup-appears when rising skill towers awaken on first approach
      if (state.worldId === 'engine-room') {
        for (const tid of ['engine-ai', 'engine-fullstack', 'engine-shipping']) {
          if (towerSfxPlayed.has(tid)) continue;
          const tr = level.triggers.find((item) => item.id === tid);
          if (tr && Math.abs(playerCenterX - (tr.x + tr.width / 2)) < 260) {
            towerSfxPlayed.add(tid);
            audio.playSfx('powerup-appears');
          }
        }
      }

      // World 1-3 Treasure Chest: auto-opens smoothly when Youssif approaches (or on tap above).
      if (state.worldId === 'underground') {
        const chest = level.landmarks.find((item) => item.kind === 'chest');
        if (chest && !chestOpened && Math.abs(playerCenterX - (chest.x + chest.width / 2)) < 175) {
          openChest(chest.x, chest.y, chest.width);
        }
        if (chestOpened && chestOpenProgress < 1) {
          chestOpenProgress = Math.min(1, chestOpenProgress + dt * 2.6);
        }
      }

      // World 1-5: one soft chime when Youssif first steps into the whole Dream Garage (was per-car 'vine' spam).
      if (state.worldId === 'beyond' && !garageSfxPlayed) {
        const cars = level.landmarks.filter((item) => item.kind === 'car');
        const first = cars[0], last = cars[cars.length - 1];
        if (first && last && playerCenterX >= first.x - 170 && playerCenterX <= last.x + last.width + 60) {
          garageSfxPlayed = true;
          audio.playSfx('powerup-appears');
        }
      }

      if (!state.paused) {
        living.update(dt, elapsed, level, playerCenterX, state.player.y + state.player.height, state.player.facing, state.player.vx);
      }
      const exhibit = exhibitAt(state.worldId, playerCenterX);
      const gateExhibit = state.worldId === 'showcase' && exhibit?.links?.length ? exhibit : null;
      const gateId = gateExhibit?.id ?? '';
      if (gateId !== lastGateId) { lastGateId = gateId; setGate(gateExhibit); }
      if (state.flagpole.active && !wasCelebrating) {
        confetti.burst(width / Math.max(zoom, 0.1), 240, 62);
        audio.playSfx('fireworks');
      }
      wasCelebrating = state.flagpole.active;
      const inFinalePlaza = state.worldId === 'beyond' && playerCenterX >= 6420 && (state.flagpole.active || state.flagpole.finished);
      confetti.setSprinkle(inFinalePlaza);
      confetti.update(dt, width / Math.max(zoom, 0.1), 240);

      // Dismiss sky Chess board cleanly if Youssif walks away from the Chess Monument
      if (chessOpenRef.current) {
        const knight = levels[4].landmarks.find((item) => item.kind === 'knight');
        const knightCx = knight ? knight.x + knight.width / 2 : 6050;
        if (state.worldId !== 'beyond' || Math.abs(playerCenterX - knightCx) > 320) {
          cbRef.current.onChessWalkAway?.();
        }
      }

      // Critically damped camera follow with soft directional look-ahead.
      // Center slightly closer to mid-screen on narrow mobile viewports so signs never clip left.
      lookAhead += (state.direction * 46 - lookAhead) * (1 - Math.exp(-dt * 3.2));
      const anchor = camera.viewWidth < 420 ? 0.48 : 0.36;
      const cameraLimit = Math.max(0, level.width - camera.viewWidth);
      if (cameraWarpRef.current) {
        cameraX = clamp(state.player.x + 16 - camera.viewWidth * anchor, 0, cameraLimit);
        cameraVelocity = 0;
        lookAhead = 0;
        cameraWarpRef.current = false;
      }
      const target = clamp(state.player.x + 16 + lookAhead - camera.viewWidth * anchor, 0, cameraLimit);
      const omega = 9;
      cameraVelocity += (-2 * omega * cameraVelocity - omega * omega * (cameraX - target)) * dt;
      cameraX += cameraVelocity * dt;
      const limit = Math.max(0, level.width - camera.viewWidth);
      if (cameraX < 0 || cameraX > limit) { cameraX = clamp(cameraX, 0, limit); cameraVelocity = 0; }
      camera.x = cameraX;

      // World 1-4 Gate Button mounted cleanly on the top marquee bezel/crown well above Youssif's head
      const gateActiveNow = Boolean(gateExhibit) && Math.abs(playerCenterX - (gateExhibit?.x ?? 0)) < 165;
      if (gateActiveNow !== lastGateActive) {
        lastGateActive = gateActiveNow;
        setGateActive(gateActiveNow);
        if (gateActiveNow) audio.playSfx('powerup');
      }
      const gateElement = gateRef.current;
      if (gateElement) {
        if (gateExhibit) {
          gateElement.style.left = `${(gateExhibit.x - cameraX) * zoom * WORLD_SCALE}px`;
          gateElement.style.top = `${(level.groundY - 368) * zoom * WORLD_SCALE}px`;
          gateElement.style.opacity = gateActiveNow ? '1' : '0';
          gateElement.style.pointerEvents = gateActiveNow ? 'auto' : 'none';
        } else {
          gateElement.style.opacity = '0';
          gateElement.style.pointerEvents = 'none';
        }
      }

      // Sync mini retro coin counter + slim 60FPS journey progress bar
      if (state.coins !== lastCoins) {
        lastCoins = state.coins;
        cbRef.current.onCoinsChange?.(state.coins);
        if (state.coins >= TOTAL_COINS && !allCoinsCelebrated) {
          allCoinsCelebrated = true;
          audio.playSfx('oneup');
          confetti.burst(width / Math.max(zoom, 0.1), 240, 52);
          cbRef.current.onSecret?.('coins');
          floaters.push({ x: playerCenterX, y: state.player.y - 46, text: `${TOTAL_COINS}/${TOTAL_COINS}!`, born: elapsed, life: 2.6, color: '#FFD84D', note: false });
        }
      }
      const progressBar = progressBarPropRef.current?.current;
      if (progressBar) {
        const endX = level.flagpole ? level.flagpole.x + 340 : level.pipes[0]?.x ?? level.width;
        const worldFrac = clamp((playerCenterX - level.spawn.x) / Math.max(1, endX - level.spawn.x), 0, 1);
        const overall = clamp((state.currentBiomeIndex + worldFrac) / levels.length, 0, 1);
        progressBar.style.transform = `scaleX(${overall.toFixed(4)})`;
      }

      // World-anchored Sky-Integrated Finale Contact Form at Final Castle Plaza (moves with world camera!)
      const finaleAnchor = finaleAnchorPropRef.current?.current;
      if (finaleAnchor) {
        if (state.worldId === 'beyond') {
          const rawPlazaX = (FINALE_PLAZA_X - cameraX) * zoom * WORLD_SCALE;
          const plazaScreenX = Math.max(width * 0.5, rawPlazaX);
          const visible = rawPlazaX > -320 && plazaScreenX < width + 320;
          const distFade = clamp(1 - Math.max(0, Math.abs(plazaScreenX - width * 0.5) - width * 0.36) / 260, 0, 1);
          const isShown = visible && distFade > 0.02;
          finaleAnchor.style.transform = `translate3d(${Math.round(plazaScreenX)}px, 0, 0) translateX(-50%)`;
          finaleAnchor.style.opacity = visible ? distFade.toFixed(3) : '0';
          finaleAnchor.style.visibility = isShown ? 'visible' : 'hidden';
          finaleAnchor.inert = !isShown;
          finaleAnchor.setAttribute('aria-hidden', String(!isShown));
        } else {
          finaleAnchor.style.opacity = '0';
          finaleAnchor.style.visibility = 'hidden';
          finaleAnchor.inert = true;
          finaleAnchor.setAttribute('aria-hidden', 'true');
        }
      }

      const dpr = canvas.width / width;
      ctx.setTransform(dpr * zoom, 0, 0, dpr * zoom, 0, 0);
      ctx.imageSmoothingEnabled = false;
      ctx.save();
      ctx.scale(WORLD_SCALE, WORLD_SCALE);
      drawBiome(ctx, level, cameraX, camera.viewWidth, 640, elapsed, state.flagpole.progress, chestOpenProgress, localeRef.current);
      drawWorldEffects(ctx, level, cameraX, camera.viewWidth, elapsed, playerCenterX, state.usedBlockIds, localeRef.current, chestOpenProgress);
      living.drawBackgroundLayer(ctx, level, cameraX, camera.viewWidth, elapsed, playerCenterX);
      for (const block of level.blocks) {
        const x = block.x - cameraX;
        if (x + block.width < -220 || x > camera.viewWidth + 220) continue;
        const used = state.usedBlockIds.includes(block.id);
        if (block.kind === 'coin') {
          if (!used) drawCoin(ctx, x, block.y, block.width, elapsed, level.id === 'underground');
        } else {
          const hitAt = blockBounce.get(block.id);
          let hop = 0;
          if (hitAt !== undefined) {
            const bt = (elapsed - hitAt) / 0.38;
            if (bt < 1) hop = -Math.sin(bt * Math.PI) * (1 - bt) * 14;
            else blockBounce.delete(block.id);
          }
          drawBlock(ctx, used ? 'used' : block.kind, x, block.y + hop, block.width, elapsed, level.id === 'underground');
        }
      }

      // Landing juice: soft dust scaled by fall speed, subtle stomp SFX, plus anchored squash.
      if (!wasGrounded && state.player.grounded && previousVy > 240) {
        const strength = Math.min(1, previousVy / 760);
        squash = 1 - 0.055 * strength;
        audio.playSfx('stomp');
        const count = 4 + Math.round(strength * 4);
        for (let i = 0; i < count; i++) {
          const spread = (i - (count - 1) / 2) * 6;
          particles.push({ x: state.player.x + 16 + spread, y: state.player.y + state.player.height - 3, vx: spread * 3.4, vy: -12 - (i % 3) * 8, born: elapsed, color: '#E8E2D4', life: 0.4 + (i % 2) * 0.08 });
        }
      }
      if (wasGrounded && !state.player.grounded && state.player.vy < 0) squash = 1.045;
      squash += (1 - squash) * (1 - Math.exp(-dt * 15));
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

      for (const particle of state.particles) {
        if (particle.id <= lastParticleId) continue;
        lastParticleId = particle.id;
        if (particle.kind === 'firework') {
          audio.playSfx('fireworks');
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

      // Violin performance: pixel notes spawn right near the violin/bow and rise IN FRONT of Youssif.
      if (state.isPlayingViolin) {
        if (!violinVinePlayed) {
          violinVinePlayed = true;
          audio.playSfx('vine');
        }
        if (elapsed - lastNote > 0.62) {
          lastNote = elapsed;
          const bowX = state.player.x + (state.player.facing > 0 ? 30 : 2);
          floaters.push({ x: bowX, y: state.player.y - 38, text: 'note', born: elapsed, life: 2.5, color: '#FFF3C4', note: true });
        }
      } else {
        violinVinePlayed = false;
      }
      floaters = floaters.filter((item) => elapsed - item.born < item.life);
      // Draw non-note stat/coin text floaters in world space.
      drawFloaters(ctx, floaters, cameraX, elapsed, localeRef.current, 'text');
      ctx.restore();

      // Hold-direction subtle edge ripple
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
      drawParticles(ctx, particles, cameraX, elapsed);

      const playerCenter = (playerCenterX - cameraX) * WORLD_SCALE;
      const playerFeetY = state.player.y + state.player.height;
      const playerBottom = playerFeetY * WORLD_SCALE;
      const warp = state.pipeWarp;
      const clipped = Boolean(warp?.clip);
      // Youssif & foreground living layer stay 100% visible, grounded, and freely controllable even in the Castle Plaza!
      // Ground Shadow Fix: completely hidden during any Warp Pipe transition or flagpole slide.
      if (!warp && !state.flagpole.active && playerFeetY <= level.groundY + 2) {
        const surfaceY = raycastGroundY(level, playerCenterX, playerFeetY);
        const airHeight = Math.max(0, surfaceY - playerFeetY);
        const factor = clamp(1 - airHeight / 190, 0.28, 1);
        const shadowW = Math.round(28 * factor);
        const shadowH = Math.max(2, Math.round(3 * factor));
        const shadowAlpha = (0.34 * factor * factor).toFixed(3);
        ctx.fillStyle = `rgba(16, 18, 24, ${shadowAlpha})`;
        ctx.fillRect(Math.round(playerCenter - shadowW / 2), Math.round(surfaceY * WORLD_SCALE - shadowH + 1), shadowW, shadowH);
      }
      if (clipped && warp) {
        ctx.save();
        ctx.beginPath();
        ctx.rect(0, 0, camera.viewWidth * WORLD_SCALE, warp.pipeTopY * WORLD_SCALE);
        ctx.clip();
      }
      drawCharacter(ctx, state.animation, playerCenter, playerBottom, state.player.facing, elapsed, state.player.grounded, squash);
      if (clipped) ctx.restore();

      // Violin Notes & Living Foreground Layer: drawn AFTER Youssif so notes, falling apple, scanner laser, petals & popups appear in front!
      ctx.save();
      ctx.scale(WORLD_SCALE, WORLD_SCALE);
      drawFloaters(ctx, floaters, cameraX, elapsed, localeRef.current, 'notes');
      living.drawForegroundLayer(ctx, level, cameraX, camera.viewWidth, elapsed);
      ctx.restore();

      // Multi-shape 8-bit Pixel Confetti rendered crisp in virtual 240p space (Finale + Chess Checkmate!)
      confetti.draw(ctx);
      if (warp?.phase === 'wipe') {
        const wt = Math.min(1, Math.max(0, (warp.progress * 1.4 - 0.70) / 0.28));
        const radius = Math.max(1, Math.hypot(width / zoom, 240) * Math.abs(wt * 2 - 1));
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
      document.removeEventListener('visibilitychange', onVisibilityChange);
      frame.removeEventListener('pointerdown', pointerDown, true);
      frame.removeEventListener('pointermove', pointerMove);
      frame.removeEventListener('pointerup', pointerUp, true);
      frame.removeEventListener('pointercancel', cancel, true);
      frame.removeEventListener('lostpointercapture', cancel);
    };
  }, [ready]);

  useEffect(() => { audio.setWorldTrack(0); }, []);
  useEffect(() => { engineRef.current?.setPaused(paused); }, [paused]);

  return (
    <div ref={frameRef} className="game-frame" dir="ltr">
      <canvas ref={canvasRef} className="game-canvas" dir="ltr" role="img" aria-label="Youssif Morningstar interactive pixel portfolio" />
      <div ref={gateRef} className="gate-link" dir={locale === 'ar' ? 'rtl' : 'ltr'} lang={locale} style={{ opacity: 0, pointerEvents: 'none' }} aria-hidden={!gateActive} inert={!gateActive}>
        {gate?.links?.map((link) => <a key={link.href} href={link.href} target="_blank" rel="noopener noreferrer">
          <Icon name={link.icon} /><span>{link.label[locale]}</span>
        </a>)}
      </div>
    </div>
  );
});

export default GameCanvas;
