import type { ProjectId } from './types';

export interface ProjectLink {
  label: string;
  href: string;
}

export interface Project {
  id: ProjectId;
  title: string;
  role: string;
  dates: string;
  glimpse: string;
  links: ProjectLink[];
}

export interface CredentialGroup {
  id: 'ai-data' | 'security-linux' | 'full-stack' | 'business' | 'education';
  title: string;
  issuers: string[];
}

export interface DreamCar {
  name: string;
  year: number;
  color: string;
}

export const portfolio = {
  identity: {
    name: 'Youssif Abdelfattah',
    alias: 'Youssif Morningstar',
    location: 'Cairo, Egypt',
    status: 'Open to Global Remote Roles & Select Builds',
    quote:
      'A jack of all trades is a master of none — unless his name is Youssif.',
  },
  languages: [
    { name: 'Arabic', proficiency: 'Native' },
    { name: 'English', proficiency: 'Native / Bilingual' },
    { name: 'Spanish', proficiency: 'B1' },
    { name: 'German', proficiency: 'B1' },
  ],
  skills: {
    aiData: {
      title: 'AI & Data',
      items: [
        'Python',
        'PyTorch',
        'TensorFlow',
        'LLMs',
        'RAG',
        'LangChain',
        'Computer Vision',
        'AST Analysis',
        'Z3 SMT Proofs',
        'MCP',
        'SQL',
        'Pandas',
        'Power BI',
      ],
    },
    fullStack: {
      title: 'Full-Stack',
      items: [
        'Next.js',
        'TypeScript',
        'JavaScript',
        'React',
        'Node.js',
        'Fastify',
        'Electron',
        'Supabase',
        '@supabase/supabase-js',
        'RealtimeClient',
        'SQLite',
        'Passkeys',
        'TOTP',
        'Trigger.dev',
        'Resend',
        'Docker',
        'GitHub Actions',
        'Release Please',
        'Vercel',
        'CodeRabbit',
      ],
    },
    security: {
      title: 'Linux & Purple Team Security',
      items: [
        'Offensive & Defensive Security',
        'Pentesting',
        'AppSec',
        'OWASP',
        'Bash',
        'Fedora',
        'Kali',
        'Ubuntu',
        'Parrot OS',
        'RHEL',
      ],
    },
  },
  projects: [
    {
      id: 'voidex',
      title: 'Voidex AI',
      role: 'Founder & Lead Engineer',
      dates: 'May 2026 – Present',
      glimpse:
        '0% commission smart digital commerce and freelance platform with 150+ active merchants. Paymob, InstaPay, Vodafone Cash, Apple Pay, and cards. Auto-delivery, dynamic buyer watermarking, and Passkey/TOTP/Google OAuth authentication.',
      links: [{ label: 'Visit Voidex AI', href: 'https://voidex-ai.com' }],
    },
    {
      id: 'codepulse',
      title: 'CodePulse v3.3.2',
      role: 'Creator & Maintainer, Open Source',
      dates: 'Dec 2026 – Present',
      glimpse:
        'Local-first deep AI code auditor and security engine with 2,000+ downloads, 98.7% F1 (0.0% FP), 36 Tree-sitter WASM grammars, Z3 SMT formal proofs, 52 MCP tools, and zero production CVEs.',
      links: [
        {
          label: 'GitHub repository',
          href: 'https://github.com/codepulse-oss/CodePulse',
        },
        {
          label: 'Official website',
          href: 'https://codepulse-oss.github.io/CodePulse/',
        },
      ],
    },
    {
      id: 'dealership',
      title: 'Car Dealership Platform',
      role: 'Freelance Full-Stack',
      dates: 'Apr 2026',
      glimpse:
        'Production public showroom website plus internal inventory, pricing, and sales operations system.',
      links: [],
    },
    {
      id: 'github',
      title: 'More Builds Incoming',
      role: 'GitHub Showcase',
      dates: 'Ongoing',
      glimpse: 'Explore more projects, tools, and works in progress.',
      links: [
        { label: 'Browse GitHub', href: 'https://github.com/ymorningstar' },
      ],
    },
  ] satisfies Project[],
  credentials: [
    {
      id: 'ai-data',
      title: 'AI & Data',
      issuers: [
        'DeepLearning.AI — Generative AI with LLMs',
        'Stanford Online — Machine Learning Specialization',
        'MIT 6.S191 — Deep Learning',
        'Hugging Face — Deep RL & Agents',
      ],
    },
    {
      id: 'security-linux',
      title: 'Security & Linux',
      issuers: ['PortSwigger — Web Security Academy', 'Red Hat — RHEL Administration'],
    },
    {
      id: 'full-stack',
      title: 'Full-Stack',
      issuers: ['University of Helsinki — Full Stack Open'],
    },
    {
      id: 'business',
      title: 'Business',
      issuers: [
        'Y Combinator — Startup School',
        'Wharton — Business Foundations',
        'Stanford — Technology Entrepreneurship',
      ],
    },
    {
      id: 'education',
      title: 'Studio & Distinctions',
      issuers: [
        'StarShift Tech (starshift.tech) — Founder & Principal Architect',
        'Competitive Chess — 2300 Rapid & 2490 Bullet (Top 0.1% Globally)',
      ],
    },
  ] satisfies CredentialGroup[],
  beyond: {
    violin: 'Violin',
    film: {
      watched: '4,000+ films',
      editingTools: ['Adobe Premiere', 'DaVinci Resolve', 'After Effects'],
    },
    design: {
      title: '3D, Design & Photo',
      tools: [
        'Blender',
        'Maya',
        'AutoCAD',
        'Photoshop',
        'Illustrator',
        'Figma',
      ],
    },
    media: {
      title: 'Creative Media & Visual Production',
      period: '2021 – Present',
      detail: 'Student organizations & independent builds',
    },
    interests: ['Books', 'Philosophy'],
    cars: [
      { name: 'BMW i8 Roadster', year: 2020, color: 'Copper' },
      { name: 'Chevrolet Impala 283', year: 1959, color: 'Black' },
      { name: 'Pontiac Catalina Convertible', year: 1962, color: 'Black' },
    ] satisfies DreamCar[],
    chess: { rapid: 2300, bullet: 2490 },
  },
  links: {
    github: 'https://github.com/ymorningstar',
    instagram: 'https://instagram.com/just.morningstarx',
    email: 'mailto:hi@youssif.is-a.dev',
    cv: '/Youssif-Abdelfattah-CV.pdf',
  },
} as const;

export type Portfolio = typeof portfolio;
