import type { WorldId } from './types';

export interface Point { x: number; y: number }
export interface Palette {
  sky: string;
  horizon: string;
  far: string;
  ground: string;
  groundTop: string;
  accent: string;
  glow: string;
}
export type LandmarkKind =
  | 'sun' | 'moon' | 'star' | 'cloud' | 'pyramid' | 'city' | 'mountain'
  | 'tower' | 'tree' | 'museum' | 'neural' | 'cables' | 'chest' | 'portal'
  | 'lantern' | 'flags' | 'violin' | 'cinema' | 'books' | 'car' | 'knight';
export interface Landmark {
  id: string;
  kind: LandmarkKind;
  x: number;
  y: number;
  width: number;
  height: number;
  color?: string;
  labelKey?: string;
}
export interface Pipe { id: string; x: number; y: number; width: number; height: number; destination: WorldId }
export interface Block {
  id: string;
  kind: 'brick' | 'question' | 'used' | 'coin';
  x: number;
  y: number;
  width: number;
  height: number;
  contentKey?: string;
}
export interface TriggerZone {
  id: string;
  kind: 'billboard' | 'modal' | 'chess' | 'finale' | 'scene';
  x: number;
  y: number;
  width: number;
  height: number;
  contentKey: string;
}
export interface WorldLevel {
  id: WorldId;
  chapter: string;
  nameKey: string;
  subtitleKey: string;
  introKey: string;
  width: number;
  spawn: Point;
  entryPipe?: Omit<Pipe, 'destination'>;
  groundY: number;
  palette: Palette;
  landmarks: readonly Landmark[];
  pipes: readonly Pipe[];
  blocks: readonly Block[];
  triggers: readonly TriggerZone[];
  flagpole: Point | null;
}

const CHESS_EASTER_EGG = {
  fen: '8/1N2N3/2r5/3qp2R/QP2kp1K/5R2/6B1/6B1 w - - 0 1',
  solution: ['Qa8', 'Qd4', 'Re3#'],
} as const;

