import { useEffect, useRef, useState } from 'react';
import { Chess, type Square } from 'chess.js';
import { Chessboard } from 'react-chessboard';
import type { Locale } from '../data/types';
import { audio } from '../engine/audio';
import { getTranslation } from '../data/i18n';
import Icon from './Icon';
import './contact.css';

const FEN = '8/1N2N3/2r5/3qp2R/QP2kp1K/5R2/6B1/6B1 w - - 0 1';

interface Props {
  locale: Locale;
  onClose: () => void;
  onContact: () => void;
  onSolved?: () => void;
}

/**
 * Sky-integrated 2500-Elo Mate-in-2 Chess Puzzle floating in the upper twilight sky
 * right above Youssif, the orange cat, and the Chess Monument (no full-screen blackout!).
 */
export default function ChessEasterEgg({ locale, onClose, onContact, onSolved }: Props) {
  const game = useRef(new Chess(FEN));
  const [position, setPosition] = useState(FEN);
  const [selected, setSelected] = useState<Square | null>(null);
  const [message, setMessage] = useState('');
  const [solved, setSolved] = useState(false);
  const [shake, setShake] = useState(false);
  const [brilliant, setBrilliant] = useState(false);
  const [phase, setPhase] = useState<'key' | 'final'>('key');
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const ar = locale === 'ar';
  const chessCopy = getTranslation(locale).chess;

  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const reset = () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    game.current = new Chess(FEN);
    setPosition(FEN);
    setSelected(null);
    setMessage('');
    setSolved(false);
    setShake(false);
    setBrilliant(false);
    setPhase('key');
  };

  const wrong = () => {
    setShake(true);
    setMessage(chessCopy.incorrect);
    audio.playSfx('bump');
    timer.current = setTimeout(() => {
      timer.current = null;
      game.current = new Chess(FEN);
      setPosition(FEN);
      setSelected(null);
      setShake(false);
      setBrilliant(false);
      setPhase('key');
      setMessage('');
    }, 950);
  };

  const makeMove = (from: Square, to: Square) => {
    if (solved || timer.current) return false;
    try {
      const move = game.current.move({ from, to, promotion: 'q' });
      if (!move) return false;
      if (phase === 'key') {
        if (move.san !== 'Qa8') { wrong(); return true; }
        setPosition(game.current.fen());
        setSelected(null);
        setBrilliant(true);
        setMessage(chessCopy.correctFirst);
        audio.playSfx('powerup');
        setPhase('final');
        timer.current = setTimeout(() => {
          timer.current = null;
          game.current.move('Qd4');
          setPosition(game.current.fen());
          setBrilliant(false);
          setMessage(chessCopy.reply);
          audio.playSfx('kick');
        }, 450);
        return true;
      }
      if (game.current.isCheckmate()) {
        setPosition(game.current.fen());
        setSelected(null);
        setSolved(true);
        setBrilliant(false);
        setMessage(chessCopy.checkmate);
        audio.playSfx('oneup');
        onSolved?.();
        return true;
      }
      wrong();
      return true;
    } catch {
      setMessage(chessCopy.invalidMove);
      return false;
    }
  };

  const onSquareClick = ({ square }: { square: string }) => {
    if (solved || timer.current) return;
    const target = square as Square;
    const piece = game.current.get(target);
    if (selected) {
      if (selected === target) { setSelected(null); return; }
      if (makeMove(selected, target)) return;
    }
    if (piece?.color === 'w') {
      setSelected(target);
      audio.playSfx('kick');
    }
  };

  const onPieceDrop = ({ sourceSquare, targetSquare }: { sourceSquare: string; targetSquare: string | null }) =>
    targetSquare ? makeMove(sourceSquare as Square, targetSquare as Square) : false;

  return (
    <div className="chess-sky-wrap" dir={ar ? 'rtl' : 'ltr'} lang={locale}>
      <section className="chess-sky-card" role="dialog" aria-label={chessCopy.title} data-game-control="true">
        <button className="modal-close chess-close" type="button" onClick={onClose} aria-label={chessCopy.close}>
          <Icon name="close" />
        </button>
        <p className="eyebrow">{chessCopy.eyebrow}</p>
        <h2>{chessCopy.title}</h2>
        <p className="chess-instructions">{chessCopy.instructions}</p>
        <div className={`chess-board-wrap ${shake ? 'shake' : ''} ${solved ? 'is-solved' : ''}`}>
          <Chessboard
            options={{
              position,
              boardOrientation: 'white',
              allowDragging: !solved && !timer.current,
              onPieceDrop,
              onSquareClick,
              squareStyles: selected ? { [selected]: { boxShadow: 'inset 0 0 0 4px #41d9e6' } } : {},
              animationDurationInMs: 180,
              boardStyle: { borderRadius: 2, overflow: 'hidden' },
            }}
          />
        </div>
        <div className="chess-status-row">
          <p className={`chess-feedback${brilliant ? ' brilliant' : ''}`} aria-live="polite">
            {message || chessCopy.whiteToMove}
          </p>
          <button className="text-button" type="button" onClick={reset}>{chessCopy.reset}</button>
        </div>
        {solved && (
          <div className="chess-victory" role="status">
            <span className="chess-victory-mark"><Icon name="chess" /></span>
            <h3>{chessCopy.brilliantFind}</h3>
            <p>{chessCopy.contactReward}</p>
            <button className="contact-submit" type="button" onClick={onContact}>
              <Icon name="mail" />
              <span>{chessCopy.contactMe}</span>
            </button>
          </div>
        )}
      </section>
    </div>
  );
}
