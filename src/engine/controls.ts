export type MoveDirection = -1 | 0 | 1;

interface ControlHandlers {
  onDirection: (direction: MoveDirection) => void;
  onJump: () => void;
}

const MOVE_KEYS = new Set(['ArrowLeft', 'ArrowRight', 'ArrowUp', 'KeyA', 'KeyD', 'KeyW', 'Space']);
const JUMP_KEYS = new Set(['ArrowUp', 'KeyW', 'Space']);
const isFormField = (target: EventTarget | null) =>
  target instanceof Element && Boolean(target.closest('input, textarea, select, [contenteditable], .chess-sky-wrap'));
const isButtonTarget = (target: EventTarget | null) =>
  target instanceof Element && Boolean(target.closest('button, a, [data-game-control]'));

/** Pointer Events cover touch, pen and mouse without duplicate touch handlers. */
export function bindSplitControls(element: HTMLElement, handlers: ControlHandlers): () => void {
  const pointers = new Map<number, Exclude<MoveDirection, 0>>();
  const keys = new Set<string>();
  const syncPointers = () => handlers.onDirection([...pointers.values()].at(-1) ?? 0);
  const syncKeys = () => {
    if (pointers.size) return;
    const left = keys.has('ArrowLeft') || keys.has('KeyA');
    const right = keys.has('ArrowRight') || keys.has('KeyD');
    handlers.onDirection(left === right ? 0 : left ? -1 : 1);
  };
  const pointerDown = (event: PointerEvent) => {
    if ((event.pointerType === 'mouse' && event.button !== 0) || isFormField(event.target) || isButtonTarget(event.target)) return;
    const bounds = element.getBoundingClientRect();
    pointers.set(event.pointerId, event.clientX < bounds.left + bounds.width / 2 ? -1 : 1);
    try { element.setPointerCapture(event.pointerId); } catch { /* ignore synthetic touch */ }
    syncPointers();
    event.preventDefault();
  };
  const pointerUp = (event: PointerEvent) => {
    pointers.delete(event.pointerId);
    try {
      if (element.hasPointerCapture(event.pointerId)) element.releasePointerCapture(event.pointerId);
    } catch { /* ignore synthetic touch */ }
    syncPointers();
    syncKeys();
  };
  const keyDown = (event: KeyboardEvent) => {
    if (!MOVE_KEYS.has(event.code) || isFormField(event.target)) return;
    if (event.code === 'Space' && isButtonTarget(event.target)) return;
    event.preventDefault();
    keys.add(event.code);
    if (JUMP_KEYS.has(event.code) && !event.repeat) handlers.onJump();
    syncKeys();
  };
  const keyUp = (event: KeyboardEvent) => {
    keys.delete(event.code);
    syncKeys();
  };
  const reset = () => {
    pointers.clear();
    keys.clear();
    handlers.onDirection(0);
  };
  element.addEventListener('pointerdown', pointerDown);
  element.addEventListener('pointerup', pointerUp);
  element.addEventListener('pointercancel', pointerUp);
  element.addEventListener('lostpointercapture', pointerUp);
  window.addEventListener('keydown', keyDown, { passive: false });
  window.addEventListener('keyup', keyUp);
  window.addEventListener('blur', reset);
  return () => {
    reset();
    element.removeEventListener('pointerdown', pointerDown);
    element.removeEventListener('pointerup', pointerUp);
    element.removeEventListener('pointercancel', pointerUp);
    element.removeEventListener('lostpointercapture', pointerUp);
    window.removeEventListener('keydown', keyDown);
    window.removeEventListener('keyup', keyUp);
    window.removeEventListener('blur', reset);
  };
}
