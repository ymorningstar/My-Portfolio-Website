export type SpriteSheetName = 'character' | 'cars';
export interface GameAssets {
  tiles: HTMLImageElement | null;
  characterFrames: HTMLCanvasElement[];
  carFrames: HTMLCanvasElement[];
}
const imageCache = new Map<string, Promise<HTMLImageElement | null>>();
let loaded: Promise<GameAssets> | null = null;
let currentAssets: GameAssets = { tiles: null, characterFrames: [], carFrames: [] };
let carFramesPromise: Promise<HTMLCanvasElement[]> | null = null;

function loadImage(url: string): Promise<HTMLImageElement | null> {
  const previous = imageCache.get(url);
  if (previous) return previous;
  const promise = fetch(url).then(async (response) => {
    if (!response.ok) return null;
    const image = new Image();
    const objectUrl = URL.createObjectURL(await response.blob());
    return new Promise<HTMLImageElement | null>((resolve) => {
      image.onload = () => { URL.revokeObjectURL(objectUrl); resolve(image); };
      image.onerror = () => { URL.revokeObjectURL(objectUrl); resolve(null); };
      image.src = objectUrl;
    });
  }).catch(() => null);
  imageCache.set(url, promise);
  return promise;
}

function keyWhiteBackground(image: HTMLImageElement): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = image.naturalWidth;
  canvas.height = image.naturalHeight;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return canvas;
  ctx.drawImage(image, 0, 0);
  const { width, height } = canvas;
  const data = ctx.getImageData(0, 0, width, height);
  const pixels = data.data;
  const seen = new Uint8Array(width * height);
  const queue = new Int32Array(width * height);
  let read = 0;
  let write = 0;
  // Matte samples are taken only at the image edge. Connectivity protects white fabric and chrome inside dark sprite outlines.
  const edgeSamples = [[0, 0], [width - 1, 0], [0, height - 1], [width - 1, height - 1]];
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
    if (!seen[pixel] && pixels[index + 3] > 0 && isMatte(index)) {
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

function boundsOf(ctx: CanvasRenderingContext2D, x: number, y: number, width: number, height: number) {
  const { data } = ctx.getImageData(x, y, width, height);
  const total = width * height;
  const visited = new Uint8Array(total);
  const queue = new Int32Array(total);
  let left = width, top = height, right = -1, bottom = -1;
  for (let start = 0; start < total; start++) {
    if (visited[start] || (data[start * 4 + 3] ?? 0) < 200) continue;
    let read = 0, write = 0;
    queue[write++] = start;
    visited[start] = 1;
    let minX = width, minY = height, maxX = -1, maxY = -1;
    while (read < write) {
      const point = queue[read++] ?? 0;
      const px = point % width, py = Math.floor(point / width);
      minX = Math.min(minX, px); minY = Math.min(minY, py); maxX = Math.max(maxX, px); maxY = Math.max(maxY, py);
      for (let ny = Math.max(0, py - 1); ny <= Math.min(height - 1, py + 1); ny++) {
        for (let nx = Math.max(0, px - 1); nx <= Math.min(width - 1, px + 1); nx++) {
          const next = ny * width + nx;
          if (!visited[next] && (data[next * 4 + 3] ?? 0) >= 200) { visited[next] = 1; queue[write++] = next; }
        }
      }
    }
    // Ignore isolated 1–2 pixel matte specks at the frame edge.
    if (write <= 2) continue;
    left = Math.min(left, minX); top = Math.min(top, minY); right = Math.max(right, maxX); bottom = Math.max(bottom, maxY);
  }
  return right < left || bottom < top ? null : { x: x + left, y: y + top, width: right - left + 1, height: bottom - top + 1 };
}

function sliceFrames(image: HTMLImageElement, count: number, horizontal: boolean): HTMLCanvasElement[] {
  const keyed = keyWhiteBackground(image);
  const ctx = keyed.getContext('2d', { willReadFrequently: true });
  if (!ctx) return [];
  const cellWidth = horizontal ? Math.floor(keyed.width / count) : keyed.width;
  const cellHeight = horizontal ? keyed.height : Math.floor(keyed.height / count);
  return Array.from({ length: count }, (_, i) => {
    const item = boundsOf(ctx, horizontal ? i * cellWidth : 0, horizontal ? 0 : i * cellHeight, cellWidth, cellHeight);
    const frame = document.createElement('canvas');
    if (!item) return frame;
    frame.width = item.width;
    frame.height = item.height;
    const frameCtx = frame.getContext('2d');
    if (frameCtx) {
      frameCtx.imageSmoothingEnabled = false;
      frameCtx.drawImage(keyed, item.x, item.y, item.width, item.height, 0, 0, item.width, item.height);
    }
    return frame;
  });
}

export function loadCoreAssets(): Promise<GameAssets> {
  if (loaded) return loaded;
  loaded = Promise.all([
    loadImage('/sprites/mario-tiles.png'),
    loadImage('/sprites/youssif-sheet.png'),
  ]).then(([tiles, character]) => {
    if (!tiles || !character) throw new Error('The core pixel assets could not be loaded.');
    const characterFrames = sliceFrames(character, 6, true);
    if (characterFrames.length !== 6 || characterFrames.some((frame) => !frame.width || !frame.height)) {
      throw new Error('The character sprite sheet could not be prepared.');
    }
    currentAssets = { tiles, characterFrames, carFrames: [] };
    prepareBiomeTiles(tiles);
    return currentAssets;
  });
  return loaded;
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
/** Luminance ramps: authentic Mario shading, re-lit in each biome's own palette. */
const BIOME_RAMPS: Record<string, Ramp> = {
  'engine-room': ['#08141C', '#1E4E5E', '#6FB9BC'],
  underground: ['#0A1014', '#22453A', '#5FA37E'],
  showcase: ['#191233', '#4A3570', '#C9A64B'],
  beyond: ['#141B18', '#4E5638', '#C89554'],
};
const biomeSheets = new Map<string, HTMLCanvasElement>();

type RGB = [number, number, number];
const hexToRgb = (value: string): RGB => [parseInt(value.slice(1, 3), 16), parseInt(value.slice(3, 5), 16), parseInt(value.slice(5, 7), 16)];

/** Pre-renders palette-mapped tile sheets once, at load, straight from the atlas pixels. */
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
