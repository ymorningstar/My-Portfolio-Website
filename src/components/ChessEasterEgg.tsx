import { useEffect, useRef, useState } from 'react';
import { Chess, type Square } from 'chess.js';
import { Chessboard } from 'react-chessboard';
import type { Locale } from '../data/types';
import { audio } from '../engine/audio';
import { getTranslation } from '../data/i18n';
import Icon from './Icon';
import ModalShell from './ModalShell';

const FEN = '5r1k/ppq1Nppp/7Q/8/8/4R3/5PPP/6K1 w - - 0 1';
interface Props { locale: Locale; onClose: () => void; onContact: () => void }
export default function ChessEasterEgg({ locale, onClose, onContact }: Props) {
  const game = useRef(new Chess(FEN));
  const [position, setPosition] = useState(FEN);
  const [selected, setSelected] = useState<Square | null>(null);
  const [message, setMessage] = useState('');
  const [solved, setSolved] = useState(false);
  const [shake, setShake] = useState(false);
  const [brilliant, setBrilliant] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const ar = locale === 'ar';
  const chessCopy = getTranslation(locale).chess;
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);
  const reset = () => { if (timer.current) clearTimeout(timer.current); game.current = new Chess(FEN); setPosition(FEN); setSelected(null); setMessage(''); setSolved(false); setShake(false); setBrilliant(false); };
  const wrong = () => {
    setShake(true); setMessage(ar ? 'ليست هذه — فكّر كلاعب رابيد ٢٤٩٠.' : 'Not quite — think like a 2490 Bullet player.');
    timer.current = setTimeout(() => { timer.current = null; game.current = new Chess(FEN); setPosition(FEN); setSelected(null); setShake(false); setMessage(''); }, 900);
  };
  const makeMove = (from: Square, to: Square) => {
    if (solved || timer.current) return false;
    try {
      const move = game.current.move({ from, to, promotion: 'q' });
      if (!move) return false;
      if (move.san === 'Qxh7+') {
        setPosition(game.current.fen()); setSelected(null);
        setBrilliant(true);
        setMessage(ar ? 'نقلة عبقرية !! — والآن…' : '!! BRILLIANT MOVE — now…');
        timer.current = setTimeout(() => {
          timer.current = null;
          game.current.move({ from: 'h8', to: 'h7' }); setPosition(game.current.fen());
          setMessage(ar ? 'الملك أخذ الملكة. حان دورك.' : 'The king takes the queen. Your move.');
        }, 450);
        return true;
      }
      if (move.san === 'Rh3#' && game.current.isCheckmate()) {
        setPosition(game.current.fen()); setSelected(null); setSolved(true); setMessage(ar ? 'كش مات! اكتشفت السر.' : 'CHECKMATE! You found the secret.'); audio.playSfx('secret'); return true;
      }
      wrong();
      return true;
    } catch { setMessage(ar ? 'هذه النقلة غير قانونية.' : 'That move is not legal.'); return false; }
  };
  const onSquareClick = ({ square }: { square: string }) => {
    if (solved || timer.current) return;
    const target = square as Square;
    const piece = game.current.get(target);
    if (selected) {
      if (selected === target) { setSelected(null); return; }
      if (makeMove(selected, target)) return;
    }
    if (piece?.color === 'w') setSelected(target);
  };
  const onPieceDrop = ({ sourceSquare, targetSquare }: { sourceSquare: string; targetSquare: string | null }) => targetSquare ? makeMove(sourceSquare as Square, targetSquare as Square) : false;
  return <ModalShell onClose={onClose} closeLabel={ar ? 'إغلاق' : 'Close'} dir={ar ? 'rtl' : 'ltr'} panelClassName="chess-card">
    <p className="eyebrow">{ar ? 'مفاجأة مخفية' : 'HIDDEN EASTER EGG'}</p><h2>{ar ? 'وجدتها. كش مات في نقلتين.' : 'You found it. Mate in 2.'}</h2><p className="modal-copy">{ar ? 'الدور للأبيض — ابحث عن تضحية الملكة.' : 'White to move — find the queen sacrifice.'}</p>
    <div className={`chess-board-wrap ${shake ? 'shake' : ''} ${solved ? 'is-solved' : ''}`}><Chessboard options={{ position, boardOrientation: 'white', allowDragging: !solved && !timer.current, onPieceDrop, onSquareClick, squareStyles: selected ? { [selected]: { boxShadow: 'inset 0 0 0 4px #41d9e6' } } : {}, animationDurationInMs: 180, boardStyle: { borderRadius: 8, overflow: 'hidden' } }} /></div>
    <p className={`chess-feedback${brilliant ? ' brilliant' : ''}`} aria-live="polite">{message || (ar ? 'الأبيض يبدأ' : 'White to move')}</p>
    {solved && <div className="chess-victory" role="status">
      <span className="chess-victory-mark"><Icon name="chess" /></span>
      <h3>{chessCopy.brilliantFind}</h3>
      <p>{chessCopy.contactReward}</p>
      <button className="contact-submit" type="button" onClick={onContact}><Icon name="mail" /><span>{chessCopy.contactMe}</span></button>
    </div>}
    <div className="modal-links"><button className="text-button" onClick={reset}>{ar ? 'إعادة اللغز' : 'RESET PUZZLE'}</button></div>
  </ModalShell>;
}
