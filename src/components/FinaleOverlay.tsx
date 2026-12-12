import { portfolio } from '../data/portfolio';
import { getTranslation } from '../data/i18n';
import type { Locale } from '../data/types';
import Icon from './Icon';

interface Props { locale: Locale; onReplay: () => void }
export default function FinaleOverlay({ locale, onReplay }: Props) {
  const t = getTranslation(locale);
  const ar = locale === 'ar';
  return <section className="overlay-backdrop finale-backdrop"><article className="glass-panel finale-card" role="dialog" aria-modal="true" dir={ar ? 'rtl' : 'ltr'} lang={locale}>
    <p className="eyebrow">{t.finale.eyebrow}</p>
    <h1>LIV UR LYF</h1>
    <blockquote>{t.opening.quote}</blockquote>
    <p className="modal-copy">{t.finale.message}</p>
    <div className="finale-links">
      <a href={portfolio.links.github} target="_blank" rel="noreferrer"><Icon name="github" />ymorningstar<Icon name="external" /></a>
      <a href={portfolio.links.instagram} target="_blank" rel="noreferrer"><Icon name="instagram" />just.morningstarx<Icon name="external" /></a>
      <a href={portfolio.links.email}><Icon name="mail" />hi@youssif.is-a.dev</a>
      <a href={portfolio.links.cv} target="_blank" rel="noreferrer"><Icon name="file" />{t.finale.cv}<Icon name="external" /></a>
    </div>
    <button className="pixel-button" onClick={onReplay}><Icon name="replay" />{t.finale.restart}</button>
  </article></section>;
}
