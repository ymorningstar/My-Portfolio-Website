type Ctx = CanvasRenderingContext2D;

const box = (ctx: Ctx, color: string, x: number, y: number, w: number, h: number) => {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
};
const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const ease = (v: number) => { const t = clamp01(v); return t * t * (3 - 2 * t); };
const wakeOf = (playerX: number, worldX: number, range = 220) => ease(1 - clamp01(Math.abs(playerX - worldX) / range));
const onScreen = (x: number, w: number, width: number, pad = 60) => x + w >= -pad && x <= width + pad;

/** World 1-3: Five Linux cyber-stone pedestals beside CRT 3 with custom pixel-art distro crests. */
export function drawLinuxPedestals(ctx: Ctx, startWorldX: number, cameraX: number, groundY: number, width: number, time: number, playerX: number) {
  const medals: readonly { name: string; color: string; accent: string; kind: 'fedora' | 'kali' | 'ubuntu' | 'parrot' | 'rhel' }[] = [
    { name: 'FEDORA', color: '#4E94E4', accent: '#DBEAFE', kind: 'fedora' },
    { name: 'KALI', color: '#58C4B6', accent: '#CCFBF1', kind: 'kali' },
    { name: 'UBUNTU', color: '#F09A4A', accent: '#FFEDD5', kind: 'ubuntu' },
    { name: 'PARROT', color: '#5AC8E0', accent: '#E0F2FE', kind: 'parrot' },
    { name: 'RHEL', color: '#E85D5D', accent: '#FEE2E2', kind: 'rhel' },
  ];
  const spacing = 90;
  const totalW = spacing * medals.length;
  if (!onScreen(startWorldX - cameraX - 30, totalW + 60, width, 80)) return;
  medals.forEach(({ name, color, accent, kind }, i) => {
    const worldX = startWorldX + i * spacing;
    const cx = worldX - cameraX;
    if (!onScreen(cx - 42, 84, width, 60)) return;
    const wake = wakeOf(playerX, worldX, 220);
    const pulse = 0.72 + 0.28 * Math.sin(time * 2.4 + i * 1.2);
    const bob = Math.round(Math.sin(time * 2.2 + i) * 2) - Math.round(wake * 3);

    ctx.save();
    ctx.translate(Math.round(cx), groundY);
    // Grounded stepped obsidian & emerald-veined cyber pedestal
    box(ctx, 'rgba(0, 0, 0, 0.38)', -28, -5, 58, 5);
    box(ctx, '#121B18', -27, -14, 54, 14);
    box(ctx, '#2C4239', -25, -14, 50, 3);
    box(ctx, '#192622', -22, -72, 44, 58);
    // Fluted column ribs & light bevel
    box(ctx, '#2D453B', -20, -70, 5, 54);
    box(ctx, '#111A17', -10, -68, 3, 52);
    box(ctx, '#111A17', 7, -68, 3, 52);
    box(ctx, '#0E1613', 13, -70, 7, 54);
    // Cyber rune trace & status diode
    box(ctx, wake > 0.25 ? color : '#2B4B3E', -1, -66, 2, 16);
    box(ctx, color, -2, -10, 4, 3);
    // Carved top capital & rim
    box(ctx, '#22332C', -26, -80, 52, 8);
    box(ctx, '#587A6B', -26, -80, 52, 2);
    box(ctx, color, -18, -74, 36, 2);
    // Engraved bronze-dark nameplate on pedestal front
    box(ctx, '#0A120E', -23, -49, 46, 17);
    box(ctx, '#334C40', -23, -49, 46, 1);
    box(ctx, color, -21, -47, 2, 13);
    ctx.direction = 'ltr';
    ctx.font = '4.8px "Press Start 2P", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#060A08';
    ctx.fillText(name, 1, -39);
    ctx.fillStyle = wake > 0.2 ? accent : '#B8EBCE';
    ctx.fillText(name, 0, -40);

    // Glowing holographic distro emblem hovering cleanly above the capital
    const my = -132 + bob;
    const halo = ctx.createRadialGradient(0, my + 22, 4, 0, my + 22, 38);
    halo.addColorStop(0, `${color}${wake > 0.2 ? '70' : '42'}`);
    halo.addColorStop(1, `${color}00`);
    ctx.fillStyle = halo;
    ctx.fillRect(-38, my - 16, 76, 76);

    box(ctx, '#08100E', -22, my, 44, 44);
    box(ctx, color, -20, my + 2, 40, 40);
    box(ctx, '#071310', -16, my + 6, 32, 32);
    box(ctx, accent, -18, my + 4, 6, 2);
    ctx.globalAlpha = 0.85 + 0.15 * pulse;
    if (kind === 'fedora') {
      box(ctx, '#1E4C8F', -14, my + 8, 28, 28);
      box(ctx, accent, -3, my + 12, 10, 4);
      box(ctx, accent, -3, my + 12, 4, 18);
      box(ctx, accent, -8, my + 20, 14, 4);
      box(ctx, accent, -10, my + 24, 5, 6);
    } else if (kind === 'kali') {
      box(ctx, color, -10, my + 13, 18, 4);
      box(ctx, accent, -4, my + 10, 12, 3);
      box(ctx, color, 2, my + 17, 10, 4);
      box(ctx, color, -7, my + 21, 14, 4);
      box(ctx, accent, -10, my + 25, 18, 4);
      box(ctx, color, -11, my + 29, 8, 4);
    } else if (kind === 'ubuntu') {
      box(ctx, color, -9, my + 14, 18, 16);
      box(ctx, '#071310', -5, my + 18, 10, 8);
      box(ctx, accent, -2, my + 10, 5, 5);
      box(ctx, accent, -12, my + 26, 5, 5);
      box(ctx, accent, 7, my + 26, 5, 5);
    } else if (kind === 'parrot') {
      box(ctx, accent, -6, my + 12, 14, 5);
      box(ctx, color, -10, my + 17, 18, 5);
      box(ctx, color, -6, my + 22, 15, 5);
      box(ctx, accent, -1, my + 27, 9, 6);
      box(ctx, '#FACC15', 8, my + 14, 4, 4);
    } else {
      box(ctx, color, -7, my + 14, 14, 7);
      box(ctx, accent, -8, my + 19, 16, 2);
      box(ctx, color, -13, my + 22, 26, 4);
      box(ctx, '#FCA5A5', -4, my + 28, 8, 4);
    }
    ctx.globalAlpha = 1;
    ctx.restore();
  });
}
