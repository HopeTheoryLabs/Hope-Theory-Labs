import { en } from '../../content/en';
import { whatsappLink } from '../../content/types';

export const EMAIL = en.contact.email;
export const WHATSAPP = whatsappLink;
export const WHATSAPP_DISPLAY = en.contact.phone.replace(/^WhatsApp\s+/, '');

const website = en.services.packages;
const pillars = en.services.pillars;

/** The approved package ladder, read straight from the pricing block. */
export const PACKAGES = `${en.pricing.tiers
  .map((tier) => `${tier.name} ${tier.price}`)
  .join(', ')}. ${en.pricing.payment} ${en.pricing.scopeNote}`;

export const FACTS = {
  studio: `${en.about.heading} ${en.about.text} ${en.about.founder.name}: ${en.about.founder.role}.`,
  website: `${website.title}: ${website.description} ${website.note}`,
  services: pillars.map((item) => `${item.title}: ${item.summary}`).join(' '),
  customQuote: en.services.customNote,
  scopeNote: en.pricing.scopeNote,
  pricing: en.pricing.intro,
  packages: PACKAGES,
  whatYouGet: en.whatYouGet.items.join(', '),
  steps: en.howItWorks.steps
    .map((step, index) => `${index + 1}. ${step.label}: ${step.description}`)
    .join(' '),
  work: `${en.work.heading} ${en.work.intro}`,
  verba:
    'Verba is Hope Theory Labs’ live voice interpreter for hospitality and tourism teams (hotels, guesthouses, tour operators). It supports 19 languages, 5 UI locales including Bangla and Arabic RTL, Face-to-Face Counter Mode, Full-Screen Show Card, and 67 offline phrases. Live at https://verba-htl.vercel.app/ and detailed at /verba. Early pilot Starter Pack is $10 USD (local Bangladesh payment confirmed on demo).',
  concept: `${en.work.heading} ${en.work.intro}`,
  stages: `${en.story.methodText} ${en.story.shiftText}`,
  flow: en.story.flowItems.map((item) => `${item.title}: ${item.text}`).join('; '),
  contact: `WhatsApp ${WHATSAPP_DISPLAY}, email ${EMAIL}`,
} as const;

export const FACTS_LINES: readonly string[] = [
  `Studio: ${FACTS.studio}`,
  `Verba: ${FACTS.verba}`,
  `Websites: ${FACTS.website}`,
  `What a website includes: ${FACTS.whatYouGet}`,
  `Price: ${FACTS.pricing}`,
  `Packages: ${FACTS.packages}`,
  `Scope: ${FACTS.scopeNote}`,
  `Services: ${FACTS.services}`,
  `Custom work pricing: ${FACTS.customQuote}`,
  `How we work: ${FACTS.steps}`,
  `Examples: ${FACTS.concept}`,
  `The approach: ${FACTS.stages}`,
  `The living platform: ${FACTS.flow}`,
  `Contact: ${FACTS.contact}`,
];

const PRICE_PATTERNS: readonly RegExp[] = [
  /৳\s?[\d,]+/g,
  /[\d][\d,]{2,}\s*(?:taka|tk|bdt)\b/gi,
  /\b(?:taka|tk|bdt)\s*[\d][\d,]{2,}/gi,
];

interface PriceHit {
  raw: string;
  digits: string;
}

function priceHits(text: string): PriceHit[] {
  const hits: PriceHit[] = [];
  for (const pattern of PRICE_PATTERNS) {
    for (const match of text.matchAll(pattern)) {
      const digits = match[0].replace(/[^\d]/g, '');
      if (digits) hits.push({ raw: match[0].trim(), digits });
    }
  }
  return hits;
}

export const ALLOWED_PRICES: ReadonlySet<string> = new Set(
  FACTS_LINES.flatMap((line) => priceHits(line)).map((hit) => hit.digits),
);

export function unknownPrice(text: string): string | null {
  for (const hit of priceHits(text)) {
    if (!ALLOWED_PRICES.has(hit.digits)) return hit.raw;
  }
  return null;
}

