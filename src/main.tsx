import { lazy, StrictMode, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import GameCanvas, { type GameCanvasHandle, type GameInteraction } from './engine/GameCanvas';
import type { Locale } from './data/types';
import { audio } from './engine/audio';
import OpeningOverlay from './components/OpeningOverlay';
import Hud, { type FinaleLedPhase } from './components/Hud';
import WorldToast from './components/WorldToast';
import SecretToast, { type SecretId, type SecretToastItem, type ToastKind } from './components/SecretToast';
import { loadCoreAssets, loadLivingForWorld, markJourneyStarted } from './engine/assetLoader';
import './index.css';
import './components/overlays.css';

// Lazy-load heavy/late overlays so Frame-1 JS & CSS stay razor-lean for Mobile PageSpeed
const FinaleOverlay = lazy(() => import('./components/FinaleOverlay'));
const ChessEasterEgg = lazy(() => import('./components/ChessEasterEgg'));

const LOCALE_KEY = 'ym_locale';
const MUTED_KEY = 'ym_muted';
const KONAMI: readonly string[] = [
  'ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown',
  'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight',
  'KeyB', 'KeyA',
];

function readStoredLocale(): Locale {
  try {
    const param = new URLSearchParams(window.location.search).get('lang');
    if (param === 'ar' || param === 'en') return param;
    return localStorage.getItem(LOCALE_KEY) === 'ar' ? 'ar' : 'en';
  } catch {
    return 'en';
  }
}

function readStoredMuted(): boolean {
  try {
    return localStorage.getItem(MUTED_KEY) === '1';
  } catch {
    return false;
  }
}

function App() {
  const gameRef = useRef<GameCanvasHandle>(null);
  const finaleAnchorRef = useRef<HTMLDivElement>(null);
  const progressBarRef = useRef<HTMLDivElement>(null);
  const unlockedSecretsRef = useRef(new Set<SecretId>());
  const toastQueueRef = useRef<SecretToastItem[]>([]);
  const toastIdRef = useRef(0);
  const [locale, setLocale] = useState<Locale>(readStoredLocale);
  const [journeyStarted, setJourneyStarted] = useState(false);
  const [world, setWorld] = useState(0);
  const [coins, setCoins] = useState(0);
  const [runId, setRunId] = useState(0);
  const [crtMode, setCrtMode] = useState(false);
  const [finalePhase, setFinalePhase] = useState<FinaleLedPhase>('none');
  const [activeToast, setActiveToast] = useState<SecretToastItem | null>(null);
  const [active, setActive] = useState<{ type: 'chess' } | null>(null);
  const [muted, setMuted] = useState<boolean>(() => {
    const initial = readStoredMuted();
    audio.setMuted(initial);
    return initial;
  });

  const enqueueToast = useCallback((kind: ToastKind) => {
    const item: SecretToastItem = { key: ++toastIdRef.current, kind };
    setActiveToast((current) => {
      if (!current) return item;
      toastQueueRef.current.push(item);
      return current;
    });
  }, []);

  useEffect(() => {
    if (!activeToast) return;
    const timer = window.setTimeout(() => {
      const next = toastQueueRef.current.shift() ?? null;
      setActiveToast(next);
    }, 3300);
    return () => window.clearTimeout(timer);
  }, [activeToast]);

  const unlockSecret = useCallback((secret: SecretId) => {
    if (unlockedSecretsRef.current.has(secret)) return;
    unlockedSecretsRef.current.add(secret);
    enqueueToast(secret);
  }, [enqueueToast]);

  const toggleCrtMode = useCallback(() => {
    setCrtMode((prev) => {
      const next = !prev;
      audio.playSfx(next ? 'oneup' : 'pause');
      enqueueToast(next ? 'crt-on' : 'crt-off');
      return next;
    });
  }, [enqueueToast]);

  useEffect(() => {
    void loadCoreAssets();
    void loadLivingForWorld('origin');
  }, []);

  useEffect(() => {
    if (world >= 3) void import('./components/FinaleOverlay');
  }, [world]);

  useEffect(() => {
    if (finalePhase !== 'cascade') return;
    const timer = window.setTimeout(() => setFinalePhase('off'), 2250);
    return () => window.clearTimeout(timer);
  }, [finalePhase]);

  useEffect(() => {
    document.documentElement.lang = locale;
    try { localStorage.setItem(LOCALE_KEY, locale); } catch { /* ignore private mode */ }
  }, [locale]);

  // Persistent gesture unlock ensures mobile Safari / Android Chrome always recover & play audio cleanly.
  useEffect(() => {
    const unlock = () => audio.unlock();
    window.addEventListener('pointerdown', unlock, { passive: true });
    window.addEventListener('touchstart', unlock, { passive: true });
    window.addEventListener('keydown', unlock);
    return () => {
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('touchstart', unlock);
      window.removeEventListener('keydown', unlock);
    };
  }, []);

  // Classic Konami Code (↑ ↑ ↓ ↓ ← → ← → B A) toggles Retro CRT Television Mode ON / OFF!
  useEffect(() => {
    let index = 0;
    const onKey = (event: KeyboardEvent) => {
      if (event.target instanceof Element && event.target.closest('input, textarea, select, [contenteditable]')) return;
      const expected = KONAMI[index];
      const matches = event.code === expected
        || (expected === 'KeyB' && event.key.toLowerCase() === 'b')
        || (expected === 'KeyA' && event.key.toLowerCase() === 'a');
      if (matches) {
        index += 1;
        if (index === KONAMI.length) {
          index = 0;
          toggleCrtMode();
        }
      } else {
        index = event.code === KONAMI[0] ? 1 : 0;
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [toggleCrtMode]);

  const toggleMute = () => {
    const next = audio.toggleMute();
    setMuted(next);
    try { localStorage.setItem(MUTED_KEY, next ? '1' : '0'); } catch { /* ignore private mode */ }
  };

  const openInteraction = (interaction: GameInteraction) => {
    if (interaction.kind === 'chess') {
      audio.playSfx('secret');
      setActive({ type: 'chess' });
    }
  };

  // Contact shortcut: smoothly warps Youssif straight to the Final Castle Plaza beneath the sky Contact Form
  const openContact = () => {
    audio.playSfx('pause');
    markJourneyStarted();
    setActive(null);
    setJourneyStarted(true);
    setWorld(4);
    setFinalePhase('cascade');
    gameRef.current?.warpToFinale();
  };

  const selectWorld = (index: number) => {
    audio.unlock();
    audio.playSfx('pipe');
    markJourneyStarted();
    setActive(null);
    setJourneyStarted(true);
    setWorld(index);
    setFinalePhase('none');
    gameRef.current?.teleport(index);
  };

  const replay = () => {
    audio.playSfx('pause');
    setActive(null);
    setWorld(0);
    setCoins(0);
    setJourneyStarted(false);
    setFinalePhase('none');
    setRunId((n) => n + 1);
    gameRef.current?.reset();
  };

  return (
    <div className={`app-shell${crtMode ? ' crt-mode' : ''}`} dir="ltr">
      <GameCanvas
        ref={gameRef}
        locale={locale}
        ready
        chessOpen={active?.type === 'chess'}
        finaleAnchorRef={finaleAnchorRef}
        progressBarRef={progressBarRef}
        onInteraction={openInteraction}
        onChessWalkAway={() => setActive(null)}
        onFinale={() => setFinalePhase('cascade')}
        onWorldChange={setWorld}
        onCoinsChange={setCoins}
        onJourneyStart={() => setJourneyStarted(true)}
        onSecret={unlockSecret}
        onToggleCrt={toggleCrtMode}
      />
      <Hud
        locale={locale}
        muted={muted}
        coins={coins}
        world={world}
        started={journeyStarted}
        finalePhase={finalePhase}
        progressBarRef={progressBarRef}
        onLocale={setLocale}
        onMute={toggleMute}
        onSelectWorld={selectWorld}
      />
      <OpeningOverlay locale={locale} started={journeyStarted} onContact={openContact} />
      <WorldToast locale={locale} world={world} active={journeyStarted && !active && !activeToast} />
      <SecretToast item={activeToast} locale={locale} />
      {world >= 3 && (
        <Suspense fallback={null}>
          <FinaleOverlay key={runId} anchorRef={finaleAnchorRef} locale={locale} onReplay={replay} />
        </Suspense>
      )}
      {active?.type === 'chess' && (
        <Suspense fallback={null}>
          <ChessEasterEgg
            locale={locale}
            onClose={() => { audio.playSfx('pause'); setActive(null); }}
            onContact={openContact}
            onSolved={() => {
              gameRef.current?.fireConfetti();
              unlockSecret('chess');
            }}
          />
        </Suspense>
      )}
      {crtMode && <div className="crt-overlay" aria-hidden="true" />}
    </div>
  );
}

const rootElement = document.getElementById('root') as (HTMLElement & { __portfolioRoot?: ReturnType<typeof createRoot> }) | null;
if (!rootElement) throw new Error('The #root mount element is missing.');
const root = rootElement.__portfolioRoot ?? createRoot(rootElement);
rootElement.__portfolioRoot = root;
root.render(<StrictMode><App /></StrictMode>);
