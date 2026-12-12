import type { SVGProps } from 'react';

export type IconName = 'globe' | 'volume' | 'muted' | 'file' | 'external' | 'arrow' | 'github' | 'instagram' | 'mail' | 'replay' | 'close';
interface Props extends SVGProps<SVGSVGElement> { name: IconName }

/** One small, consistent icon family. Decorative SVGs never replace accessible labels. */
export default function Icon({ name, ...props }: Props) {
  return <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false" {...props}>
    {name === 'globe' && <><circle cx="12" cy="12" r="9" /><ellipse cx="12" cy="12" rx="4" ry="9" /><path d="M3 12h18M4.5 7h15M4.5 17h15" /></>}
    {(name === 'volume' || name === 'muted') && <><path d="M11 4 6 8H3v8h3l5 4V4Z" /><path d={name === 'volume' ? 'M15 8a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14' : 'm16 9 5 6m0-6-5 6'} /></>}
    {name === 'file' && <><path d="M14 3H6a1 1 0 0 0-1 1v16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V8l-5-5Z" /><path d="M14 3v5h5M9 13h6M9 17h4" /></>}
    {name === 'external' && <path d="M6 18 18 6M7 6h11v11" />}
    {name === 'arrow' && <path d="M4 12h15m-5-5 5 5-5 5" />}
    {name === 'github' && <path d="M15 21v-3.9c.04-1-.35-1.96-.83-2.6 2.75-.3 5.64-1.35 5.64-6.1a4.77 4.77 0 0 0-1.26-3.3 4.44 4.44 0 0 0-.13-3.26s-1.03-.33-3.38 1.26a11.65 11.65 0 0 0-6.16 0C6.53 1.51 5.5 1.84 5.5 1.84a4.44 4.44 0 0 0-.13 3.26 4.77 4.77 0 0 0-1.26 3.3c0 4.74 2.88 5.8 5.63 6.1-.44.65-.83 1.6-.87 2.6V21m0-3c-2.97 1-4.5-1.5-5-2-1.16-1.25-2.5-1.5-3-1.5" />}
    {name === 'instagram' && <><rect x="3" y="3" width="18" height="18" rx="5" /><circle cx="12" cy="12" r="4" /><path d="M17.5 6.5h.01" /></>}
    {name === 'mail' && <><rect x="3" y="5" width="18" height="14" rx="2" /><path d="m4 7 8 6 8-6" /></>}
    {name === 'replay' && <><path d="M3 10a9 9 0 1 1 1.5 7M3 4v6h6" /></>}
    {name === 'close' && <path d="m6 6 12 12M18 6 6 18" />}
  </svg>;
}
