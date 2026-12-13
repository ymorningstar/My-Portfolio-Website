import type { Exhibit } from '../data/exhibits';
import { exhibits } from '../data/exhibits';
import type { Landmark, WorldLevel } from '../data/levels';
import type { Locale } from '../data/types';
import { getTranslation } from '../data/i18n';

type Ctx = CanvasRenderingContext2D;
type Lang = 'en' | 'ar';
interface Theme {
  panel: string;
  panelAlt: string;
  border: string;
  light: string;
  shadow: string;
  title: string;
  meta: string;
  body: string;
  chip: string;
  beacon: string;
  beaconRgb: string;
}
interface TextRun { lines: readonly string[]; size: number; color: string; lineHeight: number; gap: number; weight?: '700' | '600' }
interface Layout { runs: readonly TextRun[]; height: number }

const box = (ctx: Ctx, color: string, x: number, y: number, w: number, h: number) => {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
};
const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const ease = (v: number) => { const t = clamp01(v); return t * t * (3 - 2 * t); };
const wakeOf = (playerX: number, worldX: number, range = 270) => ease(1 - clamp01(Math.abs(playerX - worldX) / range));
const onScreen = (x: number, w: number, width: number, pad = 320) => x + w >= -pad && x <= width + pad;
const langOf = (locale: Locale): Lang => (locale === 'ar' ? 'ar' : 'en');

const WOOD: Theme = {
  panel: '#AD703E', panelAlt: '#945B30', border: '#3A2316', light: '#F3C582',
  shadow: 'rgba(34, 18, 10, 0.58)', title: '#FFF4CE', meta: '#FFD58C', body: '#FAE9C8', chip: '#FFE2A8',
  beacon: '#FFE28A', beaconRgb: '255, 214, 118',
};
const STONE: Theme = {
  panel: '#746F61', panelAlt: '#5C584C', border: '#2D2A24', light: '#DBD2BC',
  shadow: 'rgba(14, 14, 12, 0.6)', title: '#FFF8E2', meta: '#FFE1A2', body: '#F2ECDC', chip: '#EBDDBB',
  beacon: '#FFE49B', beaconRgb: '255, 220, 130',
};
const BLUEPRINT: Theme = {
  panel: '#123B49', panelAlt: '#0C2D39', border: '#061822', light: '#68CFD4',
  shadow: 'rgba(2, 10, 16, 0.68)', title: '#E0FFFF', meta: '#84ECEC', body: '#C4F0F0', chip: '#9BE8EA',
  beacon: '#7EF4F2', beaconRgb: '104, 232, 236',
};
const CRT: Theme = {
  panel: '#04130D', panelAlt: '#020C08', border: '#1C2B24', light: '#65D99A',
  shadow: 'rgba(0, 0, 0, 0.82)', title: '#C2FFD8', meta: '#73F2A6', body: '#D2FFE4', chip: '#8EF4B8',
  beacon: '#6EF2A6', beaconRgb: '96, 240, 158',
};
const ARCADE: Theme = {
  panel: '#100E1A', panelAlt: '#090813', border: '#4A3821', light: '#F4CA5E',
  shadow: 'rgba(0, 0, 0, 0.82)', title: '#FFE6A4', meta: '#F8D16B', body: '#F4EBD8', chip: '#B4E4EC',
  beacon: '#FFE38E', beaconRgb: '246, 206, 98',
};
const MARQUEE: Theme = {
  panel: '#4C222B', panelAlt: '#37161E', border: '#291014', light: '#F2C96B',
  shadow: 'rgba(15, 5, 8, 0.74)', title: '#FFE8A8', meta: '#FFCC7C', body: '#FAE4C8', chip: '#F4D092',
  beacon: '#FFE694', beaconRgb: '255, 214, 126',
};

function setFont(ctx: Ctx, size: number, lang: Lang, weight: '700' | '600' = '600') {
  ctx.font = lang === 'ar'
    ? `${weight} ${Math.max(9, Math.round(size * 1.48))}px "Cairo", "IBM Plex Sans Arabic", sans-serif`
    : `${Math.max(6, Math.round(size))}px "Press Start 2P", monospace`;
}
const lineHeight = (size: number, lang: Lang) => (lang === 'ar' ? size * 2.05 : size * 1.76);

/** Word wrapping that also breaks an overlong token instead of clipping. */
function wrap(ctx: Ctx, value: string, maxWidth: number): string[] {
  const words = value.trim().split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let line = '';
  const push = () => { if (line) { lines.push(line); line = ''; } };
  for (const word of words) {
    const next = line ? `${line} ${word}` : word;
    if (ctx.measureText(next).width <= maxWidth) { line = next; continue; }
    push();
    if (ctx.measureText(word).width <= maxWidth) { line = word; continue; }
    let part = '';
    for (const char of word) {
      if (ctx.measureText(part + char).width > maxWidth && part) { lines.push(part); part = char; }
      else part += char;
    }
    line = part;
  }
  push();
  return lines.length ? lines : [''];
}

