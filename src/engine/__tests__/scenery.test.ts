import { describe, expect, it, vi } from 'vitest';
import { levels } from '../../data/levels';
import { drawBackdrop } from '../scenery';

function makeCtx() {
  const grad = { addColorStop: vi.fn() };
  return {
    fillStyle: '',
    strokeStyle: '',
    lineWidth: 1,
    globalAlpha: 1,
    fillRect: vi.fn(),
    createLinearGradient: vi.fn(() => grad),
    createRadialGradient: vi.fn(() => grad),
    beginPath: vi.fn(),
    moveTo: vi.fn(),
    lineTo: vi.fn(),
    arc: vi.fn(),
    ellipse: vi.fn(),
    closePath: vi.fn(),
    fill: vi.fn(),
    stroke: vi.fn(),
    setLineDash: vi.fn(),
    lineDashOffset: 0,
    save: vi.fn(),
    restore: vi.fn(),
    translate: vi.fn(),
    rotate: vi.fn(),
  } as unknown as CanvasRenderingContext2D;
}

describe('drawBackdrop', () => {
  it('draws handcrafted architecture across all 5 worlds cleanly', () => {
    for (const level of levels) {
      const ctx = makeCtx();
      drawBackdrop(ctx, level, 0, level.width, 640, 1.5);
      expect(ctx.fillRect).toHaveBeenCalled();
    }
  });
});
