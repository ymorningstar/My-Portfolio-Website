import type { Locale, WorldId } from '../data/types';
import type { LivingHelpers } from './living-worlds-late';

export interface TappableBird {
  world: WorldId;
  perchX: number;
  perchY: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  flying: boolean;
  facing: -1 | 1;
  triggerRange: number;
}

const signBird = (world: WorldId, perchX: number, perchY: number, facing: -1 | 1, triggerRange: number): TappableBird => ({
  world, perchX, perchY, x: perchX, y: perchY, vx: 0, vy: 0, flying: false, facing, triggerRange,
});

/** Creates multi-bird flocks perched neatly atop signs in World 1-1 and World 1-5. */
export function createSignBirds(): TappableBird[] {
  return [
    signBird('origin', 988, 200, 1, 146),
    signBird('origin', 1022, 200, -1, 128),
    signBird('origin', 1084, 200, 1, 112),
    signBird('origin', 2758, 200, 1, 142),
    signBird('origin', 2792, 200, -1, 122),
    signBird('origin', 5094, 200, 1, 146),
    signBird('origin', 5126, 200, -1, 126),
    signBird('origin', 5176, 200, 1, 110),
    signBird('origin', 5818, 200, 1, 140),
    signBird('origin', 5854, 200, -1, 118),
    signBird('beyond', 974, 200, 1, 144),
    signBird('beyond', 1008, 200, -1, 124),
    signBird('beyond', 1060, 200, 1, 108),
    signBird('beyond', 1916, 192, 1, 140),
    signBird('beyond', 1952, 192, -1, 118),
    signBird('beyond', 3412, 200, 1, 144),
    signBird('beyond', 3444, 200, -1, 124),
    signBird('beyond', 3492, 200, 1, 108),
  ];
}

export interface PropZone {
  id: string;
  world: WorldId;
  x: number;
  y: number;
  rx: number;
  ry: number;
  popup: string;
  popupAr?: string;
  color: string;
  sfx: 'kick' | 'vine' | 'powerup' | 'powerup-appears' | 'coin' | 'oneup' | 'bump';
  sparkKind: 'star' | 'pixel' | 'petal' | 'steam' | 'note' | 'popcorn' | 'heart';
  sparkColors: readonly string[];
  count: number;
  gravity: number;
  /** Draw height for the 28 new extra props; undefined means the prop is painted by living-worlds.ts. */
  h?: number;
  /** Sprite frame index inside its sheet. */
  frame?: number;
  /** Bottom Y for wall/sky-mounted props (defaults to the world ground). */
  wallY?: number;
  /** Which extra sheet the sprite comes from. */
  sheet?: 'world' | 'paintings';
}

const gY = 520;

