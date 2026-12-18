import { useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { handleCardGlowLeave, handleCardGlowMove } from '../utils/cardGlow';
import { convertBdtTextToDisplay, formatMoney } from '../utils/currency';
import { calculatePackageBreakdown, type PackageName } from '../utils/siteLogic';
import { getGeometricTabTransition } from '../utils/tabMotion';
import { CurrencyToggle, useCurrency } from './CurrencyProvider';
import { useContent, useLang } from './LanguageProvider';
import { SectionMarker } from './SectionMarker';
import { WhatsAppCta } from './WhatsAppCta';

export function PricingSection({ isPageHeading = false }: { isPageHeading?: boolean }) {
  const { pricing } = useContent();
  const { lang } = useLang();
  const { currency } = useCurrency();
  const isBn = lang === 'bn';
  const prefersReduced = useReducedMotion();
  const tabTransition = getGeometricTabTransition(prefersReduced);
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

  const deliveryLabel = isBn
    ? selectedTier === 'Starter'
      ? 'ডেলিভারি: ৭–১০ দিন (৫০% অগ্রিম, ২৫% অনুমোদনে, ২৫% লঞ্চে)'
      : selectedTier === 'Counter'
        ? 'ডেলিভারি: ১০–১৪ দিন (৫০% অগ্রিম, ২৫% অনুমোদনে, ২৫% লঞ্চে)'
        : 'ডেলিভারি: ১৪–২১ দিন (৫০% অগ্রিম, ২৫% অনুমোদনে, ২৫% লঞ্চে)'
    : breakdown.deliverySummary;

  return (
    <section
      id="pricing"
      className="pricing-section border-b border-paper/10"
      aria-labelledby="pricing-heading"
    >
      <SectionMarker index={isPageHeading ? 'pricing' : '006B'} />
      <div className="pricing-inner">
        <div className="pricing-top-row">
          <div>
            <p className="eyebrow">{pricing.eyebrow}</p>
            <Heading id="pricing-heading">{pricing.heading}</Heading>
            <p className="pricing-intro">{pricing.intro}</p>
          </div>
          <CurrencyToggle idPrefix="pricing" />
        </div>

        <nav
          className="pricing-quick-nav"
          aria-label={isBn ? 'মূল্যতালিকা ন্যাভিগেশন' : 'Pricing sections'}
        >
          <a href="#scope-builder" className="text-link">
            {isBn ? 'প্রজেক্ট স্কোপ ও টাইমলাইন বিল্ডার' : 'Project scope & timeline builder'}{' '}
            <span aria-hidden="true">›</span>
          </a>
          <a href="#website-packages" className="text-link">
            {isBn ? 'টাকা ওয়েবসাইট প্যাকেজ' : 'Fixed-price website packages'}{' '}
            <span aria-hidden="true">›</span>
          </a>
          <a href="#milestone-estimator" className="text-link">
            {isBn ? '৫০/২৫/২৫ মাইলস্টোন হিসাব' : '50/25/25 milestone estimator'}{' '}
            <span aria-hidden="true">›</span>
          </a>
          <a href="#roi-calculator" className="text-link">
            {isBn ? 'AI ROI হিসাব করুন' : 'AI ROI calculator'} <span aria-hidden="true">›</span>
          </a>
        </nav>

        {/* Lead Scoped Engineering & AI Engagements */}
        <h2 className="pricing-subhead pricing-scoped-heading">{pricing.aiHeading}</h2>
        <ul className="pricing-ai" role="list">
          {pricing.aiCards.map((card) => (
            <li
              key={card.title}
              className="pricing-card pricing-card-ai"
              onPointerMove={handleCardGlowMove}
              onPointerLeave={handleCardGlowLeave}
            >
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
          <p className="eyebrow">
            {isBn ? 'আলাদা অফার · এখনই পাওয়া যাচ্ছে' : 'Separate offer · Available now'}
          </p>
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
                onPointerMove={handleCardGlowMove}
                onPointerLeave={handleCardGlowLeave}
              >
                <p className="pricing-kicker">
                  {tier.subtitle}
                  {tier.badge ? ` · ${tier.badge}` : ''}
                </p>
                <h3 id={id} className="pricing-name">
                  {tier.name}
                </h3>
                <p className="pricing-price">
                  {convertBdtTextToDisplay(tier.price, currency)}
                </p>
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

        <div
          id="milestone-estimator"
          className="pricing-estimator"
          aria-label={isBn ? 'ইন্টারেক্টিভ মাইলস্টোন হিসাব' : 'Interactive milestone estimator'}
        >
          <div className="pricing-estimator-head">
            <h3 className="pricing-estimator-title">
              {isBn ? 'পেমেন্ট ও ফাউন্ডিং মাইলস্টোন হিসাব' : 'Payment & Founding Milestone Estimator'}
            </h3>
            <div
              className="pricing-estimator-tabs"
              role="group"
              aria-label={isBn ? 'প্যাকেজ বেছে নিন' : 'Choose package'}
            >
              {(['Starter', 'Counter', 'Showroom'] as PackageName[]).map((pkg) => {
                const isSelected = selectedTier === pkg;
                return (
                  <button
                    key={pkg}
                    type="button"
                    aria-pressed={isSelected}
                    className={`pricing-est-tab${isSelected ? ' is-active' : ''}`}
                    onClick={() => setSelectedTier(pkg)}
                  >
                    {isSelected && (
                      <motion.span
                        layoutId="geo-pricing-tier-plate"
                        className="geo-tab-plate"
                        aria-hidden="true"
                        transition={tabTransition}
                      />
                    )}
                    <span className="geo-tab-label">{pkg}</span>
                  </button>
                );
              })}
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
                <span>
                  {isBn
                    ? 'ফাউন্ডিং ক্লায়েন্ট রেট প্রয়োগ করুন (৳15,000 Counter, সংক্ষিপ্ত রিভিউসহ)'
                    : 'Apply Founding client rate (৳15,000 Counter with short review)'}
                </span>
              </label>
            )}
            <label className="pricing-est-check">
              <input
                type="checkbox"
                checked={atCostDomain}
                onChange={(e) => setAtCostDomain(e.target.checked)}
              />
              <span>
                {isBn
                  ? 'ডোমেইন ও হোস্টিং সেটআপ (আপনার নামে প্রকৃত খরচে)'
                  : 'Domain & hosting setup (at cost in your name)'}
              </span>
            </label>
            <label className="pricing-est-check">
              <input
                type="checkbox"
                checked={monthlyCare}
                onChange={(e) => setMonthlyCare(e.target.checked)}
              />
              <span>
                {isBn ? 'মাসিক কেয়ার প্ল্যানের তথ্য যোগ করুন' : 'Include monthly care inquiry'}
              </span>
            </label>
          </div>
          <div className="pricing-estimator-grid">
            <div className="pricing-est-metric is-total">
              <span>{isBn ? 'মোট প্যাকেজ মূল্য' : 'Package Total'}</span>
              <b>{formatMoney(breakdown.effectiveBdt, currency)}</b>
            </div>
            <div className="pricing-est-metric">
              <span>{isBn ? '৫০% অগ্রিম' : '50% Deposit'}</span>
              <b>{formatMoney(breakdown.deposit50Bdt, currency)}</b>
            </div>
            <div className="pricing-est-metric">
              <span>{isBn ? '২৫% অনুমোদনে' : '25% Approval'}</span>
              <b>{formatMoney(breakdown.approval25Bdt, currency)}</b>
            </div>
            <div className="pricing-est-metric">
              <span>{isBn ? '২৫% লঞ্চে' : '25% Launch'}</span>
              <b>{formatMoney(breakdown.launch25Bdt, currency)}</b>
            </div>
          </div>
          <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
            <p className="m-0 text-sm text-[#a3acb8]">{deliveryLabel}</p>
            <WhatsAppCta href={breakdown.whatsappHref} size="sm">
              {isBn
                ? `WhatsApp-এ ${breakdown.tierName} নিশ্চিত করুন`
                : `Confirm ${breakdown.tierName} on WhatsApp`}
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
                <b>{convertBdtTextToDisplay(a.price, currency)}</b>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
