import { getTranslation } from '../data/i18n';
import { portfolio } from '../data/portfolio';
import type { Locale } from '../data/types';

interface Props { locale: Locale; started: boolean }

/**
 * Opening typography lives directly in the World 1-1 scene — no card, no gate.
 * Fades away for good once Youssif starts moving.
 */
export default function OpeningOverlay({ locale, started }: Props) {
  const t = getTranslation(locale).opening;
  return <section className={`opening${started ? ' opening-leaving' : ''}`} dir={locale === 'ar' ? 'rtl' : 'ltr'} aria-hidden={started}>
    <div className="opening-sky">
      <h1 className="opening-title">{t.title}</h1>
      <p className="opening-alias">{t.alias}</p>
      <p className="opening-role">{t.role}</p>
      <blockquote className="opening-quote">{t.quote}</blockquote>
      <a className="boring-pill" href={portfolio.links.cv} target="_blank" rel="noreferrer" title={t.boringHint} tabIndex={started ? -1 : 0}>
        {t.boringMode}<span className="boring-arrow" aria-hidden="true">↗</span>
      </a>
    </div>
    <p className="opening-controls">
      <span className="controls-mobile">{t.holdMobile}</span>
      <span className="controls-desktop">{t.holdDesktop}</span>
    </p>
  </section>;
}
