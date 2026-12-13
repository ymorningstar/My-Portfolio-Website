import { describe, expect, it, vi } from 'vitest';
import { levels } from '../../data/levels';
import { drawBiome } from '../biomes';

function makeCtx() {
  const fills: string[] = [];
  const grad = { addColorStop: vi.fn() };
  const ctx = {
    canvas: { width: 1024, height: 640 },
    fillStyle: '',
    strokeStyle: '',
    lineWidth: 1,
    font: '',
    textAlign: 'left',
    textBaseline: 'alphabetic',
    direction: 'ltr',
    globalAlpha: 1,
    fillRect: vi.fn(() => { fills.push(String(ctx.fillStyle)); }),
    fillText: vi.fn(),
    measureText: vi.fn((text: string) => ({ width: text.length * 6 })),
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
    drawImage: vi.fn(),
    imageSmoothingEnabled: false,
    setLineDash: vi.fn(),
    lineDashOffset: 0,
    save: vi.fn(),
    restore: vi.fn(),
    translate: vi.fn(),
    rotate: vi.fn(),
  };
  return { ctx: ctx as unknown as CanvasRenderingContext2D, fills };
}

describe('drawBiome', () => {
  vi.stubGlobal('document', {
    createElement: () => ({ width: 0, height: 0, getContext: () => makeCtx().ctx }),
  });

  it('draws Cairo Egyptian, US, Spain & Germany flag palettes cleanly in World 1-1', () => {
    const { ctx, fills } = makeCtx();
    drawBiome(ctx, levels[0], 4300, 640, 640, 1.2, 0, 0, 'en');
    expect(fills).toContain('#CE1126'); // Egypt red
    expect(fills).toContain('#1B3C82'); // USA navy canton
    expect(fills).toContain('#F1BF00'); // Spain gold
    expect(fills).toContain('#FFCE00'); // Germany gold
  });

  it('draws all 5 worlds including empty offscreen slices cleanly', () => {
    for (const level of levels) {
      const { ctx } = makeCtx();
      drawBiome(ctx, level, 0, 1024, 640, 0.5, 0.4, 0.5, 'ar');
      drawBiome(ctx, level, -5000, 0, 0, 0, 0, 0, 'en');
      expect(ctx.fillRect).toHaveBeenCalled();
    }
  });
});
