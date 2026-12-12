import { portfolio } from '../data/portfolio';
import { getTranslation } from '../data/i18n';
import type { Locale } from '../data/types';

interface Props { locale: Locale; onReplay: () => void }
export default function FinaleOverlay({ locale, onReplay }: Props) {
  const t = getTranslation(locale);
  const ar = locale === 'ar';
  return <section className="overlay-backdrop finale-backdrop"><article className="glass-panel finale-card" role="dialog" aria-modal="true" dir={ar ? 'rtl' : 'ltr'}>
    <p className="eyebrow">{t.finale.eyebrow}</p>
    <h1>LIV UR LYF</h1>
    <blockquote>{t.opening.quote}</blockquote>
    <p className="modal-copy">{t.finale.message}</p>
    <div className="finale-links">
      <a href={portfolio.links.github} target="_blank" rel="noreferrer">ymorningstar ↗</a>
      <a href={portfolio.links.instagram} target="_blank" rel="noreferrer">just.morningstarx ↗</a>
      <a href={portfolio.links.email}>hi@youssif.is-a.dev ↗</a>
      <a href={portfolio.links.cv} target="_blank" rel="noreferrer">{t.finale.cv} ↗</a>
    </div>
    <button className="pixel-button" onClick={onReplay}>{t.finale.restart}</button>
  </article></section>;
}
