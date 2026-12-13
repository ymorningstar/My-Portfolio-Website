import { describe, expect, it, vi } from 'vitest';
import { levels } from '../../data/levels';
import { drawWorldSigns } from '../signs';

function makeCtx() {
  const calls: string[] = [];
  const grad = { addColorStop: vi.fn() };
  const ctx = {
    fillStyle: '',
    strokeStyle: '',
    lineWidth: 1,
    font: '',
    textAlign: 'left',
    textBaseline: 'alphabetic',
    direction: 'ltr',
    globalAlpha: 1,
    fillRect: vi.fn(() => { calls.push('fillRect'); }),
    fillText: vi.fn((text: string) => { calls.push(`text:${text}`); }),
    measureText: vi.fn((text: string) => ({ width: text.length * 6 })),
    createLinearGradient: vi.fn(() => grad),
    createRadialGradient: vi.fn(() => grad),
    beginPath: vi.fn(),
    moveTo: vi.fn(),
    lineTo: vi.fn(),
    closePath: vi.fn(),
    fill: vi.fn(),
    stroke: vi.fn(),
    save: vi.fn(),
    restore: vi.fn(),
    translate: vi.fn(),
  };
  return { ctx: ctx as unknown as CanvasRenderingContext2D, calls };
}

describe('drawWorldSigns', () => {
  it('renders signs in EN and AR across all 5 worlds with RTL restoration', () => {
    for (const level of levels) {
      for (const locale of ['en', 'ar'] as const) {
        const { ctx, calls } = makeCtx();
        drawWorldSigns(ctx, level, 0, level.width, 2.5, locale, 3500, 1);
        expect(calls.length).toBeGreaterThan(0);
        expect(ctx.direction).toBe('ltr');
      }
    }
  });

  it('handles off-screen camera & zero chest progress cleanly without throwing', () => {
    const { ctx } = makeCtx();
    drawWorldSigns(ctx, levels[2], 99999, 390, 0, 'en', 0, 0);
    expect(ctx.save).toHaveBeenCalledTimes(1);
    expect(ctx.restore).toHaveBeenCalledTimes(1);
  });
});
