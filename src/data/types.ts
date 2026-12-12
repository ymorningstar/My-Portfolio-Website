export const LOCALES = ['en', 'ar'] as const;
export type Locale = (typeof LOCALES)[number];

export const WORLD_IDS = [
  'origin',
  'engine-room',
  'underground',
  'showcase',
  'beyond',
] as const;
export type WorldId = (typeof WORLD_IDS)[number];

export type ProjectId = 'voidex' | 'codepulse' | 'dealership' | 'github';
