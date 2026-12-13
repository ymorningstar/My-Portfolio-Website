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
  world3Props: HTMLCanvasElement[];  // 5 props (0=scannerGate, 1=steamValve, 2=hackerDesk, 3=cctv, 4=crystals)
  world4Props: HTMLCanvasElement[];  // 5 props (0=stanchions, 1=trophy, 2=uplight, 3=easel, 4=gramophone)
  world5Props: HTMLCanvasElement[];  // 5 props (0=popcornCart, 1=directorChair, 2=gasPump, 3=violinCase, 4=catBed)
}

export interface GameAssets {
  tiles: HTMLImageElement | null;
  characterFrames: HTMLCanvasElement[];
  carFrames: HTMLCanvasElement[];
  living: LivingAssets;
}

const emptyLiving = (): LivingAssets => ({
  dizzyFrames: [],
  catFrames: [],
  owlFrames: [],
  birdFrames: [],
  commonProps: [],
  world1Props: [],
  redApple: null,
  world2Props: [],
  world3Props: [],
  world4Props: [],
  world5Props: [],
});

const imageCache = new Map<string, Promise<HTMLImageElement | null>>();
let loaded: Promise<GameAssets> | null = null;
let currentAssets: GameAssets = { tiles: null, characterFrames: [], carFrames: [], living: emptyLiving() };
let carFramesPromise: Promise<HTMLCanvasElement[]> | null = null;
let livingPromise: Promise<LivingAssets> | null = null;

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

/**
 * Flood-fills only outer border matte pixels if the sheet has an opaque white/neutral background.
 * Sheets that already ship with clean alpha borders (`a === 0` at corners) are preserved untouched,
 * keeping soft glows and interior whites (shirts, fuselage, eyes, coffee mug, milk bowl) intact.
 */
function keyWhiteBackground(image: HTMLImageElement): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = image.naturalWidth;
  canvas.height = image.naturalHeight;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return canvas;
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(image, 0, 0);
  const { width, height } = canvas;
  const data = ctx.getImageData(0, 0, width, height);
  const pixels = data.data;
  const edgeSamples = [[0, 0], [width - 1, 0], [0, height - 1], [width - 1, height - 1]];
  // If all four corners are already transparent, no white-matte keying is needed.
  if (edgeSamples.every(([sx, sy]) => (pixels[((sy ?? 0) * width + (sx ?? 0)) * 4 + 3] ?? 0) < 16)) {
    return canvas;
  }
  const seen = new Uint8Array(width * height);
  const queue = new Int32Array(width * height);
  let read = 0;
  let write = 0;
  const background = [0, 0, 0];
  for (const [sx, sy] of edgeSamples) {
    const offset = ((sy ?? 0) * width + (sx ?? 0)) * 4;
    background[0] += pixels[offset] ?? 0; background[1] += pixels[offset + 1] ?? 0; background[2] += pixels[offset + 2] ?? 0;
  }
  background.forEach((channel, index) => { background[index] = channel / edgeSamples.length; });
  const edgeSpread = Math.max(...background) - Math.min(...background);
  const neutralMatte = edgeSpread < 48 && (background[0] ?? 0) > 70;
  const isMatte = (index: number) => {
    const r = pixels[index] ?? 0, g = pixels[index + 1] ?? 0, b = pixels[index + 2] ?? 0;
    const brightness = (r + g + b) / 3;
    const spread = Math.max(r, g, b) - Math.min(r, g, b);
    const white = r >= 238 && g >= 238 && b >= 238 && spread < 22;
    const gray = neutralMatte && brightness > 72 && spread < 52
      && Math.abs(r - (background[0] ?? 0)) < 82
      && Math.abs(g - (background[1] ?? 0)) < 82
      && Math.abs(b - (background[2] ?? 0)) < 82;
    return white || gray;
  };
  const seed = (x: number, y: number) => {
    const pixel = y * width + x;
    const index = pixel * 4;
    if (!seen[pixel] && (pixels[index + 3] ?? 0) > 0 && isMatte(index)) {
      seen[pixel] = 1;
      queue[write++] = pixel;
    }
  };
  for (let x = 0; x < width; x++) { seed(x, 0); seed(x, height - 1); }
  for (let y = 0; y < height; y++) { seed(0, y); seed(width - 1, y); }
  while (read < write) {
    const pixel = queue[read++] ?? 0;
    const x = pixel % width;
    const y = Math.floor(pixel / width);
    pixels[pixel * 4 + 3] = 0;
    if (x > 0) seed(x - 1, y);
    if (x + 1 < width) seed(x + 1, y);
    if (y > 0) seed(x, y - 1);
    if (y + 1 < height) seed(x, y + 1);
  }
  ctx.putImageData(data, 0, 0);
  return canvas;
}

