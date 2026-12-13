import type { FaqCategory, FaqItem } from '../content/types';

export type FaqFilter = 'all' | FaqCategory;

export function filterFaqItems(items: readonly FaqItem[], filter: FaqFilter): FaqItem[] {
  if (filter === 'all') return [...items];
  return items.filter((item) => item.category === filter);
}

export function toggleFaqItem(openId: string | null, clickedId: string): string | null {
  return openId === clickedId ? null : clickedId;
}
