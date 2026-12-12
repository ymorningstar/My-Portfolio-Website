import { getTranslation } from '../data/i18n';
import type { Locale } from '../data/types';
import Icon from './Icon';

interface Props { locale: Locale; muted: boolean; onLocale: (locale: Locale) => void; onMute: () => void }

/** The journey owns the screen. Only language and sound float above it. */
export default function Hud({ locale, muted, onLocale, onMute }: Props) {
  const t = getTranslation(locale);
  const ar = locale === 'ar';
  return <nav className="game-hud" dir="ltr" aria-label={t.hud.menu}>
    <div className="hud-actions">
      <button className="hud-pill hud-language" onClick={() => onLocale(ar ? 'en' : 'ar')} aria-label={t.common.languageLabel}>
        <Icon name="globe" /><span>{ar ? 'EN' : 'AR'}</span>
      </button>
      <button className="hud-pill hud-audio" onClick={onMute} aria-label={muted ? t.hud.unmute : t.hud.mute} aria-pressed={muted}>
        <Icon name={muted ? 'muted' : 'volume'} />
      </button>
    </div>
  </nav>;
}