function cropCanvas(source: HTMLCanvasElement, x: number, y: number, w: number, h: number): HTMLCanvasElement {
  const out = document.createElement('canvas');
  out.width = Math.max(1, w);
  out.height = Math.max(1, h);
  const ctx = out.getContext('2d');
  if (ctx) {
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(source, x, y, w, h, 0, 0, w, h);
  }
  return out;
}

/** Finds tight opaque bounds inside a region while ignoring isolated 1-2px alpha noise specks. */
function tightBounds(data: Uint8ClampedArray, imgW: number, x0: number, y0: number, x1: number, y1: number, alphaMin = 180, minSpan = 3) {
  let top = y1, bottom = y0 - 1;
  for (let y = y0; y < y1; y++) {
    const rowOff = y * imgW;
    let count = 0;
    for (let x = x0; x < x1; x++) {
      if ((data[(rowOff + x) * 4 + 3] ?? 0) >= alphaMin && ++count >= minSpan) {
        if (y < top) top = y;
        bottom = y;
        break;
      }
    }
  }
  if (bottom < top) return null;
  let left = x1, right = x0 - 1;
  for (let x = x0; x < x1; x++) {
    let count = 0;
    for (let y = top; y <= bottom; y++) {
      if ((data[(y * imgW + x) * 4 + 3] ?? 0) >= alphaMin && ++count >= minSpan) {
        if (x < left) left = x;
        right = x;
        break;
      }
    }
  }
  return right < left ? null : { x: left, y: top, width: right - left + 1, height: bottom - top + 1 };
}

/**
 * Segments a horizontal strip `[y0, y1)` into `expectedCount` sprites by empty vertical column gutters.
 * Ignores isolated 1-2px alpha noise specks and merges tiny detached clusters (stars, petals, milk bowls)
 * into their nearest parent sprite by repeatedly merging the smallest horizontal gap.
 */
function sliceRowByGaps(canvas: HTMLCanvasElement, expectedCount: number, y0 = 0, y1 = canvas.height): HTMLCanvasElement[] {
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return [];
  const { width } = canvas;
  const height = Math.max(1, y1 - y0);
  const { data } = ctx.getImageData(0, y0, width, height);
  const occupied = new Uint8Array(width);
  for (let x = 0; x < width; x++) {
    let hits = 0;
    for (let y = 0; y < height; y++) {
      if ((data[(y * width + x) * 4 + 3] ?? 0) >= 180 && ++hits >= 3) { occupied[x] = 1; break; }
    }
  }
  const runs: { x0: number; x1: number }[] = [];
  let inRun = false;
  let start = 0;
  for (let x = 0; x < width; x++) {
    if (occupied[x] && !inRun) { inRun = true; start = x; }
    else if (!occupied[x] && inRun) {
      inRun = false;
      if (x - start >= 3) runs.push({ x0: start, x1: x });
    }
  }
  if (inRun && width - start >= 3) runs.push({ x0: start, x1: width });

  while (runs.length > expectedCount) {
    let bestIdx = 0;
    let bestGap = Infinity;
    for (let i = 0; i < runs.length - 1; i++) {
      const gap = (runs[i + 1]?.x0 ?? 0) - (runs[i]?.x1 ?? 0);
      if (gap < bestGap) { bestGap = gap; bestIdx = i; }
    }
    const merged = { x0: runs[bestIdx]!.x0, x1: runs[bestIdx + 1]!.x1 };
    runs.splice(bestIdx, 2, merged);
  }

  // Fallback to even cells only if fewer runs than expected were detected.
  if (runs.length !== expectedCount) {
    const cellW = Math.floor(width / expectedCount);
    return Array.from({ length: expectedCount }, (_, i) => {
      const b = tightBounds(data, width, i * cellW, 0, (i + 1) * cellW, height);
      return b ? cropCanvas(canvas, b.x, y0 + b.y, b.width, b.height) : document.createElement('canvas');
    });
  }

  return runs.map((run) => {
    const b = tightBounds(data, width, run.x0, 0, run.x1, height);
    return b ? cropCanvas(canvas, b.x, y0 + b.y, b.width, b.height) : document.createElement('canvas');
  });
}

