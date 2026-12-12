import { useEffect, useState, type CSSProperties } from 'react';
import type { Exhibit } from '../data/exhibits';
import type { Locale } from '../data/types';
import Icon from './Icon';

interface Props { exhibit: Exhibit | null; locale: Locale }

const WORLD_NAMES: Record<string, { en: string; ar: string }> = {
  origin: { en: 'Origin', ar: 'البداية' },
  'engine-room': { en: 'Engine Room', ar: 'غرفة المحرك' },
  underground: { en: 'Underground', ar: 'الأنبوب السفلي' },
  showcase: { en: 'Showcase', ar: 'صالة الأعمال' },
  beyond: { en: 'Beyond the Code', ar: 'ما وراء الشيفرة' },
};

/** A diegetic caption: the card never captures movement, only its links do. */
export default function ExhibitBanner({ exhibit, locale }: Props) {
  const [last, setLast] = useState<Exhibit | null>(exhibit);
  useEffect(() => { if (exhibit) setLast(exhibit); }, [exhibit]);
  if (!last) return null;
  const language = locale === 'ar' ? 'ar' : 'en';
  const worldName = WORLD_NAMES[last.world]?.[language] ?? '';
  return <aside
    className={`exhibit${exhibit ? ' exhibit-visible' : ''}`}
    style={{ '--exhibit-accent': last.accent } as CSSProperties}
    dir={locale === 'ar' ? 'rtl' : 'ltr'}
    lang={locale}
    aria-live="polite"
    aria-hidden={!exhibit}
  >
    <article className="exhibit-card" key={last.id}>
      <div className="exhibit-topline">
        <span className="exhibit-mark"><Icon name={last.icon} /></span>
        <span className="exhibit-chapter">{last.chapter} · {worldName}</span>
      </div>
      <h2>{last.title[language]}</h2>
      <p className="exhibit-meta">{last.meta[language]}</p>
      {last.chips && <div className="exhibit-chips">
        {last.chips.map((item) => <span key={item.en}>{item[language]}</span>)}
      </div>}
      <div className="exhibit-copy">
        {last.lines.map((line) => <p key={line.en}>{line[language]}</p>)}
      </div>
      {last.links && <div className="exhibit-links">
        {last.links.map((item) => <a
          key={item.href}
          href={item.href}
          target="_blank"
          rel="noopener noreferrer"
          tabIndex={exhibit ? 0 : -1}
        >
          <Icon name={item.icon} /><span>{item.label[language]}</span>
        </a>)}
      </div>}
    </article>
  </aside>;
}
