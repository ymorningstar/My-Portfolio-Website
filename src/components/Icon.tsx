import type { SVGProps } from 'react';

export type IconName = 'globe' | 'volume' | 'muted' | 'file' | 'external' | 'arrow' | 'github' | 'instagram' | 'mail' | 'replay' | 'close'
  | 'compass' | 'spark' | 'shield' | 'terminal' | 'code' | 'tower' | 'project' | 'music' | 'film' | 'camera' | 'book' | 'car' | 'chess' | 'send' | 'check' | 'alert';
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
    {name === 'compass' && <><circle cx="12" cy="12" r="9" /><path d="m15.5 8.5-2 5-5 2 2-5 5-2Z" /></>}
    {name === 'spark' && <><path d="M12 3v4m0 10v4M3 12h4m10 0h4M5.6 5.6l2.8 2.8m7.2 7.2 2.8 2.8m0-12.8-2.8 2.8m-7.2 7.2-2.8 2.8" /><circle cx="12" cy="12" r="2" /></>}
    {name === 'shield' && <><path d="M12 3 5 6v5c0 4.4 2.8 7.7 7 10 4.2-2.3 7-5.6 7-10V6l-7-3Z" /><path d="M9 12.5 11.2 15 15 9.5" /></>}
    {name === 'terminal' && <><rect x="3" y="4" width="18" height="16" rx="2" /><path d="m7 9 3 3-3 3m6 0h4" /></>}
    {name === 'code' && <path d="m8 7-5 5 5 5m8-10 5 5-5 5M14 4l-4 16" />}
    {name === 'tower' && <><path d="M9 21V8l3-4 3 4v13M6 21h12" /><path d="M10 11h4m-4 4h4" /></>}
    {name === 'project' && <><rect x="4" y="5" width="16" height="14" rx="2" /><path d="M4 9h16M8 13h3m-3 3h6" /></>}
    {name === 'music' && <><path d="M9 18V6l10-2v12" /><circle cx="6" cy="18" r="3" /><circle cx="16" cy="16" r="3" /></>}
    {name === 'film' && <><rect x="3" y="5" width="18" height="14" rx="2" /><path d="M7 5v14m10-14v14M3 9h4m10 0h4M3 15h4m10 0h4" /></>}
    {name === 'camera' && <><path d="M4 8h3l2-3h6l2 3h3v11H4V8Z" /><circle cx="12" cy="13" r="3.5" /></>}
    {name === 'book' && <><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H11v17H6.5A2.5 2.5 0 0 0 4 22V5.5Zm16 0A2.5 2.5 0 0 0 17.5 3H13v17h4.5A2.5 2.5 0 0 1 20 22V5.5Z" /></>}
    {name === 'car' && <><path d="M4 16v-4l2-4h12l2 4v4M3 16h18v3h-3m-12 0H3v-3" /><path d="M6 16h2m8 0h2M7 12h10" /></>}
    {name === 'chess' && <path d="M9 4h6l-1 4 3 5H7l3-5-1-4Zm-1 9h8l1 5H7l1-5Zm-3 5h14v3H5v-3Z" />}
    {name === 'send' && <><path d="m3 11 18-8-8 18-2-8-8-2Z" /><path d="m11 13 4-4" /></>}
    {name === 'check' && <path d="m4 12.5 5 5L20 6.5" />}
    {name === 'alert' && <><path d="M12 3 2.5 20h19L12 3Z" /><path d="M12 9v5m0 3h.01" /></>}
  </svg>;
}
