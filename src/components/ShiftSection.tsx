import { useContent } from './LanguageProvider';
import { SectionMarker } from './SectionMarker';

export function ShiftSection({ onNavigate }: { onNavigate: (href: string) => void }) {
  const { story } = useContent();

  return (
    <section
      id="shift"
      className="story-section border-b border-paper/10"
      aria-labelledby="shift-heading"
    >
      <SectionMarker index="003" />
      <div className="story-inner story-inner-html">
        <div className="story-copy story-scrub-frame scene-copy">
          <span className="scroll-stage-rail" aria-hidden="true">
            <i className="scroll-stage-rail-fill" />
          </span>
          <p className="eyebrow">{story.shiftEyebrow}</p>
          <h2 id="shift-heading">{story.shiftHeading}</h2>
          <p>{story.shiftText}</p>
          <a
            className="text-link"
            href="/services"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('/services');
            }}
          >
            {story.shiftCta} <span aria-hidden="true">›</span>
          </a>
        </div>
      </div>
    </section>
  );
}
