import { useId, useState, type FormEvent } from 'react';
import { CONTACT_CONFIG } from '../config/contact';
import { portfolio } from '../data/portfolio';
import { getTranslation } from '../data/i18n';
import type { Locale } from '../data/types';
import Icon from './Icon';

interface Props { locale: Locale; compact?: boolean }
type Status = 'idle' | 'sending' | 'sent' | 'error';
type Field = 'name' | 'email' | 'message';
type Errors = Partial<Record<Field, string>>;

const initialFields = { name: '', email: '', message: '', _honey: '' };

async function copyText(value: string) {
  try {
    await navigator.clipboard.writeText(value);
    return true;
  } catch {
    const area = document.createElement('textarea');
    area.value = value;
    area.setAttribute('readonly', '');
    area.style.position = 'fixed';
    area.style.opacity = '0';
    document.body.appendChild(area);
    area.select();
    let copied = false;
    try { copied = document.execCommand('copy'); } catch { copied = false; }
    area.remove();
    return copied;
  }
}

/** Provider-agnostic form. Unconfigured means clipboard-first, no failed requests. */
export default function ContactForm({ locale, compact = false }: Props) {
  const t = getTranslation(locale).contact;
  const [fields, setFields] = useState(initialFields);
  const [errors, setErrors] = useState<Errors>({});
  const [status, setStatus] = useState<Status>('idle');
  const [notice, setNotice] = useState('');
  const id = useId();
  const ar = locale === 'ar';
  const configured = CONTACT_CONFIG.provider !== 'unconfigured' && Boolean(CONTACT_CONFIG.endpoint.trim());
  const messageText = `${fields.name} <${fields.email}>\n\n${fields.message}`;
  const mailto = `mailto:${CONTACT_CONFIG.fallbackEmail}?subject=${encodeURIComponent(`${t.subject} — ${fields.name || 'Portfolio'}`)}&body=${encodeURIComponent(messageText)}`;

  const setField = (field: keyof typeof initialFields, value: string) => {
    setFields((current) => ({ ...current, [field]: value }));
    if (field !== '_honey') setErrors((current) => ({ ...current, [field]: undefined }));
    if (status === 'error') { setStatus('idle'); setNotice(''); }
  };

  const validate = () => {
    const next: Errors = {};
    if (fields.name.trim().length < 2) next.name = t.errorName;
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(fields.email.trim())) next.email = t.errorEmail;
    if (fields.message.trim().length < 10) next.message = t.errorMessage;
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (status === 'sending') return;
    if (fields._honey.trim()) return;
    if (!validate()) return;
    setStatus('sending');
    setNotice('');
    if (!configured) {
      const copied = await copyText(messageText);
      if (copied) setStatus('sent');
      else { setStatus('error'); setNotice(t.copyFailed); }
      return;
    }
    try {
      const payload: Record<string, string> = {
        name: fields.name.trim(),
        email: fields.email.trim(),
        message: fields.message.trim(),
        subject: `${t.subject} — ${fields.name.trim()}`,
        _honey: '',
      };
      if (CONTACT_CONFIG.provider === 'web3forms' && CONTACT_CONFIG.accessKey) payload.access_key = CONTACT_CONFIG.accessKey;
      const response = await fetch(CONTACT_CONFIG.endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(payload),
      });
      if (!response.ok) throw new Error('Contact request failed');
      setStatus('sent');
    } catch {
      setStatus('error');
      setNotice(t.sendFailed);
    }
  };

  const fieldError = (field: Field) => errors[field] ? <span className="contact-error" id={`${id}-${field}-error`}>{errors[field]}</span> : null;

  return <div className={`contact-form${compact ? ' contact-form-compact' : ''}`} dir={ar ? 'rtl' : 'ltr'} lang={locale}>
    {status === 'sent' ? <div className="contact-success" role="status" aria-live="polite">
      <span className="contact-success-mark"><Icon name="check" /></span>
      <h3>{configured ? t.sentTitle : t.readyTitle}</h3>
      <p>{configured ? t.sentBody : t.readyBody}</p>
      <div className="contact-quick">
        <span>{t.quickReach}</span>
        <div>
          <a href={portfolio.links.github} target="_blank" rel="noopener noreferrer"><Icon name="github" />GitHub</a>
          <a href={portfolio.links.instagram} target="_blank" rel="noopener noreferrer"><Icon name="instagram" />Instagram</a>
          <a href={mailto}><Icon name="mail" />{t.openEmail}</a>
        </div>
      </div>
    </div> : <form className="contact-fields" onSubmit={submit} noValidate>
      <div className="contact-grid">
        <label className="contact-field">
          <span>{t.name}</span>
          <input
            value={fields.name}
            onChange={(event) => setField('name', event.target.value)}
            placeholder={t.namePlaceholder}
            autoComplete="name"
            maxLength={80}
            aria-invalid={Boolean(errors.name)}
            aria-describedby={errors.name ? `${id}-name-error` : undefined}
          />
          {fieldError('name')}
        </label>
        <label className="contact-field">
          <span>{t.email}</span>
          <input
            type="email"
            value={fields.email}
            onChange={(event) => setField('email', event.target.value)}
            placeholder={t.emailPlaceholder}
            autoComplete="email"
            maxLength={120}
            dir="ltr"
            aria-invalid={Boolean(errors.email)}
            aria-describedby={errors.email ? `${id}-email-error` : undefined}
          />
          {fieldError('email')}
        </label>
      </div>
      <label className="contact-field">
        <span>{t.message}</span>
        <textarea
          value={fields.message}
          onChange={(event) => setField('message', event.target.value)}
          placeholder={t.messagePlaceholder}
          rows={compact ? 3 : 4}
          maxLength={2400}
          aria-invalid={Boolean(errors.message)}
          aria-describedby={errors.message ? `${id}-message-error` : undefined}
        />
        {fieldError('message')}
      </label>
      <label className="contact-honey" aria-hidden="true">
        <span>Leave this field empty</span>
        <input
          value={fields._honey}
          onChange={(event) => setField('_honey', event.target.value)}
          tabIndex={-1}
          autoComplete="off"
          name="_honey"
        />
      </label>
      {notice && <p className="contact-notice" role="alert"><Icon name="alert" />{notice}</p>}
      <div className="contact-actions">
        <button className="contact-submit" type="submit" disabled={status === 'sending'}>
          <Icon name={status === 'sending' ? 'replay' : 'send'} />
          <span>{status === 'sending' ? t.sending : t.send}</span>
        </button>
        {!configured && <span className="contact-privacy">{t.localMode}</span>}
      </div>
    </form>}
  </div>;
}