/** Splits a 2-row sheet (`birds-props-sheet.png`) at its largest empty horizontal row gutter. */
function sliceTwoRowSheet(image: HTMLImageElement, topCount: number, bottomCount: number): [HTMLCanvasElement[], HTMLCanvasElement[]] {
  const keyed = keyWhiteBackground(image);
  const ctx = keyed.getContext('2d', { willReadFrequently: true });
  if (!ctx) return [[], []];
  const { width, height } = keyed;
  const { data } = ctx.getImageData(0, 0, width, height);
  const rowHas = new Uint8Array(height);
  for (let y = 0; y < height; y++) {
    const rowOff = y * width;
    for (let x = 0; x < width; x += 4) {
      if ((data[(rowOff + x) * 4 + 3] ?? 0) >= 24) { rowHas[y] = 1; break; }
    }
  }
  // Locate the widest empty vertical gap in the middle band (25%..75% height)
  let bestMid = Math.floor(height / 2);
  let bestLen = 0;
  let gapStart = -1;
  for (let y = Math.floor(height * 0.2); y < Math.floor(height * 0.8); y++) {
    if (!rowHas[y]) {
      if (gapStart < 0) gapStart = y;
    } else if (gapStart >= 0) {
      const len = y - gapStart;
      if (len > bestLen) { bestLen = len; bestMid = Math.floor((gapStart + y) / 2); }
      gapStart = -1;
    }
  }
  return [
    sliceRowByGaps(keyed, topCount, 0, bestMid),
    sliceRowByGaps(keyed, bottomCount, bestMid, height),
  ];
}

/** Separates the loose small red apple beside the World 1-1 apple tree trunk into its own sprite! */
function separateLooseRedApple(appleTree: HTMLCanvasElement): { tree: HTMLCanvasElement; apple: HTMLCanvasElement | null } {
  const w = appleTree.width;
  const h = appleTree.height;
  if (w < 32 || h < 32) return { tree: appleTree, apple: null };
  const copy = cropCanvas(appleTree, 0, 0, w, h);
  const ctx = copy.getContext('2d', { willReadFrequently: true });
  if (!ctx) return { tree: copy, apple: null };
  const rx0 = Math.floor(w * 0.68);
  const ry0 = Math.floor(h * 0.78);
  const img = ctx.getImageData(0, 0, w, h);
  const bounds = tightBounds(img.data, w, rx0, ry0, w, h, 180, 2);
  if (!bounds || bounds.width > w * 0.24 || bounds.height > h * 0.24) {
    return { tree: copy, apple: null };
  }
  const apple = cropCanvas(copy, bounds.x, bounds.y, bounds.width, bounds.height);
  // Erase the loose ground apple from the tree sprite so it only appears when it falls!
  ctx.clearRect(bounds.x - 1, bounds.y - 1, bounds.width + 2, bounds.height + 2);
  return { tree: copy, apple };
}

const livingWorldPromises = new Map<string, Promise<void>>();
const namedSheetPromises = new Map<string, Promise<void>>();

