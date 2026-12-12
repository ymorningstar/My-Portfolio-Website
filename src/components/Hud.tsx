import { useEffect, useRef, useState } from 'react';
import { getTranslation } from '../data/i18n';
import type { Locale } from '../data/types';

interface Props { locale: Locale; world: number; muted: boolean; onLocale: (locale: Locale) => void; onWorld: (index: number) => void; onMute: () => void }
const WORLD_KEYS = ['origin', 'engineRoom', 'underground', 'showcase', 'beyond'] as const;
const CHAPTERS = ['1-1', '1-2', '1-3', '1-4', '1-5'];

/** Two translucent pills + a stage badge that expands only on tap. No bar. */
export default function Hud({ locale, world, muted, onLocale, onWorld, onMute }: Props) {
  const t = getTranslation(locale);
  const ar = locale === 'ar';
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLElement>(null);
  useEffect(() => {
    if (!open) return;
    const close = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    window.addEventListener('pointerdown', close);
    return () => window.removeEventListener('pointerdown', close);
  }, [open]);
  return <nav ref={rootRef} className="game-hud" dir="ltr" aria-label={t.hud.menu}>
    <div className="stage-cluster">
      <button className="stage-badge" aria-expanded={open} aria-label={t.hud.stages} onClick={() => setOpen((value) => !value)}>{CHAPTERS[world] ?? CHAPTERS[0]}</button>
      {open && <div className="stage-list" role="menu" aria-label={t.hud.stages}>
        {WORLD_KEYS.map((key, index) => <button
          key={key}
          role="menuitem"
          className={`stage-option${world === index ? ' active' : ''}`}
          aria-current={world === index ? 'step' : undefined}
          onClick={() => { onWorld(index); setOpen(false); }}
        >
          <span className="stage-num">{CHAPTERS[index]}</span>
          <span dir={ar ? 'rtl' : 'ltr'}>{t.worlds[key].name}</span>
        </button>)}
      </div>}
    </div>
    <div className="hud-actions">
      <button className="hud-pill" onClick={() => onLocale(ar ? 'en' : 'ar')} aria-label={ar ? 'Switch to English' : t.common.languageLabel}>{ar ? 'EN' : 'AR'}</button>
      <button className="hud-pill" onClick={onMute} aria-label={muted ? t.hud.unmute : t.hud.mute} aria-pressed={muted}>{muted ? '♪̸' : '♫'}</button>
    </div>
  </nav>;
}