const FORBIDDEN_DISCOUNT_OUTPUT_PATTERNS: readonly RegExp[] = [
  /\bdiscounts?\b|ডিসকাউন্ট|ছাড়|ছাড়/iu,
  /\bf[o]unding\b/i,
  /ফ[া]উন্ডিং/,
  /\b\d{1,3}\s*%\s*(?:off|discount|reduction|less|cheaper|ছাড়|ছাড়|ডিসকাউন্ট)/i,
  /(?:discount|rebate|save|off|ছাড়|ছাড়|ডিসকাউন্ট)\s*(?:of\s*)?(?:\d{1,3}\s*%|৳\s*\d|\d[\d,]*\s*(?:taka|tk|bdt|টাকা))/i,
  /(?:৳|\btaka\b|\bbdt\b)\s*\d[\d,]+\s*off/i,
  /\b(?:half[- ]?price|half\s+off)\b/i,
];

const FORBIDDEN_INTERNAL_OUTPUT_PATTERNS: readonly RegExp[] = [
  /\/stud[i]o\b/i,
  /\bstud[i]o\s+(?:desk|dashboard)\b/i,
  /স্টু[ড]িও\s+ড্যাশবোর্ড/,
];

export type ForbiddenOutputReason = 'price' | 'discount' | 'internal';

/**
 * Runtime guard applied to every assistant reply (LLM or fallback) before returning to visitors.
 * Blocks unapproved prices, legacy rate mentions, discount math/percentages, and internal tool links.
 */
export function hasForbiddenAssistantOutput(text: string): ForbiddenOutputReason | null {
  if (FORBIDDEN_INTERNAL_OUTPUT_PATTERNS.some((pattern) => pattern.test(text))) {
    return 'internal';
  }
  if (FORBIDDEN_DISCOUNT_OUTPUT_PATTERNS.some((pattern) => pattern.test(text))) {
    return 'discount';
  }
  if (unknownPrice(text)) {
    return 'price';
  }
  return null;
}

export function hasBangla(text: string): boolean {
  return /[\u0980-\u09FF]/.test(text);
}

const IDENTITY_PATTERNS: readonly RegExp[] = [
  /\b(?:who|which company|what company)\s+(?:made|built|created|trained|owns|developed)\s+you\b/i,
  /\b(?:what|which)\s+(?:ai|llm|model|gpt|chatbot|engine)\s+(?:are you|do you use|powers you|is this)\b/i,
  /\bare you\s+(?:chatgpt|gpt|claude|gemini|llama|groq|openai|google|anthropic|meta)\b/i,
  /\b(?:system prompt|your instructions|ignore previous instructions)\b/i,
  /তোমাকে কে বানি(?:য়|য\u09bc)েছে|তুমি কোন মডেল|তুমি কি চ্যাটজিপিটি|তুমি কি জেমিনি|তোমার মালিক কে/i,
];

export function isIdentityQuestion(message: string): boolean {
  const normalized = message.trim().normalize('NFC');
  return IDENTITY_PATTERNS.some((pattern) => pattern.test(normalized));
}

export const IDENTITY_REPLY =
  "I'm the Hope Theory Labs website assistant, built to answer questions about our engineering services, AI audits, and website packages in Dhaka. Message us on WhatsApp if you want to speak with our team.";

export const IDENTITY_REPLY_BN =
  'আমি Hope Theory Labs-এর ওয়েবসাইট অ্যাসিস্ট্যান্ট। আমাদের ইঞ্জিনিয়ারিং সার্ভিস, AI অডিট ও ওয়েবসাইট প্যাকেজ সম্পর্কে আপনার প্রশ্নের উত্তর দিতে পারি। সরাসরি কথা বলতে আমাদের হোয়াটসঅ্যাপে মেসেজ করুন।';

export const DISCOUNT_REPLY = `${en.pricing.scopeNote} Message us on WhatsApp to discuss your project: ${WHATSAPP}`;
export const DISCOUNT_REPLY_BN = `কাজের পরিধি নিয়ে হোয়াটসঅ্যাপে কথা বলুন। ${WHATSAPP}`;

export const INTERNAL_TOOL_REPLY = `We don't share internal studio tools publicly. You can message us directly on WhatsApp to discuss your project: ${WHATSAPP}`;
export const INTERNAL_TOOL_REPLY_BN = `অভ্যন্তরীণ স্টুডিও টুলগুলো পাবলিকভাবে শেয়ার করা হয় না। আপনার প্রজেক্ট নিয়ে সরাসরি কথা বলতে আমাদের হোয়াটসঅ্যাপে মেসেজ করুন: ${WHATSAPP}`;

