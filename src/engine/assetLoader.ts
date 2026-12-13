import { SPRITE_ATLAS, type Rect4 } from './spriteAtlas';

type AtlasPack = keyof typeof SPRITE_ATLAS;

export type SpriteSheetName = 'character' | 'cars';

export interface LivingAssets {
  dizzyFrames: HTMLCanvasElement[];  // 2 frames (stars orbiting left/right)
  catFrames: HTMLCanvasElement[];    // 4 frames (0=sit, 1=lick paw, 2=runA, 3=runB)
  owlFrames: HTMLCanvasElement[];    // 2 frames (0=open, 1=blink)
  birdFrames: HTMLCanvasElement[];   // 3 frames (0=perched, 1=wingsUp, 2=wingsDown)
  commonProps: HTMLCanvasElement[];  // 4 props (0=bench, 1=lantern, 2=cactus, 3=coffeeCrate)
  world1Props: HTMLCanvasElement[];  // 5 props (0=airplane, 1=sedan, 2=appleTree, 3=sakuraTree, 4=palmTree)
  redApple: HTMLCanvasElement | null;
  world2Props: HTMLCanvasElement[];  // 5 props (0=drone, 1=neuralBrain, 2=dish, 3=vending, 4=telescope)
  hyperloopTrain: HTMLCanvasElement | null;
  neon404Frames: HTMLCanvasElement[]; // 2 frames (0=404 ERROR, 1=200 OK)
  world3Props: HTMLCanvasElement[];  // 5 props (0=scannerGate, 1=steamValve, 2=hackerDesk, 3=cctv, 4=crystals)
  batFrames: HTMLCanvasElement[];     // 3 frames (0=hanging, 1=wingsUp, 2=wingsDown)
  world4Props: HTMLCanvasElement[];  // 5 props (0=stanchions, 1=trophy, 2=uplight, 3=easel, 4=gramophone)
  metaArcade: HTMLCanvasElement | null;
  world5Props: HTMLCanvasElement[];  // 5 props (0=popcornCart, 1=directorChair, 2=gasPump, 3=violinCase, 4=catBed)
  butterflyFrames: HTMLCanvasElement[]; // 2 frames (0=open, 1=flap)
  catPounceFrames: HTMLCanvasElement[]; // 2 frames (0=crouch, 1=leap)
}

export interface GameAssets {
  tiles: HTMLImageElement | null;
  characterFrames: HTMLCanvasElement[];
  carFrames: HTMLCanvasElement[];
  living: LivingAssets;
}

export type ExtraWorldId = 'origin' | 'engine-room' | 'underground' | 'showcase' | 'beyond';

const emptyLiving = (): LivingAssets => ({
  dizzyFrames: [],
  catFrames: [],
  owlFrames: [],
  birdFrames: [],
  commonProps: [],
  world1Props: [],
  redApple: null,
  world2Props: [],
  hyperloopTrain: null,
  neon404Frames: [],
  world3Props: [],
  batFrames: [],
  world4Props: [],
  metaArcade: null,
  world5Props: [],
  butterflyFrames: [],
  catPounceFrames: [],
});

const imageCache = new Map<string, Promise<HTMLImageElement | null>>();
let loaded: Promise<GameAssets> | null = null;
let currentAssets: GameAssets = { tiles: null, characterFrames: [], carFrames: [], living: emptyLiving() };
let carFramesPromise: Promise<HTMLCanvasElement[]> | null = null;
let livingPromise: Promise<LivingAssets> | null = null;
const livingWorldPromises = new Map<ExtraWorldId, Promise<void>>();
const extraProps = new Map<string, HTMLCanvasElement[]>();
const extraPromises = new Map<string, Promise<HTMLCanvasElement[]>>();
let warmScheduled = false;

function loadImage(url: string): Promise<HTMLImageElement | null> {
  const previous = imageCache.get(url);
  if (previous) return previous;
  const promise = new Promise<HTMLImageElement | null>((resolve) => {
    const image = new Image();
    image.decoding = 'async';
    image.onload = () => resolve(image);
    image.onerror = () => resolve(null);
    image.src = url;
  });
  imageCache.set(url, promise);
  return promise;
}

function cropAtlas(sheet: HTMLImageElement, rect: Rect4): HTMLCanvasElement {
  const [x, y, width, height] = rect;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(sheet, x, y, width, height, 0, 0, width, height);
  }
  return canvas;
}

function cropKeys<P extends AtlasPack>(sheet: HTMLImageElement, pack: P, keys: readonly (keyof (typeof SPRITE_ATLAS)[P])[]): HTMLCanvasElement[] {
  const map = SPRITE_ATLAS[pack] as Record<keyof (typeof SPRITE_ATLAS)[P], Rect4>;
  return keys.map((key) => cropAtlas(sheet, map[key]));
}