function loadNamedLivingSheet(key: 'cat' | 'owl' | 'birds' | 'w1' | 'w2' | 'w3' | 'w4' | 'w5'): Promise<void> {
  const existing = namedSheetPromises.get(key);
  if (existing) return existing;
  const l = currentAssets.living;
  let promise: Promise<void>;
  if (key === 'cat') {
    promise = loadImage('/sprites/orange-cat-sheet.png').then((img) => {
      if (img && !l.catFrames.length) l.catFrames = sliceRowByGaps(keyWhiteBackground(img), 4);
    });
  } else if (key === 'owl') {
    promise = loadImage('/sprites/owl-sheet.png').then((img) => {
      if (img && !l.owlFrames.length) l.owlFrames = sliceRowByGaps(keyWhiteBackground(img), 2);
    });
  } else if (key === 'birds') {
    promise = loadImage('/sprites/birds-props-sheet.png').then((img) => {
      if (img && !l.birdFrames.length) {
        const [birds, props] = sliceTwoRowSheet(img, 3, 4);
        l.birdFrames = birds;
        l.commonProps = props;
      }
    });
  } else {
    const fileMap = {
      w1: '/sprites/world1-props-sheet.png',
      w2: '/sprites/world2-props-sheet.png',
      w3: '/sprites/world3-props-sheet.png',
      w4: '/sprites/world4-props-sheet.png',
      w5: '/sprites/world5-props-sheet.png',
    } as const;
    promise = loadImage(fileMap[key]).then((img) => {
      if (!img) return;
      if (key === 'w1' && !l.world1Props.length) {
        const props = sliceRowByGaps(keyWhiteBackground(img), 5);
        if (props[2]) {
          const separated = separateLooseRedApple(props[2]);
          props[2] = separated.tree;
          l.redApple = separated.apple;
        }
        l.world1Props = props;
      } else if (key === 'w2' && !l.world2Props.length) l.world2Props = sliceRowByGaps(keyWhiteBackground(img), 5);
      else if (key === 'w3' && !l.world3Props.length) l.world3Props = sliceRowByGaps(keyWhiteBackground(img), 5);
      else if (key === 'w4' && !l.world4Props.length) l.world4Props = sliceRowByGaps(keyWhiteBackground(img), 5);
      else if (key === 'w5' && !l.world5Props.length) l.world5Props = sliceRowByGaps(keyWhiteBackground(img), 5);
    });
  }
  namedSheetPromises.set(key, promise);
  return promise;
}

/** Loads only the living sprite sheets needed for the specified world (keeps Frame-1 boot & Lighthouse lean). */
export function loadLivingForWorld(worldId: ExtraWorldId): Promise<void> {
  const cached = livingWorldPromises.get(worldId);
  if (cached) return cached;
  const tasks: Promise<void>[] = [];
  if (worldId === 'origin') tasks.push(loadNamedLivingSheet('w1'), loadNamedLivingSheet('birds'));
  else if (worldId === 'engine-room') tasks.push(loadNamedLivingSheet('w2'), loadNamedLivingSheet('owl'));
  else if (worldId === 'underground') tasks.push(loadNamedLivingSheet('w3'));
  else if (worldId === 'showcase') tasks.push(loadNamedLivingSheet('w4'));
  else if (worldId === 'beyond') tasks.push(loadNamedLivingSheet('w5'), loadNamedLivingSheet('cat'), loadNamedLivingSheet('owl'), loadNamedLivingSheet('birds'));
  const p = Promise.all(tasks).then(() => undefined);
  livingWorldPromises.set(worldId, p);
  return p;
}