function buildLayout(ctx: Ctx, exhibit: Exhibit, lang: Lang, width: number, height: number, theme: Theme): Layout {
  let scale = 1;
  let runs: TextRun[] = [];
  let total = 0;
  ctx.direction = lang === 'ar' ? 'rtl' : 'ltr';
  for (let attempt = 0; attempt < 9; attempt++) {
    const titleSize = 9.0 * scale;
    const metaSize = 6.5 * scale;
    const chipSize = 6.0 * scale;
    const bodySize = 6.4 * scale;
    setFont(ctx, titleSize, lang, '700'); const title = wrap(ctx, exhibit.title[lang], width);
    setFont(ctx, metaSize, lang, '600'); const meta = wrap(ctx, exhibit.meta[lang], width);
    const chipsText = exhibit.chips?.map((item) => item[lang]).join(' · ') ?? '';
    setFont(ctx, chipSize, lang, '600'); const chips = chipsText ? wrap(ctx, chipsText, width) : [];
    setFont(ctx, bodySize, lang, '600'); const body = wrap(ctx, exhibit.lines.map((item) => item[lang]).join(' '), width);
    runs = [
      { lines: title, size: titleSize, color: theme.title, lineHeight: lineHeight(titleSize, lang), gap: 4 * scale, weight: '700' },
      { lines: meta, size: metaSize, color: theme.meta, lineHeight: lineHeight(metaSize, lang), gap: 4 * scale, weight: '600' },
      ...(chips.length ? [{ lines: chips, size: chipSize, color: theme.chip, lineHeight: lineHeight(chipSize, lang), gap: 4 * scale, weight: '600' as const }] : []),
      { lines: body, size: bodySize, color: theme.body, lineHeight: lineHeight(bodySize, lang), gap: 0, weight: '600' },
    ];
    total = runs.reduce((sum, run) => sum + run.lines.length * run.lineHeight + run.gap, 0);
    if (total <= height || scale <= 0.72) break;
    scale = Math.max(0.72, scale - 0.05);
  }
  ctx.direction = 'ltr';
  return { runs, height: total };
}

function drawLayout(ctx: Ctx, layout: Layout, x: number, y: number, width: number, lang: Lang, shadow: string) {
  let cursor = y;
  const tx = lang === 'ar' ? x + width : x;
  ctx.textBaseline = 'top';
  ctx.direction = lang === 'ar' ? 'rtl' : 'ltr';
  for (const run of layout.runs) {
    setFont(ctx, run.size, lang, run.weight ?? '600');
    ctx.textAlign = lang === 'ar' ? 'right' : 'left';
    for (const line of run.lines) {
      ctx.fillStyle = shadow;
      ctx.fillText(line, Math.round(tx + 1), Math.round(cursor + 1));
      ctx.fillStyle = run.color;
      ctx.fillText(line, Math.round(tx), Math.round(cursor));
      cursor += run.lineHeight;
    }
    cursor += run.gap;
  }
  ctx.direction = 'ltr';
}

function chapterTag(ctx: Ctx, text: string, x: number, y: number, color: string, border: string) {
  ctx.direction = 'ltr';
  ctx.font = '5px "Press Start 2P", monospace';
  const width = Math.ceil(ctx.measureText(text).width) + 10;
  box(ctx, border, x, y, width, 11);
  box(ctx, color, x + 2, y + 2, width - 4, 7);
  ctx.fillStyle = border;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x + width / 2, y + 6);
  return width;
}

/** Interactive checkpoint lantern / beacon mounted on top-right of every sign; glows warmly on approach. */
function drawSignBeacon(ctx: Ctx, x: number, y: number, theme: Theme, wake: number, time: number) {
  const pulse = 0.84 + 0.16 * Math.sin(time * 4.5 + x * 0.1);
  const lit = Math.max(0.15, wake * pulse);
  // Radial warm glow when Youssif approaches
  if (wake > 0.04) {
    const r = 18 + wake * 20;
    const halo = ctx.createRadialGradient(x + 5, y + 5, 2, x + 5, y + 5, r);
    halo.addColorStop(0, `rgba(${theme.beaconRgb}, ${0.52 * wake * pulse})`);
    halo.addColorStop(0.5, `rgba(${theme.beaconRgb}, ${0.18 * wake})`);
    halo.addColorStop(1, `rgba(${theme.beaconRgb}, 0)`);
    ctx.fillStyle = halo;
    ctx.fillRect(Math.round(x + 5 - r), Math.round(y + 5 - r), Math.round(r * 2), Math.round(r * 2));
  }
  // Small mounted pixel lantern housing
  box(ctx, theme.border, x - 1, y - 3, 12, 3);
  box(ctx, theme.light, x + 2, y - 5, 6, 2);
  box(ctx, theme.border, x, y, 10, 11);
  box(ctx, wake > 0.08 ? theme.beacon : theme.panelAlt, x + 2, y + 2, 6, 7);
  if (wake > 0.08) {
    ctx.globalAlpha = lit;
    box(ctx, '#FFFDF2', x + 3, y + 3, 4, 4);
    ctx.globalAlpha = 1;
  }
  box(ctx, theme.border, x + 1, y + 11, 8, 2);
}

function plaque(ctx: Ctx, x: number, y: number, w: number, h: number, theme: Theme, inset = 3, wake = 0) {
  box(ctx, theme.shadow, x + 4, y + 5, w, h);
  box(ctx, theme.border, x, y, w, h);
  box(ctx, theme.panel, x + inset, y + inset, w - inset * 2, h - inset * 2);
  box(ctx, theme.light, x + inset, y + inset, w - inset * 2, 2);
  box(ctx, theme.light, x + inset, y + inset, 2, h - inset * 2);
  box(ctx, theme.panelAlt, x + inset, y + h - inset - 2, w - inset * 2, 2);
  box(ctx, theme.panelAlt, x + w - inset - 2, y + inset, 2, h - inset * 2);
  // Subtle wake-up rim illumination along the upper frame when Youssif is near
  if (wake > 0.05) {
    ctx.globalAlpha = wake * 0.55;
    box(ctx, theme.beacon, x + inset, y + inset, w - inset * 2, 2);
    ctx.globalAlpha = 1;
  }
}

