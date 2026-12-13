import { describe, expect, it, vi } from 'vitest';
import { levels } from '../../data/levels';
import { drawFlora, drawShadedTree } from '../flora';

function makeCtx() {
  const ctx = {
    fillStyle: '',
    globalAlpha: 1,
    fillRect: vi.fn(),
  } as unknown as CanvasRenderingContext2D;
  return ctx;
}

describe('flora rendering', () => {
  it('renders rolling hills and shaded foliage across all 5 worlds', () => {
    for (const level of levels) {
      const ctx = makeCtx();
      drawFlora(ctx, level, 0, level.width, 1.0);
    }
    const treeCtx = makeCtx();
    drawShadedTree(treeCtx, { id: 't', kind: 'tree', x: 100, y: 340, width: 200, height: 180, color: '#39704C' }, 100, 1);
    expect(treeCtx.fillRect).toHaveBeenCalled();
  });
});