function sliceFrames(image: HTMLImageElement, count: number, horizontal: boolean): HTMLCanvasElement[] {
  const keyed = keyWhiteBackground(image);
  const ctx = keyed.getContext('2d', { willReadFrequently: true });
  if (!ctx) return [];
  const { width, height } = keyed;
  const { data } = ctx.getImageData(0, 0, width, height);
  const cellWidth = horizontal ? Math.floor(width / count) : width;
  const cellHeight = horizontal ? height : Math.floor(height / count);
  return Array.from({ length: count }, (_, i) => {
    const x0 = horizontal ? i * cellWidth : 0;
    const y0 = horizontal ? 0 : i * cellHeight;
    const item = tightBounds(data, width, x0, y0, x0 + cellWidth, y0 + cellHeight, 200, 3);
    return item ? cropCanvas(keyed, item.x, item.y, item.width, item.height) : document.createElement('canvas');
  });
}

export function loadCoreAssets(): Promise<GameAssets> {
  if (loaded) return loaded;
  loaded = Promise.all([
    loadImage('/sprites/mario-tiles.png'),
    loadImage('/sprites/youssif-sheet.png'),
    loadImage('/sprites/youssif-dizzy-sheet.png'),
  ]).then(([tiles, character, dizzy]) => {
    if (!tiles || !character) throw new Error('The core pixel assets could not be loaded.');
    const characterFrames = sliceFrames(character, 6, true);
    if (characterFrames.length !== 6 || characterFrames.some((frame) => !frame.width || !frame.height)) {
      throw new Error('The character sprite sheet could not be prepared.');
    }
    const living = currentAssets.living;
    if (dizzy) living.dizzyFrames = sliceRowByGaps(keyWhiteBackground(dizzy), 2);
    currentAssets = { tiles, characterFrames, carFrames: currentAssets.carFrames, living };
    prepareBiomeTiles(tiles);
    return currentAssets;
  });
  return loaded;
}

/** Loads and auto-slices all 8 environmental sprite sheets cleanly in parallel. */
export function loadLivingAssets(): Promise<LivingAssets> {
  if (livingPromise) return livingPromise;
  livingPromise = Promise.all([
    loadNamedLivingSheet('cat'),
    loadNamedLivingSheet('owl'),
    loadNamedLivingSheet('birds'),
    loadNamedLivingSheet('w1'),
    loadNamedLivingSheet('w2'),
    loadNamedLivingSheet('w3'),
    loadNamedLivingSheet('w4'),
    loadNamedLivingSheet('w5'),
  ]).then(() => currentAssets.living);
  return livingPromise;
}

/** Extra prop sheets: loaded lazily per world (each sheet is ~5 MB, so never block first paint). */
export type ExtraWorldId = 'origin' | 'engine-room' | 'underground' | 'showcase' | 'beyond';
const EXTRA_SHEETS: Record<ExtraWorldId, { file: string; count: number }> = {
  origin: { file: 'world1-props-extra-sheet.png', count: 5 },
  'engine-room': { file: 'world2-props-extra-sheet.png', count: 5 },
  underground: { file: 'world3-props-extra-sheet.png', count: 5 },
  showcase: { file: 'world4-props-extra-sheet.png', count: 5 },
  beyond: { file: 'world5-props-extra-sheet.png', count: 5 },
};
const extraProps = new Map<string, HTMLCanvasElement[]>();
const extraPromises = new Map<string, Promise<HTMLCanvasElement[]>>();

export function loadWorldExtras(worldId: ExtraWorldId): Promise<HTMLCanvasElement[]> {
  const existing = extraPromises.get(worldId);
  if (existing) return existing;
  const sheet = EXTRA_SHEETS[worldId];
  const promise = Promise.all([
    loadImage(`/sprites/${sheet.file}`),
    worldId === 'showcase' ? loadImage('/sprites/world4-paintings-sheet.png') : Promise.resolve(null),
  ]).then(([image, paintings]) => {
    if (image) extraProps.set(worldId, sliceRowByGaps(keyWhiteBackground(image), sheet.count));
    if (paintings) extraProps.set('paintings', sliceRowByGaps(keyWhiteBackground(paintings), 3));
    return extraProps.get(worldId) ?? [];
  });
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
  carFramesPromise = loadImage('/sprites/cars-sheet.png').then((image) => {
    currentAssets.carFrames = image ? sliceFrames(image, 3, false) : [];
    return currentAssets.carFrames;
  });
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
