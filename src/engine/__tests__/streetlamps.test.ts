import { describe, expect, it, vi } from 'vitest';
import { levels } from '../../data/levels';
import { drawStreetlamps } from '../streetlamps';

function makeCtx() {
  const lampXs: number[] = [];
  const grad = { addColorStop: vi.fn() };
  const ctx = {
    fillStyle: '',
    globalAlpha: 1,
    fillRect: vi.fn(),
    createLinearGradient: vi.fn(() => grad),
    createRadialGradient: vi.fn((x: number) => { lampXs.push(x); return grad; }),
    beginPath: vi.fn(),
    moveTo: vi.fn(),
    lineTo: vi.fn(),
    ellipse: vi.fn(),
    closePath: vi.fn(),
    fill: vi.fn(),
  };
  return { ctx: ctx as unknown as CanvasRenderingContext2D, lampXs };
}

describe('drawStreetlamps', () => {
  it('grounds streetlamps in all 5 worlds and skips the empty right castle plaza buffer in World 1-5', () => {
    for (const level of levels) {
      const { ctx, lampXs } = makeCtx();
      drawStreetlamps(ctx, level, 0, level.width, 1.2);
      expect(lampXs.length).toBeGreaterThan(0);
      if (level.id === 'beyond') {
        expect(Math.max(...lampXs)).toBeLessThanOrEqual(7000);
      }
    }
  });
});
