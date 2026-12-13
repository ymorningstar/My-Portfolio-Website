import { describe, expect, it, vi } from 'vitest';
import { levels } from '../../data/levels';
import { drawBiomeDetails, FINALE_PLAZA_X } from '../biome-details';

function makeCtx() {
  const texts: string[] = [];
  const ctx = {
    fillStyle: '',
    font: '',
    textAlign: 'left',
    textBaseline: 'alphabetic',
    direction: 'ltr',
    fillRect: vi.fn(),
    fillText: vi.fn((t: string) => { texts.push(t); }),
    save: vi.fn(),
    restore: vi.fn(),
  };
  return { ctx: ctx as unknown as CanvasRenderingContext2D, texts };
}

describe('drawBiomeDetails', () => {
  it('paints flagpole cloth text in EN & AR and centers FINALE_PLAZA_X cleanly within extended World 1-5', () => {
    const beyond = levels[4]!;
    expect(beyond.width - FINALE_PLAZA_X).toBeGreaterThanOrEqual(800);
    for (const [locale, expected] of [['en', 'YOU MADE IT!'], ['ar', 'وصلت للنهاية!']] as const) {
      const { ctx, texts } = makeCtx();
      drawBiomeDetails(ctx, beyond, 6200, 1024, 1.0, 0.5, locale);
      expect(texts).toContain(expected);
    }
    const noFlagCtx = makeCtx();
    drawBiomeDetails(noFlagCtx.ctx, levels[0], 0, 640, 0, 0, 'en');
    expect(noFlagCtx.texts).toHaveLength(0);
  });
});
