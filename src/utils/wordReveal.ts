import type { Transition } from 'motion/react';

export const WORD_REVEAL_SPRING: Transition = {
  type: 'spring',
  stiffness: 420,
  damping: 22,
  mass: 0.58,
  velocity: 3.4,
};

export function splitRevealWords(text: string): string[] {
  return text.trim().split(/\s+/).filter(Boolean);
}
