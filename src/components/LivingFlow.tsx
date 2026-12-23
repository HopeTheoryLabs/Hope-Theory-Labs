import type { CSSProperties } from 'react';
import { useFocusedNode } from './experience/mode';
import { NODE_COLORS } from './experience/nodes';
import { experienceActions } from './experience/store';
import { useContent } from './LanguageProvider';
import { SectionMarker } from './SectionMarker';

export function LivingFlow() {
  const { story, hero } = useContent();
  const active = useFocusedNode();

  const handleSelectSource = (index: number) => {
    const next = active === index ? -1 : index;
    experienceActions.setSelectedNode(next);
    experienceActions.setFocusNode(next, 'legend');
    experienceActions.requestBurst();
  };

  return (
    <section
      id="flow"
      className="flow-section flow-section-html border-b border-paper/10"
      aria-labelledby="flow-heading"
    >
      <SectionMarker index="004" />
      <div className="flow-inner flow-inner-html">
        <div className="flow-copy scene-copy">
          <p className="eyebrow">{story.flowEyebrow}</p>
          <h2 id="flow-heading">{story.flowHeading}</h2>
          <p>{story.flowText}</p>
        </div>
        <div className="flow-pills-frame">
          <span className="flow-scrub-rail" aria-hidden="true">
            <i className="flow-scrub-rail-fill" />
          </span>
          <div className="flow-pills">
            {story.flowItems.map((item, i) => (
              <div className="flow-pill" key={item.title}>
                <span className="flow-index">0{i + 1}</span>
                <b>{item.title}</b>
                <span>{item.text}</span>
              </div>
            ))}
          </div>
        </div>
        <div className="flow-tracer scene-copy">
          <p className="flow-tracer-hint">{story.flowHint}</p>
          <div className="flow-tracer-grid" role="group" aria-label={story.flowHint}>
            {hero.coreNodes.map((node, i) => {
              const isSelected = active === i;
              return (
                <button
                  key={node}
                  type="button"
                  aria-pressed={isSelected}
                  className={`flow-tracer-btn${isSelected ? ' is-active' : ''}`}
                  style={{ '--node-color': NODE_COLORS[i] } as CSSProperties}
                  onClick={() => handleSelectSource(i)}
                >
                  <i aria-hidden="true" />
                  <span>{node}</span>
                </button>
              );
            })}
          </div>
          <p className="flow-tracer-detail" aria-live="polite">
            {active >= 0 ? (
              <>
                <strong>{hero.coreNodes[active]}:</strong> {hero.coreNodeDetails[active]}
              </>
            ) : (
              hero.coreDescription
            )}
          </p>
        </div>
      </div>
    </section>
  );
}
