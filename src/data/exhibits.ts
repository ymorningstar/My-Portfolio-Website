import type { WorldId } from './types';
import type { IconName } from '../components/Icon';

export interface Localized { en: string; ar: string }

export interface ExhibitLink {
  href: string;
  label: Localized;
  icon: IconName;
}

export interface Exhibit {
  id: string;
  world: WorldId;
  chapter: string;
  /** Exact world center X of the rendered sign / console / arcade cabinet. */
  x: number;
  icon: IconName;
  accent: string;
  title: Localized;
  meta: Localized;
  chips?: readonly Localized[];
  lines: readonly Localized[];
  links?: readonly ExhibitLink[];
}

const both = (en: string, ar: string): Localized => ({ en, ar });
const chip = (en: string, ar: string): Localized => both(en, ar);
const link = (href: string, en: string, ar: string, icon: IconName): ExhibitLink => ({ href, label: both(en, ar), icon });

/**
 * Spacious, breathable exhibits (max 3–4 crisp short lines per sign) with full portfolio details & dates.
 * Every `x` is the exact world center of the sign so triggers, portals, and signs align to the pixel.
 */
export const exhibits: readonly Exhibit[] = [
  // ---- WORLD 1-1: ORIGIN ---------------------------------------------------
  {
    id: 'origin-identity', world: 'origin', chapter: '1-1', x: 1060, icon: 'compass', accent: '#F4CE87',
    title: both('Youssif Abdelfattah', 'يوسف عبد الفتاح'),
    meta: both('Morningstar · Cairo, Egypt', 'مورنينغستار · القاهرة، مصر'),
    chips: [chip('Founder', 'مؤسس'), chip('AI · Full-Stack · Security', 'ذكاء · تطوير · أمن')],
    lines: [both('Builder & engineer crafting systems from zero.', 'مهندس وصانع يبني الأنظمة من الصفر.')],
  },
  {
    id: 'origin-story', world: 'origin', chapter: '1-1', x: 1940, icon: 'spark', accent: '#FFE4A3',
    title: both('Curiosity into Craft', 'من الفضول إلى الحِرفة'),
    meta: both('Builder Mindset · Zero to One', 'عقلية البناء · من الصفر'),
    lines: [both('Driven by precision, wonder, and deep love for humanity and life.', 'يحركه الفضول ودقة الهندسة وحب عميق للإنسان والحياة.')],
  },
  {
    id: 'origin-education', world: 'origin', chapter: '1-1', x: 2820, icon: 'spark', accent: '#FFD88A',
    title: both('StarShift Tech', 'ستار شيفت تِك'),
    meta: both('AI · Cloud SaaS · AppSec Studio', 'ذكاء اصطناعي · سحابة · أمن تطبيقات'),
    chips: [chip('starshift.tech · Cairo', 'starshift.tech · القاهرة')],
    lines: [both('Shipping autonomous AI agents, EdTech & formal verification from Egypt.', 'بناء وكلاء الذكاء الاصطناعي وتقنيات التعليم والتحقق الأمني من مصر للعالم.')],
  },
  {
    id: 'origin-business', world: 'origin', chapter: '1-1', x: 3420, icon: 'tower', accent: '#F5C97B',
    title: both('Founder Mindset', 'عقلية المؤسس'),
    meta: both('Product · Commerce · Execution', 'منتجات · تجارة · تنفيذ'),
    lines: [both('Strategy, e-commerce architecture & shipping real platforms.', 'استراتيجية المنتجات وهندسة التجارة وإطلاق منصات حقيقية.')],
  },
  {
    id: 'origin-status', world: 'origin', chapter: '1-1', x: 4020, icon: 'globe', accent: '#B8E0FF',
    title: both('Global Remote Roles', 'أدوار عن بُعد حول العالم'),
    meta: both('Open Worldwide · Select Builds', 'متاح عالميًا · مشاريع مختارة'),
    lines: [both('AI systems, full-stack products & security-first engineering.', 'أنظمة ذكاء اصطناعي ومنتجات متكاملة وهندسة آمنة.')],
  },
  {
    id: 'origin-languages', world: 'origin', chapter: '1-1', x: 5160, icon: 'globe', accent: '#F5D694',
    title: both('Four Languages', 'أربع لغات'),
    meta: both('AR & EN Native · ES B1 · DE B1', 'العربية والإنجليزية أم · ES/DE B1'),
    lines: [both('Four cultures, four ways to listen, learn, and build.', 'أربع ثقافات، وأربع طرق للإنصات والتعلم والبناء.')],
  },
  {
    id: 'origin-next', world: 'origin', chapter: '1-1', x: 5880, icon: 'arrow', accent: '#FFE09A',
    title: both('Next: Engine Room', 'التالي: غرفة المحرك'),
    meta: both('World 1-2 Ahead', 'العالم 1-2 أمامك'),
    lines: [both('Enter the pipe for AI, formal proofs & cloud architecture.', 'ادخل الأنبوب نحو الذكاء الاصطناعي والبراهين والسحابة.')],
  },

  // ---- WORLD 1-2: ENGINE ROOM ----------------------------------------------
  {
    id: 'engine-ai', world: 'engine-room', chapter: '1-2', x: 1040, icon: 'spark', accent: '#F8C66A',
    title: both('AI & Formal Proofs', 'الذكاء الاصطناعي والبراهين'),
    meta: both('Python · PyTorch · TensorFlow', 'Python · PyTorch · TensorFlow'),
    chips: [chip('LLMs · RAG', 'LLMs · RAG'), chip('Vision · Z3 SMT', 'رؤية · Z3 SMT')],
    lines: [both('Models that see, retrieve & prove — built to be inspected.', 'نماذج ترى وتستدعي وتُثبت — مبنية ليُتحقق منها.')],
  },
  {
    id: 'engine-reasoning', world: 'engine-room', chapter: '1-2', x: 2040, icon: 'terminal', accent: '#7CDCE0',
    title: both('AST & SMT Verification', 'تحليل AST وبراهين SMT'),
    meta: both('CodePulse · Dec 2026 – Present', 'CodePulse · ديسمبر ٢٠٢٦ – الآن'),
    chips: [chip('98.7% F1', 'F1 ٩٨٫٧٪'), chip('52 MCP Tools', '٥٢ أداة MCP')],
    lines: [both('36 Tree-sitter grammars, formal proofs & zero CVEs.', '٣٦ لغة Tree-sitter وبراهين صورية وصفر ثغرات.')],
  },
  {
    id: 'engine-fullstack', world: 'engine-room', chapter: '1-2', x: 3040, icon: 'code', accent: '#84E1DE',
    title: both('Full-Stack & Cloud', 'التطوير المتكامل والسحابة'),
    meta: both('Next.js · TypeScript · React · Node', 'Next.js · TypeScript · React · Node'),
    chips: [chip('Fastify · Electron', 'Fastify · Electron'), chip('Supabase · SQLite', 'Supabase · SQLite')],
    lines: [both('Passkeys, TOTP, Trigger.dev & resilient real-time APIs.', 'مفاتيح مرور وTOTP وTrigger.dev وواجهات فورية.')],
  },
  {
    id: 'engine-shipping', world: 'engine-room', chapter: '1-2', x: 4040, icon: 'external', accent: '#F5C46F',
    title: both('DevOps & Architecture', 'ديف أوبس والبنية التحتية'),
    meta: both('Docker · GitHub Actions · Vercel', 'Docker · GitHub Actions · Vercel'),
    chips: [chip('Release Please', 'Release Please'), chip('CI/CD', 'CI/CD')],
    lines: [both('Automated pipelines, clean releases & built-in security.', 'خطوط نشر مؤتمتة وإصدارات نظيفة وأمان مدمج.')],
  },
  {
    id: 'engine-experience', world: 'engine-room', chapter: '1-2', x: 5040, icon: 'tower', accent: '#F7D18C',
    title: both('Founder & Creator', 'مؤسس ومبتكر'),
    meta: both('May 2026 – Present · Dec 2026 – Present', 'مايو ٢٠٢٦ – الآن · ديسمبر ٢٠٢٦ – الآن'),
    lines: [both('Lead Engineer at Voidex AI & Creator of CodePulse OSS.', 'كبير مهندسي Voidex AI ومبتكر CodePulse مفتوح المصدر.')],
  },
  {
    id: 'engine-freelance', world: 'engine-room', chapter: '1-2', x: 5760, icon: 'car', accent: '#8EE6F0',
    title: both('Production Delivery', 'أنظمة إنتاجية'),
    meta: both('Freelance Full-Stack · Apr 2026', 'تطوير متكامل مستقل · أبريل ٢٠٢٦'),
    lines: [both('Shipped automotive showroom, pricing & sales platform.', 'إطلاق صالة عرض سيارات ونظام تسعير ومبيعات متكامل.')],
  },

  // ---- WORLD 1-3: UNDERGROUND PIPE -----------------------------------------
  {
    id: 'security-offense', world: 'underground', chapter: '1-3', x: 1040, icon: 'shield', accent: '#F8A4A4',
    title: both('Offensive Security', 'الأمن الهجومي'),
    meta: both('Red Team · Pentesting', 'الفريق الأحمر · اختبار الاختراق'),
    lines: [both('Think like an attacker to spot flaws before anyone else.', 'فكّر كمهاجم لتكتشف الثغرة قبل أن يصل إليها أحد.')],
  },
  {
    id: 'security-appsec', world: 'underground', chapter: '1-3', x: 2040, icon: 'terminal', accent: '#8CE8BD',
    title: both('Proactive AppSec', 'أمن التطبيقات الاستباقي'),
    meta: both('OWASP · Hardening · 0 CVEs', 'OWASP · تحصين · صفر ثغرات'),
    lines: [both('Secure auth, Passkeys, CSRF defense & hardened systems.', 'مصادقة آمنة ومفاتيح مرور وحماية CSRF وتحصين عميق.')],
  },
  {
    id: 'security-linux', world: 'underground', chapter: '1-3', x: 2960, icon: 'terminal', accent: '#6FE3AD',
    title: both('Linux Fluency', 'إتقان لينكس'),
    meta: both('5 Distros · Bash · SysAdmin', '٥ توزيعات · Bash · إدارة أنظمة'),
    lines: [both('Fedora, Kali, Ubuntu, Parrot OS & RHEL — pedestals ahead.', 'Fedora وKali وUbuntu وParrot وRHEL على القواعد أمامك.')],
  },
  {
    id: 'security-credentials', world: 'underground', chapter: '1-3', x: 4578, icon: 'file', accent: '#FFDC8D',
    title: both('Credentials Vault', 'خزانة الاعتمادات'),
    meta: both('100+ Verified Technical Credentials', '+١٠٠ شهادة واعتماد تقني موثق'),
    lines: [both('DeepLearning.AI · Stanford ML · MIT 6.S191 · Red Hat · PortSwigger WSA.', 'DeepLearning.AI · Stanford · MIT · Red Hat · PortSwigger WSA.')],
  },
  {
    id: 'security-purple', world: 'underground', chapter: '1-3', x: 5740, icon: 'shield', accent: '#77E7B2',
    title: both('Purple Team Mindset', 'رؤية الفريق البنفسجي'),
    meta: both('Offense + Defense Unified', 'هجوم + دفاع في حرفة واحدة'),
    lines: [both('Curiosity on attack, engineering responsibility on defense.', 'فضول في الهجوم، ومسؤولية هندسية في الدفاع.')],
  },

  // ---- WORLD 1-4: SHOWCASE -------------------------------------------------
  {
    id: 'project-voidex', world: 'showcase', chapter: '1-4', x: 1140, icon: 'project', accent: '#F3C96F',
    title: both('Voidex AI', 'Voidex AI'),
    meta: both('Founder · May 2026 – Present', 'مؤسس · مايو ٢٠٢٦ – الآن'),
    chips: [chip('0% Fee', '٠٪ عمولة'), chip('150+ Merchants', '+١٥٠ تاجرًا')],
    lines: [both('Smart digital commerce: Paymob, InstaPay, watermarks & Passkeys.', 'تجارة رقمية ذكية: Paymob وInstaPay وعلامات مائية ومفاتيح مرور.')],
    links: [link('https://voidex-ai.com', 'Visit Voidex', 'زيارة Voidex', 'external')],
  },
  {
    id: 'project-codepulse', world: 'showcase', chapter: '1-4', x: 2440, icon: 'terminal', accent: '#8EE6F0',
    title: both('CodePulse v3.3.2', 'CodePulse v3.3.2'),
    meta: both('Creator · Dec 2026 – Present', 'مبتكر · ديسمبر ٢٠٢٦ – الآن'),
    chips: [chip('2,000+ Downloads', '+٢٠٠٠ تنزيل'), chip('98.7% F1 · Z3', '98.7% F1 · Z3')],
    lines: [both('Local-first AI auditor: 36 grammars, 52 MCP tools & 0 CVEs.', 'مدقق شيفرة محلي: ٣٦ لغة و٥٢ أداة MCP وصفر ثغرات.')],
    links: [
      link('https://github.com/codepulse-oss/CodePulse', 'GitHub', 'GitHub', 'github'),
      link('https://codepulse-oss.github.io/CodePulse/', 'Website', 'الموقع', 'external'),
    ],
  },
  {
    id: 'project-dealership', world: 'showcase', chapter: '1-4', x: 3740, icon: 'car', accent: '#DCC08A',
    title: both('Car Dealership Platform', 'منصة معرض السيارات'),
    meta: both('Freelance Full-Stack · Apr 2026', 'تطوير متكامل مستقل · أبريل ٢٠٢٦'),
    chips: [chip('Showroom', 'صالة عرض'), chip('Inventory & Sales', 'مخزون ومبيعات')],
    lines: [both('Public showroom web app plus internal pricing & ops suite.', 'صالة عرض عامة مع نظام داخلي للتسعير والمخزون والمبيعات.')],
  },
  {
    id: 'project-github', world: 'showcase', chapter: '1-4', x: 5040, icon: 'github', accent: '#A9E3EA',
    title: both('More Builds on GitHub', 'المزيد على GitHub'),
    meta: both('Open Source · Ongoing', 'مفتوح المصدر · مستمر'),
    chips: [chip('Tools & AI', 'أدوات وذكاء'), chip('Experiments', 'تجارب')],
    lines: [both('The build never stops — explore repos & works in progress.', 'البناء لا يتوقف — استكشف المستودعات والأعمال الجارية.')],
    links: [link('https://github.com/ymorningstar', 'Browse GitHub', 'تصفح GitHub', 'github')],
  },

  // ---- WORLD 1-5: BEYOND THE CODE ------------------------------------------
  {
    id: 'beyond-violin', world: 'beyond', chapter: '1-5', x: 1040, icon: 'music', accent: '#F3D39A',
    title: both('Violin & Music', 'الكمان والموسيقى'),
    meta: both('Stand Still to Hear the Notes', 'توقف هنا لترتفع النغمات'),
    lines: [both('Some ideas arrive in code. Others arrive as music.', 'بعض الأفكار تأتي شيفرة، وبعضها يأتي لحنًا.')],
  },
  {
    id: 'beyond-cinema', world: 'beyond', chapter: '1-5', x: 1980, icon: 'film', accent: '#F4C987',
    title: both('4,000+ Films', 'أكثر من ٤٠٠٠ فيلم'),
    meta: both('Creative Media · 2021 – Present', 'إعلام إبداعي · ٢٠٢١ – الآن'),
    chips: [chip('Premiere · DaVinci · AE', 'Premiere · DaVinci · AE'), chip('Blender · Maya · Figma', 'Blender · Maya · Figma')],
    lines: [both('Stories studied frame by frame, crafted with cinema tools.', 'حكايات تُدرس لقطة بلقطة وتُصاغ بأدوات السينما.')],
  },
  {
    id: 'beyond-design', world: 'beyond', chapter: '1-5', x: 2940, icon: 'camera', accent: '#E7C083',
    title: both('3D, Design & Photo', 'تصميم ثلاثي الأبعاد وصورة'),
    meta: both('Visual Production · 2021 – Present', 'إنتاج بصري · ٢٠٢١ – الآن'),
    chips: [chip('Blender · Maya · AutoCAD', 'Blender · Maya · AutoCAD')],
    lines: [both('Photoshop, Illustrator & Figma — giving form to imagination.', 'Photoshop وIllustrator وFigma — تجسيد للخيال.')],
  },
  {
    id: 'beyond-books', world: 'beyond', chapter: '1-5', x: 3480, icon: 'book', accent: '#E9D39C',
    title: both('Books & Philosophy', 'الكتب والفلسفة'),
    meta: both('Better Questions, Deeper Craft', 'أسئلة أعمق، وحِرفة أصدق'),
    lines: [both('Reading across philosophy & literature keeps curiosity alive.', 'القراءة في الفلسفة والأدب تُبقي الفضول حيًّا.')],
  },
  {
    id: 'beyond-cars', world: 'beyond', chapter: '1-5', x: 4820, icon: 'car', accent: '#E8B980',
    title: both('The Dream Garage', 'مرآب الأحلام'),
    meta: both('Three Machines, Three Eras', 'ثلاث سيارات، وثلاث حقب'),
    lines: [both('2020 BMW i8 Roadster · 1959 Impala 283 · 1962 Catalina.', 'BMW i8 ٢٠٢٠ · Impala 283 ١٩٥٩ · Catalina ١٩٦٢.')],
  },
  {
    id: 'beyond-chess-rating', world: 'beyond', chapter: '1-5', x: 5740, icon: 'chess', accent: '#F0D083',
    title: both('Chess Monument', 'نصب الشطرنج'),
    meta: both('2300 Rapid · 2490 Bullet · Top 0.1%', '٢٣٠٠ رابيد · ٢٤٩٠ بولت · أفضل ٠٫١٪'),
    lines: [both('A quiet board and a hidden knight waiting in the ivy.', 'رقعة هادئة وحصان ذهبي مخفي بين أوراق اللبلاب.')],
  },
];

const byWorld = new Map<WorldId, Exhibit[]>();
for (const exhibit of exhibits) {
  const list = byWorld.get(exhibit.world) ?? [];
  list.push(exhibit);
  byWorld.set(exhibit.world, list);
}

/** Finds the single exhibit closest to the player, with a wide readable window. */
export function exhibitAt(world: WorldId, playerX: number): Exhibit | null {
  const list = byWorld.get(world);
  if (!list) return null;
  let winner: Exhibit | null = null;
  let best = Infinity;
  for (const exhibit of list) {
    const ahead = exhibit.x - playerX;
    if (ahead < -210 || ahead > 310) continue;
    const distance = Math.abs(ahead);
    if (distance < best) { best = distance; winner = exhibit; }
  }
  return winner;
}