function posts(ctx: Ctx, top: number, bottom: number, color: string, trim: string) {
  for (const side of [-1, 1]) {
    const px = side * 90;
    box(ctx, 'rgba(20, 12, 8, 0.34)', px - 4, top, 13, bottom - top);
    box(ctx, color, px, top, 10, bottom - top);
    box(ctx, trim, px + 2, top, 2, bottom - top);
    box(ctx, trim, px - 3, top, 16, 3);
    box(ctx, color, px - 4, bottom - 6, 18, 6);
  }
}

/** World 1-1 & 1-5 story signposts: mounted slightly higher so Youssif walks cleanly below text lines. */
function drawOriginSign(ctx: Ctx, exhibit: Exhibit, index: number, screenX: number, groundY: number, lang: Lang, width: number, wake: number, time: number) {
  const theme = index % 2 === 0 ? WOOD : STONE;
  const W = 228, H = 152, bottom = -168, top = bottom - H;
  if (!onScreen(screenX - W / 2, W, width, 90)) return;
  const pop = -Math.round(wake * 4);
  ctx.save();
  ctx.translate(Math.round(screenX), groundY);
  posts(ctx, bottom + pop, 0, theme.border, theme.panelAlt);
  ctx.translate(0, pop);
  plaque(ctx, -W / 2, top, W, H, theme, 4, wake);
  for (let y = top + 30; y < bottom - 8; y += 28) box(ctx, theme.panelAlt, -W / 2 + 6, y, W - 12, 1);
  [[-W / 2 + 7, top + 7], [W / 2 - 11, top + 7], [-W / 2 + 7, bottom - 11], [W / 2 - 11, bottom - 11]].forEach(([nx, ny]) => {
    box(ctx, theme.border, nx ?? 0, ny ?? 0, 4, 4);
    box(ctx, theme.light, (nx ?? 0) + 1, (ny ?? 0) + 1, 1, 1);
  });
  chapterTag(ctx, exhibit.chapter, -W / 2 + 12, top + 7, theme.light, theme.border);
  drawSignBeacon(ctx, W / 2 - 22, top - 11, theme, wake, time);
  const layout = buildLayout(ctx, exhibit, lang, W - 36, H - 38, theme);
  drawLayout(ctx, layout, -W / 2 + 18, top + 24, W - 36, lang, theme.shadow);
  ctx.restore();
}

/** World 1-2: crisp Blueprint Boards mounted beside the rising skill towers. */
function drawBlueprintSign(ctx: Ctx, exhibit: Exhibit, screenX: number, groundY: number, lang: Lang, width: number, wake: number, time: number) {
  const W = 228, H = 152, bottom = -168, top = bottom - H;
  if (!onScreen(screenX - W / 2, W, width, 100)) return;
  const pop = -Math.round(wake * 4);
  ctx.save();
  ctx.translate(Math.round(screenX), groundY);
  for (const side of [-1, 1]) {
    const px = side * 84;
    box(ctx, '#071B22', px - 3, bottom + pop, 11, -(bottom + pop));
    box(ctx, '#2E6A72', px, bottom + pop, 6, -(bottom + pop));
    box(ctx, '#8AD7D8', px, bottom + pop, 1, -(bottom + pop));
    box(ctx, '#0A252D', px - 5, -6, 16, 6);
  }
  ctx.translate(0, pop);
  plaque(ctx, -W / 2, top, W, H, BLUEPRINT, 3, wake);
  ctx.globalAlpha = 0.28;
  for (let gx = -W / 2 + 16; gx < W / 2 - 8; gx += 16) box(ctx, BLUEPRINT.light, gx, top + 8, 1, H - 16);
  for (let gy = top + 16; gy < bottom - 8; gy += 16) box(ctx, BLUEPRINT.light, -W / 2 + 8, gy, W - 16, 1);
  ctx.globalAlpha = 1;
  [[-W / 2 + 9, top + 9], [W / 2 - 14, top + 9], [-W / 2 + 9, bottom - 14], [W / 2 - 14, bottom - 14]].forEach(([nx, ny], i) => {
    box(ctx, '#06171F', nx ?? 0, ny ?? 0, 5, 5);
    const blink = 0.55 + 0.45 * Math.sin(time * 2.4 + i * 1.9);
    ctx.globalAlpha = blink;
    box(ctx, BLUEPRINT.light, (nx ?? 0) + 1, (ny ?? 0) + 1, 2, 2);
    ctx.globalAlpha = 1;
  });
  chapterTag(ctx, exhibit.chapter, -W / 2 + 12, top + 7, '#74D7D9', '#06171F');
  drawSignBeacon(ctx, W / 2 - 22, top - 11, BLUEPRINT, wake, time);
  const layout = buildLayout(ctx, exhibit, lang, W - 36, H - 38, BLUEPRINT);
  drawLayout(ctx, layout, -W / 2 + 18, top + 24, W - 36, lang, BLUEPRINT.shadow);
  ctx.restore();
}