/** Interactive clickable/tappable prop hotspots across ALL 5 worlds (Trophy, Gramophone, Easel, Brain, Dish, Vending, Telescope, Popcorn, etc.). */
export const PROP_ZONES: readonly PropZone[] = [
  // ---- World 1-1 (Cairo Origin) ----
  { id: 'palm-a', world: 'origin', x: 855, y: gY - 110, rx: 56, ry: 105, popup: 'CAIRO!', color: '#FFE084', sfx: 'vine', sparkKind: 'star', sparkColors: ['#4ADE80', '#FFE084'], count: 6, gravity: 40 },
  { id: 'car-1', world: 'origin', x: 1175, y: gY - 32, rx: 68, ry: 34, popup: 'BEEP BEEP!', color: '#7DD3FC', sfx: 'kick', sparkKind: 'star', sparkColors: ['#FFE999', '#7DD3FC'], count: 5, gravity: 0 },
  { id: 'bench', world: 'origin', x: 1345, y: gY - 30, rx: 46, ry: 32, popup: 'REST STOP', color: '#FFE8B8', sfx: 'kick', sparkKind: 'star', sparkColors: ['#FFE8B8', '#FFF8E6'], count: 4, gravity: -8 },
  { id: 'coffee', world: 'origin', x: 1418, y: gY - 32, rx: 40, ry: 34, popup: 'ESPRESSO!', color: '#FDE68A', sfx: 'kick', sparkKind: 'steam', sparkColors: ['#FFF8EE', '#FFE4B8'], count: 8, gravity: -18 },
  { id: 'lantern-1', world: 'origin', x: 2165, y: gY - 62, rx: 36, ry: 62, popup: 'LANTERN!', color: '#FFE28A', sfx: 'vine', sparkKind: 'star', sparkColors: ['#FFE28A', '#FFFDF2'], count: 7, gravity: -10 },
  { id: 'car-2', world: 'origin', x: 2500, y: gY - 32, rx: 68, ry: 34, popup: 'BEEP BEEP!', color: '#7DD3FC', sfx: 'kick', sparkKind: 'star', sparkColors: ['#FFE999', '#7DD3FC'], count: 5, gravity: 0 },
  { id: 'cactus', world: 'origin', x: 2650, y: gY - 26, rx: 34, ry: 30, popup: 'OUCH!', color: '#86EFAC', sfx: 'bump', sparkKind: 'pixel', sparkColors: ['#4ADE80', '#FFE084'], count: 6, gravity: 140 },
  { id: 'apple-tree', world: 'origin', x: 3110, y: gY - 140, rx: 92, ry: 120, popup: '9.8 m/s²!', color: '#FFE37A', sfx: 'bump', sparkKind: 'pixel', sparkColors: ['#EF4444', '#4ADE80', '#FFE37A'], count: 8, gravity: 240 },
  { id: 'sakura', world: 'origin', x: 3720, y: gY - 120, rx: 92, ry: 110, popup: 'SAKURA!', color: '#FBCFE8', sfx: 'vine', sparkKind: 'petal', sparkColors: ['#F9A8D4', '#FBCFE8', '#FFF1F6'], count: 14, gravity: 18 },
  { id: 'palm-b', world: 'origin', x: 4310, y: gY - 110, rx: 56, ry: 105, popup: 'NILE BREEZE!', color: '#FFE084', sfx: 'vine', sparkKind: 'star', sparkColors: ['#4ADE80', '#FFE084'], count: 6, gravity: 40 },
  { id: 'car-3', world: 'origin', x: 5340, y: gY - 32, rx: 68, ry: 34, popup: 'BEEP BEEP!', color: '#7DD3FC', sfx: 'kick', sparkKind: 'star', sparkColors: ['#FFE999', '#7DD3FC'], count: 5, gravity: 0 },

  // ---- World 1-2 (Engine Room) ----
  { id: 'neural-brain', world: 'engine-room', x: 1415, y: gY - 72, rx: 56, ry: 72, popup: 'SYNAPSE!', color: '#67E8F9', sfx: 'powerup', sparkKind: 'star', sparkColors: ['#67E8F9', '#A5F3FC', '#FDE047'], count: 10, gravity: 0 },
  { id: 'vending', world: 'engine-room', x: 3320, y: gY - 68, rx: 52, ry: 68, popup: 'ICE COLD!', color: '#67E8F9', sfx: 'coin', sparkKind: 'pixel', sparkColors: ['#67E8F9', '#FDE047', '#F472B6'], count: 10, gravity: 180 },
  { id: 'dish', world: 'engine-room', x: 3755, y: gY - 64, rx: 56, ry: 66, popup: 'SIGNAL!', color: '#67E8F9', sfx: 'powerup-appears', sparkKind: 'star', sparkColors: ['#67E8F9', '#E0F2FE'], count: 8, gravity: 0 },
  { id: 'telescope', world: 'engine-room', x: 4780, y: gY - 56, rx: 54, ry: 60, popup: 'STARGAZE!', color: '#FDE68A', sfx: 'vine', sparkKind: 'star', sparkColors: ['#FFF8D6', '#FDE68A', '#7DD3FC'], count: 9, gravity: 0 },
  { id: 'owl-12a', world: 'engine-room', x: 3655, y: gY - 134, rx: 42, ry: 42, popup: 'HOOT!', color: '#FDE68A', sfx: 'vine', sparkKind: 'star', sparkColors: ['#FDE68A', '#FFF7DC'], count: 5, gravity: -10 },
  { id: 'owl-12b', world: 'engine-room', x: 5215, y: gY - 134, rx: 42, ry: 42, popup: 'HOOT!', color: '#FDE68A', sfx: 'vine', sparkKind: 'star', sparkColors: ['#FDE68A', '#FFF7DC'], count: 5, gravity: -10 },

  // ---- World 1-3 (Underground) ----
  { id: 'scanner', world: 'underground', x: 760, y: gY - 94, rx: 64, ry: 90, popup: 'VERIFIED!', color: '#6EE7B7', sfx: 'powerup', sparkKind: 'star', sparkColors: ['#34D399', '#A7F3D0'], count: 8, gravity: 0 },
  { id: 'valve', world: 'underground', x: 1410, y: gY - 54, rx: 46, ry: 56, popup: 'PSSSHHH!', color: '#E2E8F0', sfx: 'kick', sparkKind: 'steam', sparkColors: ['#F1F5F9', '#CBD5E1'], count: 12, gravity: -35 },
  { id: 'hacker-desk', world: 'underground', x: 2300, y: gY - 60, rx: 58, ry: 60, popup: 'ROOT SHELL', popupAr: 'صلاحيات كاملة', color: '#34D399', sfx: 'powerup', sparkKind: 'pixel', sparkColors: ['#34D399', '#A7F3D0', '#FCD34D'], count: 9, gravity: -12 },
  { id: 'cctv-13', world: 'underground', x: 2660, y: 294, rx: 38, ry: 34, popup: 'REC ●', popupAr: 'مراقبة نشطة ●', color: '#FCA5A5', sfx: 'kick', sparkKind: 'star', sparkColors: ['#EF4444', '#FCA5A5'], count: 5, gravity: 0 },
  { id: 'linux-fedora', world: 'underground', x: 3360, y: gY - 82, rx: 36, ry: 82, popup: 'dnf upgrade!', popupAr: 'فيدورا لينكس', color: '#60A5FA', sfx: 'coin', sparkKind: 'star', sparkColors: ['#60A5FA', '#DBEAFE'], count: 7, gravity: -8 },
  { id: 'linux-kali', world: 'underground', x: 3450, y: gY - 82, rx: 36, ry: 82, popup: 'nmap -sV!', popupAr: 'كالي للأمن السيبراني', color: '#58C4B6', sfx: 'powerup', sparkKind: 'star', sparkColors: ['#58C4B6', '#CCFBF1'], count: 7, gravity: -8 },
  { id: 'linux-ubuntu', world: 'underground', x: 3540, y: gY - 82, rx: 36, ry: 82, popup: 'apt install!', popupAr: 'أوبونتو LTS', color: '#F09A4A', sfx: 'coin', sparkKind: 'star', sparkColors: ['#F09A4A', '#FFEDD5'], count: 7, gravity: -8 },
  { id: 'linux-parrot', world: 'underground', x: 3630, y: gY - 82, rx: 36, ry: 82, popup: 'parrot-sec!', popupAr: 'باروت للأمن', color: '#5AC8E0', sfx: 'vine', sparkKind: 'star', sparkColors: ['#5AC8E0', '#E0F2FE'], count: 7, gravity: -8 },
  { id: 'linux-rhel', world: 'underground', x: 3720, y: gY - 82, rx: 36, ry: 82, popup: 'RHCSA RHEL!', popupAr: 'ريد هات إنتربرايز', color: '#E85D5D', sfx: 'powerup-appears', sparkKind: 'star', sparkColors: ['#E85D5D', '#FEE2E2'], count: 7, gravity: -8 },
  { id: 'crystals-a', world: 'underground', x: 3900, y: gY - 46, rx: 54, ry: 50, popup: 'CRYSTAL!', color: '#5EEAD4', sfx: 'vine', sparkKind: 'star', sparkColors: ['#2DD4BF', '#A7F3D0'], count: 9, gravity: -20 },
  { id: 'crystals-b', world: 'underground', x: 5480, y: gY - 46, rx: 54, ry: 50, popup: 'CRYSTAL!', color: '#5EEAD4', sfx: 'vine', sparkKind: 'star', sparkColors: ['#2DD4BF', '#A7F3D0'], count: 9, gravity: -20 },

  // ---- World 1-4 (Showcase — Golden Trophy + Gallery Props!) ----
  { id: 'trophy', world: 'showcase', x: 2175, y: gY - 70, rx: 58, ry: 74, popup: 'CHAMPION!', color: '#FFD84D', sfx: 'oneup', sparkKind: 'star', sparkColors: ['#FFD84D', '#FFF9D8', '#F59E0B'], count: 14, gravity: -12 },
  { id: 'easel', world: 'showcase', x: 3440, y: gY - 76, rx: 58, ry: 78, popup: 'CRAFT!', color: '#F9A8D4', sfx: 'vine', sparkKind: 'pixel', sparkColors: ['#FFE28A', '#F9A8D4', '#7DD3FC', '#4ADE80'], count: 12, gravity: 24 },
  { id: 'gramophone', world: 'showcase', x: 4740, y: gY - 68, rx: 56, ry: 72, popup: 'MELODY!', color: '#FFE38A', sfx: 'vine', sparkKind: 'note', sparkColors: ['#FFE38A', '#FFF7D6', '#F4C95D'], count: 6, gravity: -6 },
  { id: 'uplight-1', world: 'showcase', x: 1415, y: gY - 32, rx: 38, ry: 34, popup: 'SPOTLIGHT!', color: '#FFE898', sfx: 'kick', sparkKind: 'star', sparkColors: ['#FFE898', '#FFFDF2'], count: 6, gravity: -18 },
  { id: 'uplight-2', world: 'showcase', x: 2715, y: gY - 32, rx: 38, ry: 34, popup: 'SPOTLIGHT!', color: '#FFE898', sfx: 'kick', sparkKind: 'star', sparkColors: ['#FFE898', '#FFFDF2'], count: 6, gravity: -18 },
  { id: 'uplight-3', world: 'showcase', x: 4015, y: gY - 32, rx: 38, ry: 34, popup: 'SPOTLIGHT!', color: '#FFE898', sfx: 'kick', sparkKind: 'star', sparkColors: ['#FFE898', '#FFFDF2'], count: 6, gravity: -18 },
  { id: 'uplight-4', world: 'showcase', x: 5315, y: gY - 32, rx: 38, ry: 34, popup: 'SPOTLIGHT!', color: '#FFE898', sfx: 'kick', sparkKind: 'star', sparkColors: ['#FFE898', '#FFFDF2'], count: 6, gravity: -18 },

  // ---- World 1-5 (Beyond the Code) ----
  { id: 'violin-case', world: 'beyond', x: 1155, y: gY - 28, rx: 46, ry: 34, popup: 'EINAUDI!', color: '#FFF3C4', sfx: 'vine', sparkKind: 'note', sparkColors: ['#FFF3C4', '#FFD84D'], count: 5, gravity: -6 },
  { id: 'owl-15a', world: 'beyond', x: 1235, y: gY - 134, rx: 42, ry: 42, popup: 'HOOT!', color: '#FDE68A', sfx: 'vine', sparkKind: 'star', sparkColors: ['#FDE68A', '#FFF7DC'], count: 5, gravity: -10 },
  { id: 'popcorn', world: 'beyond', x: 1740, y: gY - 68, rx: 54, ry: 72, popup: 'POPCORN!', color: '#FFF4B8', sfx: 'coin', sparkKind: 'popcorn', sparkColors: ['#FFFDF0', '#FDE68A'], count: 14, gravity: 230 },
  { id: 'clapper', world: 'beyond', x: 2200, y: gY - 48, rx: 52, ry: 52, popup: 'ACTION!', color: '#FFE49B', sfx: 'kick', sparkKind: 'star', sparkColors: ['#FFE49B', '#FFF8E0'], count: 8, gravity: 0 },
  { id: 'owl-15b', world: 'beyond', x: 2755, y: gY - 134, rx: 42, ry: 42, popup: 'HOOT!', color: '#FDE68A', sfx: 'vine', sparkKind: 'star', sparkColors: ['#FDE68A', '#FFF7DC'], count: 5, gravity: -10 },
  { id: 'gas-pump', world: 'beyond', x: 4215, y: gY - 74, rx: 50, ry: 76, popup: 'FULL TANK!', color: '#FFD875', sfx: 'powerup', sparkKind: 'star', sparkColors: ['#FFD875', '#FCA5A5'], count: 8, gravity: 0 },
  { id: 'car-bmw', world: 'beyond', x: 4428, y: gY - 36, rx: 88, ry: 40, popup: '2020 i8!', color: '#FFB870', sfx: 'vine', sparkKind: 'star', sparkColors: ['#FFB870', '#FFF4C2'], count: 7, gravity: 0 },
  { id: 'car-impala', world: 'beyond', x: 4816, y: gY - 36, rx: 94, ry: 40, popup: '1959 IMPALA!', color: '#FFE49E', sfx: 'vine', sparkKind: 'star', sparkColors: ['#FFE49E', '#7DD3FC'], count: 7, gravity: 0 },
  { id: 'car-pontiac', world: 'beyond', x: 5199, y: gY - 36, rx: 96, ry: 40, popup: '1962 V8!', color: '#FFE49E', sfx: 'vine', sparkKind: 'star', sparkColors: ['#FFE49E', '#F9A8D4'], count: 7, gravity: 0 },
  { id: 'cat-bed', world: 'beyond', x: 6715, y: gY - 24, rx: 46, ry: 28, popup: 'COZY!', color: '#FF9EC4', sfx: 'vine', sparkKind: 'heart', sparkColors: ['#FF5E8E', '#FF9EC4'], count: 4, gravity: -6 },

  // ---- 28 EXTRA SPRITE PROPS (drawn by living-worlds-extras.ts) ----
  // World 1-1
  { id: 'x-balloon', world: 'origin', x: 4620, y: 150, rx: 62, ry: 72, frame: 0, h: 130, wallY: 215, popup: "Sky's the limit", popupAr: 'الحدود هي السماء', color: '#F59E0B', sfx: 'powerup-appears', sparkKind: 'star', sparkColors: ['#FCD34D', '#FFF7DC'], count: 7, gravity: -8 },
  { id: 'x-bookstand', world: 'origin', x: 2260, y: 482, rx: 42, ry: 39, frame: 1, h: 78, popup: 'Always learning', popupAr: 'دايماً بتعلّم', color: '#5EEAD4', sfx: 'kick', sparkKind: 'pixel', sparkColors: ['#5EEAD4', '#F472B6', '#FDE68A'], count: 6, gravity: 60 },
  { id: 'x-bicycle', world: 'origin', x: 4225, y: 494, rx: 50, ry: 26, frame: 2, h: 52, popup: 'Cairo breeze', popupAr: 'نسيم القاهرة', color: '#6EE7B7', sfx: 'coin', sparkKind: 'star', sparkColors: ['#6EE7B7', '#FDE68A'], count: 6, gravity: 0 },
  { id: 'x-clock', world: 'origin', x: 6090, y: 462, rx: 32, ry: 60, frame: 3, h: 118, popup: 'Right on time', popupAr: 'في الميعاد بالظبط', color: '#FCD34D', sfx: 'coin', sparkKind: 'star', sparkColors: ['#FCD34D', '#FFF7DC'], count: 6, gravity: -6 },
  { id: 'x-mailbox', world: 'origin', x: 3535, y: 486, rx: 24, ry: 36, frame: 4, h: 66, popup: 'Got mail!', popupAr: 'عندك رسالة!', color: '#F87171', sfx: 'coin', sparkKind: 'pixel', sparkColors: ['#EF4444', '#FFF7DC'], count: 5, gravity: -10 },
  // World 1-2 (hero ground robotics & infrastructure sizing)
  { id: 'x-rover', world: 'engine-room', x: 1700, y: 484, rx: 46, ry: 38, frame: 0, h: 72, popup: 'Beep boop! Ready', popupAr: 'بيب بوب! جاهز', color: '#67E8F9', sfx: 'kick', sparkKind: 'star', sparkColors: ['#67E8F9', '#E0F2FE'], count: 6, gravity: 0 },
  { id: 'x-arm', world: 'engine-room', x: 2260, y: 472, rx: 48, ry: 48, frame: 1, h: 96, popup: 'Engineered to last', popupAr: 'هندسة بدقة', color: '#93C5FD', sfx: 'kick', sparkKind: 'star', sparkColors: ['#E0F2FE', '#93C5FD'], count: 7, gravity: 40 },
  { id: 'x-server', world: 'engine-room', x: 4265, y: 462, rx: 40, ry: 58, frame: 2, h: 118, popup: '99.99% Uptime', popupAr: 'شغال 99.99%', color: '#67E8F9', sfx: 'powerup', sparkKind: 'pixel', sparkColors: ['#67E8F9', '#FDE047'], count: 8, gravity: 0 },
  { id: 'x-core', world: 'engine-room', x: 5360, y: 462, rx: 40, ry: 58, frame: 3, h: 116, popup: 'Core online', popupAr: 'الطاقة شغالة', color: '#7DD3FC', sfx: 'powerup-appears', sparkKind: 'star', sparkColors: ['#7DD3FC', '#E0F2FE'], count: 8, gravity: 0 },
  { id: 'x-holo', world: 'engine-room', x: 6085, y: 492, rx: 52, ry: 32, frame: 4, h: 58, popup: 'System: Nominal', popupAr: 'النظام: ممتاز', color: '#67E8F9', sfx: 'powerup-appears', sparkKind: 'pixel', sparkColors: ['#67E8F9', '#A5F3FC'], count: 6, gravity: 0 },
  // World 1-3 (hero cavern hardware & penguin sizing)
  { id: 'x-penguin', world: 'underground', x: 1760, y: 467, rx: 40, ry: 54, frame: 0, h: 106, popup: 'sudo make coffee', popupAr: 'لينكس فوق الكل', color: '#6EE7B7', sfx: 'vine', sparkKind: 'star', sparkColors: ['#34D399', '#FFF7DC'], count: 6, gravity: 0 },
  { id: 'x-fan', world: 'underground', x: 3200, y: 292, rx: 48, ry: 48, frame: 1, h: 96, wallY: 340, popup: 'Cooling the kernel', popupAr: 'تبريد الكيرنل', color: '#E2E8F0', sfx: 'kick', sparkKind: 'steam', sparkColors: ['#F1F5F9', '#CBD5E1'], count: 8, gravity: -20 },
  { id: 'x-radar', world: 'underground', x: 4935, y: 466, rx: 46, ry: 54, frame: 2, h: 108, popup: '0 CVEs detected', popupAr: 'صفر ثغرات!', color: '#34D399', sfx: 'powerup', sparkKind: 'star', sparkColors: ['#34D399', '#A7F3D0'], count: 6, gravity: 0 },
  { id: 'x-breaker', world: 'underground', x: 5995, y: 332, rx: 42, ry: 48, frame: 3, h: 98, wallY: 380, popup: 'Firewall armed', popupAr: 'الحماية شغالة', color: '#93C5FD', sfx: 'bump', sparkKind: 'star', sparkColors: ['#93C5FD', '#FCD34D'], count: 7, gravity: 30 },
  { id: 'x-vault', world: 'underground', x: 4270, y: 464, rx: 50, ry: 56, frame: 4, h: 112, popup: 'AES-256 Locked', popupAr: 'مشفّر بالكامل', color: '#CBD5E1', sfx: 'coin', sparkKind: 'pixel', sparkColors: ['#E2E8F0', '#FCD34D'], count: 7, gravity: 10 },
  // World 1-4 (museum oil paintings match original easel h=148; grand marble statues & fountain)
  { id: 'x-paint-pyramids', world: 'showcase', x: 1555, y: 446, rx: 48, ry: 74, frame: 0, h: 148, sheet: 'paintings', popup: 'Van Gogh in Giza', popupAr: 'فان جوخ في الجيزة', color: '#FCD34D', sfx: 'vine', sparkKind: 'star', sparkColors: ['#FCD34D', '#7DD3FC'], count: 6, gravity: -6 },
  { id: 'x-paint-wave', world: 'showcase', x: 6205, y: 446, rx: 56, ry: 74, frame: 1, h: 148, sheet: 'paintings', popup: 'Ride the wave', popupAr: 'اركب الموجة', color: '#BAE6FD', sfx: 'vine', sparkKind: 'steam', sparkColors: ['#E0F2FE', '#7DD3FC'], count: 7, gravity: -4 },
  { id: 'x-paint-mona', world: 'showcase', x: 5520, y: 446, rx: 46, ry: 74, frame: 2, h: 148, sheet: 'paintings', popup: 'She loves orange cats too', popupAr: 'حتى الموناليزا بتحب القطط البرتقالي', color: '#F9A8D4', sfx: 'vine', sparkKind: 'heart', sparkColors: ['#F9A8D4', '#FCD34D'], count: 5, gravity: -6 },
  { id: 'x-bust', world: 'showcase', x: 5940, y: 452, rx: 38, ry: 68, frame: 0, h: 136, popup: 'Timeless craft', popupAr: 'إتقان كلاسيكي', color: '#FFF7DC', sfx: 'vine', sparkKind: 'star', sparkColors: ['#FFF7DC', '#FCD34D'], count: 5, gravity: -4 },
  { id: 'x-candelabra', world: 'showcase', x: 6330, y: 451, rx: 38, ry: 69, frame: 1, h: 138, popup: 'Royal light', popupAr: 'إضاءة ملكية', color: '#FCD34D', sfx: 'vine', sparkKind: 'star', sparkColors: ['#FCD34D', '#F59E0B'], count: 6, gravity: -10 },
  { id: 'x-fountain', world: 'showcase', x: 1840, y: 462, rx: 56, ry: 60, frame: 2, h: 116, popup: 'Make a wish', popupAr: 'اتمنّى أمنية', color: '#BAE6FD', sfx: 'coin', sparkKind: 'star', sparkColors: ['#BAE6FD', '#E0F2FE'], count: 8, gravity: -30 },
  { id: 'x-hourglass', world: 'showcase', x: 3325, y: 465, rx: 38, ry: 55, frame: 3, h: 110, popup: 'Craft takes time', popupAr: 'الإتقان بياخد وقت', color: '#FCD34D', sfx: 'coin', sparkKind: 'pixel', sparkColors: ['#FCD34D', '#FFF7DC'], count: 5, gravity: 60 },
  { id: 'x-globe', world: 'showcase', x: 4135, y: 467, rx: 40, ry: 53, frame: 4, h: 106, popup: 'Built for the world', popupAr: 'مبني للعالم كله', color: '#FCD34D', sfx: 'vine', sparkKind: 'star', sparkColors: ['#FCD34D', '#7DD3FC'], count: 6, gravity: 0 },
  // World 1-5
  { id: 'x-traffic', world: 'beyond', x: 4125, y: 458, rx: 32, ry: 62, frame: 0, h: 124, popup: 'Green light — go!', popupAr: 'إشارة خضرا — انطلق!', color: '#4ADE80', sfx: 'coin', sparkKind: 'star', sparkColors: ['#4ADE80', '#FDE047'], count: 6, gravity: 0 },
  { id: 'x-toolbox', world: 'beyond', x: 3805, y: 486, rx: 46, ry: 34, frame: 1, h: 68, popup: 'Tuned to perfection', popupAr: 'متظبط على الشعر', color: '#FCA5A5', sfx: 'kick', sparkKind: 'star', sparkColors: ['#E2E8F0', '#FCD34D'], count: 5, gravity: 0 },
  { id: 'x-musicstand', world: 'beyond', x: 1640, y: 478, rx: 34, ry: 42, frame: 2, h: 84, popup: 'Now playing: Experience', popupAr: 'مقطوعة: Experience', color: '#FCD34D', sfx: 'vine', sparkKind: 'note', sparkColors: ['#FCD34D', '#FFF3C4'], count: 5, gravity: -6 },
  { id: 'x-reel', world: 'beyond', x: 2320, y: 468, rx: 44, ry: 52, frame: 3, h: 102, popup: '4,000+ films', popupAr: 'أكتر من 4000 فيلم', color: '#FCD34D', sfx: 'coin', sparkKind: 'star', sparkColors: ['#FCD34D', '#F59E0B'], count: 6, gravity: -4 },
  { id: 'x-chesstable', world: 'beyond', x: 5390, y: 482, rx: 56, ry: 38, frame: 4, h: 76, popup: '2490 Elo warm-up', popupAr: 'تسخين قبل اللغز', color: '#FCD34D', sfx: 'vine', sparkKind: 'star', sparkColors: ['#FCD34D', '#FFF7DC'], count: 5, gravity: 0 },
];

