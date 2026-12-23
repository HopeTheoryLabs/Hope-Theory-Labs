import type { CSSProperties } from 'react';
import { splitRevealWords } from '../utils/wordReveal';

interface WordRevealProps {
  text: string;
  startIndex?: number;
  baseDelay?: number;
  stagger?: number;
}

export function WordReveal({
  text,
  startIndex = 0,
  baseDelay = 0.03,
  stagger = 0.035,
}: WordRevealProps) {
  const words = splitRevealWords(text);

  return (
    <span className="word-reveal" aria-hidden="true">
      {words.map((word, index) => {
        const order = startIndex + index;
        const delayMs = Math.round((baseDelay + order * stagger) * 1000);
        const isLast = index === words.length - 1;

        return (
          <span key={`${word}-${order}`} className="word-mask">
            <span
              className="word-inner word-inner-css"
              style={{ '--word-delay': `${delayMs}ms` } as CSSProperties}
            >
              {word}
              {isLast ? '' : '\u00A0'}
            </span>
          </span>
        );
      })}
    </span>
  );
}