function populateFromW1(img: HTMLImageElement) {
  const l = currentAssets.living;
  if (!l.birdFrames.length) l.birdFrames = cropKeys(img, 'pack-w1', ['bird_0', 'bird_1', 'bird_2']);
  if (!l.commonProps.length) l.commonProps = cropKeys(img, 'pack-w1', ['common_0', 'common_1', 'common_2', 'common_3']);
  if (!l.world1Props.length) l.world1Props = cropKeys(img, 'pack-w1', ['w1_0', 'w1_1', 'w1_2', 'w1_3', 'w1_4']);
  if (!l.redApple) l.redApple = cropAtlas(img, SPRITE_ATLAS['pack-w1'].apple);
  if (!extraProps.has('origin')) extraProps.set('origin', cropKeys(img, 'pack-w1', ['w1x_0', 'w1x_1', 'w1x_2', 'w1x_3', 'w1x_4']));
}

function populateFromW2(img: HTMLImageElement) {
  const l = currentAssets.living;
  if (!l.owlFrames.length) l.owlFrames = cropKeys(img, 'pack-w2', ['owl_0', 'owl_1']);
  if (!l.world2Props.length) l.world2Props = cropKeys(img, 'pack-w2', ['w2_0', 'w2_1', 'w2_2', 'w2_3', 'w2_4']);
  if (!l.hyperloopTrain) l.hyperloopTrain = cropAtlas(img, SPRITE_ATLAS['pack-w2'].hyperloop);
  if (!l.neon404Frames.length) l.neon404Frames = cropKeys(img, 'pack-w2', ['neon404_0', 'neon404_1']);
  if (!extraProps.has('engine-room')) extraProps.set('engine-room', cropKeys(img, 'pack-w2', ['w2x_0', 'w2x_1', 'w2x_2', 'w2x_3', 'w2x_4']));
}

function populateFromW3(img: HTMLImageElement) {
  const l = currentAssets.living;
  if (!l.world3Props.length) l.world3Props = cropKeys(img, 'pack-w3', ['w3_0', 'w3_1', 'w3_2', 'w3_3', 'w3_4']);
  if (!l.batFrames.length) l.batFrames = cropKeys(img, 'pack-w3', ['bat_0', 'bat_1', 'bat_2']);
  if (!extraProps.has('underground')) extraProps.set('underground', cropKeys(img, 'pack-w3', ['w3x_0', 'w3x_1', 'w3x_2', 'w3x_3', 'w3x_4']));
}

function populateFromW4(img: HTMLImageElement) {
  const l = currentAssets.living;
  if (!l.world4Props.length) l.world4Props = cropKeys(img, 'pack-w4', ['w4_0', 'w4_1', 'w4_2', 'w4_3', 'w4_4']);
  if (!l.metaArcade) l.metaArcade = cropAtlas(img, SPRITE_ATLAS['pack-w4'].arcade_0);
  if (!extraProps.has('showcase')) extraProps.set('showcase', cropKeys(img, 'pack-w4', ['w4x_0', 'w4x_1', 'w4x_2', 'w4x_3', 'w4x_4']));
  if (!extraProps.has('paintings')) extraProps.set('paintings', cropKeys(img, 'pack-w4', ['paint_0', 'paint_1', 'paint_2']));
}

function populateFromW5(img: HTMLImageElement) {
  const l = currentAssets.living;
  if (!l.catFrames.length) l.catFrames = cropKeys(img, 'pack-w5', ['cat_0', 'cat_1', 'cat_2', 'cat_3']);
  if (!currentAssets.carFrames.length) currentAssets.carFrames = cropKeys(img, 'pack-w5', ['car_0', 'car_1', 'car_2']);
  if (!l.world5Props.length) l.world5Props = cropKeys(img, 'pack-w5', ['w5_0', 'w5_1', 'w5_2', 'w5_3', 'w5_4']);
  if (!l.butterflyFrames.length) l.butterflyFrames = cropKeys(img, 'pack-w5', ['butterfly_0', 'butterfly_1']);
  if (!l.catPounceFrames.length) l.catPounceFrames = cropKeys(img, 'pack-w5', ['cat_pounce_0', 'cat_pounce_1']);
  if (!extraProps.has('beyond')) extraProps.set('beyond', cropKeys(img, 'pack-w5', ['w5x_0', 'w5x_1', 'w5x_2', 'w5x_3', 'w5x_4']));
}

