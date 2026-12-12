import { portfolio } from '../data/portfolio';
import { getTranslation } from '../data/i18n';
import type { Locale } from '../data/types';
import ContactForm from './ContactForm';
import Icon from './Icon';

interface Props { locale: Locale; onReplay: () => void }

export default function FinaleOverlay({ locale, onReplay }: Props) {
  const t = getTranslation(locale);
  const ar = locale === 'ar';
  return <section className="overlay-backdrop finale-backdrop">
    <article className="glass-panel finale-card" role="dialog" aria-modal="true" aria-labelledby="finale-title" dir={ar ? 'rtl' : 'ltr'} lang={locale}>
      <header className="finale-hero">
        <p className="eyebrow">{t.finale.eyebrow}</p>
        <h1 id="finale-title">LIV UR LYF</h1>
        <blockquote>{t.opening.quote}</blockquote>
        <p className="modal-copy">{t.finale.message}</p>
      </header>
      <div className="finale-contact">
        <h2>{t.contact.title}</h2>
        <p>{t.contact.subtitle}</p>
        <ContactForm locale={locale} compact />
      </div>
      <nav className="finale-routes" aria-label={t.finale.contact}>
        <a href={portfolio.links.github} target="_blank" rel="noreferrer"><Icon name="github" /><span>GitHub</span></a>
        <a href={portfolio.links.instagram} target="_blank" rel="noreferrer"><Icon name="instagram" /><span>Instagram</span></a>
        <a href={portfolio.links.cv} target="_blank" rel="noreferrer"><Icon name="file" /><span>{t.finale.cv}</span></a>
        <button type="button" onClick={onReplay}><Icon name="replay" /><span>{t.finale.restart}</span></button>
      </nav>
    </article>
  </section>;
}
