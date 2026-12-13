import { describe, expect, it, vi } from 'vitest';
import { levels } from '../../data/levels';
import { drawWorldEffects, pixelLabel } from '../world-effects';

function makeCtx() {
  const texts: string[] = [];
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
    fillRect: vi.fn(),
    fillText: vi.fn((t: string) => { texts.push(t); }),
    measureText: vi.fn((t: string) => ({ width: t.length * 6 })),
    createLinearGradient: vi.fn(() => grad),
    createRadialGradient: vi.fn(() => grad),
    setLineDash: vi.fn(),
    lineDashOffset: 0,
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
  return { ctx: ctx as unknown as CanvasRenderingContext2D, texts };
}

describe('drawWorldEffects', () => {
  it('draws world effects for each world and skips invalid alpha labels cleanly', () => {
    for (const level of levels) {
      const { ctx } = makeCtx();
      drawWorldEffects(ctx, level, 0, level.width, 1.5, 4500, [], 'en', 0.8);
      expect(ctx.restore).toHaveBeenCalled();
    }
    const { ctx, texts } = makeCtx();
    pixelLabel(ctx, 'Hidden', 10, 10, '#FFF', 8, 'en', 0.01);
    expect(texts).toHaveLength(0);
    pixelLabel(ctx, 'يوسف', 10, 10, '#FFF', 8, 'ar', 1);
    expect(texts).toContain('يوسف');
  });
});