function warmRemainingPacks() {
  if (warmScheduled || typeof window === 'undefined') return;
  warmScheduled = true;
  const run = () => {
    void loadLivingForWorld('origin');
    void loadLivingForWorld('engine-room');
    void loadLivingForWorld('underground');
    void loadLivingForWorld('showcase');
    void loadLivingForWorld('beyond');
  };
  const ric = (window as Window & { requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number }).requestIdleCallback;
  if (ric) ric(run, { timeout: 1200 });
  else window.setTimeout(run, 250);
}

/** Pre-packed WebP world loader (~927 KB total across all 5 worlds, zero CPU keying). */
export function loadLivingForWorld(worldId: ExtraWorldId): Promise<void> {
  const cached = livingWorldPromises.get(worldId);
  if (cached) return cached;
  let promise: Promise<void>;
  if (worldId === 'origin') {
    promise = loadImage('/sprites/pack-w1.webp').then((img) => { if (img) populateFromW1(img); });
  } else if (worldId === 'engine-room') {
    promise = loadImage('/sprites/pack-w2.webp').then((img) => { if (img) populateFromW2(img); });
  } else if (worldId === 'underground') {
    promise = loadImage('/sprites/pack-w3.webp').then((img) => { if (img) populateFromW3(img); });
  } else if (worldId === 'showcase') {
    promise = loadImage('/sprites/pack-w4.webp').then((img) => { if (img) populateFromW4(img); });
  } else {
    promise = Promise.all([
      loadImage('/sprites/pack-w5.webp'),
      loadImage('/sprites/pack-w2.webp'),
      loadImage('/sprites/pack-w1.webp'),
    ]).then(([w5, w2, w1]) => {
      if (w5) populateFromW5(w5);
      if (w2) populateFromW2(w2);
      if (w1) populateFromW1(w1);
    });
  }
  livingWorldPromises.set(worldId, promise);
  return promise;
}

export function loadCoreAssets(): Promise<GameAssets> {
  if (loaded) return loaded;
  loaded = Promise.all([
    loadImage('/sprites/mario-tiles.webp'),
    loadImage('/sprites/pack-core.webp'),
  ]).then(([tiles, core]) => {
    if (!tiles || !core) throw new Error('The core pixel assets could not be loaded.');
    const characterFrames = cropKeys(core, 'pack-core', ['char_0', 'char_1', 'char_2', 'char_3', 'char_4', 'char_5']);
    const living = currentAssets.living;
    living.dizzyFrames = cropKeys(core, 'pack-core', ['dizzy_0', 'dizzy_1']);
    currentAssets = { tiles, characterFrames, carFrames: currentAssets.carFrames, living };
    prepareBiomeTiles(tiles);
    warmRemainingPacks();
    return currentAssets;
  });
  return loaded;
}

export function loadLivingAssets(): Promise<LivingAssets> {
  if (livingPromise) return livingPromise;
  livingPromise = Promise.all([
    loadLivingForWorld('origin'),
    loadLivingForWorld('engine-room'),
    loadLivingForWorld('underground'),
    loadLivingForWorld('showcase'),
    loadLivingForWorld('beyond'),
  ]).then(() => currentAssets.living);
  return livingPromise;
}

export function loadWorldExtras(worldId: ExtraWorldId): Promise<HTMLCanvasElement[]> {
  const existing = extraPromises.get(worldId);
  if (existing) return existing;
  const promise = loadLivingForWorld(worldId).then(() => extraProps.get(worldId) ?? []);
  extraPromises.set(worldId, promise);
  return promise;
}

export function getWorldExtras(worldId: ExtraWorldId): HTMLCanvasElement[] {
  return extraProps.get(worldId) ?? [];
}

export function getPaintingExtras(): HTMLCanvasElement[] {
  return extraProps.get('paintings') ?? [];
}

export function loadCarAssets(): Promise<HTMLCanvasElement[]> {
  if (carFramesPromise) return carFramesPromise;
  carFramesPromise = loadLivingForWorld('beyond').then(() => currentAssets.carFrames);
  return carFramesPromise;
}

type Ramp = readonly [string, string, string];
const BIOME_RAMPS: Record<string, Ramp> = {
  'engine-room': ['#08141C', '#1E4E5E', '#6FB9BC'],
  underground: ['#0A1014', '#22453A', '#5FA37E'],
  showcase: ['#191233', '#4A3570', '#C9A64B'],
  beyond: ['#141B18', '#4E5638', '#C89554'],
};
const biomeSheets = new Map<string, HTMLCanvasElement>();

type RGB = [number, number, number];
const hexToRgb = (value: string): RGB => [parseInt(value.slice(1, 3), 16), parseInt(value.slice(3, 5), 16), parseInt(value.slice(5, 7), 16)];

