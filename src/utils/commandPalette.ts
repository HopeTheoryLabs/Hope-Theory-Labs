export type Lang = 'en' | 'bn';

export type CommandGroup = 'navigate' | 'tools' | 'work' | 'actions';

export interface CommandItem {
  id: string;
  group: CommandGroup;
  label: { en: string; bn: string };
  hint: { en: string; bn: string };
  keywords: string[];
  shortcut?: string;
  action:
    | { type: 'navigate'; href: string }
    | { type: 'toggle-lang' }
    | { type: 'toggle-currency' }
    | { type: 'toggle-sound' }
    | { type: 'external'; href: string };
}

export const COMMAND_ITEMS: readonly CommandItem[] = [
  {
    id: 'nav-home',
    group: 'navigate',
    label: { en: 'Home', bn: 'হোম' },
    hint: { en: 'Overview & narrative', bn: 'মূল পাতা' },
    keywords: ['home', 'top', 'start', 'main', 'হোম'],
    shortcut: 'G H',
    action: { type: 'navigate', href: '/' },
  },
  {
    id: 'nav-services',
    group: 'navigate',
    label: { en: 'Services & Capabilities', bn: 'সেবাসমূহ ও সক্ষমতা' },
    hint: { en: 'FDE, AI integration, custom software', bn: 'এফডিই, এআই ইন্টিগ্রেশন, সফটওয়্যার' },
    keywords: ['services', 'fde', 'ai', 'engineering', 'audit', 'সেবা'],
    shortcut: 'G S',
    action: { type: 'navigate', href: '/services' },
  },
  {
    id: 'nav-approach',
    group: 'navigate',
    label: { en: 'Approach & Living Flow', bn: 'কাজের পদ্ধতি ও লিভিং ফ্লো' },
    hint: { en: 'Stage I, Stage II, 5-step process', bn: 'ধাপ ১, ধাপ ২ ও ৫-ধাপ প্রক্রিয়া' },
    keywords: ['approach', 'method', 'how', 'flow', 'process', 'পদ্ধতি'],
    action: { type: 'navigate', href: '/approach' },
  },
  {
    id: 'nav-work',
    group: 'navigate',
    label: { en: 'Work & Case Studies', bn: 'কাজ ও কেস স্টাডি' },
    hint: { en: '4 studio builds, labelled honestly', bn: '৪টি স্টুডিও কাজ' },
    keywords: ['work', 'portfolio', 'cases', 'projects', 'কাজ'],
    shortcut: 'G W',
    action: { type: 'navigate', href: '/work' },
  },
  {
    id: 'nav-pricing',
    group: 'navigate',
    label: { en: 'Pricing & Website Packages', bn: 'মূল্য ও ওয়েবসাইট প্যাকেজ' },
    hint: { en: 'Fixed taka tiers & milestone calculator', bn: 'টাকা প্যাকেজ ও মাইলস্টোন হিসাব' },
    keywords: ['pricing', 'taka', 'cost', 'starter', 'counter', 'showroom', 'মূল্য'],
    shortcut: 'G P',
    action: { type: 'navigate', href: '/pricing' },
  },
  {
    id: 'nav-blog',
    group: 'navigate',
    label: { en: 'Studio Journal', bn: 'স্টুডিও জার্নাল' },
    hint: { en: 'Engineering & AI essays', bn: 'ইঞ্জিনিয়ারিং ও এআই প্রবন্ধ' },
    keywords: ['blog', 'journal', 'essays', 'writing', 'জার্নাল'],
    action: { type: 'navigate', href: '/blog' },
  },
  {
    id: 'nav-about',
    group: 'navigate',
    label: { en: 'About Hope Theory Labs', bn: 'স্টুডিও সম্পর্কে' },
    hint: { en: 'Dhaka studio & founder', bn: 'ঢাকা স্টুডিও ও প্রতিষ্ঠাতা' },
    keywords: ['about', 'founder', 'dhaka', 'team', 'সম্পর্কে'],
    action: { type: 'navigate', href: '/about' },
  },
  {
    id: 'nav-contact',
    group: 'navigate',
    label: { en: 'Contact & Project Brief', bn: 'যোগাযোগ ও প্রজেক্ট ব্রিফ' },
    hint: { en: 'Send scope or start WhatsApp', bn: 'প্রজেক্ট ব্রিফ পাঠান' },
    keywords: ['contact', 'brief', 'email', 'hire', 'যোগাযোগ'],
    shortcut: 'G C',
    action: { type: 'navigate', href: '/contact' },
  },
  {
    id: 'nav-studio',
    group: 'navigate',
    label: { en: 'Studio Leads & Briefs Dashboard', bn: 'স্টুডিও লিডস ও ব্রিফ ড্যাশবোর্ড' },
    hint: { en: 'Authenticated workspace & client briefs', bn: 'লগইন ওয়ার্কস্পেস ও প্রজেক্ট ব্রিফ' },
    keywords: ['studio', 'dashboard', 'leads', 'briefs', 'admin', 'login', 'ড্যাশবোর্ড', 'স্টুডিও'],
    shortcut: 'G D',
    action: { type: 'navigate', href: '/studio' },
  },
  {
    id: 'tool-sandbox',
    group: 'tools',
    label: { en: 'Live AI Workflow Sandbox', bn: 'লাইভ AI ওয়ার্কফ্লো স্যান্ডবক্স' },
    hint: { en: 'Test human-in-the-loop extraction', bn: 'মানব-অনুমোদিত এক্সট্র্যাকশন পরীক্ষা করুন' },
    keywords: ['sandbox', 'workflow', 'gemini', 'po', 'challan', 'demo', 'স্যান্ডবক্স'],
    action: { type: 'navigate', href: '/#workflow-sandbox' },
  },
  {
    id: 'tool-scope',
    group: 'tools',
    label: { en: 'Project Scope & Timeline Builder', bn: 'প্রজেক্ট স্কোপ ও টাইমলাইন বিল্ডার' },
    hint: { en: 'Sprint roadmap & BDT/USD estimate', bn: 'স্প্রিন্ট রোডম্যাপ ও বাজেট হিসাব' },
    keywords: ['scope', 'timeline', 'builder', 'sprint', 'roadmap', 'budget', 'usd', 'স্কোপ', 'রোডম্যাপ'],
    action: { type: 'navigate', href: '/pricing#scope-builder' },
  },
  {
    id: 'tool-roi',
    group: 'tools',
    label: { en: 'Dhaka AI ROI Calculator', bn: 'ঢাকা AI ROI ক্যালকুলেটর' },
    hint: { en: 'Estimate annual hours & BDT/USD saved', bn: 'বার্ষিক সময় ও অর্থ সাশ্রয় হিসাব' },
    keywords: ['roi', 'calculator', 'savings', 'bdt', 'usd', 'workspace', 'ক্যালকুলেটর'],
    action: { type: 'navigate', href: '/#roi-calculator' },
  },
  {
    id: 'tool-faq',
    group: 'tools',
    label: { en: 'Pricing & Delivery FAQ', bn: 'সাধারণ প্রশ্নোত্তর (FAQ)' },
    hint: { en: 'Timelines, code ownership, scopes', bn: 'সময়সীমা, কোড মালিকানা ও স্কোপ' },
    keywords: ['faq', 'questions', 'timelines', 'ownership', 'প্রশ্ন'],
    action: { type: 'navigate', href: '/#faq' },
  },
  {
    id: 'work-shonchoy',
    group: 'work',
    label: { en: 'Shonchoy (সঞ্চয়) — Interactive Demo', bn: 'সঞ্চয় — ইন্টারেক্টিভ ডেমো' },
    hint: { en: 'Bangla-first shop billing & dues', bn: 'বাংলা-প্রথম বিলিং ও বাকি খাতা' },
    keywords: ['shonchoy', 'pos', 'billing', 'baki', 'retail', 'সঞ্চয়'],
    action: { type: 'navigate', href: '/work/shonchoy' },
  },
  {
    id: 'work-rollers',
    group: 'work',
    label: { en: 'Rollers Republic — Phone Cart', bn: 'রোলার্স রিপাবলিক — ফোন কার্ট' },
    hint: { en: 'Concept storefront with WhatsApp COD', bn: 'হোয়াটসঅ্যাপ সিওডি স্টোরফ্রন্ট' },
    keywords: ['rollers', 'republic', 'storefront', 'whatsapp', 'phone'],
    action: { type: 'navigate', href: '/work/rollers-republic' },
  },
  {
    id: 'work-emberfall',
    group: 'work',
    label: { en: 'EMBERFALL — Browser Arcade Game', bn: 'EMBERFALL — ব্রাউজার গেম' },
    hint: { en: 'Offline PWA HTML5 space shooter', bn: 'অফলাইন পিডব্লিউএ স্পেস শুটার' },
    keywords: ['emberfall', 'game', 'arcade', 'pwa', 'canvas'],
    action: { type: 'navigate', href: '/work/emberfall' },
  },
  {
    id: 'action-lang',
    group: 'actions',
    label: { en: 'Switch Language (EN ↔ বাংলা)', bn: 'ভাষা পরিবর্তন করুন (বাংলা ↔ EN)' },
    hint: { en: 'Toggle English and Bangla', bn: 'ইংরেজি ও বাংলা পরিবর্তন' },
    keywords: ['language', 'bangla', 'bengali', 'english', 'bn', 'en', 'বাংলা', 'ভাষা'],
    shortcut: 'L',
    action: { type: 'toggle-lang' },
  },
  {
    id: 'action-currency',
    group: 'actions',
    label: { en: 'Switch Currency (৳ BDT ↔ $ USD)', bn: 'মুদ্রা পরিবর্তন করুন (৳ BDT ↔ $ USD)' },
    hint: { en: 'Toggle Dhaka Taka and USD estimates', bn: 'টাকা এবং ডলারে হিসাব দেখুন' },
    keywords: ['currency', 'bdt', 'usd', 'taka', 'dollar', 'টাকা', 'ডলার'],
    shortcut: '$',
    action: { type: 'toggle-currency' },
  },
  {
    id: 'action-sound',
    group: 'actions',
    label: { en: 'Toggle UI Sound Effects (Mute / Unmute)', bn: 'UI সাউন্ড চালু / মিউট করুন' },
    hint: { en: 'Control subtle Web Audio feedback', bn: 'হালকা অডিও ফিডব্যাক নিয়ন্ত্রণ' },
    keywords: ['sound', 'audio', 'mute', 'unmute', 'chime', 'সাউন্ড', 'মিউট'],
    shortcut: 'M',
    action: { type: 'toggle-sound' },
  },
  {
    id: 'action-whatsapp',
    group: 'actions',
    label: { en: 'Discuss a Project on WhatsApp', bn: 'হোয়াটসঅ্যাপে প্রজেক্ট নিয়ে কথা বলুন' },
    hint: { en: 'Direct line to Dhaka studio', bn: 'ঢাকা স্টুডিওতে সরাসরি মেসেজ' },
    keywords: ['whatsapp', 'chat', 'call', 'discuss', 'হোয়াটসঅ্যাপ'],
    action: {
      type: 'external',
      href: "https://wa.me/8801718463471?text=Hi%20Hope%20Theory%20Labs%2C%20I'd%20like%20to%20discuss%20a%20project.",
    },
  },
];

