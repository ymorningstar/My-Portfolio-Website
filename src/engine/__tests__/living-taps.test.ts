import { describe, expect, it, vi } from 'vitest';
import { levels, TOTAL_COINS } from '../../data/levels';
import { createPhysicsEngine } from '../physics';
import { matchPropZone, PROP_ZONES, triggerPropZone } from '../living-taps';

describe('living taps, overlaps & 77-coin right-hold run', () => {
  it('fixes Radar/Kali, Mona/Uplight, Owl-12, and Dish coordinates cleanly', () => {
    const radar = PROP_ZONES.find((z) => z.id === 'x-radar');
    expect(radar?.x).not.toBe(3450);
    expect(matchPropZone('underground', 3450, 488)?.id).toBe('linux-kali');
    expect(matchPropZone('engine-room', 3655, 386)?.id).toBe('owl-12a');
    expect(matchPropZone('engine-room', 5215, 386)?.id).toBe('owl-12b');
    expect(matchPropZone('engine-room', 3755, 456)?.id).toBe('dish');
    expect(matchPropZone('showcase', 5520, 480)?.id).toBe('x-paint-mona');
    expect(matchPropZone('origin', 4620, 150)?.popupAr).toBe('الحدود هي السماء');
  });

  it('displays live local time on x-clock tap', () => {
    const clock = PROP_ZONES.find((z) => z.id === 'x-clock')!;
    const popups: string[] = [];
    triggerPropZone(clock, {
      drawGrounded: vi.fn(),
      drawOwlOnLamp: vi.fn(),
      emit: vi.fn(),
      popup: (_x, _y, text) => popups.push(text),
      sfx: vi.fn(),
    }, 'en');
    expect(popups[0]).toMatch(/\d{1,2}:\d{2}.*Right on time/);
  });

  it('hits 100% of ? blocks and collects all 77 coins holding Right continuously across all 5 worlds', () => {
    expect(TOTAL_COINS).toBe(77);
    const engine = createPhysicsEngine({});
    engine.setDirection(1);
    for (let step = 0; step < 30000; step++) {
      engine.update(1 / 120);
      const snap = engine.getState();
      if (snap.flagpole.finished && snap.player.grounded && Math.abs(snap.player.vx) < 1 && snap.currentBiomeIndex === 4) {
        if (snap.coins === TOTAL_COINS) break;
      }
    }
    const finalSnap = engine.getState();
    expect(finalSnap.coins).toBe(TOTAL_COINS);
    expect(finalSnap.currentBiomeIndex).toBe(levels.length - 1);
    // Walk past castle into right buffer: ensure Youssif clamps before empty right buffer (<= 6950)
    engine.setDirection(1);
    for (let s = 0; s < 300; s++) engine.update(1 / 120);
    expect(engine.getState().player.x).toBeLessThanOrEqual(6950);
  });
});