const propTapTimes = new Map<string, number>();

export function recordPropTap(id: string) {
  propTapTimes.set(id, typeof performance !== 'undefined' ? performance.now() : Date.now());
}

/** Smooth single-arc Nintendo hop offset (in world pixels) when any interactive prop is tapped. */
export function propTapBounce(id: string, maxHop = 9): number {
  const tappedAt = propTapTimes.get(id);
  if (tappedAt === undefined) return 0;
  const dt = ((typeof performance !== 'undefined' ? performance.now() : Date.now()) - tappedAt) / 1000;
  if (dt < 0 || dt > 0.34) return 0;
  return Math.sin((dt / 0.34) * Math.PI) * maxHop;
}

export function matchPropZone(world: WorldId, wx: number, wy: number): PropZone | undefined {
  return PROP_ZONES.find((z) => z.world === world && Math.abs(wx - z.x) <= z.rx && Math.abs(wy - z.y) <= z.ry);
}

/** Fires celebratory particles, popup label, and sound when a user taps/clicks a living prop. */
export function triggerPropZone(z: PropZone, helpers: LivingHelpers, locale: Locale = 'en'): string {
  recordPropTap(z.id);
  helpers.sfx(z.sfx);
  let label = locale === 'ar' && z.popupAr ? z.popupAr : z.popup;
  if (z.id === 'x-clock') {
    const now = new Date();
    const timeStr = now.toLocaleTimeString(locale === 'ar' ? 'ar-EG' : 'en-US', { hour: '2-digit', minute: '2-digit' });
    label = `${timeStr} · ${label}`;
  }
  helpers.popup(z.x, z.y - z.ry * 0.65 - 12, label, z.color);
  for (let i = 0; i < z.count; i++) {
    const t = i / Math.max(1, z.count);
    const angle = z.sparkKind === 'star' ? t * Math.PI * 2 : -Math.PI * 0.9 + t * Math.PI * 0.8;
    const speed = z.sparkKind === 'star' ? 42 + (i % 3) * 18 : 34 + (i % 4) * 20;
    helpers.emit({
      x: z.x + Math.cos(angle) * (z.sparkKind === 'petal' ? 18 : 8),
      y: z.y - (z.sparkKind === 'note' ? 28 : 10),
      vx: Math.cos(angle) * speed,
      vy: z.sparkKind === 'note' ? -34 - (i % 3) * 8 : z.sparkKind === 'steam' ? -28 - (i % 4) * 10 : Math.sin(angle) * speed - 22,
      color: z.sparkColors[i % z.sparkColors.length] ?? z.color,
      size: z.sparkKind === 'star' ? 7 : z.sparkKind === 'heart' ? 6 : 4,
      life: z.sparkKind === 'note' ? 1.85 : z.sparkKind === 'petal' ? 2.1 : 0.95 + (i % 3) * 0.14,
      gravity: z.gravity,
      kind: z.sparkKind,
    });
  }
  return z.id;
}
