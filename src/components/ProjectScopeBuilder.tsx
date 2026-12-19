import { useMemo, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { convertBdtToUsd, formatMoney, INDICATIVE_BDT_PER_USD } from '../utils/currency';
import {
  SCOPE_MODULES,
  SCOPE_TRACKS,
  calculateScopeEstimate,
  getScopeTrack,
  type DeliveryPace,
  type ScopeModuleId,
  type ScopeTrackId,
} from '../utils/scopeBuilder';
import { getGeometricTabTransition } from '../utils/tabMotion';
import { AnimatedNumber } from './AnimatedNumber';
import { useBriefContext } from './BriefContextProvider';
import { CurrencyToggle, useCurrency } from './CurrencyProvider';
import { useLang } from './LanguageProvider';
import { ProposalBriefModal } from './ProposalBriefModal';
import { SectionMarker } from './SectionMarker';
import { WhatsAppCta } from './WhatsAppCta';
import type { ProposalBriefInput } from '../utils/proposalBrief';

interface ProjectScopeBuilderProps {
  onNavigate?: (href: string) => void;
  markerIndex?: string;
}

export function ProjectScopeBuilder({
  onNavigate,
  markerIndex = 'scope',
}: ProjectScopeBuilderProps) {
  const { lang } = useLang();
  const isBn = lang === 'bn';
  const { currency } = useCurrency();
  const { briefContext, setScopeBrief } = useBriefContext();
  const [proposalOpen, setProposalOpen] = useState(false);
  const prefersReduced = useReducedMotion();
  const tabTransition = getGeometricTabTransition(prefersReduced);

  const [trackId, setTrackId] = useState<ScopeTrackId>('ai-pilot');
  const [selectedModules, setSelectedModules] = useState<ScopeModuleId[]>(
    () => [...getScopeTrack('ai-pilot').defaultModules],
  );
  const [pace, setPace] = useState<DeliveryPace>('standard');

  const estimate = useMemo(
    () =>
      calculateScopeEstimate({
        trackId,
        modules: selectedModules,
        pace,
        currency,
        lang,
      }),
    [trackId, selectedModules, pace, currency, lang],
  );

  const selectTrack = (nextId: ScopeTrackId) => {
    setTrackId(nextId);
    setSelectedModules([...getScopeTrack(nextId).defaultModules]);
  };

  const toggleModule = (modId: ScopeModuleId) => {
    setSelectedModules((prev) =>
      prev.includes(modId) ? prev.filter((id) => id !== modId) : [...prev, modId],
    );
  };

  const syncScopeToBrief = () => {
    setScopeBrief({
      trackId: estimate.track.id,
      trackLabel: estimate.track[lang].label,
      modules: estimate.selectedModules.map((m) => m[lang].label),
      totalWeeks: estimate.totalWeeks,
      minBdt: estimate.minBdt,
      maxBdt: estimate.maxBdt,
      currency,
      summary: estimate.summaryText,
      capturedAt: Date.now(),
    });
  };

  const handleCarryToBrief = () => {
    syncScopeToBrief();
    if (onNavigate) {
      onNavigate('/contact');
    } else if (typeof window !== 'undefined') {
      window.location.href = '/contact';
    }
  };

  const proposalInput = useMemo<Omit<ProposalBriefInput, 'preparedFor'>>(
    () => ({
      lang,
      currency,
      scope: {
        trackLabel: estimate.track[lang].label,
        paceLabel:
          pace === 'standard'
            ? isBn
              ? 'স্ট্যান্ডার্ড গতি'
              : 'Standard pace'
            : isBn
              ? 'দ্রুত স্প্রিন্ট (1.2×)'
              : 'Accelerated (1.2×)',
        totalWeeks: estimate.totalWeeks,
        minBdt: estimate.minBdt,
        maxBdt: estimate.maxBdt,
        deposit50MinBdt: estimate.deposit50MinBdt,
        deposit50MaxBdt: estimate.deposit50MaxBdt,
        approval25MinBdt: estimate.approval25MinBdt,
        approval25MaxBdt: estimate.approval25MaxBdt,
        launch25MinBdt: estimate.launch25MinBdt,
        launch25MaxBdt: estimate.launch25MaxBdt,
        modules: estimate.selectedModules.map((m) => m[lang].label),
        phases: estimate.phases.map((phase) => ({
          weekSpan:
            phase.startWeek === phase.endWeek
              ? isBn
                ? `সপ্তাহ ${phase.startWeek}`
                : `Wk ${phase.startWeek}`
              : isBn
                ? `সপ্তাহ ${phase.startWeek}–${phase.endWeek}`
                : `Wks ${phase.startWeek}–${phase.endWeek}`,
          title: phase[lang].title,
          deliverable: phase[lang].deliverable,
        })),
      },
      roi: briefContext.roi
        ? {
            presetLabel: briefContext.roi.presetLabel,
            teamSize: briefContext.roi.teamSize,
            annualHoursSaved: briefContext.roi.annualHoursSaved,
            annualSavingsBdt: briefContext.roi.annualSavingsBdt,
          }
        : null,
      sandbox: briefContext.sandbox
        ? {
            scenarioLabel: briefContext.sandbox.scenarioLabel,
            decision: briefContext.sandbox.decision,
          }
        : null,
    }),
    [lang, currency, estimate, pace, isBn, briefContext.roi, briefContext.sandbox],
  );

  const moneyFormat = currency === 'USD' ? 'usd' : 'bdt';
  const minDisplay = currency === 'USD' ? convertBdtToUsd(estimate.minBdt, 50) : estimate.minBdt;
  const maxDisplay = currency === 'USD' ? convertBdtToUsd(estimate.maxBdt, 50) : estimate.maxBdt;

  return (
    <section
      id="scope-builder"
      className="scope-section border-b border-paper/10"
      aria-labelledby="scope-builder-heading"
    >
      <SectionMarker index={markerIndex} />
      <div className="scope-inner scene-copy">
        <div className="scope-head">
          <div>
            <p className="eyebrow">
              {isBn
                ? 'প্রজেক্ট স্কোপ ও টাইমলাইন বিল্ডার'
                : 'Interactive Project Scope & Timeline Builder'}
            </p>
            <h2 id="scope-builder-heading">
              {isBn
                ? 'মডিউল বাছুন—সপ্তাহভিত্তিক স্প্রিন্ট রোডম্যাপ ও আনুমানিক বাজেট দেখুন।'
                : 'Compose your scope to preview the week-by-week sprint roadmap and budget range.'}
            </h2>
            <p className="scope-intro">
              {isBn
                ? 'একটি ইঞ্জিনিয়ারিং ট্র্যাক ও প্রয়োজনীয় সক্ষমতা নির্বাচন করুন। ঢাকা (৳) বা আন্তর্জাতিক ($ USD) মুদ্রায় আনুমানিক রেঞ্জ ও ৫০/২৫/২৫ মাইলস্টোন দেখে এক ক্লিকে কনট্যাক্ট ব্রিফে যুক্ত করুন।'
                : 'Select an engineering track and required capability modules. Preview an honest sprint timeline, 50/25/25 milestones in BDT or USD, and carry the exact scope into your Contact brief in one click.'}
            </p>
          </div>
          <CurrencyToggle idPrefix="scope" />
        </div>

        {/* Track Selector */}
        <div className="scope-toolbar">
          <div
            className="scope-tracks"
            role="group"
            aria-label={isBn ? 'ইঞ্জিনিয়ারিং ট্র্যাক নির্বাচন করুন' : 'Select engineering track'}
          >
            {SCOPE_TRACKS.map((track) => {
              const active = track.id === trackId;
              return (
                <button
                  key={track.id}
                  type="button"
                  aria-pressed={active}
                  className={`scope-track-btn${active ? ' is-active' : ''}`}
                  onClick={() => selectTrack(track.id)}
                >
                  {active && (
                    <motion.span
                      layoutId="geo-scope-track-plate"
                      className="geo-tab-plate"
                      aria-hidden="true"
                      transition={tabTransition}
                    />
                  )}
                  <span className="geo-tab-label">{track[lang].label}</span>
                </button>
              );
            })}
          </div>

          <div
            className="scope-pace-group"
            role="group"
            aria-label={isBn ? 'ডেলিভারি গতি' : 'Delivery pace'}
          >
            {(['standard', 'accelerated'] as DeliveryPace[]).map((option) => {
              const active = pace === option;
              return (
                <button
                  key={option}
                  type="button"
                  aria-pressed={active}
                  className={`scope-pace-btn${active ? ' is-active' : ''}`}
                  onClick={() => setPace(option)}
                >
                  {active && (
                    <motion.span
                      layoutId="geo-scope-pace-plate"
                      className="geo-tab-plate"
                      aria-hidden="true"
                      transition={tabTransition}
                    />
                  )}
                  <span className="geo-tab-label">
                    {option === 'standard'
                      ? isBn
                        ? 'স্ট্যান্ডার্ড গতি'
                        : 'Standard pace'
                      : isBn
                        ? 'দ্রুত স্প্রিন্ট (1.2×)'
                        : 'Accelerated (1.2×)'}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
        <p className="scope-track-summary">{estimate.track[lang].summary}</p>

        {/* Main 2-column builder grid */}
        <div className="scope-grid">
          {/* Left: Capability Modules */}
          <div className="scope-modules-col">
            <div className="scope-col-header">
              <span className="scope-sub-label">
                {isBn ? 'সক্ষমতা মডিউল যোগ বা বাদ দিন' : 'Toggle deliverable modules'}
              </span>
              <span className="scope-mod-count">
                {selectedModules.length}/{SCOPE_MODULES.length}{' '}
                {isBn ? 'নির্বাচিত' : 'selected'}
              </span>
            </div>
            <div className="scope-modules-list" role="group" aria-label={isBn ? 'মডিউলসমূহ' : 'Deliverable modules'}>
              {SCOPE_MODULES.map((mod) => {
                const active = selectedModules.includes(mod.id);
                return (
                  <button
                    key={mod.id}
                    type="button"
                    aria-pressed={active}
                    className={`scope-mod-btn${active ? ' is-active' : ''}`}
                    onClick={() => toggleModule(mod.id)}
                  >
                    <span className="scope-mod-head">
                      <span className="scope-mod-check" aria-hidden="true">
                        {active ? '■' : '□'}
                      </span>
                      <strong>{mod[lang].label}</strong>
                      <span className="scope-mod-meta">
                        +{mod.weeks}
                        {isBn ? ' সঃ' : 'w'} · +{formatMoney(mod.minBdt, currency, { roundUsdTo: 50 })}
                      </span>
                    </span>
                    <span className="scope-mod-detail">{mod[lang].detail}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right: Live Estimate, Sprint Roadmap & Handoff */}
          <div className="scope-output-col" aria-live="polite">
            <div className="scope-kpi-top">
              <div className="scope-kpi-primary">
                <span className="scope-sub-label">
                  {isBn ? 'আনুমানিক বিনিয়োগ রেঞ্জ' : 'Indicative investment range'}
                </span>
                <p className="scope-range-value">
                  <AnimatedNumber value={minDisplay} format={moneyFormat} variant="hero" />
                  <span className="scope-range-dash" aria-hidden="true">
                    {' – '}
                  </span>
                  <AnimatedNumber value={maxDisplay} format={moneyFormat} variant="emphasis" />
                </p>
              </div>
              <div className="scope-kpi-weeks">
                <span className="scope-sub-label">
                  {isBn ? 'সম্ভাব্য সময়সীমা' : 'Estimated timeline'}
                </span>
                <p className="scope-weeks-value">
                  <AnimatedNumber value={estimate.totalWeeks} format="integer" variant="kpi" />{' '}
                  <span>{isBn ? 'সপ্তাহ' : 'weeks'}</span>
                </p>
              </div>
            </div>

            {/* 50 / 25 / 25 Milestones */}
            <div className="scope-milestones">
              <div className="scope-ms-cell">
                <span>{isBn ? '৫০% শুরুতে' : '50% Kickoff'}</span>
                <b>
                  {formatMoney(estimate.deposit50MinBdt, currency, { roundUsdTo: 50 })}–
                  {formatMoney(estimate.deposit50MaxBdt, currency, { roundUsdTo: 50 })}
                </b>
              </div>
              <div className="scope-ms-cell">
                <span>{isBn ? '২৫% স্টেজিংয়ে' : '25% Staging'}</span>
                <b>
                  {formatMoney(estimate.approval25MinBdt, currency, { roundUsdTo: 50 })}–
                  {formatMoney(estimate.approval25MaxBdt, currency, { roundUsdTo: 50 })}
                </b>
              </div>
              <div className="scope-ms-cell">
                <span>{isBn ? '২৫% লঞ্চে' : '25% Launch'}</span>
                <b>
                  {formatMoney(estimate.launch25MinBdt, currency, { roundUsdTo: 50 })}–
                  {formatMoney(estimate.launch25MaxBdt, currency, { roundUsdTo: 50 })}
                </b>
              </div>
            </div>

            {/* Visual Week-by-Week Sprint Roadmap */}
            <div className="scope-roadmap">
              <div className="scope-col-header">
                <span className="scope-sub-label">
                  {isBn ? 'সপ্তাহভিত্তিক স্প্রিন্ট রোডম্যাপ' : 'Week-by-week sprint roadmap'}
                </span>
                <span className="scope-mod-count">
                  {isBn ? `সপ্তাহ ১–${estimate.totalWeeks}` : `Weeks 1–${estimate.totalWeeks}`}
                </span>
              </div>

              <div className="scope-bar-track" aria-hidden="true">
                {estimate.phases.map((phase, idx) => (
                  <div
                    key={phase.id}
                    className={`scope-bar-seg scope-bar-seg--${idx}`}
                    style={{ flexGrow: phase.durationWeeks }}
                  />
                ))}
              </div>

              <ol className="scope-phase-list">
                {estimate.phases.map((phase) => {
                  const weekSpan =
                    phase.startWeek === phase.endWeek
                      ? isBn
                        ? `সপ্তাহ ${phase.startWeek}`
                        : `Wk ${phase.startWeek}`
                      : isBn
                        ? `সপ্তাহ ${phase.startWeek}–${phase.endWeek}`
                        : `Wks ${phase.startWeek}–${phase.endWeek}`;
                  return (
                    <li key={phase.id} className="scope-phase-item">
                      <span className="scope-phase-week">{weekSpan}</span>
                      <div>
                        <strong>{phase[lang].title}</strong>
                        <p>{phase[lang].deliverable}</p>
                      </div>
                    </li>
                  );
                })}
              </ol>
            </div>

            <p className="scope-disclaimer">
              {isBn
                ? `সব কাস্টম প্রজেক্ট চূড়ান্ত স্কোপ ডকুমেন্টের পর স্থির মূল্যে শুরু হয়। ১০০% সোর্স কোড মালিকানা আপনার।${currency === 'USD' ? ` ($1 ≈ ৳${INDICATIVE_BDT_PER_USD})` : ''}`
                : `Every custom engagement begins with a written fixed-milestone scope and 100% source code ownership.${currency === 'USD' ? ` Indicative conversion at $1 ≈ ৳${INDICATIVE_BDT_PER_USD}.` : ''}`}
            </p>

            <div className="scope-actions">
              <button
                type="button"
                className="primary-cta scope-carry-btn"
                onClick={handleCarryToBrief}
              >
                {isBn
                  ? 'এই স্কোপ কনট্যাক্ট ব্রিফে যুক্ত করুন ›'
                  : 'Carry scope into Contact brief ›'}
              </button>
              <button
                type="button"
                className="proposal-trigger-btn"
                data-sound="cta"
                onClick={() => {
                  syncScopeToBrief();
                  setProposalOpen(true);
                }}
              >
                {isBn ? 'প্রস্তাবনা ব্রিফ তৈরি করুন' : 'Generate Proposal Brief'}
              </button>
              <WhatsAppCta href={estimate.whatsappHref} size="sm">
                {isBn ? 'WhatsApp-এ স্কোপ পাঠান' : 'Send scope on WhatsApp'}
              </WhatsAppCta>
            </div>
          </div>
        </div>
      </div>
      <ProposalBriefModal
        open={proposalOpen}
        onClose={() => setProposalOpen(false)}
        briefInput={proposalInput}
        onCarryToContact={handleCarryToBrief}
        onOpenStudio={onNavigate ? () => onNavigate('/studio') : undefined}
      />
    </section>
  );
}
