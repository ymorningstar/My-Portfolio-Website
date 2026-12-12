import type { SkyCaption, TriggerZone, WorldLevel } from '../data/levels';
import type { Locale } from '../data/types';
import { getTranslation } from '../data/i18n';

type Ctx = CanvasRenderingContext2D;

/** Static billboards replaced by diegetic, proximity-driven effects. */
export const EFFECT_TRIGGERS = new Set([
  'engine-ai', 'engine-fullstack', 'engine-shipping',
  'security-offense', 'security-appsec', 'security-linux', 'security-purple',
  'beyond-cinema', 'beyond-design', 'beyond-cars', 'beyond-chess-rating',
]);

const box = (ctx: Ctx, color: string, x: number, y: number, w: number, h: number) => {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
};
const clamp01 = (value: number) => Math.max(0, Math.min(1, value));
const ease = (value: number) => { const t = clamp01(value); return t * t * (3 - 2 * t); };
/** Spring overshoot (~8%) that settles: towers rise past their mark, then recover. */
const easeOutBack = (value: number) => { const t = clamp01(value); const c = 1.70158; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };
/** 0 far away → 1 standing right there, with a smooth cinematic ramp. */
const near = (playerX: number, x: number, range = 520) => ease(1 - clamp01(Math.abs(playerX - x) / range));
const onScreen = (x: number, w: number, width: number, pad = 420) => x + w >= -pad && x <= width + pad;

function label(ctx: Ctx, value: string, x: number, y: number, color: string, size: number, locale: Locale, alpha = 1) {
  if (alpha <= 0.02) return;
  ctx.globalAlpha = alpha;
  ctx.font = locale === 'ar' ? `${Math.round(size * 1.8)}px "Handjet", "IBM Plex Sans Arabic", monospace` : `${size}px "Press Start 2P", monospace`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#101218';
  ctx.fillText(value, Math.round(x + 1), Math.round(y + 1));
  ctx.fillStyle = color;
  ctx.fillText(value, Math.round(x), Math.round(y));
  ctx.globalAlpha = 1;
}

const CONSOLE_TEXT: Record<string, readonly [string, string, string]> = {
  'security-offense': ['PURPLE TEAM', 'OFFENSE + DEFENSE', 'NETWORK SECURITY'],
  'security-appsec': ['APPSEC · OWASP', 'PENTESTING', 'SYSTEM HARDENING'],
  'security-linux': ['LINUX DISTROS', 'FEDORA · KALI · UBUNTU', 'PARROT OS · RHEL'],
  'security-purple': ['THINK OFFENSIVELY', 'BUILD DEFENSIVELY', 'BASH · AUTOMATION'],
};

// ---- World 1-1: sky captions + glowing language coins ----------------------

function originFx(ctx: Ctx, level: WorldLevel, cameraX: number, width: number, time: number, t: ReturnType<typeof getTranslation>, locale: Locale, used: readonly string[]) {
  for (const caption of (level.captions ?? []) as readonly SkyCaption[]) {
    const x = caption.x - cameraX;
    if (!onScreen(x, 260, width)) continue;
    const lines = t.captions[caption.key];
    const bob = Math.sin(time * 0.8 + caption.x) * 3;
    label(ctx, lines[0] ?? '', x, caption.y + bob, '#FFF4C2', 8, locale, 0.92);
    label(ctx, lines[1] ?? '', x, caption.y + 24 + bob, '#FFE9C4', 6, locale, 0.75);
  }
  for (const block of level.blocks) {
    if (!block.contentKey?.startsWith('langs.') || used.includes(block.id)) continue;
    const x = block.x - cameraX;
    if (!onScreen(x, block.width, width, 120)) continue;
    const pulse = 0.55 + 0.45 * Math.sin(time * 4 + block.x);
    box(ctx, `rgba(255, 233, 168, ${0.16 * pulse})`, x - 8, block.y - 8, block.width + 16, block.height + 16);
    label(ctx, t.langs[block.contentKey.slice(6) as keyof typeof t.langs] ?? '', x + block.width / 2, block.y - 16, '#FFE9A8', 6, locale, 0.9);
  }
}

// ---- World 1-2: rising skill towers + neural constellations ----------------

