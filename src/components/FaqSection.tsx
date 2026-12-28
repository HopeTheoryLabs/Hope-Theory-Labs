import { useMemo, useState, type MouseEvent } from 'react';
import { filterFaqItems, toggleFaqItem, type FaqFilter } from '../utils/faqLogic';
import { useContent, useLang } from './LanguageProvider';
import { SectionMarker } from './SectionMarker';
import { WhatsAppCta } from './WhatsAppCta';

const FILTER_ORDER: FaqFilter[] = ['all', 'pricing', 'timelines', 'deliverables'];

interface FaqSectionProps {
  onNavigate?: (href: string) => void;
  markerIndex?: string;
}

export function FaqSection({ onNavigate, markerIndex = '007' }: FaqSectionProps) {
  const { faq, hero } = useContent();
  const { lang } = useLang();
  const isBn = lang === 'bn';
  const [activeFilter, setActiveFilter] = useState<FaqFilter>('all');
  const [openId, setOpenId] = useState<string | null>(faq.items[0]?.id ?? null);
  const [showAllMobile, setShowAllMobile] = useState(false);

  const visibleItems = useMemo(
    () => filterFaqItems(faq.items, activeFilter),
    [faq.items, activeFilter],
  );

  const hasMobileHidden = activeFilter === 'all' && !showAllMobile && visibleItems.length > 4;

  const handleFilterChange = (next: FaqFilter) => {
    setActiveFilter(next);
    setShowAllMobile(false);
    const nextVisible = filterFaqItems(faq.items, next);
    if (!nextVisible.some((item) => item.id === openId)) {
      setOpenId(nextVisible[0]?.id ?? null);
    }
  };

  const handleNav = (href: string, e: MouseEvent<HTMLAnchorElement>) => {
    if (!onNavigate) return;
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    onNavigate(href);
  };

  return (
    <section
      id="faq"
      className="faq-section border-b border-paper/10"
      aria-labelledby="faq-heading"
    >
      <SectionMarker index={markerIndex} />
      <div className="faq-inner scene-copy">
        <div className="faq-head">
          <div>
            <p className="eyebrow">{faq.eyebrow}</p>
            <h2 id="faq-heading">{faq.heading}</h2>
            <p className="faq-intro">{faq.intro}</p>
          </div>

          <div
            className="faq-filters"
            role="group"
            aria-label={isBn ? 'বিষয় অনুযায়ী প্রশ্ন ফিল্টার করুন' : 'Filter FAQ by topic'}
          >
            {FILTER_ORDER.map((key) => {
              const isSelected = activeFilter === key;
              return (
                <button
                  key={key}
                  type="button"
                  className={`faq-filter-btn${isSelected ? ' is-active' : ''}`}
                  aria-pressed={isSelected}
                  onClick={() => handleFilterChange(key)}
                >
                  {isSelected && <span className="geo-tab-frame" aria-hidden="true" />}
                  <span className="geo-tab-label">{faq.categories[key]}</span>
                </button>
              );
            })}
          </div>
        </div>

        <ul className="faq-list" role="list">
          {visibleItems.map((item, idx) => {
            const isOpen = openId === item.id;
            const isMobileExtra = hasMobileHidden && idx >= 4;
            const panelId = `faq-panel-${item.id}`;
            const triggerId = `faq-trigger-${item.id}`;

            return (
              <li
                key={item.id}
                className={`faq-item${isOpen ? ' is-open' : ''}${isMobileExtra ? ' is-mobile-extra' : ''}`}
              >
                <h3 className="faq-question-heading">
                  <button
                    id={triggerId}
                    type="button"
                    className="faq-trigger"
                    aria-expanded={isOpen}
                    aria-controls={panelId}
                    onClick={() => setOpenId((prev) => toggleFaqItem(prev, item.id))}
                  >
                    <span className="faq-trigger-meta">
                      <span className="faq-item-index" aria-hidden="true">
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                      <span className="faq-item-cat">{faq.categories[item.category]}</span>
                    </span>
                    <span className="faq-question-text">{item.question}</span>
                    <span className="faq-plus" aria-hidden="true">
                      {isOpen ? '−' : '+'}
                    </span>
                  </button>
                </h3>

                {isOpen && (
                  <div
                    id={panelId}
                    role="region"
                    aria-labelledby={triggerId}
                    className="faq-panel-wrap route-panel"
                  >
                    <p className="faq-answer">{item.answer}</p>
                  </div>
                )}
              </li>
            );
          })}
        </ul>

        {hasMobileHidden && (
          <div className="faq-mobile-more-wrap">
            <button
              type="button"
              className="faq-mobile-more-btn"
              onClick={() => setShowAllMobile(true)}
            >
              {isBn
                ? `সব ${visibleItems.length}টি প্রশ্ন দেখুন`
                : `Show all ${visibleItems.length} questions`}
            </button>
          </div>
        )}

        <div className="faq-footer">
          <p className="faq-footnote">{faq.footnote}</p>
          <div className="faq-footer-actions">
            <WhatsAppCta href={hero.whatsappLink} size="sm">
              {hero.primaryCta}
            </WhatsAppCta>
            <a
              className="text-link"
              href="/pricing"
              onClick={(e) => handleNav('/pricing', e)}
            >
              {isBn ? 'সম্পূর্ণ মূল্য দেখুন' : 'See full pricing'} <span aria-hidden="true">›</span>
            </a>
            <a
              className="text-link"
              href="/contact"
              onClick={(e) => handleNav('/contact', e)}
            >
              {isBn ? 'প্রজেক্ট ব্রিফ ফর্ম' : 'Project brief form'} <span aria-hidden="true">›</span>
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