/** World 1-3: grounded CRT security consoles (never covered by medallions!). */
function drawCrtSign(ctx: Ctx, exhibit: Exhibit, screenX: number, groundY: number, lang: Lang, width: number, wake: number, time: number, red = false) {
  const W = 246, H = 264, top = -H - 12;
  if (!onScreen(screenX - W / 2, W, width, 100)) return;
  const pop = -Math.round(wake * 3);
  const theme: Theme = red
    ? { ...CRT, title: '#FFD9D4', meta: '#FFAE9F', body: '#FFE8E2', chip: '#FFC8BC', beacon: '#FF8A80', beaconRgb: '255, 126, 118' }
    : CRT;
  ctx.save();
  ctx.translate(Math.round(screenX), groundY);
  box(ctx, 'rgba(0, 0, 0, 0.36)', -W / 2 + 8, -16, W, 16);
  box(ctx, '#101916', -W / 2, -H + pop, W, H - pop);
  box(ctx, red ? '#492224' : '#1B3228', -W / 2 + 4, -H + 4 + pop, W - 8, H - 4 - pop);
  box(ctx, red ? '#853C40' : '#35624C', -W / 2 + 4, -H + 4 + pop, W - 8, 3);
  // Screen housing sits well above Youssif's head (-262 to -130)
  box(ctx, '#060A09', -W / 2 + 10, top + 14 + pop, W - 20, 128);
  box(ctx, red ? '#240D0F' : '#04160E', -W / 2 + 13, top + 17 + pop, W - 26, 120);
  const glow = red ? `rgba(255, 133, 133, ${0.12 + wake * 0.1})` : `rgba(81, 224, 146, ${0.12 + wake * 0.1})`;
  box(ctx, glow, -W / 2 + 15, top + 19 + pop, W - 30, 116);
  for (let sy = top + 20 + pop; sy < top + 136 + pop; sy += 4) box(ctx, 'rgba(0, 0, 0, 0.22)', -W / 2 + 14, sy, W - 28, 1);
  drawSignBeacon(ctx, W / 2 - 22, -H - 11 + pop, theme, wake, time);
  const layout = buildLayout(ctx, exhibit, lang, W - 44, 104, theme);
  drawLayout(ctx, layout, -W / 2 + 22, top + 25 + pop, W - 44, lang, theme.shadow);
  // Lower CRT control console strip
  box(ctx, '#10201A', -W / 2 + 20, -124, W - 40, 14);
  box(ctx, red ? '#C95E62' : '#53C48A', -W / 2 + 25, -119, 6, 4);
  for (let i = 0; i < 3; i++) box(ctx, '#243A30', W / 2 - 52 + i * 10, -120, 6, 6);
  box(ctx, '#0B1410', -W / 2 + 28, -18, 16, 18);
  box(ctx, '#0B1410', W / 2 - 44, -18, 16, 18);
  if (Math.sin(time * 5.5) > 0) box(ctx, theme.beacon, W / 2 - 24, -120, 4, 4);
  ctx.restore();
}

/** World 1-3: Five Linux medallions on their OWN separate grounded stone pedestals BESIDE CRT 3. */
function drawLinuxPedestals(ctx: Ctx, startWorldX: number, cameraX: number, groundY: number, width: number, time: number, playerX: number) {
  const medals: readonly [string, string, string][] = [
    ['FEDORA', 'F', '#4E94E4'],
    ['KALI', 'K', '#58C4B6'],
    ['UBUNTU', 'U', '#F09A4A'],
    ['PARROT', 'P', '#5AC8E0'],
    ['RHEL', 'R', '#E85D5D'],
  ];
  const spacing = 90;
  const totalW = spacing * medals.length;
  if (!onScreen(startWorldX - cameraX - 30, totalW + 60, width, 80)) return;
  medals.forEach(([name, letter, color], i) => {
    const worldX = startWorldX + i * spacing;
    const cx = worldX - cameraX;
    if (!onScreen(cx - 40, 80, width, 60)) return;
    const wake = wakeOf(playerX, worldX, 220);
    const pulse = 0.65 + 0.35 * Math.sin(time * 2.4 + i * 1.2);
    const bob = Math.round(Math.sin(time * 2.2 + i) * 2) - Math.round(wake * 3);

    ctx.save();
    ctx.translate(Math.round(cx), groundY);
    // Grounded stepped stone pedestal
    box(ctx, 'rgba(0, 0, 0, 0.34)', -26, -6, 56, 6);
    box(ctx, '#182420', -26, -12, 52, 12);
    box(ctx, '#31443C', -24, -12, 48, 3);
    box(ctx, '#1F2E28', -20, -68, 40, 56);
    box(ctx, '#3B5147', -18, -66, 6, 52);
    box(ctx, '#141E1A', 10, -66, 8, 52);
    // Pedestal capital & stone ledge
    box(ctx, '#263830', -24, -76, 48, 8);
    box(ctx, '#587266', -24, -76, 48, 2);
    // Distro name engraved on pedestal front
    ctx.direction = 'ltr';
    ctx.font = '5px "Press Start 2P", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#0A120E';
    ctx.fillText(name, 1, -40);
    ctx.fillStyle = wake > 0.2 ? '#EAFEF3' : '#9FD8BE';
    ctx.fillText(name, 0, -41);
    // Floating glowing medallion crest above the stone pedestal (clear of Youssif)
    const my = -124 + bob;
    const halo = ctx.createRadialGradient(0, my + 20, 4, 0, my + 20, 34);
    halo.addColorStop(0, `${color}${wake > 0.2 ? '66' : '38'}`);
    halo.addColorStop(1, `${color}00`);
    ctx.fillStyle = halo;
    ctx.fillRect(-34, my - 14, 68, 68);

    box(ctx, '#0A1210', -20, my, 40, 40);
    box(ctx, color, -18, my + 2, 36, 36);
    box(ctx, '#08120E', -13, my + 7, 26, 26);
    ctx.globalAlpha = 0.78 + 0.22 * pulse;
    ctx.font = '12px "Press Start 2P", monospace';
    ctx.fillStyle = color;
    ctx.fillText(letter, 0, my + 21);
    ctx.globalAlpha = 1;
    ctx.restore();
  });
}

