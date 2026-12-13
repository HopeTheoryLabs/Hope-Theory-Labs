import { motion, useReducedMotion } from 'motion/react';

const SIGNATURE_EASE = [0.16, 1, 0.3, 1] as const;

export const WORD_REVEAL_SPRING = {
  type: 'spring' as const,
  stiffness: 240,
  damping: 21,
  mass: 0.85,
};

export function splitRevealWords(text: string): string[] {
  return text.trim().split(/\s+/).filter(Boolean);
}

interface WordRevealProps {
  text: string;
  startIndex?: number;
  baseDelay?: number;
  stagger?: number;
}

export function WordReveal({
  text,
  startIndex = 0,
  baseDelay = 0.1,
  stagger = 0.068,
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
                  : { y: '112%', scale: 0.96, opacity: 0, filter: 'blur(5px)' }
              }
              animate={
                prefersReduced
                  ? { opacity: 1 }
                  : { y: '0%', scale: 1, opacity: 1, filter: 'blur(0px)' }
              }
              transition={
                prefersReduced
                  ? { duration: 0.22, ease: SIGNATURE_EASE }
                  : {
                      y: { ...WORD_REVEAL_SPRING, delay },
                      scale: { ...WORD_REVEAL_SPRING, delay },
                      opacity: { duration: 0.36, delay, ease: SIGNATURE_EASE },
                      filter: { duration: 0.42, delay, ease: SIGNATURE_EASE },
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