function prepareBiomeTiles(tiles: HTMLImageElement) {
  for (const [biome, ramp] of Object.entries(BIOME_RAMPS)) {
    const rgb = ramp.map(hexToRgb) as [RGB, RGB, RGB];
    const sheet = document.createElement('canvas');
    sheet.width = tiles.naturalWidth;
    sheet.height = tiles.naturalHeight;
    const ctx = sheet.getContext('2d', { willReadFrequently: true });
    if (!ctx) continue;
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(tiles, 0, 0);
    const data = ctx.getImageData(0, 0, sheet.width, sheet.height);
    const pixels = data.data;
    for (let i = 0; i < pixels.length; i += 4) {
      const alpha = pixels[i + 3] ?? 0;
      if (alpha < 8) continue;
      const lum = ((pixels[i] ?? 0) * 0.2126 + (pixels[i + 1] ?? 0) * 0.7152 + (pixels[i + 2] ?? 0) * 0.0722) / 255;
      const scaled = Math.min(0.999, lum) * 2;
      const index = scaled < 1 ? 0 : 1;
      const local = scaled - index;
      const from = rgb[index];
      const to = rgb[index + 1];
      for (let channel = 0; channel < 3; channel++) pixels[i + channel] = from[channel] + (to[channel] - from[channel]) * local;
    }
    ctx.putImageData(data, 0, 0);
    biomeSheets.set(biome, sheet);
  }
}

export function drawTile(ctx: CanvasRenderingContext2D, name: string, x: number, y: number, time = 0, biome?: string) {
  if (!currentAssets.tiles) return false;
  const source = tileRect(name, time);
  if (!source) return false;
  const sheet = (biome ? biomeSheets.get(biome) : null) ?? currentAssets.tiles;
  ctx.drawImage(sheet, source.x * 16, source.y * 16, 16, 16, Math.round(x), Math.round(y), 16, 16);
  return true;
}

export function tileRect(name: string, time = 0): { x: number; y: number } | null {
  const coords: Record<string, [number, number]> = {
    'ground-overworld': [0, 0], 'brick-overworld': [1, 0], 'question-overworld-1': [4, 0], 'question-overworld-2': [5, 0], 'question-overworld-3': [6, 0],
    'ground-underground': [0, 2], 'brick-underground': [1, 2], 'question-underground-1': [4, 2], 'question-underground-2': [5, 2], 'question-underground-3': [6, 2],
    'coin-overworld-0': [15, 0], 'coin-overworld-1': [15, 0], 'coin-overworld-2': [15, 1], 'coin-overworld-3': [15, 2], 'coin-overworld-4': [15, 1],
    'coin-underground-0': [15, 3], 'coin-underground-1': [15, 3], 'coin-underground-2': [15, 4], 'coin-underground-3': [15, 5], 'coin-underground-4': [15, 4],
    'pipe-left-overworld': [0, 6], 'pipe-right-overworld': [1, 6], 'pipe-top-left-overworld': [0, 5], 'pipe-top-right-overworld': [1, 5],
    'pipe-left-underground': [2, 6], 'pipe-right-underground': [3, 6], 'pipe-top-left-underground': [2, 5], 'pipe-top-right-underground': [3, 5],
    'cloud-left': [11, 10], 'cloud-middle': [12, 10], 'cloud-right': [13, 10], 'cloud-bottom-left': [11, 11], 'cloud-bottom-middle': [12, 11], 'cloud-bottom-right': [13, 11], 'bush-left': [11, 12], 'bush-middle': [12, 12], 'bush-right': [13, 12],
    'grass-left': [9, 2], 'grass-middle': [10, 2], 'grass-right': [11, 2],
    'hill-left': [4, 7], 'hill-top': [7, 7], 'hill-right': [6, 7], 'flagpole-white': [11, 13], 'flagpole-green': [12, 13], 'flagpole-finial': [7, 8], 'castle-top': [8, 0], 'castle-arch': [11, 0],
    'castle-window-left': [12, 0], 'castle-window-right': [10, 0],
  };
  if (name === 'question-overworld' || name === 'question-underground') {
    const row = name === 'question-underground' ? 2 : 0;
    const frames = [4, 4, 5, 6, 5];
    return { x: frames[Math.floor(time / 0.16) % frames.length] ?? 4, y: row };
  }
  const point = coords[name];
  return point ? { x: point[0], y: point[1] } : null;
}

export function getLoadedAssets() { return currentAssets; }

/** One scale for ALL character frames, derived only from the standing idle frame. */
export const TARGET_IDLE_HEIGHT = 52;
export function getCharacterScale() {
  const idle = currentAssets.characterFrames[0];
  return idle?.height ? TARGET_IDLE_HEIGHT / idle.height : 1;
}
