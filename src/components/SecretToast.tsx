import type { Locale } from '../data/types';

export type SecretId = 'hacker' | 'cat' | 'chess' | 'coins';
export type ToastKind = SecretId | 'crt-on' | 'crt-off';

export interface SecretToastItem {
  key: number;
  kind: ToastKind;
}

interface Copy {
  badge: string;
  title: string;
  sub: string;
}

const COPY: Record<ToastKind, { en: Copy; ar: Copy; tone: 'gold' | 'crt' | 'muted' }> = {
  hacker: {
    tone: 'gold',
    en: { badge: 'SECRET UNLOCKED', title: 'HACKER CLEARANCE', sub: 'Opened the World 1-3 Vault Chest' },
    ar: { badge: 'إنجاز سري', title: 'تصريح هاكر سري', sub: 'فتحت الصندوق السري في العالم 1-3' },
  },
  cat: {
    tone: 'gold',
    en: { badge: 'SECRET UNLOCKED', title: 'CAT WHISPERER', sub: 'Made friends with the ginger cat' },
    ar: { badge: 'إنجاز سري', title: 'صديق القطة', sub: 'طبطبت على القطة البرتقالية في 1-5' },
  },
  chess: {
    tone: 'gold',
    en: { badge: 'SECRET UNLOCKED', title: 'GRANDMASTER MIND', sub: 'Solved the 2500-Elo Mate in 2' },
    ar: { badge: 'إنجاز سري', title: 'عقل جراند ماستر', sub: 'حللت لغز الشطرنج (2500 إيلو)' },
  },
  coins: {
    tone: 'gold',
    en: { badge: 'SECRET UNLOCKED', title: '100% COMPLETIONIST', sub: 'Collected all 77/77 coins!' },
    ar: { badge: 'إنجاز سري', title: 'جامع العملات 77/77', sub: 'جمعت كل العملات في العوالم الخمسة!' },
  },
  'crt-on': {
    tone: 'crt',
    en: { badge: 'EASTER EGG', title: 'RETRO CRT MODE UNLOCKED', sub: 'Konami or tap CRT to toggle off' },
    ar: { badge: 'سر مخفي', title: 'تم تفعيل وضع شاشة CRT', sub: 'كرر الكونامي أو اضغط على التلفزيون لإلغائه' },
  },
  'crt-off': {
    tone: 'muted',
    en: { badge: 'DISPLAY', title: 'RETRO CRT MODE OFF', sub: 'Restored crisp pixel view' },
    ar: { badge: 'الشاشة', title: 'تم إيقاف وضع شاشة CRT', sub: 'عودة العرض البكسل النقي' },
  },
};

function PixelTrophy({ crt }: { crt: boolean }) {
  if (crt) {
    return (
      <svg width="18" height="16" viewBox="0 0 18 16" shapeRendering="crispEdges" aria-hidden="true">
        <rect x="1" y="1" width="16" height="12" fill="#0B201A" />
        <rect x="0" y="2" width="18" height="10" fill="#1F4D3D" />
        <rect x="2" y="3" width="14" height="8" fill="#071913" />
        <rect x="3" y="4" width="12" height="1" fill="#34D399" />
        <rect x="3" y="6" width="9" height="1" fill="#6EE7B7" />
        <rect x="3" y="8" width="11" height="1" fill="#10B981" />
        <rect x="6" y="13" width="6" height="2" fill="#34D399" />
      </svg>
    );
  }
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" shapeRendering="crispEdges" aria-hidden="true">
      <rect x="3" y="1" width="10" height="7" fill="#FFD84D" />
      <rect x="1" y="2" width="2" height="4" fill="#E3A528" />
      <rect x="13" y="2" width="2" height="4" fill="#E3A528" />
      <rect x="5" y="2" width="2" height="4" fill="#FFF7C8" />
      <rect x="5" y="8" width="6" height="2" fill="#D99422" />
      <rect x="7" y="10" width="2" height="3" fill="#B57516" />
      <rect x="4" y="13" width="8" height="2" fill="#FFD84D" />
    </svg>
  );
}

interface Props {
  item: SecretToastItem | null;
  locale: Locale;
}

/** Crisp top-center pixel achievement & CRT mode toast (pointer-events: none, bilingual EN/AR). */
export default function SecretToast({ item, locale }: Props) {
  if (!item) return null;
  const spec = COPY[item.kind];
  const copy = spec[locale];
  const ar = locale === 'ar';

  return (
    <div
      key={item.key}
      className={`secret-toast secret-toast-${spec.tone}`}
      dir={ar ? 'rtl' : 'ltr'}
      lang={locale}
      role="status"
      aria-live="polite"
    >
      <span className="secret-toast-icon"><PixelTrophy crt={spec.tone !== 'gold'} /></span>
      <span className="secret-toast-text">
        <span className="secret-toast-badge">{copy.badge}</span>
        <strong className="secret-toast-title">{copy.title}</strong>
        <span className="secret-toast-sub">{copy.sub}</span>
      </span>
    </div>
  );
}
