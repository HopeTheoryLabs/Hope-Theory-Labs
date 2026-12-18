import { useRef } from 'react';
import { motion, useReducedMotion, useScroll, useTransform } from 'motion/react';
import { useContent } from './LanguageProvider';
import { SectionMarker } from './SectionMarker';

export function ShiftSection({ onNavigate }: { onNavigate: (href: string) => void }) {
  const { story } = useContent();
  const sectionRef = useRef<HTMLElement>(null);
  const prefersReduced = useReducedMotion() ?? false;

  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start end', 'end start'],
  });
  const railScale = useTransform(scrollYProgress, [0.15, 0.72], [0, 1]);
  const copyY = useTransform(scrollYProgress, [0, 1], [22, -16]);

  return (
    <section
      ref={sectionRef}
      id="shift"
      className="story-section border-b border-paper/10"
      aria-labelledby="shift-heading"
    >
      <SectionMarker index="003" />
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
          <p className="eyebrow">{story.shiftEyebrow}</p>
          <h2 id="shift-heading">{story.shiftHeading}</h2>
          <p>{story.shiftText}</p>
          <a
            className="text-link"
            href="/services"
            data-cursor="OPEN"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('/services');
            }}
          >
            {story.shiftCta} <span aria-hidden="true">›</span>
          </a>
        </motion.div>
      </div>
    </section>
  );
}
