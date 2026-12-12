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

/** Proximity windows, not click targets. The banner reveals while holding Right. */
export const exhibits: readonly Exhibit[] = [
  {
    id: 'origin-identity', world: 'origin', chapter: '1-1', x: 980, icon: 'compass', accent: '#F4CE87',
    title: both('Youssif Abdelfattah', 'يوسف عبد الفتاح'),
    meta: both('Youssif Morningstar · Cairo, Egypt', 'يوسف مورنينغستار · القاهرة، مصر'),
    chips: [chip('Founder', 'مؤسس'), chip('AI · Full-Stack · Security', 'ذكاء اصطناعي · تطوير · أمن')],
    lines: [both('A builder driven by curiosity, precision, and a deep love for humanity and life.', 'صانع يحركه الفضول والدقة وحب عميق للإنسان والحياة.')],
  },
  {
    id: 'origin-story', world: 'origin', chapter: '1-1', x: 1370, icon: 'spark', accent: '#FFE4A3',
    title: both('Curiosity into craft', 'من الفضول إلى الحِرفة'),
    meta: both('Better questions, carefully built answers', 'أسئلة أفضل، وإجابات مبنية بعناية'),
    chips: [chip('Systems thinker', 'تفكير منظومي'), chip('Builder', 'صانع')],
    lines: [both('Creating real systems from zero, with engineering precision and a human point of view.', 'بناء أنظمة حقيقية من الصفر بدقة هندسية ومنظور إنساني.')],
  },
  {
    id: 'origin-status', world: 'origin', chapter: '1-1', x: 1780, icon: 'globe', accent: '#B8E0FF',
    title: both('Open to global remote roles', 'متاح لأدوار عن بُعد حول العالم'),
    meta: both('Select builds · Worldwide', 'مشاريع مختارة · حول العالم'),
    chips: [chip('Remote', 'عن بُعد'), chip('Available', 'متاح')],
    lines: [both('Product engineering, AI systems, and full-stack work with teams that care about the details.', 'هندسة منتجات وأنظمة ذكاء اصطناعي وتطوير متكامل مع فرق تهتم بالتفاصيل.')],
  },
  {
    id: 'origin-languages', world: 'origin', chapter: '1-1', x: 2180, icon: 'globe', accent: '#F5D694',
    title: both('Four languages', 'أربع لغات'),
    meta: both('Every culture is another way to listen', 'كل ثقافة طريقة أخرى للإنصات'),
    chips: [chip('AR · Native', 'العربية · أم'), chip('EN · Native', 'الإنجليزية · أم'), chip('ES · B1', 'الإسبانية · B1'), chip('DE · B1', 'الألمانية · B1')],
    lines: [both('Arabic, English, Spanish, and German — four lenses on the same world.', 'العربية والإنجليزية والإسبانية والألمانية — أربع عدسات للعالم نفسه.')],
  },
  {
    id: 'origin-business', world: 'origin', chapter: '1-1', x: 2580, icon: 'file', accent: '#FFD88A',
    title: both('Founder mindset', 'عقلية المؤسس'),
    meta: both('B.Sc. Business Information Systems', 'بكالوريوس نظم معلومات الأعمال'),
    chips: [chip('Helwan University', 'جامعة حلوان'), chip('Sep 2023 – Sep 2027', 'سبتمبر ٢٠٢٣ – سبتمبر ٢٠٢٧'), chip('Expected', 'متوقع')],
    lines: [both('Product strategy, e-commerce architecture, and real platforms shipped from zero.', 'استراتيجية المنتج وهندسة التجارة الإلكترونية ومنصات حقيقية أُطلقت من الصفر.')],
  },

  {
    id: 'engine-ai', world: 'engine-room', chapter: '1-2', x: 850, icon: 'spark', accent: '#F8C66A',
    title: both('AI & formal proofs', 'الذكاء الاصطناعي والبراهين'),
    meta: both('Data · Vision · Verification', 'بيانات · رؤية · تحقق'),
    chips: [chip('Python', 'Python'), chip('PyTorch', 'PyTorch'), chip('LLMs', 'نماذج لغوية'), chip('RAG', 'RAG')],
    lines: [both('Models that see, read, retrieve, and reason — built to be inspected.', 'نماذج ترى وتقرأ وتستدعي وتستنتج، ومبنية كي يمكن فحصها.')],
  },
  {
    id: 'engine-reasoning', world: 'engine-room', chapter: '1-2', x: 1250, icon: 'terminal', accent: '#7CDCE0',
    title: both('Reasoning you can inspect', 'استدلال يمكنك فحصه'),
    meta: both('AST analysis · Z3 SMT proofs', 'تحليل AST · براهين Z3 SMT'),
    chips: [chip('AST', 'AST'), chip('Z3 SMT', 'Z3 SMT'), chip('0 CVEs', 'صفر ثغرات')],
    lines: [both('Formal evidence beneath the answer, not just a confident sentence.', 'دليل صوري تحت الإجابة، لا مجرد جملة واثقة.')],
  },
  {
    id: 'engine-fullstack', world: 'engine-room', chapter: '1-2', x: 1650, icon: 'code', accent: '#84E1DE',
    title: both('Full-stack & cloud', 'التطوير المتكامل والسحابة'),
    meta: both('From interface to infrastructure', 'من الواجهة إلى البنية التحتية'),
    chips: [chip('Next.js', 'Next.js'), chip('React', 'React'), chip('Node.js', 'Node.js'), chip('Supabase', 'Supabase')],
    lines: [both('Fast interfaces, dependable APIs, and the plumbing that keeps them alive.', 'واجهات سريعة وواجهات برمجية موثوقة والبنية التي تحفظ استمرارها.')],
  },
  {
    id: 'engine-experience', world: 'engine-room', chapter: '1-2', x: 2050, icon: 'tower', accent: '#F7D18C',
    title: both('Founder · Creator · Engineer', 'مؤسس · صانع · مهندس'),
    meta: both('Three roles, one standard of care', 'ثلاثة أدوار ومعيار واحد للعناية'),
    chips: [chip('Voidex AI', 'Voidex AI'), chip('CodePulse', 'CodePulse'), chip('Freelance', 'مستقل')],
    lines: [both('Voidex AI, open-source CodePulse, and a production dealership platform.', 'Voidex AI وCodePulse مفتوح المصدر ومنصة معرض سيارات إنتاجية.')],
  },
  {
    id: 'engine-shipping', world: 'engine-room', chapter: '1-2', x: 2450, icon: 'external', accent: '#F5C46F',
    title: both('Built to ship', 'مبني ليُطلق'),
    meta: both('DevOps with a security reflex', 'ديف أوبس بحسّ أمني'),
    chips: [chip('Docker', 'Docker'), chip('CI/CD', 'CI/CD'), chip('Vercel', 'Vercel')],
    lines: [both('Docker, GitHub Actions, Release Please, and Vercel — the last mile, finished.', 'Docker وGitHub Actions وRelease Please وVercel — الميل الأخير مكتمل.')],
  },

  {
    id: 'security-offense', world: 'underground', chapter: '1-3', x: 820, icon: 'shield', accent: '#F8A4A4',
    title: both('Offense + defense', 'هجوم + دفاع'),
    meta: both('Two halves of one security craft', 'نصفان لحرفة أمنية واحدة'),
    chips: [chip('Red Team', 'الفريق الأحمر'), chip('Blue Team', 'الفريق الأزرق'), chip('Purple Team', 'الفريق البنفسجي')],
    lines: [both('Think like the attacker. Build like the person who has to sleep well afterward.', 'فكّر كمهاجم، وابنِ كمن يجب أن ينام مطمئنًا بعدها.')],
  },
  {
    id: 'security-appsec', world: 'underground', chapter: '1-3', x: 1250, icon: 'terminal', accent: '#8CE8BD',
    title: both('Proactive AppSec', 'أمن تطبيقات استباقي'),
    meta: both('Find the flaw before it finds you', 'اكتشف الخلل قبل أن يكتشفك'),
    chips: [chip('OWASP', 'OWASP'), chip('Pentesting', 'اختبار اختراق'), chip('Hardening', 'تحصين')],
    lines: [both('Assessment, secure design, and system hardening that holds under pressure.', 'تقييم وتصميم آمن وتحصين يصمد تحت الضغط.')],
  },
  {
    id: 'security-linux', world: 'underground', chapter: '1-3', x: 1680, icon: 'terminal', accent: '#6FE3AD',
    title: both('Linux fluency', 'إتقان لينكس'),
    meta: both('Five distributions, one command line', 'خمس توزيعات وسطر أوامر واحد'),
    chips: [chip('Fedora', 'Fedora'), chip('Kali', 'Kali'), chip('Ubuntu', 'Ubuntu'), chip('Parrot OS', 'Parrot OS'), chip('RHEL', 'RHEL')],
    lines: [both('Administration, scripting, and relentless curiosity across the stack.', 'إدارة ونصوص برمجية وفضول لا يتوقف عبر المنظومة.')],
  },
  {
    id: 'security-credentials', world: 'underground', chapter: '1-3', x: 2110, icon: 'file', accent: '#FFDC8D',
    title: both('Advanced credentials', 'اعتمادات متقدمة'),
    meta: both('Selected advanced and university-level learning', 'محطات تعلّم متقدمة وجامعية مختارة'),
    chips: [chip('DeepLearning.AI LLMs', 'DeepLearning.AI LLMs'), chip('Stanford ML', 'Stanford ML'), chip('MIT 6.S191', 'MIT 6.S191'), chip('Hugging Face Agents', 'Hugging Face Agents'), chip('PortSwigger WSA', 'PortSwigger WSA')],
    lines: [both('Red Hat RHEL · Full Stack Open · YC Startup School · Wharton · Helwan BIS', 'Red Hat RHEL · Full Stack Open · YC Startup School · Wharton · حلوان BIS')],
  },
  {
    id: 'security-purple', world: 'underground', chapter: '1-3', x: 2540, icon: 'shield', accent: '#77E7B2',
    title: both('The purple view', 'الرؤية البنفسجية'),
    meta: both('Curiosity on offense, responsibility on defense', 'فضول في الهجوم ومسؤولية في الدفاع'),
    chips: [chip('Offense', 'هجوم'), chip('Defense', 'دفاع'), chip('Automation', 'أتمتة')],
    lines: [both('Security as a whole system, not a checklist at the end.', 'الأمن كمنظومة كاملة، لا قائمة تحقق في النهاية.')],
  },

  {
    id: 'project-voidex', world: 'showcase', chapter: '1-4', x: 700, icon: 'project', accent: '#F3C96F',
    title: both('Voidex AI', 'Voidex AI'),
    meta: both('Founder & Lead Engineer · May 2026 – Present', 'مؤسس وكبير مهندسين · مايو ٢٠٢٦ – الآن'),
    chips: [chip('0% commission', '٠٪ عمولة'), chip('150+ merchants', '+١٥٠ تاجرًا')],
    lines: [both('Smart digital commerce with automated delivery, buyer watermarks, and passkey security.', 'تجارة رقمية ذكية بتسليم آلي وعلامات مائية للمشتري وأمان بمفاتيح المرور.')],
    links: [link('https://voidex-ai.com', 'Visit Voidex', 'زيارة Voidex', 'external')],
  },
  {
    id: 'project-codepulse', world: 'showcase', chapter: '1-4', x: 1120, icon: 'terminal', accent: '#8EE6F0',
    title: both('CodePulse v3.3.2', 'CodePulse v3.3.2'),
    meta: both('Creator & Maintainer · Open Source', 'صانع ومشرف · مفتوح المصدر'),
    chips: [chip('2,000+ downloads', '+٢٠٠٠ تنزيل'), chip('98.7% F1', 'F1 ٩٨٫٧٪'), chip('Z3 SMT', 'Z3 SMT'), chip('52 MCP tools', '٥٢ أداة MCP')],
    lines: [both('Local-first code intelligence, formal proofs, and zero production CVEs.', 'ذكاء برمجي محلي وبراهين صورية وصفر ثغرات إنتاجية.')],
    links: [link('https://github.com/codepulse-oss/CodePulse', 'View repository', 'عرض المستودع', 'github')],
  },
  {
    id: 'project-dealership', world: 'showcase', chapter: '1-4', x: 1540, icon: 'car', accent: '#DCC08A',
    title: both('Automotive dealership', 'معرض السيارات'),
    meta: both('Freelance Full-Stack · Apr 2026', 'تطوير متكامل مستقل · أبريل ٢٠٢٦'),
    chips: [chip('Public showroom', 'صالة عرض عامة'), chip('Inventory', 'مخزون'), chip('Sales', 'مبيعات')],
    lines: [both('A production showroom plus internal pricing and sales operations.', 'صالة عرض إنتاجية مع تسعير وعمليات مبيعات داخلية.')],
  },
  {
    id: 'project-github', world: 'showcase', chapter: '1-4', x: 1960, icon: 'github', accent: '#A9E3EA',
    title: both('More builds incoming', 'المزيد من الأعمال قادمة'),
    meta: both('The work never really stops', 'العمل لا يتوقف فعلًا'),
    chips: [chip('Open source', 'مفتوح المصدر'), chip('Experiments', 'تجارب')],
    lines: [both('New tools and works in progress live on GitHub.', 'أدوات جديدة وأعمال قيد التقدم تنتظرك على GitHub.')],
    links: [link('https://github.com/ymorningstar', 'Browse GitHub', 'تصفح GitHub', 'github')],
  },

  {
    id: 'beyond-violin', world: 'beyond', chapter: '1-5', x: 800, icon: 'music', accent: '#F3D39A',
    title: both('A different language', 'لغة أخرى'),
    meta: both('Violin · Idle hands, listening mind', 'كمان · يدان هادئتان وعقل ينصت'),
    chips: [chip('Violin', 'كمان'), chip('Music', 'موسيقى')],
    lines: [both('Some ideas arrive in code. Others arrive as music.', 'بعض الأفكار تأتي شيفرة، وبعضها يأتي موسيقى.')],
  },
  {
    id: 'beyond-cinema', world: 'beyond', chapter: '1-5', x: 1200, icon: 'film', accent: '#F4C987',
    title: both('4,000+ films', 'أكثر من ٤٠٠٠ فيلم'),
    meta: both('Creative Media · 2021 – Present', 'إعلام إبداعي · ٢٠٢١ – الآن'),
    chips: [chip('Premiere', 'Premiere'), chip('DaVinci', 'DaVinci'), chip('After Effects', 'After Effects')],
    lines: [both('Stories studied frame by frame, then edited into something new.', 'حكايات تُدرس لقطة بلقطة، ثم تُحرَّر إلى شيء جديد.')],
  },
  {
    id: 'beyond-design', world: 'beyond', chapter: '1-5', x: 1600, icon: 'camera', accent: '#E7C083',
    title: both('Imagination needs tools', 'للخيال أدواته'),
    meta: both('3D, Design & Photo', 'تصميم ثلاثي الأبعاد وصورة'),
    chips: [chip('Blender', 'Blender'), chip('Maya', 'Maya'), chip('AutoCAD', 'AutoCAD'), chip('Figma', 'Figma')],
    lines: [both('Blender, Maya, Adobe, and Figma — a visual idea made physical.', 'Blender وMaya وAdobe وFigma — فكرة بصرية تكتسب حضورًا ماديًا.')],
  },
  {
    id: 'beyond-books', world: 'beyond', chapter: '1-5', x: 2000, icon: 'book', accent: '#E9D39C',
    title: both('Books & philosophy', 'كتب وفلسفة'),
    meta: both('Better questions, not just faster answers', 'أسئلة أفضل، لا إجابات أسرع فحسب'),
    chips: [chip('Books', 'كتب'), chip('Philosophy', 'فلسفة')],
    lines: [both('The reading list keeps growing. That is the point.', 'قائمة القراءة تكبر باستمرار، وهذا هو المقصود.')],
  },
  {
    id: 'beyond-cars', world: 'beyond', chapter: '1-5', x: 2420, icon: 'car', accent: '#E8B980',
    title: both('The dream garage', 'مرآب الأحلام'),
    meta: both('Three machines, three ideas of beauty', 'ثلاث سيارات وثلاث رؤى للجمال'),
    chips: [chip('2020 BMW i8', 'BMW i8 ٢٠٢٠'), chip('1959 Impala 283', 'Impala 283 ١٩٥٩'), chip('1962 Catalina', 'Catalina ١٩٦٢')],
    lines: [both('Copper roadster, black hardtop, black convertible. Parked where they belong.', 'رودستر نحاسية وهاردتوب سوداء وكونفرتبل سوداء، في مكانها الصحيح.')],
  },
  {
    id: 'beyond-chess-rating', world: 'beyond', chapter: '1-5', x: 2860, icon: 'chess', accent: '#F0D083',
    title: both('One more game', 'مباراة أخيرة'),
    meta: both('2300 Rapid · 2490 Bullet', '٢٣٠٠ رابيد · ٢٤٩٠ بولت'),
    chips: [chip('Top 0.1%', 'أفضل ٠٫١٪'), chip('Two ratings', 'تصنيفان')],
    lines: [both('A quiet board, a forcing line, and a hidden invitation in the ivy.', 'رقعة هادئة وخط قسري ودعوة مخفية بين اللبلاب.')],
  },
  {
    id: 'beyond-finale', world: 'beyond', chapter: '1-5', x: 3220, icon: 'spark', accent: '#FFE2A8',
    title: both('LIV UR LYF', 'عِش حياتك'),
    meta: both('Course clear · The last light over the ridge', 'اكتملت المرحلة · آخر ضوء فوق الحافة'),
    chips: [chip('Build with care', 'ابنِ بعناية'), chip('Keep the wonder', 'احتفظ بالدهشة')],
    lines: [both('The flagpole is close. Go make something that matters.', 'سارية العلم قريبة. اذهب واصنع شيئًا له معنى.')],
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