const TOWERS: readonly { id: string; key: 'ai' | 'fullstack' | 'devops'; color: string }[] = [
  { id: 'engine-ai', key: 'ai', color: '#F59E0B' },
  { id: 'engine-fullstack', key: 'fullstack', color: '#48C6C8' },
  { id: 'engine-shipping', key: 'devops', color: '#F59E0B' },
];
const TOWER_HEIGHTS = [96, 148, 196, 152, 116];

function engineFx(ctx: Ctx, level: WorldLevel, cameraX: number, width: number, time: number, playerX: number, t: ReturnType<typeof getTranslation>, locale: Locale) {
  for (const tower of TOWERS) {
    const trigger = level.triggers.find((item) => item.id === tower.id);
    if (!trigger) continue;
    const centerX = trigger.x + trigger.width / 2 - cameraX;
    if (!onScreen(centerX - 130, 260, width)) continue;
    const raw = 1 - clamp01(Math.abs(playerX - (trigger.x + trigger.width / 2)) / 620);
    const rise = easeOutBack(raw);
    // Neural constellation wakes up behind the towers.
    if (rise > 0.05) {
      const nodes = Array.from({ length: 7 }, (_, i) => ({
        nx: centerX - 120 + ((i * 53) % 240),
        ny: trigger.y - 60 + ((i * 37) % 90),
      }));
      ctx.save();
      ctx.globalAlpha = 0.4 * rise;
      ctx.strokeStyle = tower.color;
      ctx.lineWidth = 1;
      ctx.setLineDash([4, 6]);
      ctx.lineDashOffset = -time * 18;
      ctx.beginPath();
      nodes.forEach((node, i) => (i ? ctx.lineTo(node.nx, node.ny) : ctx.moveTo(node.nx, node.ny)));
      ctx.stroke();
      ctx.setLineDash([]);
      nodes.forEach((node, i) => {
        const glow = 0.5 + 0.5 * Math.sin(time * 3 + i * 1.7);
        box(ctx, tower.color, node.nx - 2, node.ny - 2, 4, 4);
        box(ctx, '#FFF7DC', node.nx - 1, node.ny - 1, 2, 2 * glow > 1 ? 2 : 1);
      });
      ctx.restore();
    }
    for (let i = 0; i < 5; i++) {
      const px = centerX - 68 + i * 34;
      const height = TOWER_HEIGHTS[i] * rise;
      box(ctx, '#0E1B22', px, 520 - height, 24, height);
      box(ctx, tower.color, px + 2, 520 - height, 20, Math.max(2, height));
      box(ctx, '#0B151B', px + 5, 520 - height + 4, 14, Math.max(0, height - 8));
      for (let ly = 520 - 16; ly > 520 - height; ly -= 18) {
        const lit = 0.35 + 0.65 * Math.max(0, Math.sin(time * 3.2 + i * 1.3 + ly * 0.05));
        box(ctx, `rgba(253, 230, 138, ${lit * rise})`, px + 8, ly, 8, 4);
      }
    }
    label(ctx, t.towers[tower.key], centerX, trigger.y - 26 - 14 * rise, '#FDE68A', 7, locale, 0.35 + 0.65 * rise);
  }
}

// ---- World 1-3: CRT consoles, distro shields, chest gleam ------------------

const SHIELDS: readonly [string, string][] = [['FEDORA', '#3C6EB4'], ['KALI', '#5B8C85'], ['UBUNTU', '#E58A3C'], ['PARROT', '#4E9BB5'], ['RHEL', '#D84A4A']];

