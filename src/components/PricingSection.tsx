import { useState } from 'react';
import { convertBdtTextToDisplay, formatMoney } from '../utils/currency';
import { calculatePackageBreakdown, type PackageName } from '../utils/siteLogic';
import { CurrencyToggle, useCurrency } from './CurrencyProvider';
import { useContent, useLang } from './LanguageProvider';
import { SectionMarker } from './SectionMarker';
import { WhatsAppCta } from './WhatsAppCta';

export function PricingSection({ isPageHeading = false }: { isPageHeading?: boolean }) {
  const { pricing } = useContent();
  const { lang } = useLang();
  const { currency } = useCurrency();
  const isBn = lang === 'bn';
  const [selectedTier, setSelectedTier] = useState<PackageName>('Counter');
  const [atCostDomain, setAtCostDomain] = useState(true);
  const [monthlyCare, setMonthlyCare] = useState(false);
  const Heading = isPageHeading ? 'h1' : 'h2';

  const breakdown = calculatePackageBreakdown(selectedTier, {
    atCostDomain,
    monthlyCare,
  });

  const deliveryLabel = isBn
    ? selectedTier === 'Starter'
      ? 'ডেলিভারি: প্রায় ৫ দিন · ১ বার রিভিশন · ১৫ দিন সাপোর্ট'
      : selectedTier === 'Counter'
        ? 'ডেলিভারি: প্রায় ২ সপ্তাহ · ২ বার রিভিশন · ৩০ দিন ফ্রি ফিক্স সাপোর্ট'
        : 'ডেলিভারি: প্রায় ৩–৪ সপ্তাহ · ৩ বার রিভিশন · ৬০ দিন সাপোর্ট'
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
          <a href="#website-packages" className="text-link">
            {isBn ? 'ওয়েবসাইট প্যাকেজ (৳10,000 – ৳45,000)' : 'Website packages (৳10,000 – ৳45,000)'}{' '}
            <span aria-hidden="true">›</span>
          </a>
          <a href="#milestone-estimator" className="text-link">
            {isBn ? '৫০/২৫/২৫ মাইলস্টোন হিসাব' : '50/25/25 milestone estimator'}{' '}
            <span aria-hidden="true">›</span>
          </a>
          <a href="#bespoke-engineering" className="text-link">
            {isBn ? 'কাস্টম ইঞ্জিনিয়ারিং ও AI অডিট' : 'Bespoke engineering & AI Audit'}{' '}
            <span aria-hidden="true">›</span>
          </a>
        </nav>
      </div>

      {/* Fixed-Price Website Packages prominently displayed on Warm Editorial Paper Band */}
      <div className="pricing-paper-band">
        <div className="pricing-paper-inner">
          <div id="website-packages" className="pricing-packages-divider">
            <p className="eyebrow">
              {isBn ? 'প্রকাশিত ওয়েবসাইট প্যাকেজ' : 'Published website packages'}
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
                {isBn ? 'পেমেন্ট মাইলস্টোন হিসাব' : 'Payment Milestone Estimator'}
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
                      {isSelected && <span className="geo-tab-plate" aria-hidden="true" />}
                      <span className="geo-tab-label">{pkg}</span>
                    </button>
                  );
                })}
              </div>
            </div>
            <div className="pricing-estimator-options">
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
              <p className="pricing-est-delivery">{deliveryLabel}</p>
              <WhatsAppCta href={breakdown.whatsappHref} size="sm">
                {isBn
                  ? `WhatsApp-এ ${breakdown.tierName} নিশ্চিত করুন`
                  : `Confirm ${breakdown.tierName} on WhatsApp`}
              </WhatsAppCta>
            </div>
          </div>

          <div className="pricing-terms">
            <p className="pricing-early-offer">{pricing.earlyClientOffer}</p>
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
      </div>

      {/* Bespoke Engineering & AI Engagements — Quoted per scope */}
      <div id="bespoke-engineering" className="pricing-inner pricing-bespoke-band">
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
      </div>
    </section>
  );
}