/** World 1-4: grounded Arcade Showcase cabinet with interactive crown lamp & project screen. */
function drawArcadeSign(ctx: Ctx, exhibit: Exhibit, screenX: number, groundY: number, lang: Lang, width: number, wake: number, time: number) {
  const W = 238, top = -346, screenTop = -308, screenBottom = -172;
  if (!onScreen(screenX - W / 2, W, width, 100)) return;
  const pop = -Math.round(wake * 3);
  ctx.save();
  ctx.translate(Math.round(screenX), groundY);
  box(ctx, 'rgba(5, 6, 10, 0.4)', -W / 2 + 8, -14, W, 14);
  box(ctx, '#261C16', -W / 2, -24, W, 24);
  box(ctx, '#4B3824', -W / 2 + 3, -21, W - 6, 3);
  box(ctx, '#E0B75D', -W / 2 + 14, -17, W - 28, 1);
  box(ctx, '#3D291C', -W / 2, top + pop, W, -24 - (top + pop));
  box(ctx, '#6C4A2A', -W / 2 + 4, top + 4 + pop, 8, -28 - (top + pop));
  box(ctx, '#9A6D34', -W / 2 + 6, top + 8 + pop, 2, -38 - (top + pop));
  box(ctx, '#6C4A2A', W / 2 - 12, top + 4 + pop, 8, -28 - (top + pop));
  // Marquee header
  box(ctx, '#120F19', -W / 2 + 12, top + 8 + pop, W - 24, 20);
  box(ctx, '#6A3A3E', -W / 2 + 14, top + 10 + pop, W - 28, 16);
  box(ctx, '#E5BC5E', -W / 2 + 14, top + 10 + pop, W - 28, 2);
  const showcaseName = getTranslation(lang === 'ar' ? 'ar' : 'en').worlds.showcase.name;
  ctx.direction = lang === 'ar' ? 'rtl' : 'ltr';
  setFont(ctx, 5.4, lang, '700');
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#FFE4A6';
  ctx.fillText(`${showcaseName} · ${exhibit.chapter}`, 0, top + 19 + pop);
  ctx.direction = 'ltr';
  drawSignBeacon(ctx, W / 2 - 22, top - 11 + pop, ARCADE, wake, time);
  for (let i = 0; i < 9; i++) {
    const lit = 0.55 + 0.45 * Math.sin(time * 3 + i);
    ctx.globalAlpha = lit;
    box(ctx, i % 2 ? '#FFF0B4' : '#E6A849', -W / 2 + 18 + i * 25, top + 6 + pop, 2, 2);
    ctx.globalAlpha = 1;
  }
  // Project CRT display screen
  box(ctx, '#0A0910', -W / 2 + 8, screenTop + pop, W - 16, screenBottom - screenTop);
  box(ctx, '#281F36', -W / 2 + 12, screenTop + 4 + pop, W - 24, screenBottom - screenTop - 8);
  box(ctx, `rgba(62, 214, 223, ${0.1 + wake * 0.08})`, -W / 2 + 15, screenTop + 7 + pop, W - 30, screenBottom - screenTop - 14);
  for (let sy = screenTop + 10 + pop; sy < screenBottom - 8 + pop; sy += 4) box(ctx, 'rgba(0, 0, 0, 0.18)', -W / 2 + 14, sy, W - 28, 1);
  const layout = buildLayout(ctx, exhibit, lang, W - 44, screenBottom - screenTop - 24, ARCADE);
  drawLayout(ctx, layout, -W / 2 + 22, screenTop + 12 + pop, W - 44, lang, ARCADE.shadow);
  // Control deck sits cleanly above Youssif's head (-172..-130) with pixel arcade joystick & buttons
  box(ctx, '#1A1422', -W / 2 + 8, screenBottom, W - 16, 42);
  box(ctx, '#D5A84F', -W / 2 + 10, screenBottom + 2, W - 20, 1);
  box(ctx, '#32293D', -W / 2 + 18, screenBottom + 8, W - 36, 24);
  box(ctx, '#16111D', -W / 2 + 22, screenBottom + 11, W - 44, 18);
  // Retro arcade joystick (left) + 3 glowing action buttons (right)
  box(ctx, '#8A7E96', -W / 2 + 44, screenBottom + 16, 4, 10);
  box(ctx, '#E64855', -W / 2 + 41, screenBottom + 12, 10, 6);
  box(ctx, '#FF99A2', -W / 2 + 43, screenBottom + 13, 3, 2);
  box(ctx, '#F4C95D', W / 2 - 78, screenBottom + 17, 10, 6);
  box(ctx, '#4EE2FF', W / 2 - 62, screenBottom + 17, 10, 6);
  box(ctx, '#4ADE80', W / 2 - 46, screenBottom + 17, 10, 6);
  ctx.restore();
}

