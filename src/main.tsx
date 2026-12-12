import { StrictMode, useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import GameCanvas, { type GameCanvasHandle, type GameInteraction } from './engine/GameCanvas';
import type { Locale } from './data/types';
import { audio } from './engine/audio';
import OpeningOverlay from './components/OpeningOverlay';
import Hud from './components/Hud';
import ProjectModal from './components/ProjectModal';
import CredentialsModal from './components/CredentialsModal';
import ChessEasterEgg from './components/ChessEasterEgg';
import FinaleOverlay from './components/FinaleOverlay';
import WorldToast from './components/WorldToast';
import './index.css';
import './components/overlays.css';

function App() {
  const gameRef = useRef<GameCanvasHandle>(null);
  const [locale, setLocale] = useState<Locale>('en');
  const [journeyStarted, setJourneyStarted] = useState(false);
  const [world, setWorld] = useState(0);
  const [active, setActive] = useState<{ type: 'project'; id: string } | { type: 'credentials' } | { type: 'chess' } | null>(null);
  const [finale, setFinale] = useState(false);
  const [muted, setMuted] = useState(audio.isMuted());
  // No start gate: the world is live immediately; only dialogs pause it.
  const paused = Boolean(active) || finale;
  // The very first touch, click, or keypress anywhere unlocks the soundtrack.
  useEffect(() => {
    const unlock = () => audio.unlock();
    window.addEventListener('pointerdown', unlock, { once: true });
    window.addEventListener('keydown', unlock, { once: true });
    return () => {
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
    };
  }, []);
  const openInteraction = (interaction: GameInteraction) => {
    if (interaction.kind === 'chess') setActive({ type: 'chess' });
    else if (interaction.contentKey === 'modals.credentials') setActive({ type: 'credentials' });
    else if (interaction.id.startsWith('project-')) setActive({ type: 'project', id: interaction.id.slice('project-'.length) });
  };
  const navigate = (index: number) => { setWorld(index); gameRef.current?.teleport(index); };
  const replay = () => { setFinale(false); setActive(null); setWorld(0); setJourneyStarted(false); gameRef.current?.teleport(0); };
  return <div className="app-shell" dir="ltr">
    <GameCanvas ref={gameRef} locale={locale} paused={paused} onInteraction={openInteraction} onFinale={() => setFinale(true)} onWorldChange={setWorld} onJourneyStart={() => setJourneyStarted(true)} />
    {journeyStarted && <Hud locale={locale} world={world} muted={muted} onLocale={setLocale} onWorld={navigate} onMute={() => setMuted(audio.toggleMute())} />}
    <OpeningOverlay locale={locale} started={journeyStarted} />
    <WorldToast locale={locale} world={world} active={journeyStarted && !active && !finale} />
    {active?.type === 'project' && <ProjectModal locale={locale} projectId={active.id} onClose={() => setActive(null)} />}
    {active?.type === 'credentials' && <CredentialsModal locale={locale} onClose={() => setActive(null)} />}
    {active?.type === 'chess' && <ChessEasterEgg locale={locale} onClose={() => setActive(null)} />}
    {finale && <FinaleOverlay locale={locale} onReplay={replay} />}
  </div>;
}

const rootElement = document.getElementById('root');
if (!rootElement) throw new Error('The #root mount element is missing.');
createRoot(rootElement).render(<StrictMode><App /></StrictMode>);
