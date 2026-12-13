import { useState } from 'react';
import { calculatePackageBreakdown, formatBdt, type PackageName } from '../utils/siteLogic';
import { useContent } from './LanguageProvider';
import { SectionMarker } from './SectionMarker';
import { WhatsAppCta } from './WhatsAppCta';

export function PricingSection({ isPageHeading = false }: { isPageHeading?: boolean }) {
  const { pricing } = useContent();
  const [selectedTier, setSelectedTier] = useState<PackageName>('Counter');
  const [foundingOffer, setFoundingOffer] = useState(false);
  const [atCostDomain, setAtCostDomain] = useState(true);
  const [monthlyCare, setMonthlyCare] = useState(false);
  const Heading = isPageHeading ? 'h1' : 'h2';

  const breakdown = calculatePackageBreakdown(selectedTier, {
    foundingOffer,
    atCostDomain,
    monthlyCare,
  });

  return (
    <section
      id="pricing"
      className="pricing-section border-b border-paper/10"
      aria-labelledby="pricing-heading"
    >
      <SectionMarker index={isPageHeading ? 'pricing' : '006B'} />
      <div className="pricing-inner">
        <p className="eyebrow">{pricing.eyebrow}</p>
        <Heading id="pricing-heading">{pricing.heading}</Heading>
        <p className="pricing-intro">{pricing.intro}</p>

        {/* Lead Scoped Engineering & AI Engagements */}
        <h2 className="pricing-subhead pricing-scoped-heading">{pricing.aiHeading}</h2>
        <ul className="pricing-ai" role="list">
          {pricing.aiCards.map((card) => (
            <li key={card.title} className="pricing-card pricing-card-ai">
              <p className="pricing-kicker">{card.tag}</p>
              <h3 className="pricing-name">{card.title}</h3>
              <p className="pricing-price pricing-price-ask">{card.price}</p>
              <p className="pricing-for">{card.description}</p>
              <WhatsAppCta href={card.whatsappLink} className="pricing-cta">
                {card.cta}
              </WhatsAppCta>
            </li>
          ))}
        </ul>
        <p className="pricing-custom-note">{pricing.customNote}</p>

        {/* Supporting Fixed-Price Website Packages */}
        <div id="website-packages" className="pricing-packages-divider">
          <p className="eyebrow">Separate offer · Available now</p>
          <h2 className="pricing-packages-title">{pricing.packagesHeading}</h2>
          <p className="pricing-intro">{pricing.packagesIntro}</p>
        </div>

        <ul className="pricing-tiers" role="list">
          {pricing.tiers.map((tier) => {
            const id = `tier-${tier.name.toLowerCase()}`;
            return (
              <li
                key={tier.name}
                className={`pricing-card${tier.badge ? ' is-featured' : ''}`}
                aria-labelledby={id}
              >
                <p className="pricing-kicker">
                  {tier.subtitle}
                  {tier.badge ? ` · ${tier.badge}` : ''}
                </p>
                <h3 id={id} className="pricing-name">
                  {tier.name}
                </h3>
                <p className="pricing-price">{tier.price}</p>
                <ul className="pricing-features" role="list">
                  {tier.features.map((f) => (
                    <li key={f}>{f}</li>
                  ))}
                </ul>
                <p className="pricing-delivery">{tier.delivery}</p>
                <p className="pricing-for">{tier.forWho}</p>
                <WhatsAppCta href={tier.whatsappLink} className="pricing-cta">
                  {tier.cta}
                </WhatsAppCta>
              </li>
            );
          })}
        </ul>

        <div className="pricing-estimator" aria-label="Interactive milestone estimator">
          <div className="pricing-estimator-head">
            <h3 className="pricing-estimator-title">Payment &amp; Founding Milestone Estimator</h3>
            <div className="pricing-estimator-tabs" role="group" aria-label="Choose package">
              {(['Starter', 'Counter', 'Showroom'] as PackageName[]).map((pkg) => (
                <button
                  key={pkg}
                  type="button"
                  aria-pressed={selectedTier === pkg}
                  className={`pricing-est-tab${selectedTier === pkg ? ' is-active' : ''}`}
                  onClick={() => setSelectedTier(pkg)}
                >
                  {pkg}
                </button>
              ))}
            </div>
          </div>
          <div className="pricing-estimator-options">
            {selectedTier === 'Counter' && (
              <label className="pricing-est-check">
                <input
                  type="checkbox"
                  checked={foundingOffer}
                  onChange={(e) => setFoundingOffer(e.target.checked)}
                />
                <span>Apply Founding client rate (৳15,000 Counter with short review)</span>
              </label>
            )}
            <label className="pricing-est-check">
              <input
                type="checkbox"
                checked={atCostDomain}
                onChange={(e) => setAtCostDomain(e.target.checked)}
              />
              <span>Domain &amp; hosting setup (at cost in your name)</span>
            </label>
            <label className="pricing-est-check">
              <input
                type="checkbox"
                checked={monthlyCare}
                onChange={(e) => setMonthlyCare(e.target.checked)}
              />
              <span>Include monthly care inquiry</span>
            </label>
          </div>
          <div className="pricing-estimator-grid">
            <div className="pricing-est-metric is-total">
              <span>Package Total</span>
              <b>{formatBdt(breakdown.effectiveBdt)}</b>
            </div>
            <div className="pricing-est-metric">
              <span>50% Deposit</span>
              <b>{formatBdt(breakdown.deposit50Bdt)}</b>
            </div>
            <div className="pricing-est-metric">
              <span>25% Approval</span>
              <b>{formatBdt(breakdown.approval25Bdt)}</b>
            </div>
            <div className="pricing-est-metric">
              <span>25% Launch</span>
              <b>{formatBdt(breakdown.launch25Bdt)}</b>
            </div>
          </div>
          <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
            <p className="m-0 text-sm text-[#a3acb8]">{breakdown.deliverySummary}</p>
            <WhatsAppCta href={breakdown.whatsappHref} size="sm">
              Confirm {breakdown.tierName} on WhatsApp
            </WhatsAppCta>
          </div>
        </div>

        <div className="pricing-terms">
          <p className="pricing-founding">{pricing.founding}</p>
          <p>{pricing.payment}</p>
          <h3 className="pricing-subhead">{pricing.addOnsHeading}</h3>
          <ul className="pricing-addons" role="list">
            {pricing.addOns.map((a) => (
              <li key={a.label}>
                <span>{a.label}</span>
                <b>{a.price}</b>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
