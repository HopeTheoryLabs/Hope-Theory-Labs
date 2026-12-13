import { useMemo, useState, type MouseEvent } from 'react';
import { ArchitectureDiagram, SERVICE_DIAGRAMS } from './ArchitectureDiagram';
import { useContent, useLang } from './LanguageProvider';
import { LightboxModal, type LightboxItem } from './LightboxModal';
import { SectionMarker } from './SectionMarker';
import { WhatsAppCta } from './WhatsAppCta';

interface FeatureGridProps {
  onNavigate?: (href: string) => void;
}

export function FeatureGrid({ onNavigate }: FeatureGridProps) {
  const content = useContent();
  const { services } = content;

  const handleNav = (href: string, e: MouseEvent<HTMLAnchorElement>) => {
    if (!onNavigate) return;
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    onNavigate(href);
  };

  return (
    <section
      id="services"
      className="services-section services-section-html border-b border-paper/10"
      aria-labelledby="services-heading"
    >
      <SectionMarker index="006" />
      <div className="services-inner services-inner-html">
        <div className="services-intro scene-copy">
          <p className="eyebrow">{services.eyebrow}</p>
          <h2 id="services-heading">{services.heading}</h2>
          <p className="services-intro-text">{services.intro}</p>

          <ol className="services-pillars" role="list">
            {services.pillars.map((pillar, index) => (
              <li key={pillar.slug} className="services-pillar">
                <span className="services-pillar-index" aria-hidden="true">
                  0{index + 1}
                </span>
                <b>
                  {pillar.title}
                  <span className="services-lane-meta"> · {services.laneLabels[pillar.lane]}</span>
                </b>
                <span>{pillar.summary}</span>
              </li>
            ))}
          </ol>

          <p className="services-lane-note">{services.customNote}</p>
          <div className="services-actions">
            <WhatsAppCta href={services.whatsappLink} className="services-ai-cta">
              {services.whatsappCta}
            </WhatsAppCta>
            <a
              className="text-link"
              href={services.detailsCta.href}
              onClick={(e) => handleNav(services.detailsCta.href, e)}
            >
              {services.detailsCta.label} <span aria-hidden="true">›</span>
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}

export function ServicesDetailPage({ onNavigate }: FeatureGridProps) {
  const content = useContent();
  const { lang } = useLang();
  const isBn = lang === 'bn';
  const { services } = content;
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  const diagramGallery = useMemo<LightboxItem[]>(() => {
    return services.pillars
      .map((pillar, idx) => {
        const meta = SERVICE_DIAGRAMS[pillar.slug];
        if (!meta) return null;
        return {
          id: `service-${pillar.slug}`,
          kind: 'diagram' as const,
          code: `0${idx + 1} · ${meta.code}`,
          badge: services.laneLabels[pillar.lane],
          title: `${pillar.title} — ${meta.title}`,
          caption: meta.caption,
          specs: meta.specs,
          diagramId: meta.id,
        };
      })
      .filter((entry): entry is NonNullable<typeof entry> => entry !== null);
  }, [services.pillars, services.laneLabels]);

  const handleNav = (href: string, e: MouseEvent<HTMLAnchorElement>) => {
    if (!onNavigate) return;
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    onNavigate(href);
  };

  return (
    <section
      id="services"
      className="services-section services-page border-b border-paper/10"
      aria-labelledby="services-heading"
    >
      <SectionMarker index="services" />
      <div className="services-page-inner scene-copy">
        <p className="eyebrow">{services.eyebrow}</p>
        <h1 id="services-heading">{services.heading}</h1>
        <p className="services-intro-text">{services.intro}</p>

        <ol className="services-detail-list" role="list">
          {services.pillars.map((pillar, index) => {
            const diagram = SERVICE_DIAGRAMS[pillar.slug];
            const galleryIdx = diagramGallery.findIndex((item) => item.id === `service-${pillar.slug}`);

            return (
              <li key={pillar.slug} id={pillar.slug} className="services-detail">
                <div className="services-detail-top">
                  <div className="services-detail-head">
                    <p className="services-pillar-index">
                      0{index + 1} · {services.laneLabels[pillar.lane]}
                    </p>
                    <h2>{pillar.title}</h2>
                    <p className="services-detail-summary">{pillar.summary}</p>
                  </div>

                  {diagram && galleryIdx >= 0 && (
                    <div className="service-diagram-card">
                      <button
                        type="button"
                        className="diagram-preview-trigger"
                        onClick={() => setLightboxIndex(galleryIdx)}
                        aria-label={`Inspect architecture diagram for ${pillar.title}`}
                      >
                        <div className="diagram-preview-frame">
                          <ArchitectureDiagram
                            id={diagram.id}
                            className="diagram-preview-svg"
                          />
                          <span className="preview-expand-chip" aria-hidden="true">
                            {isBn ? 'ডায়াগ্রাম দেখুন ⤢' : 'Inspect diagram ⤢'}
                          </span>
                        </div>
                      </button>
                      <div className="diagram-preview-foot">
                        <span className="diagram-preview-code">{diagram.code}</span>
                        <button
                          type="button"
                          className="diagram-inline-btn"
                          onClick={() => setLightboxIndex(galleryIdx)}
                        >
                          {isBn ? 'বড় করে দেখুন' : 'Open lightbox'} <span aria-hidden="true">⤢</span>
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                <dl className="services-detail-grid">
                  <div>
                    <dt>{services.labels.problem}</dt>
                    <dd>{pillar.problem}</dd>
                  </div>
                  <div>
                    <dt>{services.labels.outputs}</dt>
                    <dd>
                      <ul role="list">
                        {pillar.outputs.map((output) => (
                          <li key={output}>{output}</li>
                        ))}
                      </ul>
                    </dd>
                  </div>
                  <div>
                    <dt>{services.labels.fit}</dt>
                    <dd>{pillar.fit}</dd>
                  </div>
                  <div>
                    <dt>{services.labels.engagement}</dt>
                    <dd>{pillar.engagement}</dd>
                  </div>
                </dl>
              </li>
            );
          })}
        </ol>

        <p className="services-lane-note">{services.customNote}</p>
        <div className="services-actions">
          <WhatsAppCta href={services.whatsappLink} className="services-ai-cta">
            {services.whatsappCta}
          </WhatsAppCta>
          <a
            className="text-link"
            href="/approach"
            onClick={(e) => handleNav('/approach', e)}
          >
            {isBn ? 'আমাদের কাজের পদ্ধতি দেখুন' : 'See how we work'} <span aria-hidden="true">›</span>
          </a>
        </div>

        <div id="services-website" className="services-lane services-packages">
          <h2 className="services-lane-label">{services.packages.label}</h2>
          <div className="services-lane-item">
            <b>{services.packages.title}</b>
            <span>{services.packages.description}</span>
          </div>
          <p className="services-lane-note">{services.packages.note}</p>
          <a
            className="text-link"
            href={services.packages.cta.href}
            onClick={(e) => handleNav(services.packages.cta.href, e)}
          >
            {services.packages.cta.label} <span aria-hidden="true">›</span>
          </a>
        </div>
      </div>

      <LightboxModal
        items={diagramGallery}
        activeIndex={lightboxIndex}
        onClose={() => setLightboxIndex(null)}
        onChangeIndex={setLightboxIndex}
      />
    </section>
  );
}
