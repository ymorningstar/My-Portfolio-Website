import type { RefObject } from 'react';
import { portfolio } from '../data/portfolio';
import { getTranslation } from '../data/i18n';
import type { Locale } from '../data/types';
import ContactForm from './ContactForm';
import Icon from './Icon';

interface Props {
  locale: Locale;
  onReplay: () => void;
  anchorRef: RefObject<HTMLDivElement | null>;
}

/**
 * World-anchored sky-integrated Finale at the Final Castle Plaza in World 1-5.
 * Floats cleanly in the upper twilight sky just like OpeningOverlay in World 1-1,
 * moving horizontally with the world camera while Youssif & the orange cat remain
 * 100% visible, grounded, and freely controllable underneath.
 */
export default function FinaleOverlay({ locale, onReplay, anchorRef }: Props) {
  const t = getTranslation(locale);
  const ar = locale === 'ar';

  return (
    <section
      ref={anchorRef}
      className="finale-sky-anchor"
      aria-labelledby="finale-title"
      dir={ar ? 'rtl' : 'ltr'}
      lang={locale}
      aria-hidden="true"
      inert
      style={{ opacity: 0, visibility: 'hidden' }}
    >
      <div className="finale-sky-inner">
        <header className="finale-hero">
          <h2 id="finale-title">{t.finale.title}</h2>
          <p className="finale-lede">{t.contact.subtitle}</p>
        </header>
        <div className="finale-contact" data-game-control="true">
          <ContactForm locale={locale} compact />
        </div>
        <nav className="finale-routes" aria-label={t.finale.contact} data-game-control="true">
          <a href={portfolio.links.github} target="_blank" rel="noreferrer">
            <Icon name="github" />
            <span>GitHub</span>
          </a>
          <a href={portfolio.links.instagram} target="_blank" rel="noreferrer">
            <Icon name="instagram" />
            <span>Instagram</span>
          </a>
          <a href={portfolio.links.cv} target="_blank" rel="noreferrer">
            <Icon name="file" />
            <span>{t.finale.cv}</span>
          </a>
          <button type="button" onClick={onReplay}>
            <Icon name="replay" />
            <span>{t.finale.restart}</span>
          </button>
        </nav>
      </div>
    </section>
  );
}