/** World 1-5: Cinema Marquee sign, grounded and warmly illuminated. */
function drawMarqueeSign(ctx: Ctx, exhibit: Exhibit, screenX: number, groundY: number, lang: Lang, width: number, wake: number, time: number) {
  const W = 236, H = 160, bottom = -168, top = bottom - H;
  if (!onScreen(screenX - W / 2, W, width, 100)) return;
  const pop = -Math.round(wake * 4);
  ctx.save();
  ctx.translate(Math.round(screenX), groundY);
  box(ctx, 'rgba(15, 9, 12, 0.34)', -W / 2 + 7, -15, W, 15);
  box(ctx, '#3A2820', -W / 2 + 24, bottom + pop, 9, -(bottom + pop));
  box(ctx, '#6B4A32', -W / 2 + 26, bottom + pop, 3, -(bottom + pop));
  box(ctx, '#3A2820', W / 2 - 33, bottom + pop, 9, -(bottom + pop));
  box(ctx, '#6B4A32', W / 2 - 31, bottom + pop, 3, -(bottom + pop));
  ctx.translate(0, pop);
  plaque(ctx, -W / 2, top, W, H, MARQUEE, 4, wake);
  box(ctx, MARQUEE.light, -W / 2 + 8, top + 8, W - 16, 2);
  box(ctx, MARQUEE.light, -W / 2 + 8, bottom - 10, W - 16, 2);
  drawSignBeacon(ctx, W / 2 - 22, top - 11, MARQUEE, wake, time);
  for (let i = 0; i < 11; i++) {
    const lit = 0.55 + 0.45 * Math.sin(time * 2.8 + i * 0.9);
    ctx.globalAlpha = lit;
    box(ctx, '#FFF0B0', -W / 2 + 13 + i * 20, top + 5, 3, 3);
    box(ctx, '#FFE09A', -W / 2 + 13 + i * 20, bottom - 7, 2, 2);
    ctx.globalAlpha = 1;
  }
  const layout = buildLayout(ctx, exhibit, lang, W - 36, H - 34, MARQUEE);
  drawLayout(ctx, layout, -W / 2 + 18, top + 16, W - 36, lang, MARQUEE.shadow);
  ctx.restore();
}

/** World 1-3: Two tidy, breathable parchment scrolls revealed smoothly ONLY after the chest opens. */
const CREDENTIAL_SCROLLS: readonly { title: { en: string; ar: string }; items: readonly { en: string; ar: string }[] }[] = [
  {
    title: { en: 'AI · ML · SECURITY', ar: 'الذكاء الاصطناعي والأمن' },
    items: [
      { en: 'DeepLearning.AI LLMs', ar: 'DeepLearning.AI LLMs' },
      { en: 'Stanford ML · MIT 6.S191', ar: 'Stanford ML · MIT 6.S191' },
      { en: 'Hugging Face Agents', ar: 'Hugging Face Agents' },
      { en: 'PortSwigger WSA', ar: 'PortSwigger WSA' },
    ],
  },
  {
    title: { en: 'SYSTEMS · BUSINESS · BIS', ar: 'الأنظمة والأعمال والجامعة' },
    items: [
      { en: 'Red Hat RHEL', ar: 'Red Hat RHEL' },
      { en: 'Full Stack Open', ar: 'Full Stack Open' },
      { en: 'YC Startup School · Wharton', ar: 'YC Startup School · Wharton' },
      { en: 'Helwan Univ. BIS', ar: 'جامعة حلوان · BIS' },
    ],
  },
];

function drawDualCredentialScrolls(ctx: Ctx, chestCenterX: number, groundY: number, lang: Lang, width: number, time: number, openProgress: number) {
  if (openProgress <= 0.04) return;
  const W = 224, H = 148, gap = 26;
  const easeOpen = ease(openProgress);
  const riseOffset = Math.round((1 - easeOpen) * 44);
  const top = -326 + riseOffset;
  const centers = [chestCenterX - W / 2 - gap / 2, chestCenterX + W / 2 + gap / 2];

  centers.forEach((cx, idx) => {
    const card = CREDENTIAL_SCROLLS[idx];
    if (!card || !onScreen(cx - W / 2, W, width, 100)) return;
    ctx.save();
    ctx.globalAlpha = easeOpen;
    ctx.translate(Math.round(cx), groundY);
    const bottom = top + H;
    // Shadow, wooden scroll rollers, cream parchment body
    box(ctx, 'rgba(6, 4, 4, 0.42)', -W / 2 + 5, top + 6, W, H);
    box(ctx, '#654020', -W / 2 - 7, top + 3, 12, H - 6);
    box(ctx, '#C6954B', -W / 2 - 4, top + 5, 6, H - 10);
    box(ctx, '#654020', W / 2 - 5, top + 3, 12, H - 6);
    box(ctx, '#C6954B', W / 2 - 2, top + 5, 6, H - 10);
    box(ctx, '#472B16', -W / 2, top, W, H);
    box(ctx, '#EFE0B4', -W / 2 + 3, top + 3, W - 6, H - 6);
    box(ctx, '#FFF5D6', -W / 2 + 5, top + 5, W - 10, 2);
    box(ctx, '#C7A062', -W / 2 + 5, bottom - 7, W - 10, 2);
    // Title banner inside scroll
    box(ctx, '#D8BA7C', -W / 2 + 10, top + 10, W - 20, 22);
    box(ctx, '#B7914F', -W / 2 + 10, top + 31, W - 20, 1);
    ctx.direction = lang === 'ar' ? 'rtl' : 'ltr';
    setFont(ctx, 6.2, lang, '700');
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#3B2312';
    ctx.fillText(card.title[lang], 0, top + 21);

    // 4 crisp, generously spaced credential rows
    setFont(ctx, 5.7, lang, '600');
    ctx.textAlign = lang === 'ar' ? 'right' : 'left';
    ctx.textBaseline = 'top';
    const textX = lang === 'ar' ? W / 2 - 17 : -W / 2 + 17;
    card.items.forEach((item, r) => {
      const ry = top + 43 + r * 24;
      const bx = lang === 'ar' ? W / 2 - 12 : -W / 2 + 10;
      box(ctx, '#9C6B2C', bx, ry + 3, 4, 4);
      ctx.fillStyle = '#3F2715';
      ctx.fillText(item[lang], textX, ry);
    });
    ctx.direction = 'ltr';

    // Corner golden sparkle glints
    const gleam = 0.55 + 0.45 * Math.sin(time * 3.4 + idx * 1.4);
    ctx.globalAlpha = easeOpen * gleam;
    box(ctx, '#FFF7CC', -W / 2 + 7, top + 7, 3, 3);
    box(ctx, '#FFF7CC', W / 2 - 10, bottom - 11, 3, 3);
    ctx.restore();
  });
}

