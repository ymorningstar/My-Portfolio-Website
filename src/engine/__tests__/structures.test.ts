import { describe, expect, it, vi } from 'vitest';
import { levels } from '../../data/levels';
import { drawCityLandmark, drawTowerLandmark } from '../structures';

function makeCtx() {
  return {
    fillStyle: '',
    strokeStyle: '',
    lineWidth: 1,
    globalAlpha: 1,
    fillRect: vi.fn(),
    beginPath: vi.fn(),
    moveTo: vi.fn(),
    lineTo: vi.fn(),
    stroke: vi.fn(),
  } as unknown as CanvasRenderingContext2D;
}

describe('structures rendering', () => {
  it('renders city & tower landmarks cleanly across worlds', () => {
    const ctx = makeCtx();
    for (const level of levels) {
      for (const landmark of level.landmarks) {
        if (landmark.kind === 'city') drawCityLandmark(ctx, landmark, 0, 1.0);
        if (landmark.kind === 'tower') drawTowerLandmark(ctx, landmark, 0, 1.0);
      }
    }
    expect(ctx.fillRect).toHaveBeenCalled();
  });
});
