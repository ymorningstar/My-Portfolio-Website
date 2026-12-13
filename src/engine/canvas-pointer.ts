import { levels, type WorldLevel } from '../data/levels';
import type { Locale } from '../data/types';
import { audio } from './audio';
import { FINALE_PLAZA_X } from './biome-details';
import { chestHitAt, crtHitAt, interactionAt, type GameInteraction, type Spark } from './effects-render';
import type { LivingWorldController } from './living-worlds';
import type { PhysicsEngine } from './physics';

const WORLD_SCALE = 240 / 640;

interface Press {
  id: number;
  x: number;
  y: number;
  wx: number;
  wy: number;
  at: number;
  kind: 'chess' | 'chest' | 'living' | 'crt';
  interaction?: GameInteraction;
}

export interface PointerBridgeOptions {
  frame: HTMLElement;
  canvas: HTMLCanvasElement;
  engine: PhysicsEngine;
  living: LivingWorldController;
  getCamera: () => { x: number; zoom: number };
  getElapsed: () => number;
  getLocale: () => Locale;
  isChestOpened: () => boolean;
  onOpenChest: (x: number, y: number, w: number) => void;
  onEmitParticle: (spark: Spark) => void;
  onSecret?: (secret: 'cat') => void;
  onInteraction?: (interaction: GameInteraction) => void;
  onToggleCrt?: () => void;
}

/** Handles canvas pointer/touch hit-testing, hover cursors, passive 3-tap CRT mode, and living prop taps. */
export function bindCanvasInteractions(opts: PointerBridgeOptions): () => void {
  const { frame, canvas, engine, living } = opts;
  let press: Press | null = null;
  const crtTapTimes: number[] = [];

  const point = (event: PointerEvent) => {
    const bounds = canvas.getBoundingClientRect();
    const { x: cameraX, zoom } = opts.getCamera();
    return {
      x: cameraX + (event.clientX - bounds.left) / (zoom * WORLD_SCALE),
      y: (event.clientY - bounds.top) / (zoom * WORLD_SCALE),
    };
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
    if (!opts.isChestOpened() && chestHitAt(snapshot, p.x, p.y)) {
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
          opts.onEmitParticle({ x: current.wx, y: current.wy, vx: Math.cos(a) * 42, vy: Math.sin(a) * 42, born: opts.getElapsed(), color: '#34D399', life: 0.45 });
        }
        if (crtTapTimes.length >= 3) {
          crtTapTimes.length = 0;
          opts.onToggleCrt?.();
        } else {
          audio.playSfx('kick');
        }
      }
      return;
    }
    if (distance <= 36 && dur < 720) {
      if (current.kind === 'chest') {
        const chest = levels[2]?.landmarks.find((item) => item.kind === 'chest');
        if (chest) opts.onOpenChest(chest.x, chest.y, chest.width);
      } else if (current.kind === 'living') {
        const snap = engine.getState();
        const hit = living.tryInteract(
          levels[snap.currentBiomeIndex],
          current.wx,
          current.wy,
          snap.player.x + snap.player.width / 2,
          snap.player.y + snap.player.height,
          snap.isPlayingViolin,
          opts.getElapsed(),
          opts.getLocale(),
        );
        if (hit === 'cat') opts.onSecret?.('cat');
      } else if (current.interaction) {
        opts.onInteraction?.(current.interaction);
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
    const interactive = Boolean(
      (!opts.isChestOpened() && chestHitAt(snapshot, p.x, p.y))
      || interactionAt(snapshot, p.x, p.y)
      || living.isHoverInteractive(lvl, p.x, p.y, snapshot.player.x + snapshot.player.width / 2, snapshot.player.y + snapshot.player.height, snapshot.isPlayingViolin)
      || crtHitAt(snapshot, p.x, p.y),
    );
    canvas.style.cursor = interactive ? 'pointer' : 'default';
  };

  const cancel = (event: PointerEvent) => {
    if (press && press.id === event.pointerId) {
      press = null;
      canvas.style.cursor = 'default';
    }
  };

  frame.addEventListener('pointerdown', pointerDown, true);
  frame.addEventListener('pointermove', pointerMove);
  frame.addEventListener('pointerup', pointerUp, true);
  frame.addEventListener('pointercancel', cancel, true);
  frame.addEventListener('lostpointercapture', cancel);

  return () => {
    frame.removeEventListener('pointerdown', pointerDown, true);
    frame.removeEventListener('pointermove', pointerMove);
    frame.removeEventListener('pointerup', pointerUp, true);
    frame.removeEventListener('pointercancel', cancel, true);
    frame.removeEventListener('lostpointercapture', cancel);
  };
}

/** Positions the sky-integrated Finale Contact Form cleanly at the Castle Plaza world anchor. */
export function syncFinaleAnchor(
  finaleAnchor: HTMLDivElement | null | undefined,
  worldId: WorldLevel['id'],
  cameraX: number,
  width: number,
  zoom: number,
) {
  if (!finaleAnchor) return;
  if (worldId === 'beyond') {
    const plazaScreenX = (FINALE_PLAZA_X - cameraX) * zoom * WORLD_SCALE;
    const visible = plazaScreenX > -320 && plazaScreenX < width + 320;
    const distFade = Math.max(0, Math.min(1, 1 - Math.max(0, Math.abs(plazaScreenX - width * 0.5) - width * 0.36) / 260));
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
