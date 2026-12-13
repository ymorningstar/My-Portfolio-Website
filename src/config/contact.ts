/**
 * Direct zero-backend email delivery via FormSubmit (activate once from the confirmation email).
 * Paste your Cloudflare Turnstile Site Key (`0x4...`) from Cloudflare Dashboard -> Turnstile
 * into `turnstileSiteKey` to activate live Cloudflare Turnstile verification.
 */
export const CONTACT_CONFIG = {
  provider: 'formsubmit' as 'formsubmit' | 'web3forms' | 'custom',
  endpoint: 'https://formsubmit.co/ajax/hi@youssif.is-a.dev',
  accessKey: '',
  fallbackEmail: 'hi@youssif.is-a.dev',
  turnstileSiteKey: '',
};
