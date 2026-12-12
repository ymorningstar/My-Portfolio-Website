import { useState } from 'react';
import { portfolio } from '../data/portfolio';
import { getTranslation } from '../data/i18n';
import type { Locale } from '../data/types';
import ModalShell from './ModalShell';

interface Props { locale: Locale; onClose: () => void }

export default function CredentialsModal({ locale, onClose }: Props) {
  const t = getTranslation(locale).modals;
  const [open, setOpen] = useState<string | null>('ai-data');
  const titles: Record<(typeof portfolio.credentials)[number]['id'], string> = {
    'ai-data': t.aiDataCredentials,
    'security-linux': t.securityCredentials,
    'full-stack': t.fullStackCredentials,
    business: t.businessCredentials,
    education: t.educationCredentials,
  };
  return <ModalShell onClose={onClose} closeLabel={locale === 'ar' ? 'إغلاق' : 'Close'} dir={locale === 'ar' ? 'rtl' : 'ltr'} panelClassName="credential-card">
    <p className="eyebrow">{t.credentials}</p>
    <h2>{locale === 'ar' ? 'محطات التعلّم' : 'Learning highlights'}</h2>
    <p className="modal-copy">{t.credentialHint}</p>
    {portfolio.credentials.map((group) => <section className="credential-group" key={group.id}>
      <button className="credential-toggle" aria-expanded={open === group.id} onClick={() => setOpen(open === group.id ? null : group.id)}>
        <span>{titles[group.id]}</span><span>{open === group.id ? '−' : '+'}</span>
      </button>
      {open === group.id && <p className="credential-issuers">{group.issuers.map((issuer) => <span className="credential-badge" key={issuer}>{issuer}</span>)}</p>}
    </section>)}
  </ModalShell>;
}