/** Engraved stone plaque mounted beside the chess monument in World 1-5. */
function drawChessPlaque(ctx: Ctx, screenX: number, groundY: number, lang: Lang, width: number, t: ReturnType<typeof getTranslation>, wake: number, time: number) {
  const W = 166, H = 104, top = -114;
  if (!onScreen(screenX - W / 2, W, width, 80)) return;
  ctx.save();
  ctx.translate(Math.round(screenX), groundY);
  box(ctx, '#3A3226', -W / 2 + 20, -18, W - 40, 18);
  plaque(ctx, -W / 2, top, W, H, STONE, 4, wake);
  drawSignBeacon(ctx, W / 2 - 20, top - 11, STONE, wake, time);
  box(ctx, STONE.panelAlt, -W / 2 + 10, top + 46, W - 20, 1);
  ctx.direction = lang === 'ar' ? 'rtl' : 'ltr';
  setFont(ctx, 5.8, lang, '700');
  const title = wrap(ctx, t.beyondArt.chessTop, W - 24);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  title.forEach((line, i) => {
    ctx.fillStyle = STONE.shadow;
    ctx.fillText(line, 1, top + 12 + i * 13);
    ctx.fillStyle = '#FFF2C8';
    ctx.fillText(line, 0, top + 11 + i * 13);
  });
  setFont(ctx, 5.6, lang, '700');
  ctx.fillStyle = STONE.meta;
  ctx.fillText(t.beyondArt.chessSub, 0, top + 54);
  setFont(ctx, 5, lang, '600');
  ctx.fillStyle = STONE.body;
  ctx.fillText(lang === 'ar' ? 'نقلة واحدة تفصلنا' : 'ONE MORE GAME', 0, top + 80);
  ctx.direction = 'ltr';
  box(ctx, STONE.panelAlt, -W / 2 + 18, top + 74, W - 36, 1);
  ctx.restore();
}

/** High garage plaques: well above each roofline, clear of Youssif's head and violin. */
function carPlaques(ctx: Ctx, level: WorldLevel, cameraX: number, width: number, lang: Lang, playerX: number, time: number) {
  const cars = level.landmarks.filter((item) => item.kind === 'car');
  if (!cars.length) return;
  const first = cars[0] as Landmark;
  const last = cars[cars.length - 1] as Landmark;
  const beamX = first.x - 30;
  const beamW = last.x + last.width - first.x + 60;
  const beamY = 262;
  if (onScreen(beamX - cameraX, beamW, width, 180)) {
    box(ctx, 'rgba(9, 10, 12, 0.34)', beamX - cameraX + 3, beamY + 3, beamW, 9);
    box(ctx, '#292725', beamX - cameraX, beamY, beamW, 8);
    box(ctx, '#7B7363', beamX - cameraX, beamY + 1, beamW, 1);
    for (let bx = beamX + 20; bx < beamX + beamW - 20; bx += 76) box(ctx, '#171717', bx - cameraX, beamY + 3, 3, 3);
    box(ctx, '#171717', beamX - cameraX + 2, beamY, 9, level.groundY - beamY);
    box(ctx, '#171717', beamX - cameraX + beamW - 11, beamY, 9, level.groundY - beamY);
    const garageTitle = exhibits.find((item) => item.id === 'beyond-cars')?.title[lang] ?? 'THE DREAM GARAGE';
    ctx.direction = lang === 'ar' ? 'rtl' : 'ltr';
    setFont(ctx, 6.4, lang, '700');
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#F2E0B0';
    ctx.fillText(garageTitle, beamX - cameraX + beamW / 2, beamY - 11);
    ctx.direction = 'ltr';
  }
  const t = getTranslation(lang === 'ar' ? 'ar' : 'en');
  const names = [t.cars.bmw, t.cars.impala, t.cars.pontiac];
  cars.forEach((car, i) => {
    const worldCx = car.x + car.width / 2;
    const cx = worldCx - cameraX;
    if (!onScreen(cx - 102, 204, width, 80)) return;
    const wake = wakeOf(playerX, worldCx, 230);
    const W = 198, H = 56, top = 276;
    box(ctx, '#1B1612', cx - 2, beamY + 8, 4, top - beamY - 8);
    box(ctx, '#6F583B', cx - 1, beamY + 8, 1, top - beamY - 8);
    plaque(ctx, cx - W / 2, top, W, H, i === 0 ? WOOD : STONE, 3, wake);
    if (wake > 0.1) drawSignBeacon(ctx, cx + W / 2 - 18, top - 11, i === 0 ? WOOD : STONE, wake, time);
    const name = names[i] ?? '';
    ctx.direction = lang === 'ar' ? 'rtl' : 'ltr';
    setFont(ctx, 5.5, lang, '700');
    const lines = wrap(ctx, name, W - 22).slice(0, 2);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    lines.forEach((line, lineIndex) => {
      ctx.fillStyle = '#F6E8C8';
      ctx.fillText(line, cx, top + 10 + lineIndex * 13);
    });
    setFont(ctx, 4.6, lang, '600');
    ctx.fillStyle = '#E6BE72';
    const bay = lang === 'ar' ? (['موقف ٠١', 'موقف ٠٢', 'موقف ٠٣'][i] ?? 'موقف') : `BAY 0${i + 1}`;
    ctx.fillText(bay, cx, top + 40);
    ctx.direction = 'ltr';
  });
}

