import { StrictMode, useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import GameCanvas, { type GameCanvasHandle, type GameInteraction } from './engine/GameCanvas';
import type { Exhibit } from './data/exhibits';
import type { Locale } from './data/types';
import { getTranslation } from './data/i18n';
import { audio } from './engine/audio';
import OpeningOverlay from './components/OpeningOverlay';
import Hud from './components/Hud';
import ExhibitBanner from './components/ExhibitBanner';
import ContactModal from './components/ContactModal';
import ChessEasterEgg from './components/ChessEasterEgg';
import FinaleOverlay from './components/FinaleOverlay';
import PixelCelebration from './components/PixelCelebration';
import WorldToast from './components/WorldToast';
import { loadCoreAssets } from './engine/assetLoader';
import Icon from './components/Icon';
import './index.css';
import './components/overlays.css';
import './components/exhibit.css';
import './components/contact.css';

function App() {
  const gameRef = useRef<GameCanvasHandle>(null);
  const [locale, setLocale] = useState<Locale>('en');
  const [journeyStarted, setJourneyStarted] = useState(false);
  const [world, setWorld] = useState(0);
  const [active, setActive] = useState<{ type: 'chess' | 'contact' } | null>(null);
  const [exhibit, setExhibit] = useState<Exhibit | null>(null);
  const [finale, setFinale] = useState(false);
  const [celebrating, setCelebrating] = useState(false);
  const [muted, setMuted] = useState(audio.isMuted());
  const [boot, setBoot] = useState<'loading' | 'ready' | 'error'>('loading');
  const [bootVisible, setBootVisible] = useState(true);
  useEffect(() => {
    let active = true;
    Promise.all([loadCoreAssets(), document.fonts.ready]).then(() => {
      if (active) setBoot('ready');
    }).catch(() => {
      if (active) setBoot('error');
    });
    return () => { active = false; };
  }, []);
  useEffect(() => {
    if (boot !== 'ready') return;
    const hide = window.setTimeout(() => setBootVisible(false), 220);
    return () => window.clearTimeout(hide);
  }, [boot]);
  useEffect(() => {
    if (!celebrating) return;
    const timer = window.setTimeout(() => setCelebrating(false), 6500);
    return () => window.clearTimeout(timer);
  }, [celebrating]);
  // No start gate: the world is live immediately; only dialogs pause it.
  const paused = Boolean(active) || finale;
  // The very first touch, click, or keypress anywhere unlocks the soundtrack.
  useEffect(() => {
    const unlock = () => audio.unlock();
    window.addEventListener('pointerdown', unlock, { once: true });
    window.addEventListener('touchstart', unlock, { once: true, passive: true });
    window.addEventListener('keydown', unlock, { once: true });
    return () => {
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('touchstart', unlock);
      window.removeEventListener('keydown', unlock);
    };
  }, []);
  const openInteraction = (interaction: GameInteraction) => {
    if (interaction.kind === 'chess') setActive({ type: 'chess' });
  };
  const openContact = () => setActive({ type: 'contact' });
  const replay = () => { setFinale(false); setCelebrating(false); setActive(null); setExhibit(null); setWorld(0); setJourneyStarted(false); gameRef.current?.teleport(0); };
  return <div className="app-shell" dir="ltr">
    <GameCanvas
      ref={gameRef}
      locale={locale}
      paused={paused}
      ready={boot === 'ready'}
      onInteraction={openInteraction}
      onFinale={() => setFinale(true)}
      onWorldChange={setWorld}
      onJourneyStart={() => setJourneyStarted(true)}
      onExhibit={setExhibit}
      onCelebrate={() => setCelebrating(true)}
    />
    {boot === 'ready' && <Hud locale={locale} muted={muted} onLocale={setLocale} onMute={() => setMuted(audio.toggleMute())} />}
    {boot === 'ready' && <OpeningOverlay locale={locale} started={journeyStarted} onContact={openContact} />}
    {boot === 'ready' && <ExhibitBanner locale={locale} exhibit={active || finale ? null : exhibit} />}
    {boot === 'ready' && <WorldToast locale={locale} world={world} active={journeyStarted && !active && !finale} />}
    {active?.type === 'contact' && <ContactModal locale={locale} onClose={() => setActive(null)} />}
    {active?.type === 'chess' && <ChessEasterEgg locale={locale} onClose={() => setActive(null)} onContact={openContact} />}
    {finale && <FinaleOverlay locale={locale} onReplay={replay} />}
    {celebrating && <PixelCelebration />}
    {bootVisible && <div className={`boot-screen${boot === 'ready' ? ' boot-screen-leaving' : ''}`} role="status" aria-live="polite">
      <div className="boot-mark" aria-hidden="true"><i /><i /><i /></div>
      <span className="sr-only">{boot === 'error' ? getTranslation(locale).opening.loadingError : getTranslation(locale).opening.loading}</span>
      {boot === 'error' && <div className="boot-error"><p>{getTranslation(locale).opening.loadingError}</p><button className="pixel-button" onClick={() => window.location.reload()}><Icon name="replay" />{getTranslation(locale).opening.reload}</button></div>}
    </div>}
  </div>;
}

const rootElement = document.getElementById('root') as (HTMLElement & { __portfolioRoot?: ReturnType<typeof createRoot> }) | null;
if (!rootElement) throw new Error('The #root mount element is missing.');
const root = rootElement.__portfolioRoot ?? createRoot(rootElement);
rootElement.__portfolioRoot = root;
root.render(<StrictMode><App /></StrictMode>);