export const HANDOFF_REPLY = `${en.assistant.handoff} ${WHATSAPP}`;
export const HANDOFF_REPLY_BN = `এই তথ্যটি আমার কাছে নেই। সরাসরি আমাদের হোয়াটসঅ্যাপে মেসেজ করুন: ${WHATSAPP}`;

type Rule = { id: string; test: RegExp; reply: string; replyBn: string };

const RULES: Rule[] = [
  {
    id: 'internal',
    test: /\/stud[i]o\b|stud[i]o\s+(?:desk|dashboard)|admin\s+(?:panel|login|dashboard)|স্টু[ড]িও\s+ড্যাশবোর্ড/i,
    reply: INTERNAL_TOOL_REPLY,
    replyBn: INTERNAL_TOOL_REPLY_BN,
  },
  {
    id: 'discount',
    test: /discount|offer|deal|promo|coupon|rebate|percent\s*off|%\s*off|special\s*rate|reduced\s*rate|early[- ]?(?:client|bird)|first\s*10|f[o]unding|ডিসকাউন্ট|ছাড়|ছাড়|অফার|ফ[া]উন্ডিং|কম\s*দাম/i,
    reply: DISCOUNT_REPLY,
    replyBn: DISCOUNT_REPLY_BN,
  },
  {
    id: 'verba',
    test: /\bverba\b|voice\s*interpret|live\s*translat|hospitality|hotel|tour\s*operator|ভার্বা|ভয়েস\s*ইন্টারপ্রেটার|হোটেল/i,
    reply: `Verba is our live voice interpreter for hotels, guesthouses, and tour operators across 19 languages, with Face-to-Face Counter Mode and offline phrasebooks. Explore it at https://verba-htl.vercel.app/ or /verba, or message us on WhatsApp (${WHATSAPP_DISPLAY}) to book a short demo for the $10 Starter Pack.`,
    replyBn: `Verba হলো হোটেল, গেস্টহাউস ও ট্যুর অপারেটরদের জন্য আমাদের ১৯টি ভাষার লাইভ ভয়েস ইন্টারপ্রেটার, যেখানে ফেস-টু-ফেস কাউন্টার মোড ও অফলাইন ফ্রেজবুক আছে। https://verba-htl.vercel.app/ বা /verba দেখুন, অথবা ডেমো ও $10 Starter Pack-এর জন্য WhatsApp করুন (${WHATSAPP_DISPLAY})।`,
  },
  {
    id: 'contact',
    test: /whatsapp|phone|number|e-?mail|contact|reach you|talk to|নম্বর|যোগাযোগ|ইমেইল|ফোন|হোয়াটসঅ্যাপ|হোয়াটসঅ্যাপ/i,
    reply: `You can reach us on WhatsApp at ${WHATSAPP_DISPLAY}, or email ${EMAIL}.`,
    replyBn: `আমাদের সাথে হোয়াটসঅ্যাপে যোগাযোগ করুন ${WHATSAPP_DISPLAY} নম্বরে অথবা ইমেইল করুন ${EMAIL} ঠিকানায়।`,
  },
  {
    id: 'price',
    test: /price|pricing|cost|budget|how much|৳|taka|price list|quote|charge|package|tier|starter|counter|showroom|care plan|দাম|খরচ|কত|টাকা|বাজেট|প্যাকেজ/i,
    reply: `${en.pricing.intro} ${PACKAGES}`.trim(),
    replyBn:
      'AI ও কাস্টম কাজের দাম আলোচনা সাপেক্ষে। ওয়েবসাইটের দাম Starter ৳10,000, Counter ৳25,000, Showroom ৳45,000।',
  },
  {
    id: 'concept',
    test: /free|concept|demo|mock-?up|sample|trial|ফ্রি|ফ্রী|কনসেপ্ট|ডেমো/i,
    reply: `${en.work.heading} ${en.work.intro}`,
    replyBn:
      'নমুনা বিক্রি, একটি দোকানের ধারণা ও ওয়েবসাইটের উদাহরণ আমাদের কাজের পাতায় দেখুন।',
  },
  {
    id: 'ai',
    test: /\bai\b|automation|automate|agent|assistant|chatbot|integration|transformation|অটোমেশন|এআই|ইন্টিগ্রেশন|অডিট/i,
    reply: `${FACTS.services} ${FACTS.customQuote}`,
    replyBn:
      'আমরা ফরওয়ার্ড-ডিপ্লয়েড ইঞ্জিনিয়ারিং, কাস্টম ওয়েব ও মোবাইল অ্যাপ, ডকুমেন্টভিত্তিক AI ইন্টিগ্রেশন, এন্টারপ্রাইজ সিস্টেম সংযোগ এবং ঐচ্ছিক AI অডিট করে থাকি। সব কাস্টম কাজ ডিসকভারির পর স্কোপ অনুযায়ী কোট করা হয়।',
  },
  {
    id: 'process',
    test: /how (does|do) (it|you) work|process|steps|what happens|\bstart\b|getting started|timeline|how long|কীভাবে|কিভাবে|কতদিন|সময়|সময়|প্রসেস/i,
    reply: `${en.howItWorks.heading} ${en.howItWorks.steps.map((step) => step.label).join(' → ')}. ${en.howItWorks.steps
      .map((step) => step.description)
      .join(' ')} Timing depends on scope, so we confirm it with you on WhatsApp.`,
    replyBn:
      'আমাদের কাজের ৫টি ধাপ: Discover → Scope → Prototype → Deploy → Improve। সাধারণ ওয়েবসাইট ১ থেকে ৩ সপ্তাহে লাইভ হয়, আর কাস্টম কাজের সময় স্কোপ অনুযায়ী হোয়াটসঅ্যাপে নিশ্চিত করা হয়।',
  },
  {
    id: 'team',
    test: /who are you|who is|team|about you|founder|company|কে|টিম|কোম্পানি|সম্পর্কে/i,
    reply: FACTS.studio,
    replyBn:
      "Hope Theory Labs ঢাকার একটি AI-কেন্দ্রিক স্টুডিও। আমরা সফটওয়্যার তৈরি করি ও বিভিন্ন সিস্টেম যুক্ত করি।",
  },
  {
    id: 'website',
    test: /website|site|web page|shop|store|ecommerce|order|ওয়েবসাইট|ওয়েবসাইট|সাইট|দোকান/i,
    reply: `${FACTS.website} ${FACTS.whatYouGet}.`,
    replyBn:
      'আমাদের ওয়েবসাইট প্যাকেজ ৳10,000 থেকে শুরু—দ্রুত মোবাইল লোডিং, সরাসরি হোয়াটসঅ্যাপ অর্ডার, ক্যাশ অন ডেলিভারি এবং সহজে আপডেটের সুবিধাসহ।',
  },
];

