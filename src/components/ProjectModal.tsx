import { portfolio } from '../data/portfolio';
import type { Locale } from '../data/types';
import ModalShell from './ModalShell';

interface Props { locale: Locale; projectId: string; onClose: () => void }
const copy: Record<string, { en: string; ar: string }> = {
  voidex: { en: '150+ active merchants, 0% commission, Paymob/InstaPay/Vodafone Cash/Apple Pay/cards, automated delivery, dynamic buyer watermarking, and Passkey/TOTP/Google OAuth authentication.', ar: 'أكثر من ١٥٠ تاجرًا نشطًا، وعمولة صفرية، ومدفوعات Paymob وInstaPay وVodafone Cash وApple Pay والبطاقات، وتسليم آلي، وعلامات مائية ديناميكية للمشتري، ومصادقة بمفاتيح المرور وTOTP وGoogle OAuth.' },
  codepulse: { en: '2,000+ downloads, 98.7% F1 (0.0% FP), 36 Tree-sitter WASM grammars, Z3 formal proofs, 52 MCP tools, and zero production CVEs.', ar: 'أكثر من ٢٠٠٠ تنزيل، ودقة F1 تبلغ ٩٨٫٧٪ (٠٫٠٪ إيجابيات كاذبة)، و٣٦ محللًا لغويًا Tree-sitter WASM، وبراهين Z3، و٥٢ أداة MCP، وصفر ثغرات إنتاجية.' },
  dealership: { en: 'Production public showroom website plus internal inventory, pricing, and sales operations system.', ar: 'موقع صالة عرض عام يعمل في الإنتاج، مع نظام داخلي لإدارة المخزون والتسعير وعمليات المبيعات.' },
  github: { en: 'Explore more open-source builds and experiments.', ar: 'اكتشف المزيد من المشاريع والتجارب مفتوحة المصدر.' },
};
const datesAr: Record<string, string> = {
  voidex: 'مايو ٢٠٢٦ – حتى الآن',
  codepulse: 'ديسمبر ٢٠٢٦ – حتى الآن',
  dealership: 'أبريل ٢٠٢٦',
  github: 'مستمر',
};
export default function ProjectModal({ locale, projectId, onClose }: Props) {
  const project = portfolio.projects.find((item) => item.id === projectId) ?? portfolio.projects[0];
  if (!project) return null;
  const description = copy[project.id]?.[locale] ?? project.glimpse;
  return <ModalShell onClose={onClose} closeLabel={locale === 'ar' ? 'إغلاق' : 'Close'} dir={locale === 'ar' ? 'rtl' : 'ltr'}>
    <p className="eyebrow">{locale === 'ar' ? 'من أعمال مختارة' : 'SELECTED BUILD'}</p>
    <h2>{project.title}</h2>
    <p className="project-role">{project.role}</p>
    <p className="project-dates">{locale === 'ar' ? datesAr[project.id] : project.dates}</p>
    <p className="modal-copy">{description}</p>
    <div className="modal-links">{project.links.length ? project.links.map((link) => <a className="pixel-button" key={link.href} href={link.href} target="_blank" rel="noopener noreferrer">{link.label} ↗</a>) : <span className="modal-copy">{locale === 'ar' ? 'عمل خاص لعميل — لا يوجد رابط عام.' : 'Private client work — no public link.'}</span>}</div>
  </ModalShell>;
}
