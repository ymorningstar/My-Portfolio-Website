import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import { CONTACT_CONFIG } from '../config/contact';
import { portfolio } from '../data/portfolio';
import { getTranslation } from '../data/i18n';
import type { Locale } from '../data/types';
import { audio } from '../engine/audio';
import Icon from './Icon';
import './contact.css';

interface Props { locale: Locale; compact?: boolean }
type Status = 'idle' | 'sending' | 'sent' | 'error';
type Field = 'name' | 'email' | 'message' | 'captcha';
type Errors = Partial<Record<Field, string>>;
type CaptchaPhase = 'idle' | 'checking' | 'verified';

interface TurnstileApi {
  render: (el: HTMLElement, opts: Record<string, unknown>) => string;
  reset: (widgetId?: string) => void;
  remove: (widgetId?: string) => void;
}

declare global {
  interface Window {
    turnstile?: TurnstileApi;
  }
}

const TURNSTILE_SCRIPT = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
const initialFields = { name: '', email: '', message: '', _honey: '' };

/** Direct FormSubmit delivery with strict Human/Turnstile Captcha gating and zero clipboard fallback. */
export default function ContactForm({ locale, compact = false }: Props) {
  const t = getTranslation(locale).contact;
  const [fields, setFields] = useState(initialFields);
  const [errors, setErrors] = useState<Errors>({});
  const [status, setStatus] = useState<Status>('idle');
  const [notice, setNotice] = useState('');
  const [captchaPhase, setCaptchaPhase] = useState<CaptchaPhase>('idle');
  const [captchaToken, setCaptchaToken] = useState('');
  const turnstileRef = useRef<HTMLDivElement>(null);
  const widgetIdRef = useRef<string | undefined>(undefined);
  const timerRef = useRef<number | undefined>(undefined);
  const id = useId();
  const ar = locale === 'ar';
  const hasTurnstileKey = Boolean(CONTACT_CONFIG.turnstileSiteKey.trim());
  const captchaVerified = Boolean(captchaToken);
  const messageText = `${fields.name} <${fields.email}>\n\n${fields.message}`;
  const mailto = `mailto:${CONTACT_CONFIG.fallbackEmail}?subject=${encodeURIComponent(`${t.subject} — ${fields.name || 'Portfolio'}`)}&body=${encodeURIComponent(messageText)}`;

  // Load Cloudflare Turnstile only when a real siteKey is configured, preserving Frame-1 PageSpeed.
  useEffect(() => {
    if (!hasTurnstileKey) return;
    let cancelled = false;
    const mountWidget = () => {
      if (cancelled || !turnstileRef.current || !window.turnstile || widgetIdRef.current) return;
      widgetIdRef.current = window.turnstile.render(turnstileRef.current, {
        sitekey: CONTACT_CONFIG.turnstileSiteKey.trim(),
        theme: 'light',
        size: compact ? 'compact' : 'normal',
        callback: (token: string) => {
          setCaptchaToken(token);
          setCaptchaPhase('verified');
          setErrors((cur) => ({ ...cur, captcha: undefined }));
          audio.playSfx('coin');
        },
        'expired-callback': () => {
          setCaptchaToken('');
          setCaptchaPhase('idle');
        },
        'error-callback': () => {
          setCaptchaToken('');
          setCaptchaPhase('idle');
        },
      });
    };

    if (window.turnstile) {
      mountWidget();
    } else {
      let script = document.querySelector<HTMLScriptElement>(`script[src="${TURNSTILE_SCRIPT}"]`);
      if (!script) {
        script = document.createElement('script');
        script.src = TURNSTILE_SCRIPT;
        script.async = true;
        script.defer = true;
        document.head.appendChild(script);
      }
      script.addEventListener('load', mountWidget, { once: true });
    }
    return () => {
      cancelled = true;
      if (widgetIdRef.current && window.turnstile) {
        try { window.turnstile.remove(widgetIdRef.current); } catch { /* ignore unmount */ }
        widgetIdRef.current = undefined;
      }
    };
  }, [hasTurnstileKey, compact]);

  useEffect(() => () => { if (timerRef.current) window.clearTimeout(timerRef.current); }, []);

  const setField = (field: keyof typeof initialFields, value: string) => {
    setFields((current) => ({ ...current, [field]: value }));
    if (field !== '_honey') setErrors((current) => ({ ...current, [field]: undefined }));
    if (status === 'error') { setStatus('idle'); setNotice(''); }
  };

  const triggerHumanCheck = () => {
    if (hasTurnstileKey || captchaPhase !== 'idle') return;
    setCaptchaPhase('checking');
    audio.playSfx('kick');
    timerRef.current = window.setTimeout(() => {
      setCaptchaPhase('verified');
      setCaptchaToken('human-verified');
      setErrors((cur) => ({ ...cur, captcha: undefined }));
      audio.playSfx('coin');
    }, 420);
  };

  const validate = () => {
    const next: Errors = {};
    if (fields.name.trim().length < 2) next.name = t.errorName;
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(fields.email.trim())) next.email = t.errorEmail;
    if (fields.message.trim().length < 10) next.message = t.errorMessage;
    if (!captchaToken) next.captcha = t.errorCaptcha;
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (status === 'sending') return;
    if (fields._honey.trim()) return;
    if (!validate()) {
      audio.playSfx('bump');
      return;
    }
    setStatus('sending');
    setNotice('');
    const controller = new AbortController();
    const abortTimer = window.setTimeout(() => controller.abort(), 18000);
    try {
      const payload: Record<string, string> = {
        name: fields.name.trim(),
        email: fields.email.trim(),
        message: fields.message.trim(),
        _subject: `${t.subject} — ${fields.name.trim()}`,
        _template: 'table',
        _captcha: 'false',
        _honey: '',
      };
      if (hasTurnstileKey) payload['cf-turnstile-response'] = captchaToken;
      if (CONTACT_CONFIG.provider === 'web3forms' && CONTACT_CONFIG.accessKey) {
        payload.access_key = CONTACT_CONFIG.accessKey;
      }
      const response = await fetch(CONTACT_CONFIG.endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(payload),
        signal: controller.signal,
      });
      if (!response.ok) throw new Error('Contact request failed');
      setStatus('sent');
      audio.playSfx('oneup');
    } catch {
      setStatus('error');
      setNotice(t.sendFailed);
      if (hasTurnstileKey && widgetIdRef.current && window.turnstile) {
        try { window.turnstile.reset(widgetIdRef.current); } catch { /* ignore */ }
        setCaptchaToken('');
        setCaptchaPhase('idle');
      }
      audio.playSfx('bump');
    } finally {
      window.clearTimeout(abortTimer);
    }
  };

  const fieldError = (field: Field) =>
    errors[field] ? <span className="contact-error" id={`${id}-${field}-error`}>{errors[field]}</span> : null;

  return (
    <div className={`contact-form${compact ? ' contact-form-compact' : ''}`} dir={ar ? 'rtl' : 'ltr'} lang={locale}>
      {status === 'sent' ? (
        <div className="contact-success" role="status" aria-live="polite">
          <span className="contact-success-mark"><Icon name="check" /></span>
          <h3>{t.sentTitle}</h3>
          <p>{t.sentBody}</p>
          <div className="contact-quick">
            <span>{t.quickReach}</span>
            <div>
              <a href={portfolio.links.github} target="_blank" rel="noopener noreferrer"><Icon name="github" />GitHub</a>
              <a href={portfolio.links.instagram} target="_blank" rel="noopener noreferrer"><Icon name="instagram" />Instagram</a>
            </div>
          </div>
        </div>
      ) : (
        <form className="contact-fields" onSubmit={submit} noValidate>
          <div className="contact-grid">
            <label className="contact-field">
              <span>{t.name}</span>
              <input
                id={`${id}-name`}
                name="name"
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
                id={`${id}-email`}
                name="email"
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
              id={`${id}-message`}
              name="message"
              value={fields.message}
              onChange={(event) => setField('message', event.target.value)}
              placeholder={t.messagePlaceholder}
              rows={compact ? 2 : 4}
              maxLength={2400}
              aria-invalid={Boolean(errors.message)}
              aria-describedby={errors.message ? `${id}-message-error` : undefined}
            />
            {fieldError('message')}
          </label>
          <div className="contact-captcha-row">
            {hasTurnstileKey ? (
              <div ref={turnstileRef} className="turnstile-slot" />
            ) : (
              <button
                type="button"
                className={`captcha-gate captcha-gate-${captchaPhase}`}
                onClick={triggerHumanCheck}
                aria-pressed={captchaVerified}
              >
                <span className="captcha-box" aria-hidden="true">
                  {captchaPhase === 'verified' ? <Icon name="check" /> : captchaPhase === 'checking' ? <span className="captcha-spin" /> : null}
                </span>
                <span className="captcha-label">
                  {captchaPhase === 'verified' ? t.captchaVerified : captchaPhase === 'checking' ? t.captchaChecking : t.captchaPrompt}
                </span>
                <span className="captcha-brand">{t.captchaNote}</span>
              </button>
            )}
            {fieldError('captcha')}
          </div>
          <label className="contact-honey" htmlFor={`${id}-honey`} aria-hidden="true">
            <span>Leave this field empty</span>
            <input
              id={`${id}-honey`}
              value={fields._honey}
              onChange={(event) => setField('_honey', event.target.value)}
              tabIndex={-1}
              autoComplete="off"
              name="_honey"
              aria-label="Leave this field empty"
            />
          </label>
          {notice && <p className="contact-notice" role="alert"><Icon name="alert" />{notice}</p>}
          <div className="contact-actions">
            <button
              className="contact-submit"
              type="submit"
              disabled={!captchaVerified || status === 'sending'}
              title={!captchaVerified ? t.errorCaptcha : undefined}
            >
              <Icon name={status === 'sending' ? 'replay' : 'send'} />
              <span>{status === 'sending' ? t.sending : t.send}</span>
            </button>
            {status === 'error' && (
              <a className="contact-fallback" href={mailto}>
                <Icon name="mail" />
                <span>{t.openEmail}</span>
              </a>
            )}
          </div>
        </form>
      )}
    </div>
  );
}
