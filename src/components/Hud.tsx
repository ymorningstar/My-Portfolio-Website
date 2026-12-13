import type { RefObject } from 'react';
import { getTranslation } from '../data/i18n';
import { levels, TOTAL_COINS } from '../data/levels';
import type { Locale } from '../data/types';
import { audio } from '../engine/audio';
import Icon from './Icon';

interface Props {
  locale: Locale;
  muted: boolean;
  coins: number;
  world: number;
  started: boolean;
  progressBarRef: RefObject<HTMLDivElement | null>;
  onLocale: (locale: Locale) => void;
  onMute: () => void;
}

const WORLD_ICONS = [
  // 1-1: Warm Sunrise Pyramid
  <svg key="w1" width="10" height="10" viewBox="0 0 10 10" shapeRendering="crispEdges" aria-hidden="true">
    <rect x="4" y="1" width="2" height="2" fill="#FFD84D" />
    <rect x="4" y="3" width="2" height="2" fill="#F39B6D" />
    <rect x="3" y="5" width="4" height="2" fill="#E8B872" />
    <rect x="2" y="7" width="6" height="2" fill="#C98A42" />
    <rect x="1" y="8" width="8" height="1" fill="#A66A2A" />
  </svg>,
  // 1-2: AI Engine Microchip
  <svg key="w2" width="10" height="10" viewBox="0 0 10 10" shapeRendering="crispEdges" aria-hidden="true">
    <rect x="2" y="2" width="6" height="6" fill="#67E8F9" />
    <rect x="3" y="3" width="4" height="4" fill="#0E2D3D" />
    <rect x="4" y="4" width="2" height="2" fill="#FDE047" />
    <rect x="4" y="0" width="2" height="2" fill="#67E8F9" />
    <rect x="4" y="8" width="2" height="2" fill="#67E8F9" />
    <rect x="0" y="4" width="2" height="2" fill="#67E8F9" />
    <rect x="8" y="4" width="2" height="2" fill="#67E8F9" />
  </svg>,
  // 1-3: Cyber Security Shield
  <svg key="w3" width="10" height="10" viewBox="0 0 10 10" shapeRendering="crispEdges" aria-hidden="true">
    <rect x="2" y="1" width="6" height="2" fill="#6EE7B7" />
    <rect x="1" y="2" width="8" height="4" fill="#34D399" />
    <rect x="2" y="6" width="6" height="2" fill="#10B981" />
    <rect x="3" y="8" width="4" height="1" fill="#059669" />
    <rect x="4" y="3" width="2" height="3" fill="#062218" />
  </svg>,
  // 1-4: Royal Showcase Crown
  <svg key="w4" width="10" height="10" viewBox="0 0 10 10" shapeRendering="crispEdges" aria-hidden="true">
    <rect x="1" y="3" width="2" height="5" fill="#F4C95D" />
    <rect x="4" y="2" width="2" height="6" fill="#FFD84D" />
    <rect x="7" y="3" width="2" height="5" fill="#F4C95D" />
    <rect x="1" y="6" width="8" height="3" fill="#D99B2B" />
    <rect x="4" y="4" width="2" height="2" fill="#7DD3FC" />
  </svg>,
  // 1-5: Beyond Music / Sunset Note
  <svg key="w5" width="10" height="10" viewBox="0 0 10 10" shapeRendering="crispEdges" aria-hidden="true">
    <rect x="4" y="1" width="4" height="2" fill="#F9A8D4" />
    <rect x="4" y="2" width="2" height="6" fill="#FFE3A1" />
    <rect x="2" y="6" width="4" height="3" fill="#FFE3A1" />
    <rect x="7" y="5" width="2" height="2" fill="#FDE68A" />
  </svg>,
] as const;

/**
 * Lightweight game HUD:
 * - Slim top journey progress line (visible once walking)
 * - Mini retro coin counter (`coins / 77`) top-left
 * - Centered 5 custom-icon world indicators (`1..5`) glowing on the current world
 * - Balanced translucent AR/EN + Mute controls top-right matching the coin counter footprint
 */
export default function Hud({ locale, muted, coins, world, started, progressBarRef, onLocale, onMute }: Props) {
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
        <div
          className="hud-world-strip"
          dir="ltr"
          role="status"
          aria-live="polite"
          aria-label={`${t.hud.world} ${levels[world]?.chapter ?? '1-1'}`}
        >
          {levels.map((lvl, idx) => (
            <div
              key={lvl.id}
              className={`hud-world-pip${world === idx ? ' hud-world-active' : idx < world ? ' hud-world-done' : ''}`}
              aria-current={world === idx ? 'step' : undefined}
            >
              {WORLD_ICONS[idx]}
              <span>{idx + 1}</span>
            </div>
          ))}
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
