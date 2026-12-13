import { motion, useReducedMotion, type Transition } from 'motion/react';

const SIGNATURE_EASE = [0.16, 1, 0.3, 1] as const;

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

interface WordRevealProps {
  text: string;
  startIndex?: number;
  baseDelay?: number;
  stagger?: number;
  spring?: Transition;
}

export function WordReveal({
  text,
  startIndex = 0,
  baseDelay = 0.04,
  stagger = 0.044,
  spring = WORD_REVEAL_SPRING,
}: WordRevealProps) {
  const prefersReduced = useReducedMotion();
  const words = splitRevealWords(text);

  return (
    <span className="word-reveal" aria-hidden="true">
      {words.map((word, index) => {
        const order = startIndex + index;
        const delay = prefersReduced ? 0 : baseDelay + order * stagger;
        const isLast = index === words.length - 1;

        return (
          <span key={`${word}-${order}`} className="word-mask">
            <motion.span
              className="word-inner"
              initial={
                prefersReduced
                  ? { opacity: 0 }
                  : { y: '112%', scale: 0.92, opacity: 0 }
              }
              animate={
                prefersReduced
                  ? { opacity: 1 }
                  : { y: '0%', scale: 1, opacity: 1 }
              }
              whileHover={
                prefersReduced
                  ? undefined
                  : {
                      y: -3,
                      scale: 1.02,
                      transition: { type: 'spring', stiffness: 520, damping: 24, mass: 0.42 },
                    }
              }
              whileTap={
                prefersReduced
                  ? undefined
                  : {
                      y: 0,
                      scale: 0.985,
                      transition: { type: 'spring', stiffness: 600, damping: 28, mass: 0.35 },
                    }
              }
              transition={
                prefersReduced
                  ? { duration: 0.2, ease: SIGNATURE_EASE }
                  : {
                      y: { ...spring, delay },
                      scale: { ...spring, delay },
                      opacity: { duration: 0.26, delay, ease: SIGNATURE_EASE },
                    }
              }
            >
              {word}
              {isLast ? '' : '\u00A0'}
            </motion.span>
          </span>
        );
      })}
    </span>
  );
}
