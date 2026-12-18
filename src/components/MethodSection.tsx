import { useRef } from 'react';
import { motion, useReducedMotion, useScroll, useTransform } from 'motion/react';
import { useContent } from './LanguageProvider';
import { SectionMarker } from './SectionMarker';

export function MethodSection({ isPageHeading = false }: { isPageHeading?: boolean }) {
  const { story } = useContent();
  const Heading = isPageHeading ? 'h1' : 'h2';
  const sectionRef = useRef<HTMLElement>(null);
  const prefersReduced = useReducedMotion() ?? false;

  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start end', 'end start'],
  });
  const railScale = useTransform(scrollYProgress, [0.15, 0.72], [0, 1]);
  const copyY = useTransform(scrollYProgress, [0, 1], [18, -14]);

  return (
    <section
      ref={sectionRef}
      id="method"
      className="story-section border-b border-paper/10"
      aria-labelledby="method-heading"
    >
      <SectionMarker index={isPageHeading ? 'approach' : '002'} />
      <div className="story-inner story-inner-html">
        <motion.div
          className="story-copy story-scrub-frame scene-copy"
          style={prefersReduced ? undefined : { y: copyY }}
        >
          <span className="scroll-stage-rail" aria-hidden="true">
            <motion.i
              className="scroll-stage-rail-fill"
              style={prefersReduced ? { scaleY: 1 } : { scaleY: railScale }}
            />
          </span>
          <p className="eyebrow">{story.methodEyebrow}</p>
          <Heading id="method-heading">{story.methodHeading}</Heading>
          <p>{story.methodText}</p>
        </motion.div>
      </div>
    </section>
  );
}
