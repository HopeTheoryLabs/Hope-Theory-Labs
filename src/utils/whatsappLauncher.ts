import { whatsappLink } from '../content/types';

export type Lang = 'en' | 'bn';

export interface DhakaTeamStatus {
  isOnline: boolean;
  statusLabel: string;
  responseEstimate: string | null;
  detailLabel: string;
  dhakaTimeLabel: string;
  dayIndex: number; // 0 = Sun, 1 = Mon, ..., 6 = Sat
  minutesOfDay: number;
}

export interface WhatsAppQuickMessage {
  id: string;
  tag: Record<Lang, string>;
  title: Record<Lang, string>;
  subtitle: Record<Lang, string>;
  message: string;
}

// Dhaka studio working hours (Bangladesh Standard Time, UTC+6):
// Sunday (0) through Thursday (4), 09:30 to 20:00 BST.
const DHAKA_WORK_DAYS = new Set([0, 1, 2, 3, 4]);
const DHAKA_OPEN_MINUTES = 9 * 60 + 30;
const DHAKA_CLOSE_MINUTES = 20 * 60;
const DHAKA_UTC_OFFSET_MS = 6 * 60 * 60 * 1000;

const WEEKDAY_MAP: Record<string, number> = {
  Sun: 0,
  Mon: 1,
  Tue: 2,
  Wed: 3,
  Thu: 4,
  Fri: 5,
  Sat: 6,
};

function getDhakaClockParts(date: Date): {
  dayIndex: number;
  hour: number;
  minute: number;
} {
  try {
    const formatter = new Intl.DateTimeFormat('en-US', {
      timeZone: 'Asia/Dhaka',
      weekday: 'short',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    });
    const parts = formatter.formatToParts(date);
    const weekdayStr = parts.find((p) => p.type === 'weekday')?.value ?? '';
    const hourRaw = Number(parts.find((p) => p.type === 'hour')?.value ?? 'NaN');
    const minuteRaw = Number(parts.find((p) => p.type === 'minute')?.value ?? 'NaN');

    if (
      weekdayStr in WEEKDAY_MAP &&
      Number.isFinite(hourRaw) &&
      Number.isFinite(minuteRaw)
    ) {
      return {
        dayIndex: WEEKDAY_MAP[weekdayStr],
        hour: hourRaw % 24,
        minute: minuteRaw,
      };
    }
  } catch {
    // Fallback to fixed UTC+6 (Bangladesh does not observe DST).
  }

  const shifted = new Date(date.getTime() + DHAKA_UTC_OFFSET_MS);
  return {
    dayIndex: shifted.getUTCDay(),
    hour: shifted.getUTCHours(),
    minute: shifted.getUTCMinutes(),
  };
}

function format12HourClock(hour24: number, minute: number): string {
  const period = hour24 >= 12 ? 'PM' : 'AM';
  const hour12 = hour24 % 12 === 0 ? 12 : hour24 % 12;
  const paddedMin = String(minute).padStart(2, '0');
  return `${hour12}:${paddedMin} ${period}`;
}

export function getDhakaTeamStatus(
  now: Date = new Date(),
  lang: Lang = 'en',
): DhakaTeamStatus {
  const { dayIndex, hour, minute } = getDhakaClockParts(now);
  const minutesOfDay = hour * 60 + minute;
  const isOnline =
    DHAKA_WORK_DAYS.has(dayIndex) &&
    minutesOfDay >= DHAKA_OPEN_MINUTES &&
    minutesOfDay < DHAKA_CLOSE_MINUTES;

  const dhakaTimeLabel = `${format12HourClock(hour, minute)} BST`;

  if (lang === 'bn') {
    const responseEstimate = isOnline ? '~৫ মিনিটে উত্তর' : null;
    return {
      isOnline,
      statusLabel: isOnline ? 'অনলাইন' : 'অফলাইন',
      responseEstimate,
      detailLabel: isOnline
        ? `অনলাইন · ~৫ মিনিটে উত্তর (${dhakaTimeLabel})`
        : `এখন অফলাইন · পরবর্তী কর্মদিবসে উত্তর পাবেন (${dhakaTimeLabel})`,
      dhakaTimeLabel,
      dayIndex,
      minutesOfDay,
    };
  }

  const responseEstimate = isOnline ? 'Replies in ~5 mins' : null;
  return {
    isOnline,
    statusLabel: isOnline ? 'Online' : 'Offline',
    responseEstimate,
    detailLabel: isOnline
      ? `Online · Replies in ~5 mins (${dhakaTimeLabel})`
      : `Offline now · Replies next Dhaka morning (${dhakaTimeLabel})`,
    dhakaTimeLabel,
    dayIndex,
    minutesOfDay,
  };
}

export const WHATSAPP_QUICK_MESSAGES: readonly WhatsAppQuickMessage[] = [
  {
    id: 'free-concept',
    tag: { en: 'Websites', bn: 'ওয়েবসাইট' },
    title: {
      en: 'Request a free website concept',
      bn: 'ফ্রি ওয়েবসাইট কনসেপ্ট চাই',
    },
    subtitle: {
      en: 'See your business online before paying anything',
      bn: 'পেমেন্টের আগে আপনার ব্যবসার কনসেপ্ট দেখুন',
    },
    message:
      "Hi Hope Theory Labs, I'd like a free website concept for my business.",
  },
  {
    id: 'ai-automation',
    tag: { en: 'AI & Agents', bn: 'এআই অটোমেশন' },
    title: {
      en: 'Scope an AI integration or workflow',
      bn: 'এআই ইন্টিগ্রেশন বা ওয়ার্কফ্লো অটোমেশন',
    },
    subtitle: {
      en: 'Gemini agents, document parsing, or Workspace sync',
      bn: 'জেমিনি এজেন্ট, ডকুমেন্ট পার্সিং বা ওয়ার্কস্পেস সিঙ্ক',
    },
    message:
      "Hi Hope Theory Labs, I'd like to discuss AI integration or workflow automation for our team.",
  },
  {
    id: 'custom-software',
    tag: { en: 'Engineering', bn: 'সফটওয়্যার' },
    title: {
      en: 'Build a custom web or mobile app',
      bn: 'কাস্টম ওয়েব বা মোবাইল অ্যাপ তৈরি',
    },
    subtitle: {
      en: 'Portals, internal tools, ERP/CRM connectors & APIs',
      bn: 'পোর্টাল, ইন্টারনাল টুলস, ERP/CRM বা API সিস্টেম',
    },
    message:
      "Hi Hope Theory Labs, I'd like to scope a custom web or mobile software project.",
  },
  {
    id: 'ai-audit',
    tag: { en: 'Discovery', bn: 'ডিসকভারি' },
    title: {
      en: 'Book a quick discovery call or AI Audit',
      bn: 'ডিসকভারি কল বা এআই অডিট বুক করুন',
    },
    subtitle: {
      en: 'Talk directly with our Dhaka engineering leads',
      bn: 'আমাদের ঢাকা ইঞ্জিনিয়ারিং টিমের সাথে সরাসরি কথা বলুন',
    },
    message:
      "Hi Hope Theory Labs, I'd like to schedule a discovery call or AI Audit with your Dhaka team.",
  },
];

export function buildWhatsAppQuickMessageUrl(
  message: string,
  fallbackHref: string = whatsappLink,
): string {
  const trimmed = message.trim();
  if (!trimmed) {
    return fallbackHref.startsWith(whatsappLink) ? fallbackHref : whatsappLink;
  }
  return `${whatsappLink}?text=${encodeURIComponent(trimmed)}`;
}
