import { getTranslation } from '../data/i18n';
import type { Locale } from '../data/types';
import ContactForm from './ContactForm';
import ModalShell from './ModalShell';

interface Props { locale: Locale; onClose: () => void }

export default function ContactModal({ locale, onClose }: Props) {
  const t = getTranslation(locale).contact;
  return <ModalShell
    onClose={onClose}
    closeLabel={locale === 'ar' ? 'إغلاق' : 'Close'}
    dir={locale === 'ar' ? 'rtl' : 'ltr'}
    panelClassName="contact-card"
  >
    <div className="contact-heading">
      <h2>{t.title}</h2>
      <p className="modal-copy">{t.subtitle}</p>
    </div>
    <ContactForm locale={locale} />
  </ModalShell>;
}
