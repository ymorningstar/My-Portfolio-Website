import type { SfxName } from './audio';

export interface LivingSpark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  size: number;
  age: number;
  life: number;
  gravity: number;
  kind: 'pixel' | 'petal' | 'steam' | 'note' | 'popcorn' | 'star' | 'contrail' | 'heart';
}

export interface LivingPopup {
  x: number;
  y: number;
  text: string;
  color: string;
  age: number;
  life: number;
}

export interface CatState {
  initialized: boolean;
  x: number;
  vx: number;
  facing: -1 | 1;
  idleTime: number;
  hopTimer: number;
  pouncePhase?: 'idle' | 'crouch' | 'leap';
  pounceProgress?: number;
}

export interface ViolinBirdState {
  phase: 'absent' | 'arriving' | 'perched' | 'leaving';
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: -1 | 1;
  playTimer: number;
}

export interface LateWorldState {
  cat: CatState;
  violinBird: ViolinBirdState;
  gramophoneTimer: number;
  popcornTimer: number;
  easelTimer: number;
  clapperTriggered: boolean;
  trophyFlashAt: number;
}

export interface LivingHelpers {
  drawGrounded: (ctx: CanvasRenderingContext2D, img: HTMLCanvasElement | undefined | null, centerX: number, groundY: number, targetH: number, flipX?: boolean, alpha?: number) => void;
  drawOwlOnLamp: (ctx: CanvasRenderingContext2D, owlFrames: HTMLCanvasElement[], lampCenterX: number, capTopY: number, cameraX: number, width: number, time: number, seed: number) => void;
  emit: (p: Omit<LivingSpark, 'age'>) => void;
  popup: (x: number, y: number, text: string, color?: string) => void;
  sfx: (name: SfxName) => void;
}
