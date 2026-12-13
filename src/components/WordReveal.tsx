import { motion, useReducedMotion, type Transition } from 'motion/react';

const SIGNATURE_EASE = [0.16, 1, 0.3, 1] as const;

export const WORD_REVEAL_SPRING: Transition = {
  type: 'spring',
  stiffness: 320,
  damping: 20,
  mass: 0.72,
  velocity: 2.2,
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
  baseDelay = 0.06,
  stagger = 0.056,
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
                  : { y: '115%', scale: 0.94, opacity: 0 }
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
                      y: -2,
                      transition: { type: 'spring', stiffness: 420, damping: 24, mass: 0.5 },
                    }
              }
              transition={
                prefersReduced
                  ? { duration: 0.22, ease: SIGNATURE_EASE }
                  : {
                      y: { ...spring, delay },
                      scale: { ...spring, delay },
                      opacity: { duration: 0.3, delay, ease: SIGNATURE_EASE },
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