export const levels = [
  {
    id: 'origin', chapter: '1-1', nameKey: 'worlds.origin.name', subtitleKey: 'worlds.origin.subtitle', introKey: 'worlds.origin.intro',
    width: 6800, spawn: { x: 96, y: 0 }, entryPipe: undefined, groundY: 520,
    palette: { sky: '#4B74C8', horizon: '#FFE9B8', far: '#D89680', ground: '#71452E', groundTop: '#65B94E', accent: '#F39B6D', glow: '#FFF4C2' },
    landmarks: [
      { id: 'origin-sun', kind: 'sun', x: 380, y: 88, width: 96, height: 96, color: '#FFD08A' },
      // The upgraded Giza Plateau rolls in immediately after the locked Frame-1 3-tile bar.
      { id: 'giza-pyramid', kind: 'pyramid', x: 365, y: 276, width: 440, height: 244, color: '#E8B872' },
      { id: 'cairo-skyline', kind: 'city', x: 1380, y: 312, width: 760, height: 208, color: '#C18468' },
      { id: 'desert-palms-a', kind: 'tree', x: 2450, y: 354, width: 260, height: 166, color: '#39704C' },
      { id: 'cairo-skyline-mid', kind: 'city', x: 3520, y: 318, width: 700, height: 202, color: '#B87A62' },
      { id: 'language-flags', kind: 'flags', x: 4510, y: 444, width: 290, height: 76 },
      { id: 'desert-palms-b', kind: 'tree', x: 5440, y: 356, width: 250, height: 164, color: '#39704C' },
    ],
    pipes: [{ id: 'origin-pipe', x: 6380, y: 416, width: 104, height: 104, destination: 'engine-room' }],
    blocks: [
      // Frame 1 locked hook: ONE contiguous [?][Brick][?] bar at the 390x844 right viewport edge —
      // tiles 1-2 fully visible, ~30.7% of tile 3 peeking in. Zero gap, no coin beside it.
      { id: 'origin-question', kind: 'question', x: 185, y: 336, width: 48, height: 48, contentKey: 'stats.cairo' },
      { id: 'origin-brick-a', kind: 'brick', x: 233, y: 336, width: 48, height: 48 },
      { id: 'origin-question-b', kind: 'question', x: 281, y: 336, width: 48, height: 48, contentKey: 'stats.merchants' },
      // Gap 1 between Identity (1060) & Story (1940): Downloads stat block + 3-coin arc
      { id: 'origin-stat-downloads', kind: 'question', x: 1476, y: 336, width: 48, height: 48, contentKey: 'stats.downloads' },
      { id: 'origin-coin-1', kind: 'coin', x: 1620, y: 396, width: 40, height: 40 },
      { id: 'origin-coin-2', kind: 'coin', x: 1668, y: 364, width: 40, height: 40 },
      { id: 'origin-coin-2b', kind: 'coin', x: 1716, y: 396, width: 40, height: 40 },
      // Gap 2 between Story (1940) & Education (2820): Chess Elo stat block + 3-coin arc
      { id: 'origin-stat-chess', kind: 'question', x: 2356, y: 336, width: 48, height: 48, contentKey: 'stats.chessElo' },
      { id: 'origin-coin-3', kind: 'coin', x: 2500, y: 396, width: 40, height: 40 },
      { id: 'origin-coin-4', kind: 'coin', x: 2548, y: 364, width: 40, height: 40 },
      { id: 'origin-coin-4b', kind: 'coin', x: 2596, y: 396, width: 40, height: 40 },
      // Four glowing ground-level Language Coins
      { id: 'origin-lang-ar', kind: 'coin', x: 4520, y: 448, width: 40, height: 40, contentKey: 'langs.ar' },
      { id: 'origin-lang-en', kind: 'coin', x: 4610, y: 448, width: 40, height: 40, contentKey: 'langs.en' },
      { id: 'origin-lang-es', kind: 'coin', x: 4700, y: 448, width: 40, height: 40, contentKey: 'langs.es' },
      { id: 'origin-lang-de', kind: 'coin', x: 4790, y: 448, width: 40, height: 40, contentKey: 'langs.de' },
      // Gap 3 between Languages (5160) & Next Stop (5880): celebratory coin arc
      { id: 'origin-coin-5', kind: 'coin', x: 5460, y: 396, width: 40, height: 40 },
      { id: 'origin-coin-6', kind: 'coin', x: 5508, y: 364, width: 40, height: 40 },
      { id: 'origin-coin-7', kind: 'coin', x: 5556, y: 396, width: 40, height: 40 },
    ],
    triggers: [
      { id: 'origin-identity', kind: 'scene', x: 940, y: 240, width: 240, height: 280, contentKey: 'worlds.origin.billboards.identity' },
      { id: 'origin-story', kind: 'scene', x: 1820, y: 240, width: 240, height: 280, contentKey: 'worlds.origin.billboards.story' },
      { id: 'origin-education', kind: 'scene', x: 2700, y: 240, width: 240, height: 280, contentKey: 'worlds.origin.billboards.education' },
      { id: 'origin-business', kind: 'scene', x: 3300, y: 240, width: 240, height: 280, contentKey: 'worlds.origin.billboards.business' },
      { id: 'origin-status', kind: 'scene', x: 3900, y: 240, width: 240, height: 280, contentKey: 'worlds.origin.billboards.status' },
      { id: 'origin-languages', kind: 'scene', x: 5040, y: 240, width: 240, height: 280, contentKey: 'worlds.origin.billboards.languages' },
      { id: 'origin-next', kind: 'scene', x: 5760, y: 240, width: 240, height: 280, contentKey: 'worlds.origin.billboards.welcome' },
    ],
    flagpole: null,
  },
  {
    id: 'engine-room', chapter: '1-2', nameKey: 'worlds.engineRoom.name', subtitleKey: 'worlds.engineRoom.subtitle', introKey: 'worlds.engineRoom.intro',
    width: 6900, spawn: { x: 140, y: 0 }, entryPipe: { id: 'engine-entry', x: 0, y: 416, width: 104, height: 104 }, groundY: 520,
    palette: { sky: '#0B1E2D', horizon: '#123E4A', far: '#184C5C', ground: '#091923', groundTop: '#28656B', accent: '#F59E0B', glow: '#FDE68A' },
    landmarks: [
      { id: 'engine-moon', kind: 'moon', x: 460, y: 84, width: 92, height: 92, color: '#F5C67A' },
      { id: 'neon-city', kind: 'city', x: 820, y: 258, width: 960, height: 262, color: '#163D50' },
      { id: 'neural-nodes', kind: 'neural', x: 640, y: 74, width: 1600, height: 196, color: '#F59E0B' },
      { id: 'reactor-tower', kind: 'tower', x: 2560, y: 186, width: 190, height: 334, color: '#235363' },
      { id: 'neon-city-east', kind: 'city', x: 3540, y: 264, width: 980, height: 256, color: '#163D50' },
      { id: 'neural-nodes-far', kind: 'neural', x: 3300, y: 86, width: 1600, height: 165, color: '#48C6C8' },
      { id: 'reactor-tower-east', kind: 'tower', x: 5340, y: 194, width: 185, height: 326, color: '#235363' },
      { id: 'orbital-star', kind: 'star', x: 1920, y: 112, width: 36, height: 36, color: '#FDE68A' },
    ],
    pipes: [{ id: 'engine-pipe', x: 6480, y: 416, width: 108, height: 104, destination: 'underground' }],
    blocks: [
      // Opening 3-tile bar cleanly separated from entry pipe & first blueprint board
      { id: 'engine-question', kind: 'question', x: 420, y: 336, width: 48, height: 48, contentKey: 'worlds.engineRoom.billboards.aiData' },
      { id: 'engine-brick-a', kind: 'brick', x: 468, y: 336, width: 48, height: 48 },
      { id: 'engine-question-b', kind: 'question', x: 516, y: 336, width: 48, height: 48, contentKey: 'worlds.engineRoom.billboards.reasoning' },
      // Gap 1 (between 1040 and 2040): 3-coin arc
      { id: 'engine-coin-1', kind: 'coin', x: 1500, y: 396, width: 40, height: 40 },
      { id: 'engine-coin-2', kind: 'coin', x: 1548, y: 364, width: 40, height: 40 },
      { id: 'engine-coin-3', kind: 'coin', x: 1596, y: 396, width: 40, height: 40 },
      // Gap 2 (between 2040 and 3040): Full-Stack ? block + coins
      { id: 'engine-question-c', kind: 'question', x: 2480, y: 336, width: 48, height: 48, contentKey: 'worlds.engineRoom.billboards.fullStack' },
      { id: 'engine-coin-4', kind: 'coin', x: 2630, y: 396, width: 40, height: 40 },
      { id: 'engine-coin-4b', kind: 'coin', x: 2678, y: 364, width: 40, height: 40 },
      // Gap 3 (between 3040 and 4040): 3-coin arc
      { id: 'engine-coin-5', kind: 'coin', x: 3500, y: 396, width: 40, height: 40 },
      { id: 'engine-coin-6', kind: 'coin', x: 3548, y: 364, width: 40, height: 40 },
      { id: 'engine-coin-7', kind: 'coin', x: 3596, y: 396, width: 40, height: 40 },
      // Gap 4 (between 4040 and 5040): Shipping ? block
      { id: 'engine-question-d', kind: 'question', x: 4520, y: 336, width: 48, height: 48, contentKey: 'worlds.engineRoom.billboards.shipping' },
      // Final 3-coin arc before exit pipe
      { id: 'engine-coin-8', kind: 'coin', x: 6140, y: 396, width: 40, height: 40 },
      { id: 'engine-coin-9', kind: 'coin', x: 6188, y: 364, width: 40, height: 40 },
      { id: 'engine-coin-10', kind: 'coin', x: 6236, y: 396, width: 40, height: 40 },
    ],
    triggers: [
      { id: 'engine-ai', kind: 'scene', x: 920, y: 240, width: 240, height: 280, contentKey: 'worlds.engineRoom.billboards.aiData' },
      { id: 'engine-reasoning', kind: 'scene', x: 1920, y: 240, width: 240, height: 280, contentKey: 'worlds.engineRoom.billboards.reasoning' },
      { id: 'engine-fullstack', kind: 'scene', x: 2920, y: 240, width: 240, height: 280, contentKey: 'worlds.engineRoom.billboards.fullStack' },
      { id: 'engine-shipping', kind: 'scene', x: 3920, y: 240, width: 240, height: 280, contentKey: 'worlds.engineRoom.billboards.shipping' },
      { id: 'engine-experience', kind: 'scene', x: 4920, y: 240, width: 240, height: 280, contentKey: 'worlds.engineRoom.billboards.experience' },
      { id: 'engine-freelance', kind: 'scene', x: 5640, y: 240, width: 240, height: 280, contentKey: 'worlds.engineRoom.billboards.freelance' },
    ],
    flagpole: null,
  },
  {
    id: 'underground', chapter: '1-3', nameKey: 'worlds.underground.name', subtitleKey: 'worlds.underground.subtitle', introKey: 'worlds.underground.intro',
    width: 6900, spawn: { x: 140, y: 0 }, entryPipe: { id: 'security-entry', x: 0, y: 416, width: 104, height: 104 }, groundY: 520,
    palette: { sky: '#0D0F12', horizon: '#151B20', far: '#1C2B2A', ground: '#101418', groundTop: '#315646', accent: '#10B981', glow: '#A7F3D0' },
    landmarks: [
      { id: 'matrix-cables', kind: 'cables', x: 240, y: 0, width: 1400, height: 410, color: '#10B981' },
      { id: 'underground-city', kind: 'city', x: 1120, y: 282, width: 840, height: 238, color: '#172622' },
      { id: 'security-tower', kind: 'tower', x: 2320, y: 230, width: 190, height: 290, color: '#293437' },
      { id: 'underground-city-east', kind: 'city', x: 3780, y: 284, width: 820, height: 236, color: '#172622' },
      { id: 'credentials-chest', kind: 'chest', x: 4540, y: 442, width: 76, height: 78, color: '#B47A32' },
      { id: 'security-tower-east', kind: 'tower', x: 5260, y: 232, width: 185, height: 288, color: '#293437' },
      { id: 'matrix-cables-far', kind: 'cables', x: 4700, y: 0, width: 1400, height: 380, color: '#EF4444' },
    ],
    pipes: [{ id: 'security-pipe', x: 6460, y: 416, width: 108, height: 104, destination: 'showcase' }],
    blocks: [
      // Opening 3-tile bar cleanly separated from CRT 1 (1040)
      { id: 'security-question', kind: 'question', x: 420, y: 336, width: 48, height: 48, contentKey: 'worlds.underground.billboards.security' },
      { id: 'security-brick-a', kind: 'brick', x: 468, y: 336, width: 48, height: 48 },
      { id: 'security-question-b', kind: 'question', x: 516, y: 336, width: 48, height: 48, contentKey: 'worlds.underground.billboards.appsec' },
      // Gap 1 (between 1040 and 2040): 3-coin arc
      { id: 'security-coin-1', kind: 'coin', x: 1500, y: 396, width: 40, height: 40 },
      { id: 'security-coin-2', kind: 'coin', x: 1548, y: 364, width: 40, height: 40 },
      { id: 'security-coin-3', kind: 'coin', x: 1596, y: 396, width: 40, height: 40 },
      // Gap 2 (between 2040 and 2960): Linux ? block
      { id: 'security-question-c', kind: 'question', x: 2480, y: 336, width: 48, height: 48, contentKey: 'worlds.underground.billboards.linux' },
      // Gap 3 (between Linux pedestals 3320..3760 and Chest scrolls 4350..4810): 3-coin arc
      { id: 'security-coin-4', kind: 'coin', x: 4020, y: 396, width: 40, height: 40 },
      { id: 'security-coin-5', kind: 'coin', x: 4068, y: 364, width: 40, height: 40 },
      { id: 'security-coin-6', kind: 'coin', x: 4116, y: 396, width: 40, height: 40 },
      // Gap 4 (between Chest 4810 and CRT 4 5740): Purple team ? block + coins
      { id: 'security-question-d', kind: 'question', x: 5160, y: 336, width: 48, height: 48, contentKey: 'worlds.underground.billboards.purpleTeam' },
      { id: 'security-coin-7', kind: 'coin', x: 5300, y: 396, width: 40, height: 40 },
      // Final 3-coin arc before exit pipe
      { id: 'security-coin-8', kind: 'coin', x: 6140, y: 396, width: 40, height: 40 },
      { id: 'security-coin-9', kind: 'coin', x: 6188, y: 364, width: 40, height: 40 },
      { id: 'security-coin-10', kind: 'coin', x: 6236, y: 396, width: 40, height: 40 },
    ],
    triggers: [
      { id: 'security-offense', kind: 'scene', x: 920, y: 240, width: 240, height: 280, contentKey: 'worlds.underground.billboards.security' },
      { id: 'security-appsec', kind: 'scene', x: 1920, y: 240, width: 240, height: 280, contentKey: 'worlds.underground.billboards.appsec' },
      { id: 'security-linux', kind: 'scene', x: 2840, y: 240, width: 240, height: 280, contentKey: 'worlds.underground.billboards.linux' },
      { id: 'security-credentials', kind: 'scene', x: 4520, y: 390, width: 116, height: 130, contentKey: 'modals.credentials' },
      { id: 'security-purple', kind: 'scene', x: 5620, y: 240, width: 240, height: 280, contentKey: 'worlds.underground.billboards.purpleTeam' },
    ],
    flagpole: null,
  },
  {
    id: 'showcase', chapter: '1-4', nameKey: 'worlds.showcase.name', subtitleKey: 'worlds.showcase.subtitle', introKey: 'worlds.showcase.intro',
    width: 6850, spawn: { x: 140, y: 0 }, entryPipe: { id: 'showcase-entry', x: 0, y: 416, width: 104, height: 104 }, groundY: 520,
    palette: { sky: '#1A1438', horizon: '#2A1D4D', far: '#37295F', ground: '#17132C', groundTop: '#C9A64B', accent: '#F4C95D', glow: '#7DD3FC' },
    landmarks: [
      { id: 'showcase-stars', kind: 'star', x: 410, y: 98, width: 34, height: 34, color: '#F4C95D' },
      { id: 'grand-hotel', kind: 'museum', x: 560, y: 214, width: 380, height: 306, color: '#64456C' },
      { id: 'showcase-city', kind: 'city', x: 1520, y: 262, width: 840, height: 258, color: '#302550' },
      { id: 'inception-spire', kind: 'tower', x: 3000, y: 204, width: 210, height: 316, color: '#41305B' },
      { id: 'showcase-city-east', kind: 'city', x: 4060, y: 262, width: 840, height: 258, color: '#302550' },
      { id: 'grand-hotel-east', kind: 'museum', x: 5480, y: 224, width: 340, height: 296, color: '#5A3E66' },
      // Portals centered at exact exhibit X positions (1140, 2440, 3740, 5040)
      { id: 'portal-voidex', kind: 'portal', x: 1065, y: 294, width: 150, height: 226, color: '#F4C95D', labelKey: 'worlds.showcase.portals.voidex' },
      { id: 'portal-codepulse', kind: 'portal', x: 2365, y: 294, width: 150, height: 226, color: '#7DD3FC', labelKey: 'worlds.showcase.portals.codepulse' },
      { id: 'portal-dealership', kind: 'portal', x: 3665, y: 294, width: 150, height: 226, color: '#F4C95D', labelKey: 'worlds.showcase.portals.dealership' },
      { id: 'portal-github', kind: 'portal', x: 4965, y: 294, width: 150, height: 226, color: '#7DD3FC', labelKey: 'worlds.showcase.portals.github' },
    ],
    pipes: [{ id: 'showcase-pipe', x: 6420, y: 416, width: 108, height: 104, destination: 'beyond' }],
    blocks: [
      // Opening 3-tile bar cleanly separated from Podium 1 (1140)
      { id: 'voidex-question', kind: 'question', x: 420, y: 336, width: 48, height: 48, contentKey: 'worlds.showcase.billboards.voidex' },
      { id: 'voidex-brick', kind: 'brick', x: 468, y: 336, width: 48, height: 48 },
      { id: 'codepulse-question-intro', kind: 'question', x: 516, y: 336, width: 48, height: 48, contentKey: 'worlds.showcase.billboards.codepulse' },
      // Promenade 1 (between Voidex 1140 and CodePulse 2440)
      { id: 'showcase-coin-1', kind: 'coin', x: 1640, y: 396, width: 40, height: 40 },
      { id: 'showcase-coin-2', kind: 'coin', x: 1688, y: 364, width: 40, height: 40 },
      { id: 'showcase-coin-3', kind: 'coin', x: 1736, y: 396, width: 40, height: 40 },
      { id: 'codepulse-question', kind: 'question', x: 1920, y: 336, width: 48, height: 48, contentKey: 'stats.downloads' },
      // Promenade 2 (between CodePulse 2440 and Dealership 3740)
      { id: 'showcase-coin-4', kind: 'coin', x: 2960, y: 396, width: 40, height: 40 },
      { id: 'showcase-coin-5', kind: 'coin', x: 3008, y: 364, width: 40, height: 40 },
      { id: 'showcase-coin-6', kind: 'coin', x: 3056, y: 396, width: 40, height: 40 },
      { id: 'dealership-question', kind: 'question', x: 3220, y: 336, width: 48, height: 48, contentKey: 'worlds.showcase.billboards.dealership' },
      // Promenade 3 (between Dealership 3740 and GitHub 5040)
      { id: 'showcase-coin-7', kind: 'coin', x: 4260, y: 396, width: 40, height: 40 },
      { id: 'showcase-coin-8', kind: 'coin', x: 4308, y: 364, width: 40, height: 40 },
      { id: 'showcase-coin-9', kind: 'coin', x: 4356, y: 396, width: 40, height: 40 },
      { id: 'github-question', kind: 'question', x: 4520, y: 336, width: 48, height: 48, contentKey: 'worlds.showcase.billboards.github' },
      // Promenade 4 (between GitHub 5040 and exit pipe 6420)
      { id: 'showcase-coin-10', kind: 'coin', x: 5680, y: 396, width: 40, height: 40 },
      { id: 'showcase-coin-11', kind: 'coin', x: 5728, y: 364, width: 40, height: 40 },
      { id: 'showcase-coin-12', kind: 'coin', x: 5776, y: 396, width: 40, height: 40 },
      { id: 'showcase-coin-13', kind: 'coin', x: 6080, y: 396, width: 40, height: 40 },
    ],
    triggers: [
      { id: 'project-voidex', kind: 'scene', x: 1020, y: 240, width: 240, height: 280, contentKey: 'worlds.showcase.billboards.voidex' },
      { id: 'project-codepulse', kind: 'scene', x: 2320, y: 240, width: 240, height: 280, contentKey: 'worlds.showcase.billboards.codepulse' },
      { id: 'project-dealership', kind: 'scene', x: 3620, y: 240, width: 240, height: 280, contentKey: 'worlds.showcase.billboards.dealership' },
      { id: 'project-github', kind: 'scene', x: 4920, y: 240, width: 240, height: 280, contentKey: 'worlds.showcase.billboards.github' },
    ],
    flagpole: null,
  },
  {
    id: 'beyond', chapter: '1-5', nameKey: 'worlds.beyond.name', subtitleKey: 'worlds.beyond.subtitle', introKey: 'worlds.beyond.intro',
    width: 7800, spawn: { x: 140, y: 0 }, entryPipe: { id: 'beyond-entry', x: 0, y: 416, width: 104, height: 104 }, groundY: 520,
    palette: { sky: '#162238', horizon: '#2C3A5E', far: '#E6A86E', ground: '#303A32', groundTop: '#78845D', accent: '#C89554', glow: '#F7D7A0' },
    landmarks: [
      { id: 'beyond-sun', kind: 'sun', x: 640, y: 256, width: 180, height: 180, color: '#FFB37A' },
      { id: 'last-light-mountains', kind: 'mountain', x: 640, y: 252, width: 920, height: 268, color: '#4D3B55' },
      { id: 'violin-grove', kind: 'tree', x: 860, y: 328, width: 380, height: 192, color: '#435A3B' },
      { id: 'violin-lanterns', kind: 'lantern', x: 880, y: 254, width: 420, height: 266 },
      { id: 'cinema-courtyard', kind: 'cinema', x: 1830, y: 300, width: 300, height: 220, color: '#674257' },
      { id: 'design-lanterns', kind: 'lantern', x: 2740, y: 264, width: 440, height: 256 },
      { id: 'books-philosophy', kind: 'books', x: 3400, y: 420, width: 160, height: 100, color: '#A66A42' },
      { id: 'grove-east', kind: 'tree', x: 3740, y: 332, width: 340, height: 188, color: '#435A3B' },
      // Generously spaced Pixel Garage (3 iconic cars with overhead plaques well above Youssif's head)
      { id: 'dream-car-one', kind: 'car', x: 4340, y: 448, width: 176, height: 72, color: '#B8734B', labelKey: 'cars.bmw' },
      { id: 'dream-car-two', kind: 'car', x: 4720, y: 452, width: 192, height: 68, color: '#17191B', labelKey: 'cars.impala' },
      { id: 'dream-car-three', kind: 'car', x: 5100, y: 450, width: 198, height: 70, color: '#17191B', labelKey: 'cars.pontiac' },
      // Discoverable 2500-Elo Golden Chess Knight perched prominently beside the Chess Monument
      { id: 'hidden-golden-knight', kind: 'knight', x: 6025, y: 402, width: 52, height: 118, color: '#D6AD53' },
      { id: 'beyond-stars', kind: 'star', x: 2480, y: 108, width: 32, height: 32, color: '#FFE3A1' },
    ],
    pipes: [],
    blocks: [
      // Opening 3-tile bar cleanly separated from Violin Grove (1040)
      { id: 'beyond-question', kind: 'question', x: 420, y: 336, width: 48, height: 48, contentKey: 'worlds.beyond.billboards.violin' },
      { id: 'beyond-brick', kind: 'brick', x: 468, y: 336, width: 48, height: 48 },
      { id: 'beyond-question-b', kind: 'question', x: 516, y: 336, width: 48, height: 48, contentKey: 'worlds.beyond.billboards.cinema' },
      // Gap 1 (between Violin 1040 and Cinema 1980): 3-coin arc
      { id: 'beyond-coin-1', kind: 'coin', x: 1460, y: 396, width: 40, height: 40 },
      { id: 'beyond-coin-2', kind: 'coin', x: 1508, y: 364, width: 40, height: 40 },
      { id: 'beyond-coin-3', kind: 'coin', x: 1556, y: 396, width: 40, height: 40 },
      // Gap 2 (between Cinema 1980 and Design 2940): Design ? block + 3-coin arc
      { id: 'beyond-question-c', kind: 'question', x: 2440, y: 336, width: 48, height: 48, contentKey: 'worlds.beyond.billboards.design' },
      { id: 'beyond-coin-4', kind: 'coin', x: 2580, y: 396, width: 40, height: 40 },
      { id: 'beyond-coin-4b', kind: 'coin', x: 2628, y: 364, width: 40, height: 40 },
      { id: 'beyond-coin-4c', kind: 'coin', x: 2676, y: 396, width: 40, height: 40 },
      // Gap 3 (between Books 3480 and Dream Garage 4260..5380): 3-coin arc
      { id: 'beyond-coin-5', kind: 'coin', x: 3880, y: 396, width: 40, height: 40 },
      { id: 'beyond-coin-6', kind: 'coin', x: 3928, y: 364, width: 40, height: 40 },
      { id: 'beyond-coin-7', kind: 'coin', x: 3976, y: 396, width: 40, height: 40 },
      // Gap 4 (between Garage 5380 and Chess Monument 5740): Chess ? block
      { id: 'beyond-question-d', kind: 'question', x: 5480, y: 336, width: 48, height: 48, contentKey: 'stats.chessElo' },
    ],
    triggers: [
      { id: 'beyond-violin', kind: 'scene', x: 920, y: 240, width: 240, height: 280, contentKey: 'worlds.beyond.billboards.violin' },
      { id: 'beyond-cinema', kind: 'scene', x: 1860, y: 240, width: 240, height: 280, contentKey: 'worlds.beyond.billboards.cinema' },
      { id: 'beyond-design', kind: 'scene', x: 2820, y: 240, width: 240, height: 280, contentKey: 'worlds.beyond.billboards.design' },
      { id: 'beyond-books', kind: 'scene', x: 3360, y: 240, width: 240, height: 280, contentKey: 'worlds.beyond.billboards.books' },
      { id: 'beyond-cars', kind: 'scene', x: 4300, y: 260, width: 1040, height: 260, contentKey: 'worlds.beyond.billboards.cars' },
      { id: 'beyond-chess-rating', kind: 'scene', x: 5640, y: 280, width: 200, height: 240, contentKey: 'worlds.beyond.billboards.chess' },
      { id: 'beyond-chess', kind: 'chess', x: 5990, y: 332, width: 122, height: 188, contentKey: 'chess.title' },
      { id: 'finale-trigger', kind: 'finale', x: 6320, y: 0, width: 320, height: 520, contentKey: 'finale.title' },
    ],
    flagpole: { x: 6480, y: 184 },
  },
] as const satisfies readonly WorldLevel[];

const levelById = Object.fromEntries(levels.map((level) => [level.id, level])) as Record<WorldId, (typeof levels)[number]>;
void CHESS_EASTER_EGG;
void levelById;

/** Exact total collectible coins across all 5 worlds (21 ? blocks + 56 coins = 77). */
export const TOTAL_COINS = levels.reduce(
  (sum, level) => sum + level.blocks.filter((b) => b.kind === 'coin' || b.kind === 'question').length,
  0,
);
