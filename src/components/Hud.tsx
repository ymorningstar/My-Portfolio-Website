import type { RefObject } from 'react';
import { getTranslation } from '../data/i18n';
import { TOTAL_COINS } from '../data/levels';
import type { Locale } from '../data/types';
import { audio } from '../engine/audio';
import Icon from './Icon';

interface Props {
  locale: Locale;
  muted: boolean;
  coins: number;
  started: boolean;
  progressBarRef: RefObject<HTMLDivElement | null>;
  onLocale: (locale: Locale) => void;
  onMute: () => void;
}

/**
 * Lightweight game HUD:
 * - Slim 2.5px top journey progress line (visible once walking, zero navigation clutter)
 * - Mini retro coin counter (`coins / 77`) top-left (visible once walking, bounces on pickup)
 * - Sleek translucent AR/EN + Mute controls top-right (constant opacity at all times)
 */
export default function Hud({ locale, muted, coins, started, progressBarRef, onLocale, onMute }: Props) {
  const t = getTranslation(locale);
  const ar = locale === 'ar';
  const allCollected = coins >= TOTAL_COINS;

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
          <svg className="hud-coin-icon" width="13" height="15" viewBox="0 0 10 12" shapeRendering="crispEdges" aria-hidden="true">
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