/** Subtle moss & ivy sprigs framing the base of the Golden Chess Knight's stone pedestal. */
function drawIvy(ctx: Ctx, level: WorldLevel, cameraX: number, width: number, time: number) {
  const knight = level.landmarks.find((item) => item.kind === 'knight');
  if (!knight) return;
  const x = knight.x - cameraX;
  if (!onScreen(x - 30, 120, width, 60)) return;
  for (let i = 0; i < 6; i++) {
    const lx = x - 14 + (i * 15) % 72;
    const ly = 486 + (i * 7) % 24;
    const sway = Math.sin(time * 1.3 + i) * 1.2;
    box(ctx, '#1C3426', lx + sway, ly, 6, 4);
    box(ctx, '#3F7346', lx + 1 + sway, ly + 1, 3, 2);
    if (i % 2 === 0) box(ctx, '#7BAE62', lx + 2 + sway, ly + 1, 1, 1);
  }
}

function drawForWorld(ctx: Ctx, level: WorldLevel, cameraX: number, width: number, time: number, locale: Locale, playerX: number, chestOpen: number) {
  const lang = langOf(locale);
  const list = exhibits.filter((item) => item.world === level.id);
  if (level.id === 'origin') {
    list.forEach((exhibit, index) => {
      const wake = wakeOf(playerX, exhibit.x);
      drawOriginSign(ctx, exhibit, index, exhibit.x - cameraX, level.groundY, lang, width, wake, time);
    });
    return;
  }
  if (level.id === 'engine-room') {
    for (const exhibit of list) {
      const wake = wakeOf(playerX, exhibit.x);
      drawBlueprintSign(ctx, exhibit, exhibit.x - cameraX, level.groundY, lang, width, wake, time);
    }
    return;
  }
  if (level.id === 'underground') {
    for (const exhibit of list) {
      if (exhibit.id === 'security-credentials') {
        drawDualCredentialScrolls(ctx, exhibit.x - cameraX, level.groundY, lang, width, time, chestOpen);
      } else {
        const wake = wakeOf(playerX, exhibit.x);
        drawCrtSign(ctx, exhibit, exhibit.x - cameraX, level.groundY, lang, width, wake, time, exhibit.id === 'security-offense');
      }
    }
    // Five Linux medallions on their own separate grounded stone pedestals beside CRT 3 (x = 3360..3720)
    drawLinuxPedestals(ctx, 3360, cameraX, level.groundY, width, time, playerX);
    return;
  }
  if (level.id === 'showcase') {
    for (const exhibit of list) {
      const wake = wakeOf(playerX, exhibit.x);
      drawArcadeSign(ctx, exhibit, exhibit.x - cameraX, level.groundY, lang, width, wake, time);
    }
    return;
  }
  // 1-5: grounded story signs, cinema marquee, overhead garage plaques, chess plaque, golden knight ivy.
  list.forEach((exhibit, index) => {
    const wake = wakeOf(playerX, exhibit.x);
    if (exhibit.id === 'beyond-cinema') drawMarqueeSign(ctx, exhibit, exhibit.x - cameraX, level.groundY, lang, width, wake, time);
    else if (exhibit.id === 'beyond-cars' || exhibit.id === 'beyond-chess-rating') return;
    else drawOriginSign(ctx, exhibit, index, exhibit.x - cameraX, level.groundY, lang, width, wake, time);
  });
  carPlaques(ctx, level, cameraX, width, lang, playerX, time);
  const chess = level.triggers.find((item) => item.id === 'beyond-chess-rating');
  if (chess) {
    const plaqueX = chess.x + chess.width / 2 + 128;
    drawChessPlaque(ctx, plaqueX - cameraX, level.groundY, lang, width, getTranslation(locale), wakeOf(playerX, plaqueX), time);
  }
  drawIvy(ctx, level, cameraX, width, time);
}

/** All story content lives in the world, anchored to the ground with proximity wake-up beacons. */
export function drawWorldSigns(ctx: Ctx, level: WorldLevel, cameraX: number, width: number, time: number, locale: Locale, playerX = 0, chestOpen = 0) {
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  drawForWorld(ctx, level, cameraX, width, time, locale, playerX, chestOpen);
  ctx.restore();
}
