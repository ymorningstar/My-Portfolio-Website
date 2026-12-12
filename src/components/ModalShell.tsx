import { useRef, useState, type ReactNode } from 'react';
import Icon from './Icon';

interface Props {
  onClose: () => void;
  panelClassName?: string;
  closeLabel?: string;
  dir?: 'ltr' | 'rtl';
  children: ReactNode;
}

/**
 * Shared dialog chrome: spring entrance, crisp faster exit (150ms), backdrop
 * click-to-dismiss. The parent only unmounts after the exit transition ends.
 */
export default function ModalShell({ onClose, panelClassName = '', closeLabel = 'Close', dir = 'ltr', children }: Props) {
  const [leaving, setLeaving] = useState(false);
  const closing = useRef(false);
  const close = () => {
    if (closing.current) return;
    closing.current = true;
    setLeaving(true);
    window.setTimeout(onClose, 150);
  };
  return <section className={`overlay-backdrop${leaving ? ' overlay-leaving' : ''}`} onMouseDown={(event) => { if (event.target === event.currentTarget) close(); }}>
    <article className={`glass-panel modal-card ${panelClassName}${leaving ? ' panel-leaving' : ''}`} role="dialog" aria-modal="true" dir={dir}>
      <button className="modal-close" onClick={close} aria-label={closeLabel}><Icon name="close" /></button>
      {children}
    </article>
  </section>;
}