export function filterCommands(query: string, lang: Lang, items: readonly CommandItem[] = COMMAND_ITEMS): CommandItem[] {
  const normalized = query.trim().toLowerCase();
  if (!normalized) return [...items];

  const terms = normalized.split(/\s+/).filter(Boolean);
  return items.filter((item) => {
    const haystack = [
      item.label.en,
      item.label.bn,
      item.hint.en,
      item.hint.bn,
      item.label[lang],
      ...item.keywords,
    ]
      .join(' ')
      .toLowerCase();
    return terms.every((term) => haystack.includes(term));
  });
}

export function stepCommandIndex(currentIndex: number, delta: number, total: number): number {
  if (total <= 0) return 0;
  return ((currentIndex + delta) % total + total) % total;
}

export function shouldTriggerPaletteShortcut(e: {
  key: string;
  metaKey: boolean;
  ctrlKey: boolean;
  altKey: boolean;
  targetTag?: string;
  isContentEditable?: boolean;
}): boolean {
  const key = e.key.toLowerCase();
  if ((e.metaKey || e.ctrlKey) && !e.altKey && key === 'k') {
    return true;
  }
  const tag = (e.targetTag ?? '').toUpperCase();
  const isTypingTarget =
    e.isContentEditable === true || tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';
  if (!e.metaKey && !e.ctrlKey && !e.altKey && key === '/' && !isTypingTarget) {
    return true;
  }
  return false;
}
