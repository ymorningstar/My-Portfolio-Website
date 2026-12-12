import { useEffect, useRef, useState } from 'react';
import { getTranslation } from '../data/i18n';
import type { Locale } from '../data/types';

const CHAPTERS = ['1-1', '1-2', '1-3', '1-4', '1-5'];
const KEYS = ['origin', 'engineRoom', 'underground', 'showcase', 'beyond'] as const;
interface Props { locale: Locale; world: number; active: boolean }

/** Brief cinematic chapter card on every biome entry. Never steals input. */
export default function WorldToast({ locale, world, active }: Props) {
  const [visible, setVisible] = useState(false);
  const [chapter, setChapter] = useState(world);
  const seen = useRef(false);
  useEffect(() => {
    if (!active) { seen.current = false; setVisible(false); return; }
    // Skip the very first frame of the journey — the opening already introduces 1-1.
    if (!seen.current) { seen.current = true; if (world === 0) return; }
    setChapter(world);
    setVisible(true);
    const hide = setTimeout(() => setVisible(false), 2100);
    return () => clearTimeout(hide);
  }, [world, active]);
  if (!active) return null;
  const t = getTranslation(locale);
  const name = t.worlds[KEYS[chapter] ?? 'origin'].name;
  return <div className={`world-toast${visible ? ' world-toast-show' : ''}`} role="status" dir={locale === 'ar' ? 'rtl' : 'ltr'} aria-hidden={!visible}>
    <span className="toast-chapter">{CHAPTERS[chapter] ?? CHAPTERS[0]}</span>
    <span className="toast-name">{name}</span>
  </div>;
}
