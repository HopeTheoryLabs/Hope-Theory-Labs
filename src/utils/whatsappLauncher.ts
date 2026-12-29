import { whatsappLink } from '../content/types';

export type Lang = 'en' | 'bn';

export interface DhakaTeamStatus {
  statusLabel: string;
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
  const dhakaTimeLabel = format12HourClock(hour, minute) + ' UTC+6';
  const statusLabel = lang === 'bn' ? 'ঢাকার সময়' : 'Dhaka time';
  return {
    statusLabel, detailLabel: statusLabel + ' · ' + dhakaTimeLabel,
    dhakaTimeLabel, dayIndex, minutesOfDay,
  };
}

export const WHATSAPP_QUICK_MESSAGES: readonly WhatsAppQuickMessage[] = [
  {
    id: 'intro',
    tag: { en: 'Retail', bn: 'খুচরা বিক্রি' },
    title: {
      en: 'Request a 15-minute conversation',
      bn: '১৫ মিনিট কথা বলতে চাই',
    },
    subtitle: {
      en: 'Start with a retail order workflow',
      bn: 'খুচরা অর্ডার নিয়ে আলোচনা করুন',
    },
    message:
      "Hi Hope Theory Labs, I'd like a 15-minute conversation about handling retail orders.",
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
