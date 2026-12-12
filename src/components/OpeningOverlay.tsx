import { getTranslation } from '../data/i18n';
import { portfolio } from '../data/portfolio';
import type { Locale } from '../data/types';
import Icon from './Icon';

interface Props { locale: Locale; started: boolean; onContact: () => void }

/** Opening typography lives directly in the World 1-1 scene — no card, no gate. */
export default function OpeningOverlay({ locale, started, onContact }: Props) {
  const t = getTranslation(locale).opening;
  return <section className={`opening${started ? ' opening-leaving' : ''}`} dir={locale === 'ar' ? 'rtl' : 'ltr'} lang={locale} aria-hidden={started}>
    <div className="opening-sky">
      <h1 className="opening-title">{t.title}</h1>
      <p className="opening-alias">{t.alias}</p>
      <p className="opening-role">{t.role}</p>
      <blockquote className="opening-quote">{t.quote}</blockquote>
      <div className="opening-actions">
        <a className="boring-pill" href={portfolio.links.cv} target="_blank" rel="noreferrer" title={t.boringHint} tabIndex={started ? -1 : 0}>
          <Icon name="file" /><span>{t.boringMode}</span>
        </a>
        <button className="boring-pill contact-pill" type="button" onClick={onContact} tabIndex={started ? -1 : 0}>
          <Icon name="mail" /><span>{t.contact}</span>
        </button>
      </div>
    </div>
    <p className="opening-controls">
      <Icon name="arrow" className="hint-arrow" />
      <span className="controls-mobile">{t.holdMobile}</span>
      <span className="controls-desktop">{t.holdDesktop}</span>
    </p>
  </section>;
}