function crtConsole(ctx: Ctx, trigger: TriggerZone, cameraX: number, width: number, time: number, playerX: number, locale: Locale) {
  const x = trigger.x - cameraX;
  if (!onScreen(x, trigger.width, width, 200)) return;
  const w = Math.min(trigger.width, 320);
  const cx = x + (trigger.width - w) / 2;
  const y = 520 - 158;
  const wake = near(playerX, trigger.x + trigger.width / 2, 460);
  const crimson = trigger.id === 'security-offense';
  const glowColor = crimson ? '239, 68, 68' : '16, 185, 129';
  // Power-on flash: a short bright surge as the console wakes, then steady glow.
  const burst = wake > 0.06 && wake < 0.42 ? Math.sin(((wake - 0.06) / 0.36) * Math.PI) : 0;
  box(ctx, '#05080B', cx - 4, y - 4, w + 8, 122);
  box(ctx, '#1F2A30', cx, y, w, 114);
  box(ctx, `rgba(${glowColor}, ${Math.min(0.8, 0.10 + 0.22 * wake + 0.35 * burst)})`, cx + 5, y + 5, w - 10, 104);
  box(ctx, '#04120C', cx + 7, y + 7, w - 14, 100);
  for (let sy = y + 9; sy < y + 105; sy += 4) box(ctx, 'rgba(0, 0, 0, 0.28)', cx + 7, sy, w - 14, 2);
  const sign = CONSOLE_TEXT[trigger.id];
  if (sign) {
    const flicker = 0.72 + 0.28 * Math.abs(Math.sin(time * 31 + trigger.x));
    label(ctx, sign[0], cx + w / 2, y + 26, crimson ? '#FCA5A5' : '#6EE7B7', 8, locale, (0.18 + 0.82 * wake) * flicker);
    label(ctx, sign[1], cx + w / 2, y + 52, '#D1FAE5', 6, locale, (0.12 + 0.88 * wake));
    label(ctx, `${sign[2]}_`, cx + w / 2, y + 76, '#A7F3D0', 6, locale, (0.12 + 0.88 * wake) * (Math.floor(time * 2.4) % 6 === 5 ? 0.25 : 1));
  }
  box(ctx, '#10171C', cx + w / 2 - 26, y + 114, 52, 8);
  box(ctx, '#0A0F13', cx + w / 2 - 26, 520 - 20, 6, 20);
  box(ctx, '#0A0F13', cx + w / 2 + 20, 520 - 20, 6, 20);
}

function undergroundFx(ctx: Ctx, level: WorldLevel, cameraX: number, width: number, time: number, playerX: number, locale: Locale) {
  for (const trigger of level.triggers) if (CONSOLE_TEXT[trigger.id]) crtConsole(ctx, trigger, cameraX, width, time, playerX, locale);
  // Five distro shields bob like power-ups above the Linux console.
  const linuxTrigger = level.triggers.find((item) => item.id === 'security-linux');
  if (linuxTrigger) {
    const baseX = linuxTrigger.x - cameraX;
    if (onScreen(baseX - 60, linuxTrigger.width + 120, width)) {
      SHIELDS.forEach(([name, color], i) => {
        const sx = baseX + 24 + i * 66;
        const sy = 520 - 268 + Math.sin(time * 1.8 + i * 0.9) * 9;
        const wake = near(playerX, linuxTrigger.x + linuxTrigger.width / 2, 520);
        box(ctx, 'rgba(10, 14, 18, 0.85)', sx - 3, sy - 3, 42, 50);
        box(ctx, color, sx, sy, 36, 38);
        box(ctx, '#0C1418', sx + 4, sy + 4, 28, 26);
        box(ctx, color, sx + 14, sy + 38, 8, 9);
        ctx.font = '15px "Press Start 2P", monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = color;
        ctx.fillText(name[0] ?? '', sx + 18, sy + 18);
        label(ctx, name, sx + 18, sy + 58, '#A7F3D0', 5, locale, 0.35 + 0.65 * wake);
      });
    }
  }
  // The credentials chest gleams as the player approaches.
  const chest = level.landmarks.find((item) => item.kind === 'chest');
  if (chest) {
    const x = chest.x - cameraX;
    if (onScreen(x, chest.width, width, 160)) {
      const gleam = near(playerX, chest.x + chest.width / 2, 400);
      if (gleam > 0.05) {
        for (let i = 0; i < 3; i++) {
          const phase = (time * 0.9 + i * 0.37) % 1;
          const sx = x + chest.width * (0.2 + 0.3 * i) + Math.sin(time * 2 + i) * 4;
          const sy = chest.y + 18 - phase * 34;
          const size = 2 + 3 * Math.sin(phase * Math.PI);
          box(ctx, `rgba(255, 240, 190, ${0.9 * gleam * Math.sin(phase * Math.PI)})`, sx - size / 2, sy - 1, size, 2);
          box(ctx, `rgba(255, 240, 190, ${0.9 * gleam * Math.sin(phase * Math.PI)})`, sx - 1, sy - size / 2, 2, size);
        }
      }
    }
  }
}

