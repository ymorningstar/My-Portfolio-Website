import { describe, expect, it, vi } from 'vitest';
import { drawLinuxPedestals } from '../linux-pedestals';

function makeMockCtx() {
  const texts: string[] = [];
  const rects: number[][] = [];
  const ctx = {
    fillStyle: '',
    strokeStyle: '',
    lineWidth: 1,
    font: '',
    textAlign: 'left',
    textBaseline: 'alphabetic',
    direction: 'ltr',
    globalAlpha: 1,
    createRadialGradient: vi.fn(() => ({ addColorStop: vi.fn() })),
    fillRect: vi.fn((x: number, y: number, w: number, h: number) => { rects.push([x, y, w, h]); }),
    fillText: vi.fn((t: string) => { texts.push(t); }),
    save: vi.fn(),
    restore: vi.fn(),
    translate: vi.fn(),
  };
  return { ctx: ctx as unknown as CanvasRenderingContext2D, texts, rects };
}

describe('drawLinuxPedestals', () => {
  it('renders all 5 Linux distro pedestals when within the viewport', () => {
    const { ctx, texts, rects } = makeMockCtx();
    drawLinuxPedestals(ctx, 3360, 3200, 520, 1280, 1.5, 3540);
    expect(rects.length).toBeGreaterThan(20);
    expect(texts.length).toBe(10);
    expect([...new Set(texts)]).toEqual(['FEDORA', 'KALI', 'UBUNTU', 'PARROT', 'RHEL']);
  });

  it('skips drawing cleanly when all pedestals are offscreen', () => {
    const { ctx, texts, rects } = makeMockCtx();
    drawLinuxPedestals(ctx, 3360, 0, 520, 800, 1.5, 100);
    expect(rects.length).toBe(0);
    expect(texts.length).toBe(0);
  });
});
