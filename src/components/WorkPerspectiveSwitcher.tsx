import { useState } from 'react';
import {
  getWorkLensContent,
  getWorkLensTabs,
  type Lang,
  type WorkLensId,
} from '../utils/editorialShowcase';

interface WorkPerspectiveSwitcherProps {
  slug: string;
  lang: Lang;
  idPrefix?: string;
}

export function WorkPerspectiveSwitcher({
  slug,
  lang,
}: WorkPerspectiveSwitcherProps) {
  const isBn = lang === 'bn';
  const [lens, setLens] = useState<WorkLensId>('client');

  const tabs = getWorkLensTabs(lang);
  const content = getWorkLensContent(slug, lens, lang);

  return (
    <div className="work-lens">
      <div className="work-lens-head">
        <span className="work-lens-kicker">
          {isBn ? 'দৃষ্টিভঙ্গি নির্বাচন করুন' : 'Inspect lens'}
        </span>
        <div
          className="work-lens-tabs"
          role="tablist"
          aria-label={isBn ? 'কেস স্টাডি দৃষ্টিভঙ্গি' : 'Case study perspective'}
        >
          {tabs.map((tab) => {
            const isActive = tab.id === lens;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                className={`work-lens-btn${isActive ? ' is-active' : ''}`}
                onClick={() => setLens(tab.id)}
              >
                {isActive && <span className="work-lens-plate" aria-hidden="true" />}
                <span className="geo-tab-label">{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div key={`${slug}-${lens}-${lang}`} role="tabpanel" className="work-lens-body">
        <div className="work-lens-headline-row">
          <h4>{content.headline}</h4>
          <span className="work-lens-spec">
            <em>{content.specLabel}:</em> {content.specValue}
          </span>
        </div>
        <p className="work-lens-summary">{content.summary}</p>
        <ul className="work-lens-points">
          {content.points.map((point) => (
            <li key={point}>{point}</li>
          ))}
        </ul>
      </div>
    </div>
  );
}