// ---- World 1-4: portal floor pads, spotlight beams, metric badges ----------

function showcaseFx(ctx: Ctx, level: WorldLevel, cameraX: number, width: number, time: number, playerX: number, t: ReturnType<typeof getTranslation>, locale: Locale) {
  for (const item of level.landmarks) {
    if (item.kind !== 'portal') continue;
    const x = item.x - cameraX;
    if (!onScreen(x, item.width, width, 260)) continue;
    const portalId = item.id.replace('portal-', '') as keyof typeof t.metrics;
    const active = near(playerX, item.x + item.width / 2, 210);
    const accent = item.color ?? '#F4C95D';
    // Floor pad + vertical spotlight beam switch on as Youssif steps onto the gate.
    box(ctx, 'rgba(16, 14, 40, 0.8)', x - 14, 520 - 6, item.width + 28, 6);
    box(ctx, accent, x - 14, 520 - 6, item.width + 28, 2);
    if (active > 0.03) {
      // Beam grows up from the floor pad and breathes gently once lit.
      const breathe = 0.8 + 0.05 * Math.sin(time * 2.4 + item.x);
      const beamH = (200 + item.height) * active;
      const topY = 520 - 6 - beamH;
      box(ctx, `rgba(244, 201, 93, ${0.10 * active})`, x + item.width * (1 - breathe) / 2, topY, item.width * breathe, beamH);
      box(ctx, `rgba(125, 211, 252, ${0.14 * active})`, x + item.width * 0.2, topY, item.width * 0.6, beamH);
      box(ctx, `rgba(255, 244, 194, ${0.5 * active})`, x - 14, 520 - 6, item.width + 28, 6);
    }
    // Floating metric badge.
    const bob = Math.sin(time * 2.2 + item.x) * 4;
    const text = t.metrics[portalId] ?? '';
    ctx.font = locale === 'ar' ? '15px "Handjet", monospace' : '6px "Press Start 2P", monospace';
    const textWidth = ctx.measureText(text).width;
    const badgeW = Math.max(item.width, textWidth + 22);
    const badgeX = x + item.width / 2 - badgeW / 2;
    const badgeY = item.y - 52 + bob;
    ctx.globalAlpha = 0.25 + 0.75 * active;
    box(ctx, 'rgba(13, 16, 30, 0.92)', badgeX, badgeY, badgeW, 26);
    box(ctx, accent, badgeX, badgeY, badgeW, 2);
    box(ctx, accent, badgeX, badgeY + 24, badgeW, 2);
    label(ctx, text, x + item.width / 2, badgeY + 14, '#FFF4D6', 6, locale, 1);
    ctx.globalAlpha = 1;
  }
}

// ---- World 1-5: projector cone, car gleams, chess monument -----------------

const CAR_TAGS: readonly [string, string][] = [['dream-car-one', '2020 · BMW i8'], ['dream-car-two', '1959 · IMPALA 283'], ['dream-car-three', '1962 · CATALINA']];

