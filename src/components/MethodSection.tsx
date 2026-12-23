import { useContent } from './LanguageProvider';
import { SectionMarker } from './SectionMarker';

export function MethodSection({ isPageHeading = false }: { isPageHeading?: boolean }) {
  const { story } = useContent();
  const Heading = isPageHeading ? 'h1' : 'h2';

  return (
    <section
      id="method"
      className="story-section border-b border-paper/10"
      aria-labelledby="method-heading"
    >
      <SectionMarker index={isPageHeading ? 'approach' : '002'} />
      <div className="story-inner story-inner-html">
        <div className="story-copy story-scrub-frame scene-copy">
          <span className="scroll-stage-rail" aria-hidden="true">
            <i className="scroll-stage-rail-fill" />
          </span>
          <p className="eyebrow">{story.methodEyebrow}</p>
          <Heading id="method-heading">{story.methodHeading}</Heading>
          <p>{story.methodText}</p>
        </div>
      </div>
    </section>
  );
}
