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
export interface SkyCaption { key: 'philosophy' | 'builder' | 'education'; x: number; y: number }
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
  captions?: readonly SkyCaption[];
  flagpole: Point | null;
}
export const CHESS_EASTER_EGG = {
  fen: '5r1k/ppq1Nppp/7Q/8/8/4R3/5PPP/6K1 w - - 0 1',
  solution: ['Qxh7+', 'Kxh7', 'Rh3#'],
  reveal: 'free for me',
} as const;

export const levels = [
  {
    id: 'origin', chapter: '1-1', nameKey: 'worlds.origin.name', subtitleKey: 'worlds.origin.subtitle', introKey: 'worlds.origin.intro',
    width: 5600, spawn: { x: 96, y: 0 }, entryPipe: undefined, groundY: 520,
    palette: { sky: '#5C94FC', horizon: '#FFE4B5', far: '#87AFC5', ground: '#71452E', groundTop: '#65B94E', accent: '#E8A94F', glow: '#FFF4C2' },
    landmarks: [
      { id: 'origin-clouds', kind: 'cloud', x: 220, y: 110, width: 460, height: 90, color: '#FFF8E7' },
      { id: 'origin-sun', kind: 'sun', x: 410, y: 92, width: 92, height: 92, color: '#FFF1A8' },
      { id: 'giza-pyramid', kind: 'pyramid', x: 690, y: 284, width: 430, height: 236, color: '#D6A15F' },
      { id: 'cairo-skyline', kind: 'city', x: 1320, y: 310, width: 750, height: 210, color: '#A77C68' },
      { id: 'desert-palms', kind: 'tree', x: 2130, y: 352, width: 280, height: 168, color: '#39704C' },
      { id: 'language-flags', kind: 'flags', x: 2230, y: 314, width: 200, height: 76 },
      { id: 'origin-clouds-far', kind: 'cloud', x: 2510, y: 146, width: 420, height: 80, color: '#FFF8E7' },
    ],
    pipes: [{ id: 'origin-pipe', x: 2840, y: 416, width: 104, height: 104, destination: 'engine-room' }],
    blocks: [
      // Frame 1 hook: the first ? block and coin sit inside the opening viewport.
      { id: 'origin-question', kind: 'question', x: 172, y: 336, width: 48, height: 48, contentKey: 'stats.cairo' },
      { id: 'origin-brick-a', kind: 'brick', x: 220, y: 336, width: 48, height: 48 },
      { id: 'origin-coin', kind: 'coin', x: 252, y: 330, width: 40, height: 40 },
      { id: 'origin-stat-merchants', kind: 'question', x: 420, y: 336, width: 48, height: 48, contentKey: 'stats.merchants' },
      { id: 'origin-brick-b', kind: 'brick', x: 468, y: 336, width: 48, height: 48 },
      { id: 'origin-stat-downloads', kind: 'question', x: 640, y: 336, width: 48, height: 48, contentKey: 'stats.downloads' },
      { id: 'origin-stat-chess', kind: 'question', x: 900, y: 336, width: 48, height: 48, contentKey: 'stats.chessElo' },
      { id: 'origin-lang-ar', kind: 'coin', x: 2060, y: 448, width: 40, height: 40, contentKey: 'langs.ar' },
      { id: 'origin-lang-en', kind: 'coin', x: 2150, y: 448, width: 40, height: 40, contentKey: 'langs.en' },
      { id: 'origin-lang-es', kind: 'coin', x: 2240, y: 448, width: 40, height: 40, contentKey: 'langs.es' },
      { id: 'origin-lang-de', kind: 'coin', x: 2330, y: 448, width: 40, height: 40, contentKey: 'langs.de' },
    ],
    captions: [
      { key: 'philosophy', x: 1300, y: 168 },
      { key: 'education', x: 1960, y: 150 },
      { key: 'builder', x: 2520, y: 172 },
    ],
    triggers: [
      { id: 'origin-identity', kind: 'billboard', x: 850, y: 250, width: 350, height: 240, contentKey: 'worlds.origin.billboards.identity' },
      { id: 'origin-story', kind: 'billboard', x: 1320, y: 262, width: 340, height: 228, contentKey: 'worlds.origin.billboards.story' },
      { id: 'origin-status', kind: 'billboard', x: 1760, y: 276, width: 330, height: 214, contentKey: 'worlds.origin.billboards.status' },
      { id: 'origin-languages', kind: 'modal', x: 2230, y: 328, width: 200, height: 192, contentKey: 'worlds.origin.billboards.languages' },
      { id: 'origin-business', kind: 'billboard', x: 2490, y: 266, width: 290, height: 224, contentKey: 'worlds.origin.billboards.business' },
    ],
    flagpole: null,
  },
  {
    id: 'engine-room', chapter: '1-2', nameKey: 'worlds.engineRoom.name', subtitleKey: 'worlds.engineRoom.subtitle', introKey: 'worlds.engineRoom.intro',
    width: 6200, spawn: { x: 140, y: 0 }, entryPipe: { id: 'engine-entry', x: 0, y: 416, width: 104, height: 104 }, groundY: 520,
    palette: { sky: '#0B1E2D', horizon: '#123E4A', far: '#184C5C', ground: '#091923', groundTop: '#28656B', accent: '#F59E0B', glow: '#FDE68A' },
    landmarks: [
      { id: 'engine-moon', kind: 'moon', x: 480, y: 86, width: 90, height: 90, color: '#F5C67A' },
      { id: 'neon-city', kind: 'city', x: 760, y: 260, width: 940, height: 260, color: '#163D50' },
      { id: 'neural-nodes', kind: 'neural', x: 700, y: 74, width: 1460, height: 200, color: '#F59E0B' },
      { id: 'reactor-tower', kind: 'tower', x: 2180, y: 190, width: 185, height: 330, color: '#235363' },
      { id: 'orbital-star', kind: 'star', x: 3180, y: 118, width: 36, height: 36, color: '#FDE68A' },
      { id: 'neural-nodes-far', kind: 'neural', x: 2550, y: 90, width: 800, height: 150, color: '#48C6C8' },
    ],
    pipes: [{ id: 'engine-pipe', x: 3400, y: 416, width: 108, height: 104, destination: 'underground' }],
    blocks: [
      { id: 'engine-question', kind: 'question', x: 216, y: 336, width: 48, height: 48, contentKey: 'worlds.engineRoom.billboards.aiData' },
      { id: 'engine-brick-a', kind: 'brick', x: 264, y: 336, width: 48, height: 48 },
      { id: 'engine-question-b', kind: 'question', x: 460, y: 336, width: 48, height: 48, contentKey: 'worlds.engineRoom.billboards.reasoning' },
      { id: 'engine-coin', kind: 'coin', x: 2000, y: 284, width: 40, height: 40 },
    ],
    triggers: [
      { id: 'engine-ai', kind: 'scene', x: 900, y: 258, width: 340, height: 230, contentKey: 'worlds.engineRoom.billboards.aiData' },
      { id: 'engine-reasoning', kind: 'billboard', x: 1510, y: 232, width: 340, height: 256, contentKey: 'worlds.engineRoom.billboards.reasoning' },
      { id: 'engine-fullstack', kind: 'scene', x: 2390, y: 286, width: 340, height: 202, contentKey: 'worlds.engineRoom.billboards.fullStack' },
      { id: 'engine-experience', kind: 'billboard', x: 2880, y: 246, width: 360, height: 242, contentKey: 'worlds.engineRoom.billboards.experience' },
      { id: 'engine-shipping', kind: 'scene', x: 3260, y: 300, width: 130, height: 188, contentKey: 'worlds.engineRoom.billboards.shipping' },
    ],
    flagpole: null,
  },
  {
    id: 'underground', chapter: '1-3', nameKey: 'worlds.underground.name', subtitleKey: 'worlds.underground.subtitle', introKey: 'worlds.underground.intro',
    width: 5900, spawn: { x: 140, y: 0 }, entryPipe: { id: 'security-entry', x: 0, y: 416, width: 104, height: 104 }, groundY: 520,
    palette: { sky: '#0D0F12', horizon: '#151B20', far: '#1C2B2A', ground: '#101418', groundTop: '#315646', accent: '#10B981', glow: '#A7F3D0' },
    landmarks: [
      { id: 'matrix-cables', kind: 'cables', x: 240, y: 0, width: 1180, height: 410, color: '#10B981' },
      { id: 'underground-city', kind: 'city', x: 820, y: 282, width: 810, height: 238, color: '#172622' },
      { id: 'security-tower', kind: 'tower', x: 1940, y: 230, width: 190, height: 290, color: '#293437' },
      { id: 'pipe-forest', kind: 'tree', x: 2300, y: 344, width: 300, height: 176, color: '#285744' },
      { id: 'credentials-chest', kind: 'chest', x: 2580, y: 442, width: 76, height: 78, color: '#B47A32' },
      { id: 'matrix-cables-far', kind: 'cables', x: 2650, y: 0, width: 620, height: 350, color: '#EF4444' },
    ],
    pipes: [{ id: 'security-pipe', x: 3210, y: 416, width: 108, height: 104, destination: 'showcase' }],
    blocks: [
      { id: 'security-question', kind: 'question', x: 216, y: 336, width: 48, height: 48, contentKey: 'worlds.underground.billboards.security' },
      { id: 'security-brick-a', kind: 'brick', x: 264, y: 336, width: 48, height: 48 },
      { id: 'security-brick-b', kind: 'brick', x: 312, y: 336, width: 48, height: 48 },
      { id: 'security-coin', kind: 'coin', x: 1810, y: 270, width: 40, height: 40 },
    ],
    triggers: [
      { id: 'security-offense', kind: 'scene', x: 900, y: 278, width: 330, height: 210, contentKey: 'worlds.underground.billboards.security' },
      { id: 'security-appsec', kind: 'scene', x: 1510, y: 274, width: 340, height: 214, contentKey: 'worlds.underground.billboards.appsec' },
      { id: 'security-linux', kind: 'scene', x: 2110, y: 296, width: 360, height: 192, contentKey: 'worlds.underground.billboards.linux' },
      { id: 'security-credentials', kind: 'modal', x: 2560, y: 390, width: 116, height: 130, contentKey: 'modals.credentials' },
      { id: 'security-purple', kind: 'scene', x: 2760, y: 280, width: 340, height: 208, contentKey: 'worlds.underground.billboards.purpleTeam' },
    ],
    flagpole: null,
  },
  {
    id: 'showcase', chapter: '1-4', nameKey: 'worlds.showcase.name', subtitleKey: 'worlds.showcase.subtitle', introKey: 'worlds.showcase.intro',
    width: 6500, spawn: { x: 140, y: 0 }, entryPipe: { id: 'showcase-entry', x: 0, y: 416, width: 104, height: 104 }, groundY: 520,
    palette: { sky: '#1A1438', horizon: '#2A1D4D', far: '#37295F', ground: '#17132C', groundTop: '#C9A64B', accent: '#F4C95D', glow: '#7DD3FC' },
    landmarks: [
      { id: 'showcase-stars', kind: 'star', x: 410, y: 100, width: 34, height: 34, color: '#F4C95D' },
      { id: 'grand-hotel', kind: 'museum', x: 720, y: 214, width: 360, height: 306, color: '#614569' },
      { id: 'showcase-city', kind: 'city', x: 1420, y: 260, width: 810, height: 260, color: '#302550' },
      { id: 'inception-spire', kind: 'tower', x: 2720, y: 210, width: 210, height: 310, color: '#41305B' },
      { id: 'portal-voidex', kind: 'portal', x: 790, y: 294, width: 150, height: 226, color: '#F4C95D', labelKey: 'worlds.showcase.portals.voidex' },
      { id: 'portal-codepulse', kind: 'portal', x: 1450, y: 294, width: 150, height: 226, color: '#7DD3FC', labelKey: 'worlds.showcase.portals.codepulse' },
      { id: 'portal-dealership', kind: 'portal', x: 2140, y: 294, width: 150, height: 226, color: '#F4C95D', labelKey: 'worlds.showcase.portals.dealership' },
      { id: 'portal-github', kind: 'portal', x: 2830, y: 294, width: 150, height: 226, color: '#7DD3FC', labelKey: 'worlds.showcase.portals.github' },
    ],
    pipes: [{ id: 'showcase-pipe', x: 3680, y: 416, width: 108, height: 104, destination: 'beyond' }],
    blocks: [
      { id: 'voidex-question', kind: 'question', x: 216, y: 336, width: 48, height: 48, contentKey: 'worlds.showcase.billboards.voidex' },
      { id: 'voidex-brick', kind: 'brick', x: 264, y: 336, width: 48, height: 48 },
      { id: 'codepulse-question', kind: 'question', x: 1750, y: 336, width: 48, height: 48, contentKey: 'worlds.showcase.billboards.codepulse' },
      { id: 'showcase-coin', kind: 'coin', x: 2450, y: 258, width: 40, height: 40 },
    ],
    triggers: [
      { id: 'project-voidex', kind: 'modal', x: 790, y: 276, width: 170, height: 244, contentKey: 'worlds.showcase.billboards.voidex' },
      { id: 'project-codepulse', kind: 'modal', x: 1430, y: 280, width: 190, height: 240, contentKey: 'worlds.showcase.billboards.codepulse' },
      { id: 'project-dealership', kind: 'modal', x: 2110, y: 280, width: 200, height: 240, contentKey: 'worlds.showcase.billboards.dealership' },
      { id: 'project-github', kind: 'modal', x: 2800, y: 276, width: 200, height: 244, contentKey: 'worlds.showcase.billboards.github' },
    ],
    flagpole: null,
  },
  {
    id: 'beyond', chapter: '1-5', nameKey: 'worlds.beyond.name', subtitleKey: 'worlds.beyond.subtitle', introKey: 'worlds.beyond.intro',
    width: 7200, spawn: { x: 140, y: 0 }, entryPipe: { id: 'beyond-entry', x: 0, y: 416, width: 104, height: 104 }, groundY: 520,
    palette: { sky: '#162238', horizon: '#2C3A5E', far: '#E6A86E', ground: '#303A32', groundTop: '#78845D', accent: '#C89554', glow: '#F7D7A0' },
    landmarks: [
      // Golden-hour sun, low over the ridge line, crossed by drifting twilight clouds.
      { id: 'beyond-sun', kind: 'sun', x: 620, y: 268, width: 176, height: 176, color: '#FFB37A' },
      { id: 'last-light-mountains', kind: 'mountain', x: 700, y: 248, width: 900, height: 272, color: '#4D3B55' },
      { id: 'violin-grove', kind: 'tree', x: 1650, y: 328, width: 380, height: 192, color: '#435A3B' },
      { id: 'violin-lanterns', kind: 'lantern', x: 890, y: 260, width: 420, height: 260 },
      { id: 'cinema-courtyard', kind: 'cinema', x: 1460, y: 300, width: 300, height: 220, color: '#674257' },
      { id: 'design-lanterns', kind: 'lantern', x: 2170, y: 270, width: 480, height: 250 },
      { id: 'books-philosophy', kind: 'books', x: 2930, y: 420, width: 160, height: 100, color: '#A66A42' },
      { id: 'dream-car-one', kind: 'car', x: 3270, y: 448, width: 170, height: 72, color: '#B8734B', labelKey: 'cars.bmw' },
      { id: 'dream-car-two', kind: 'car', x: 3570, y: 452, width: 188, height: 68, color: '#17191B', labelKey: 'cars.impala' },
      { id: 'dream-car-three', kind: 'car', x: 3890, y: 450, width: 196, height: 70, color: '#17191B', labelKey: 'cars.pontiac' },
      { id: 'hidden-golden-knight', kind: 'knight', x: 4250, y: 406, width: 48, height: 114, color: '#D6AD53' },
      { id: 'beyond-stars', kind: 'star', x: 4380, y: 110, width: 32, height: 32, color: '#FFE3A1' },
    ],
    pipes: [],
    blocks: [
      { id: 'beyond-question', kind: 'question', x: 216, y: 336, width: 48, height: 48, contentKey: 'worlds.beyond.billboards.violin' },
      { id: 'beyond-brick', kind: 'brick', x: 264, y: 336, width: 48, height: 48 },
      { id: 'beyond-coin', kind: 'coin', x: 2120, y: 264, width: 40, height: 40 },
    ],
    triggers: [
      { id: 'beyond-violin', kind: 'scene', x: 900, y: 300, width: 300, height: 196, contentKey: 'worlds.beyond.billboards.violin' },
      { id: 'beyond-cinema', kind: 'scene', x: 1460, y: 282, width: 340, height: 214, contentKey: 'worlds.beyond.billboards.cinema' },
      { id: 'beyond-design', kind: 'scene', x: 2170, y: 292, width: 340, height: 204, contentKey: 'worlds.beyond.billboards.design' },
      { id: 'beyond-books', kind: 'billboard', x: 2890, y: 282, width: 340, height: 214, contentKey: 'worlds.beyond.billboards.books' },
      { id: 'beyond-cars', kind: 'scene', x: 3400, y: 286, width: 350, height: 210, contentKey: 'worlds.beyond.billboards.cars' },
      { id: 'beyond-chess-rating', kind: 'scene', x: 4020, y: 292, width: 190, height: 204, contentKey: 'worlds.beyond.billboards.chess' },
      { id: 'beyond-chess', kind: 'chess', x: 4238, y: 390, width: 72, height: 130, contentKey: 'chess.title' },
      { id: 'finale-trigger', kind: 'finale', x: 6290, y: 0, width: 300, height: 520, contentKey: 'finale.title' },
    ],
    flagpole: { x: 6650, y: 184 },
  },
] as const satisfies readonly WorldLevel[];

export const levelById = Object.fromEntries(levels.map((level) => [level.id, level])) as Record<WorldId, (typeof levels)[number]>;
