import { describe, expect, it, vi } from 'vitest';
import { levels } from '../../data/levels';
import { drawCelestial, drawCloudLayer, drawSkyGradient } from '../celestial';

function makeCtx() {
  const stops: string[] = [];
  const grad = { addColorStop: vi.fn((_o: number, color: string) => { stops.push(color); }) };
  const ctx = {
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
    save: vi.fn(),
    restore: vi.fn(),
    translate: vi.fn(),
    rotate: vi.fn(),
  };
  return { ctx: ctx as unknown as CanvasRenderingContext2D, stops };
}

describe('celestial rendering', () => {
  it('renders World 1-1 warm sunrise sky & celestial bodies across all worlds', () => {
    for (const level of levels) {
      const { ctx, stops } = makeCtx();
      drawSkyGradient(ctx, level, 1024, 640);
      drawCelestial(ctx, level, 0, 1024, 640, 2.0);
      drawCloudLayer(ctx, level, 0, 1024, 2.0);
      if (level.id === 'origin') expect(stops).toContain('#F39B6D');
      expect(ctx.fillRect).toHaveBeenCalled();
    }
  });
});