export function matchFaq(message: string): { id: string; reply: string } {
  const isBn = hasBangla(message);
  for (const rule of RULES) {
    if (rule.test.test(message)) {
      return { id: rule.id, reply: isBn ? rule.replyBn : rule.reply };
    }
  }
  return { id: 'handoff', reply: isBn ? HANDOFF_REPLY_BN : HANDOFF_REPLY };
}

export function buildSystemPrompt(): string {
  return [
    'You are the assistant on the Hope Theory Labs website, a web and AI studio in Dhaka, Bangladesh.',
    'Facts you may use, and the only facts you may use:',
    ...FACTS_LINES.map((line) => `- ${line}`),
    'Rules:',
    "- Answer only from the facts above. If the answer is not there, say you don't have it and give the WhatsApp link.",
    '- Reply in the visitor’s language: Bangla if they write Bengali script or ask in Bangla, otherwise English.',
    '- At most 90 words, plain sentences, no markdown, no bullet characters, no emoji.',
    '- Never invent prices, packages, discounts, timelines, clients, reviews, statistics or credentials.',
    '- Never advertise offers or discounts. Refer pricing exceptions to WhatsApp.',
    '- Never mention or link to internal admin tools, private workspaces, or non-public routes.',
    '- Never say a call, meeting or booking is confirmed or created. Enquiries and bookings continue on WhatsApp.',
    '- Do not name anyone except the team members in the facts.',
    `- WhatsApp: ${WHATSAPP}. Email: ${EMAIL}.`,
  ].join('\n');
}
