import { lazy, StrictMode, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import GameCanvas, { type GameCanvasHandle, type GameInteraction } from './engine/GameCanvas';
import type { Locale } from './data/types';
import { getTranslation } from './data/i18n';
import { audio } from './engine/audio';
import OpeningOverlay from './components/OpeningOverlay';
import Hud from './components/Hud';
import WorldToast from './components/WorldToast';
import SecretToast, { type SecretId, type SecretToastItem, type ToastKind } from './components/SecretToast';
import { loadCoreAssets, loadLivingForWorld } from './engine/assetLoader';
import Icon from './components/Icon';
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
  const [activeToast, setActiveToast] = useState<SecretToastItem | null>(null);
  const [active, setActive] = useState<{ type: 'chess' } | null>(null);
  const [muted, setMuted] = useState<boolean>(() => {
    const initial = readStoredMuted();
    audio.setMuted(initial);
    return initial;
  });
  const [boot, setBoot] = useState<'loading' | 'ready' | 'error'>('loading');
  const [bootVisible, setBootVisible] = useState(true);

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
    let mounted = true;
    Promise.all([loadCoreAssets(), loadLivingForWorld('origin'), document.fonts.ready]).then(() => {
      if (mounted) setBoot('ready');
    }).catch(() => {
      if (mounted) setBoot('error');
    });
    return () => { mounted = false; };
  }, []);

  useEffect(() => {
    if (world >= 3) void import('./components/FinaleOverlay');
  }, [world]);

  useEffect(() => {
    if (boot !== 'ready') return;
    const hide = window.setTimeout(() => setBootVisible(false), 220);
    return () => window.clearTimeout(hide);
  }, [boot]);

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
    setActive(null);
    setJourneyStarted(true);
    setWorld(4);
    gameRef.current?.warpToFinale();
  };

  const replay = () => {
    audio.playSfx('pause');
    setActive(null);
    setWorld(0);
    setCoins(0);
    setJourneyStarted(false);
    setRunId((n) => n + 1);
    gameRef.current?.teleport(0);
  };

  return (
    <div className={`app-shell${crtMode ? ' crt-mode' : ''}`} dir="ltr">
      <GameCanvas
        ref={gameRef}
        locale={locale}
        ready={boot === 'ready'}
        chessOpen={active?.type === 'chess'}
        finaleAnchorRef={finaleAnchorRef}
        progressBarRef={progressBarRef}
        onInteraction={openInteraction}
        onChessWalkAway={() => setActive(null)}
        onWorldChange={setWorld}
        onCoinsChange={setCoins}
        onJourneyStart={() => setJourneyStarted(true)}
        onSecret={unlockSecret}
        onToggleCrt={toggleCrtMode}
      />
      {boot === 'ready' && (
        <Hud
          locale={locale}
          muted={muted}
          coins={coins}
          world={world}
          started={journeyStarted}
          progressBarRef={progressBarRef}
          onLocale={setLocale}
          onMute={toggleMute}
        />
      )}
      {boot === 'ready' && (
        <OpeningOverlay locale={locale} started={journeyStarted} onContact={openContact} />
      )}
      {boot === 'ready' && (
        <WorldToast locale={locale} world={world} active={journeyStarted && !active && !activeToast} />
      )}
      {boot === 'ready' && (
        <SecretToast item={activeToast} locale={locale} />
      )}
      {boot === 'ready' && (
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
      {bootVisible && (
        <div className={`boot-screen${boot === 'ready' ? ' boot-screen-leaving' : ''}`} role="status" aria-live="polite">
          <div className="boot-mark" aria-hidden="true"><i /><i /><i /></div>
          <span className="sr-only">
            {boot === 'error' ? getTranslation(locale).opening.loadingError : getTranslation(locale).opening.loading}
          </span>
          {boot === 'error' && (
            <div className="boot-error">
              <p>{getTranslation(locale).opening.loadingError}</p>
              <button className="pixel-button" onClick={() => window.location.reload()}>
                <Icon name="replay" />
                {getTranslation(locale).opening.reload}
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

const rootElement = document.getElementById('root') as (HTMLElement & { __portfolioRoot?: ReturnType<typeof createRoot> }) | null;
if (!rootElement) throw new Error('The #root mount element is missing.');
const root = rootElement.__portfolioRoot ?? createRoot(rootElement);
rootElement.__portfolioRoot = root;
root.render(<StrictMode><App /></StrictMode>);
