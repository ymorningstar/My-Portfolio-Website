import type { CSSProperties, RefObject } from 'react';
import { getTranslation } from '../data/i18n';
import { levels, TOTAL_COINS } from '../data/levels';
import type { Locale } from '../data/types';
import { audio } from '../engine/audio';
import Icon from './Icon';

export type FinaleLedPhase = 'none' | 'cascade' | 'off';

interface Props {
  locale: Locale;
  muted: boolean;
  coins: number;
  world: number;
  started: boolean;
  finalePhase?: FinaleLedPhase;
  progressBarRef: RefObject<HTMLDivElement | null>;
  onLocale: (locale: Locale) => void;
  onMute: () => void;
  onSelectWorld: (index: number) => void;
}

const WORLD_LEDS = ['#FFAD5C', '#48E5EC', '#34D399', '#F4C95D', '#F9A8D4'] as const;
const WORLD_KEYS = ['origin', 'engineRoom', 'underground', 'showcase', 'beyond'] as const;

/**
 * Lightweight game HUD:
 * - Slim top journey progress line (visible once walking)
 * - Mini retro coin counter (`coins / 77`) top-left
 * - Centered clickable numbers-only stage strip (`1 2 3 4 5`) with micro-LED filaments
 * - Balanced translucent AR/EN + Mute controls top-right
 */
export default function Hud({ locale, muted, coins, world, started, finalePhase = 'none', progressBarRef, onLocale, onMute, onSelectWorld }: Props) {
  const t = getTranslation(locale);
  const ar = locale === 'ar';
  const allCollected = coins >= TOTAL_COINS;

  const stripStateClass =
    finalePhase === 'cascade' ? ' hud-worlds-cascade'
      : finalePhase === 'off' ? ' hud-worlds-dimmed'
        : '';

  return (
    <>
      <div className={`journey-progress${started ? ' journey-progress-visible' : ''}`} aria-hidden="true">
        <div ref={progressBarRef} className="journey-progress-fill" />
      </div>

      {started && (
        <div
          key={coins}
          className={`hud-coin-counter${allCollected ? ' hud-coin-complete' : ''}`}
          dir="ltr"
          role="status"
          aria-live="off"
          aria-label={`${t.hud.coins}: ${coins} / ${TOTAL_COINS}`}
        >
          <svg className="hud-coin-icon" width="12" height="14" viewBox="0 0 10 12" shapeRendering="crispEdges" aria-hidden="true">
            <rect x="2" y="0" width="6" height="12" fill="#7A4912" />
            <rect x="0" y="2" width="10" height="8" fill="#7A4912" />
            <rect x="2" y="1" width="6" height="10" fill="#FFD84D" />
            <rect x="1" y="2" width="8" height="8" fill="#FFD84D" />
            <rect x="3" y="2" width="2" height="7" fill="#FFF7C8" />
            <rect x="5" y="3" width="1" height="6" fill="#C98722" />
          </svg>
          <span>{coins}/{TOTAL_COINS}</span>
        </div>
      )}

      {started && (
        <nav
          className={`hud-world-strip${stripStateClass}`}
          dir="ltr"
          aria-label={`${t.hud.world} ${levels[world]?.chapter ?? '1-1'}`}
        >
          {levels.map((lvl, idx) => {
            const isActive = finalePhase === 'none' && world === idx;
            const isDone = finalePhase === 'none' && idx < world;
            const style = {
              '--led': WORLD_LEDS[idx] ?? '#FFD84D',
              '--i': idx,
            } as CSSProperties;
            const name = t.worlds[WORLD_KEYS[idx] ?? 'origin'].name;
            return (
              <button
                key={lvl.id}
                type="button"
                style={style}
                className={`hud-world-pip${isActive ? ' hud-world-active' : isDone ? ' hud-world-done' : ''}`}
                aria-current={isActive ? 'step' : undefined}
                aria-label={`${t.hud.world} ${lvl.chapter}: ${name}`}
                title={`${lvl.chapter} · ${name}`}
                onClick={() => onSelectWorld(idx)}
              >
                {idx + 1}
              </button>
            );
          })}
        </nav>
      )}

      <nav className="game-hud" dir="ltr" aria-label={t.hud.menu}>
        <div className="hud-actions">
          <button
            className="hud-pill hud-language"
            onClick={() => { audio.playSfx('pause'); onLocale(ar ? 'en' : 'ar'); }}
            aria-label={t.common.languageLabel}
          >
            <Icon name="globe" /><span>{ar ? 'EN' : 'AR'}</span>
          </button>
          <button
            className="hud-pill hud-audio"
            onClick={onMute}
            aria-label={muted ? t.hud.unmute : t.hud.mute}
            aria-pressed={muted}
          >
            <Icon name={muted ? 'muted' : 'volume'} />
          </button>
        </div>
      </nav>
    </>
  );
}