function beyondFx(ctx: Ctx, level: WorldLevel, cameraX: number, width: number, time: number, playerX: number, t: ReturnType<typeof getTranslation>, locale: Locale) {
  // Cinema projector: flickering cone of light onto the screen with film stats.
  const cinema = level.landmarks.find((item) => item.kind === 'cinema');
  if (cinema) {
    const x = cinema.x - cameraX;
    if (onScreen(x, cinema.width, width, 300)) {
      const active = near(playerX, cinema.x + cinema.width / 2, 620);
      const flicker = 0.82 + 0.18 * Math.sin(time * 17) * Math.sin(time * 5.3);
      const pxp = x + 34;
      const pyp = cinema.y + 158;
      ctx.fillStyle = `rgba(255, 233, 176, ${0.16 * flicker})`;
      ctx.beginPath();
      ctx.moveTo(pxp, pyp - 8);
      ctx.lineTo(pxp + cinema.width - 70, cinema.y + 62);
      ctx.lineTo(pxp + cinema.width - 70, cinema.y + 140);
      ctx.lineTo(pxp, pyp + 8);
      ctx.fill();
      box(ctx, `rgba(255, 226, 150, ${0.7})`, pxp - 6, pyp - 10, 10, 20);
      label(ctx, t.beyondArt.films, x + cinema.width / 2, cinema.y + 100, '#FFE9B0', 9, locale, active);
      label(ctx, t.beyondArt.tools, x + cinema.width / 2, cinema.y + 186, '#F7D7A0', 5, locale, active * 0.9);
    }
  }
  // Cars: headlights gleam on + model tag fades in as Youssif walks past.
  for (const item of level.landmarks) {
    if (item.kind !== 'car') continue;
    const x = item.x - cameraX;
    if (!onScreen(x, item.width, width, 220)) continue;
    const active = near(playerX, item.x + item.width / 2, 250);
    const tag = CAR_TAGS.find(([id]) => item.id === id)?.[1] ?? '';
    if (tag && active > 0.03) label(ctx, tag, x + item.width / 2, item.y - 14, '#FDE68A', 7, locale, active);
    if (active > 0.03) {
      const hx = x + item.width - 16;
      const hy = item.y + item.height - 30;
      const pulse = 0.65 + 0.35 * Math.sin(time * 5 + item.x);
      box(ctx, `rgba(255, 243, 196, ${0.85 * active * pulse})`, hx - 3, hy - 3, 7, 7);
      ctx.fillStyle = `rgba(255, 243, 196, ${0.10 * active})`;
      ctx.beginPath();
      ctx.moveTo(hx, hy - 4);
      ctx.lineTo(hx + 74, hy - 26);
      ctx.lineTo(hx + 74, hy + 26);
      ctx.lineTo(hx, hy + 4);
      ctx.fill();
    }
  }
  // Pixel chess king monument with ratings.
  const chess = level.triggers.find((item) => item.id === 'beyond-chess-rating');
  if (chess) {
    const x = chess.x - cameraX;
    if (onScreen(x, chess.width, width, 200)) {
      const cx = x + chess.width / 2;
      const baseY = 520;
      const wake = 0.35 + 0.65 * near(playerX, chess.x + chess.width / 2, 420);
      box(ctx, '#3A3226', cx - 52, baseY - 22, 104, 22);
      box(ctx, '#5C4E33', cx - 40, baseY - 16, 80, 6);
      box(ctx, '#8C6B35', cx - 20, baseY - 92, 40, 70);
      box(ctx, '#B08A42', cx - 14, baseY - 86, 28, 58);
      box(ctx, '#D6AD53', cx - 26, baseY - 116, 52, 26);
      box(ctx, '#D6AD53', cx - 7, baseY - 138, 14, 24);
      box(ctx, '#D6AD53', cx - 17, baseY - 146, 34, 10);
      box(ctx, '#D6AD53', cx - 4, baseY - 158, 8, 14);
      box(ctx, '#F7E6A7', cx - 2, baseY - 154, 4, 6);
      const shine = 0.5 + 0.5 * Math.sin(time * 2.6);
      box(ctx, `rgba(255, 241, 180, ${0.75 * shine * wake})`, cx - 4, baseY - 160, 8, 3);
      label(ctx, t.beyondArt.chessTop, cx, baseY - 186, '#FDE68A', 7, locale, wake);
      label(ctx, t.beyondArt.chessSub, cx, baseY - 172, '#F7D7A0', 6, locale, wake);
    }
  }
}

/** Shared pixel label, also used for floating stat badges in GameCanvas. */
export { label as pixelLabel };

/** Proximity-driven, per-world cinematic props. Drawn after static scenery. */
export function drawWorldEffects(ctx: Ctx, level: WorldLevel, cameraX: number, width: number, time: number, playerX: number, used: readonly string[], locale: Locale) {
  const t = getTranslation(locale);
  switch (level.id) {
    case 'origin': originFx(ctx, level, cameraX, width, time, t, locale, used); break;
    case 'engine-room': engineFx(ctx, level, cameraX, width, time, playerX, t, locale); break;
    case 'underground': undergroundFx(ctx, level, cameraX, width, time, playerX, locale); break;
    case 'showcase': showcaseFx(ctx, level, cameraX, width, time, playerX, t, locale); break;
    case 'beyond': beyondFx(ctx, level, cameraX, width, time, playerX, t, locale); break;
  }
}
