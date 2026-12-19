import { useEffect, useMemo, useRef, useState, type MouseEvent } from 'react';
import { AnimatePresence, motion, useInView, useReducedMotion } from 'motion/react';
import {
  calculateRoiEstimate,
  getPresetById,
  ROI_BOUNDS,
  ROI_PRESETS,
  ROI_WORKFLOWS,
  WORKING_WEEKS_PER_YEAR,
  type AdoptionPace,
  type RoiPresetId,
  type RoiWorkflowId,
} from '../utils/roiCalculator';
import { formatSignedMetricDelta } from '../utils/animatedNumber';
import { convertBdtToUsd, formatMoney } from '../utils/currency';
import {
  computeKpiFillRatios,
  computeWorkflowBarScale,
  getChartSpringTransition,
  getMetricCardTransition,
} from '../utils/roiMotion';
import { getGeometricTabTransition } from '../utils/tabMotion';
import { playUiSound } from '../utils/uiAudio';
import { AnimatedNumber } from './AnimatedNumber';
import { useBriefContext } from './BriefContextProvider';
import { CurrencyToggle, useCurrency } from './CurrencyProvider';
import { useLang } from './LanguageProvider';
import { ProposalBriefModal } from './ProposalBriefModal';
import { SectionMarker } from './SectionMarker';
import { WhatsAppCta } from './WhatsAppCta';
import type { ProposalBriefInput } from '../utils/proposalBrief';

interface AiRoiCalculatorProps {
  onNavigate?: (href: string) => void;
  markerIndex?: string;
}

const ADOPTION_OPTIONS: { id: AdoptionPace; en: string; bn: string }[] = [
  { id: 'conservative', en: 'Conservative (70%)', bn: 'সতর্ক (৭০%)' },
  { id: 'standard', en: 'Standard (85%)', bn: 'স্বাভাবিক (৮৫%)' },
  { id: 'full', en: 'Full rollout (100%)', bn: 'পূর্ণ প্রয়োগ (১০০%)' },
];

export function AiRoiCalculator({
  onNavigate,
  markerIndex = '007',
}: AiRoiCalculatorProps) {
  const { lang } = useLang();
  const isBn = lang === 'bn';
  const { currency } = useCurrency();
  const { briefContext, setRoiBrief } = useBriefContext();
  const [proposalOpen, setProposalOpen] = useState(false);
  const prefersReduced = useReducedMotion();
  const tabTransition = getGeometricTabTransition(prefersReduced);
  const moneyFormat = currency === 'USD' ? 'usd' : 'bdt';

  const defaultPreset = ROI_PRESETS[0];
  const [activePresetId, setActivePresetId] = useState<RoiPresetId>(defaultPreset.id);
  const [teamSize, setTeamSize] = useState<number>(defaultPreset.teamSize);
  const [weeklyManualHours, setWeeklyManualHours] = useState<number>(
    defaultPreset.weeklyManualHoursPerPerson,
  );
  const [hourlyRateBdt, setHourlyRateBdt] = useState<number>(defaultPreset.hourlyRateBdt);
  const [selectedWorkflows, setSelectedWorkflows] = useState<RoiWorkflowId[]>(
    defaultPreset.workflows,
  );
  const [adoptionPace, setAdoptionPace] = useState<AdoptionPace>('standard');

  const activePreset = getPresetById(activePresetId);

  const applyPreset = (presetId: RoiPresetId) => {
    const preset = getPresetById(presetId);
    setActivePresetId(preset.id);
    setTeamSize(preset.teamSize);
    setWeeklyManualHours(preset.weeklyManualHoursPerPerson);
    setHourlyRateBdt(preset.hourlyRateBdt);
    setSelectedWorkflows([...preset.workflows]);
    setAdoptionPace('standard');
  };

  const toggleWorkflow = (id: RoiWorkflowId) => {
    setSelectedWorkflows((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const estimate = useMemo(
    () =>
      calculateRoiEstimate(
        {
          teamSize,
          weeklyManualHoursPerPerson: weeklyManualHours,
          hourlyRateBdt,
          selectedWorkflows,
          adoptionPace,
        },
        lang,
      ),
    [teamSize, weeklyManualHours, hourlyRateBdt, selectedWorkflows, adoptionPace, lang],
  );

  const contributionById = useMemo(() => {
    const map = new Map<RoiWorkflowId, { hours: number; bdt: number; share: number }>();
    for (const c of estimate.contributions) {
      map.set(c.id, {
        hours: c.annualHoursSaved,
        bdt: c.annualSavingsBdt,
        share: c.sharePercent,
      });
    }
    return map;
  }, [estimate.contributions]);

  // Track transient directional shift cue on the hero annual hours metric
  const prevHoursRef = useRef<number>(estimate.annualHoursSaved);
  const deltaTimerRef = useRef<number | null>(null);
  const [hoursShift, setHoursShift] = useState<{ delta: number; seq: number } | null>(null);

  useEffect(() => {
    const prev = prevHoursRef.current;
    prevHoursRef.current = estimate.annualHoursSaved;
    const diff = estimate.annualHoursSaved - prev;
    if (diff === 0) return;

    const rafId = window.requestAnimationFrame(() => {
      setHoursShift((current) => ({ delta: diff, seq: (current?.seq ?? 0) + 1 }));
    });
    if (deltaTimerRef.current !== null) {
      window.clearTimeout(deltaTimerRef.current);
    }
    deltaTimerRef.current = window.setTimeout(() => {
      setHoursShift(null);
      deltaTimerRef.current = null;
    }, 1900);

    return () => {
      window.cancelAnimationFrame(rafId);
    };
  }, [estimate.annualHoursSaved]);

  useEffect(() => {
    return () => {
      if (deltaTimerRef.current !== null) {
        window.clearTimeout(deltaTimerRef.current);
      }
    };
  }, []);

  const hoursDeltaLabel = hoursShift
    ? formatSignedMetricDelta(hoursShift.delta, 'integer')
    : null;

  const outputPanelRef = useRef<HTMLDivElement>(null);
  const isOutputInView = useInView(outputPanelRef, { once: true, amount: 0.12 });
  const chartsActive = Boolean(prefersReduced) || isOutputInView;
  const kpiFillRatios = useMemo(() => computeKpiFillRatios(estimate), [estimate]);

  const syncRoiBrief = () => {
    setRoiBrief({
      presetLabel: isBn ? activePreset.bn.label : activePreset.en.label,
      teamSize,
      annualHoursSaved: estimate.annualHoursSaved,
      annualSavingsBdt: estimate.annualSavingsBdt,
      currency,
      workflowsCount: selectedWorkflows.length,
      summary: `${estimate.annualHoursSaved.toLocaleString('en-US')} hrs/yr (${formatMoney(estimate.annualSavingsBdt, currency, { roundUsdTo: 50 })})`,
      capturedAt: Date.now(),
    });
  };

  const adoptionLabel = useMemo(() => {
    const match = ADOPTION_OPTIONS.find((opt) => opt.id === adoptionPace);
    return match ? (isBn ? match.bn : match.en) : undefined;
  }, [adoptionPace, isBn]);

  const proposalInput = useMemo<Omit<ProposalBriefInput, 'preparedFor'>>(
    () => ({
      lang,
      currency,
      roi: {
        presetLabel: isBn ? activePreset.bn.label : activePreset.en.label,
        teamSize,
        weeklyManualHours,
        adoptionPaceLabel: adoptionLabel,
        annualHoursSaved: estimate.annualHoursSaved,
        monthlyHoursSaved: estimate.monthlyHoursSaved,
        fteEquivalent: estimate.fteEquivalent,
        annualSavingsBdt: estimate.annualSavingsBdt,
        monthlySavingsBdt: estimate.monthlySavingsBdt,
        engineeringHours: estimate.annualEngineeringHoursSaved,
        opsHours: estimate.annualOpsHoursSaved,
        workflows: estimate.contributions
          .map((item) => {
            const wf = ROI_WORKFLOWS.find((entry) => entry.id === item.id);
            if (!wf) return null;
            return {
              label: isBn ? wf.bn.label : wf.en.label,
              annualHoursSaved: item.annualHoursSaved,
              annualSavingsBdt: item.annualSavingsBdt,
              sharePercent: item.sharePercent,
            };
          })
          .filter((entry): entry is NonNullable<typeof entry> => entry !== null),
      },
      scope: briefContext.scope
        ? {
            trackLabel: briefContext.scope.trackLabel,
            totalWeeks: briefContext.scope.totalWeeks,
            minBdt: briefContext.scope.minBdt,
            maxBdt: briefContext.scope.maxBdt,
            modules: briefContext.scope.modules,
          }
        : null,
      sandbox: briefContext.sandbox
        ? {
            scenarioLabel: briefContext.sandbox.scenarioLabel,
            decision: briefContext.sandbox.decision,
          }
        : null,
    }),
    [
      lang,
      currency,
      isBn,
      activePreset,
      teamSize,
      weeklyManualHours,
      adoptionLabel,
      estimate,
      briefContext.scope,
      briefContext.sandbox,
    ],
  );

  const handleNav = (href: string, e: MouseEvent<HTMLAnchorElement>) => {
    if (!onNavigate) return;
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    onNavigate(href);
  };

  const handleCarryToContactFromModal = () => {
    syncRoiBrief();
    if (onNavigate) {
      onNavigate('/contact');
    } else if (typeof window !== 'undefined') {
      window.location.href = '/contact';
    }
  };

  return (
    <section
      id="roi-calculator"
      className="roi-section border-b border-paper/10"
      aria-labelledby="roi-heading"
    >
      <SectionMarker index={markerIndex} />
      <div className="roi-inner scene-copy">
        <div className="roi-head">
          <div>
            <p className="eyebrow">
              {isBn
                ? 'AI ROI ক্যালকুলেটর · ঢাকা টিম মডেল'
                : 'AI ROI Calculator · Dhaka Operations Model'}
            </p>
            <h2 id="roi-heading">
              {isBn
                ? 'Gemini AI ও Google Workspace অটোমেশনে বছরে কত ঘণ্টা বাঁচবে হিসাব করুন।'
                : 'Estimate annual engineering and operations hours saved with Gemini AI and Google Workspace.'}
            </h2>
            <p className="roi-intro">
              {isBn
                ? 'আপনার ঢাকা টিমের আকার, সাপ্তাহিক পুনরাবৃত্ত কাজ এবং গড় ঘণ্টাপ্রতি খরচ দিন। বাস্তবসম্মত ৬৫% সর্বোচ্চ সীমা রেখে আমরা বছরে কত ইঞ্জিনিয়ারিং ও অপারেশনস সময় ফিরে পাওয়া যাবে তা দেখাই।'
                : 'Model your Dhaka team size, weekly manual load, and blended rate. We apply a conservative 65% recovery ceiling across Gemini AI and Google Workspace workflows so you see grounded capacity gains before scoping a pilot.'}
            </p>
          </div>
          <CurrencyToggle idPrefix="roi" />
        </div>

        {/* Preset bar */}
        <div className="roi-preset-bar">
          <div
            className="roi-preset-group"
            role="group"
            aria-label={isBn ? 'ঢাকা টিমের ধরন বেছে নিন' : 'Choose a Dhaka team preset'}
          >
            {ROI_PRESETS.map((preset) => {
              const isSelected = activePresetId === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  aria-pressed={isSelected}
                  className={`roi-seg-btn${isSelected ? ' is-active' : ''}`}
                  onClick={() => applyPreset(preset.id)}
                >
                  {isSelected && (
                    <motion.span
                      layoutId="geo-roi-preset-plate"
                      className="geo-tab-plate"
                      aria-hidden="true"
                      transition={tabTransition}
                    />
                  )}
                  <span className="geo-tab-label">
                    {isBn ? preset.bn.label : preset.en.label}
                  </span>
                </button>
              );
            })}
          </div>
          <button
            type="button"
            className="roi-reset-btn"
            onClick={() => applyPreset(activePresetId)}
          >
            {isBn ? 'প্রিসেট রিসেট করুন' : 'Reset preset'}
          </button>
        </div>
        <p className="roi-preset-context">
          {isBn ? activePreset.bn.context : activePreset.en.context}
        </p>

        {/* Main 2-column architectural workspace */}
        <div className="roi-grid">
          {/* Left column: Sliders, workflows, adoption pace */}
          <div className="roi-controls-panel">
            <div className="roi-sliders">
              <div className="roi-slider-field">
                <div className="roi-slider-top">
                  <label htmlFor="roi-team-size">
                    {isBn ? 'টিমের সদস্য সংখ্যা' : 'Team members'}
                  </label>
                  <output htmlFor="roi-team-size" className="roi-slider-value">
                    <AnimatedNumber value={teamSize} format="integer" variant="subtle" />{' '}
                    {isBn ? 'জন' : teamSize === 1 ? 'person' : 'people'}
                  </output>
                </div>
                <input
                  id="roi-team-size"
                  type="range"
                  className="roi-range"
                  min={ROI_BOUNDS.teamSize.min}
                  max={ROI_BOUNDS.teamSize.max}
                  step={ROI_BOUNDS.teamSize.step}
                  value={teamSize}
                  onChange={(e) => {
                    setTeamSize(Number(e.target.value));
                    playUiSound('tick');
                  }}
                />
                <div className="roi-slider-bounds" aria-hidden="true">
                  <span>{ROI_BOUNDS.teamSize.min}</span>
                  <span>{ROI_BOUNDS.teamSize.max}</span>
                </div>
              </div>

              <div className="roi-slider-field">
                <div className="roi-slider-top">
                  <label htmlFor="roi-weekly-hours">
                    {isBn
                      ? 'জনপ্রতি সাপ্তাহিক ম্যানুয়াল ও অপারেশনস সময়'
                      : 'Manual engineering & ops hours / person / week'}
                  </label>
                  <output htmlFor="roi-weekly-hours" className="roi-slider-value">
                    <AnimatedNumber value={weeklyManualHours} format="integer" variant="subtle" />{' '}
                    {isBn ? 'ঘণ্টা/সপ্তাহ' : 'hrs / wk'}
                  </output>
                </div>
                <input
                  id="roi-weekly-hours"
                  type="range"
                  className="roi-range"
                  min={ROI_BOUNDS.weeklyManualHoursPerPerson.min}
                  max={ROI_BOUNDS.weeklyManualHoursPerPerson.max}
                  step={ROI_BOUNDS.weeklyManualHoursPerPerson.step}
                  value={weeklyManualHours}
                  onChange={(e) => {
                    setWeeklyManualHours(Number(e.target.value));
                    playUiSound('tick');
                  }}
                />
                <div className="roi-slider-bounds" aria-hidden="true">
                  <span>
                    {ROI_BOUNDS.weeklyManualHoursPerPerson.min} {isBn ? 'ঘণ্টা' : 'hrs'}
                  </span>
                  <span>
                    {ROI_BOUNDS.weeklyManualHoursPerPerson.max} {isBn ? 'ঘণ্টা' : 'hrs'}
                  </span>
                </div>
              </div>

              <div className="roi-slider-field">
                <div className="roi-slider-top">
                  <label htmlFor="roi-hourly-rate">
                    {isBn
                      ? `গড় ঘণ্টাপ্রতি টিম খরচ (${currency === 'USD' ? 'USD' : 'টাকা'})`
                      : `Blended hourly team cost (${currency})`}
                  </label>
                  <output htmlFor="roi-hourly-rate" className="roi-slider-value">
                    <AnimatedNumber
                      value={
                        currency === 'USD' ? convertBdtToUsd(hourlyRateBdt, 1) : hourlyRateBdt
                      }
                      format={moneyFormat}
                      variant="subtle"
                    />
                    {isBn ? '/ঘণ্টা' : '/hr'}
                  </output>
                </div>
                <input
                  id="roi-hourly-rate"
                  type="range"
                  className="roi-range"
                  min={ROI_BOUNDS.hourlyRateBdt.min}
                  max={ROI_BOUNDS.hourlyRateBdt.max}
                  step={ROI_BOUNDS.hourlyRateBdt.step}
                  value={hourlyRateBdt}
                  onChange={(e) => {
                    setHourlyRateBdt(Number(e.target.value));
                    playUiSound('tick');
                  }}
                />
                <div className="roi-slider-bounds" aria-hidden="true">
                  <span>{formatMoney(ROI_BOUNDS.hourlyRateBdt.min, currency, { roundUsdTo: 1 })}</span>
                  <span>{formatMoney(ROI_BOUNDS.hourlyRateBdt.max, currency, { roundUsdTo: 1 })}</span>
                </div>
              </div>
            </div>

            {/* Workflow selection list */}
            <fieldset className="roi-workflows-fieldset">
              <legend className="roi-sub-label">
                {isBn
                  ? 'Gemini AI ও Google Workspace ওয়ার্কফ্লো নির্বাচন করুন'
                  : 'Select Gemini AI & Google Workspace workflows'}
              </legend>
              <div className="roi-workflow-list">
                {ROI_WORKFLOWS.map((wf) => {
                  const checked = selectedWorkflows.includes(wf.id);
                  const contrib = contributionById.get(wf.id);
                  const categoryLabel =
                    wf.category === 'engineering'
                      ? isBn
                        ? 'ইঞ্জিনিয়ারিং'
                        : 'Engineering'
                      : isBn
                        ? 'অপারেশনস'
                        : 'Operations';
                  return (
                    <label
                      key={wf.id}
                      className={`roi-workflow-row${checked ? ' is-selected' : ''}`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleWorkflow(wf.id)}
                      />
                      <span className="roi-workflow-copy">
                        <span className="roi-workflow-meta">
                          <span>{wf.stack}</span>
                          <span aria-hidden="true">·</span>
                          <span>{categoryLabel}</span>
                        </span>
                        <strong className="roi-workflow-title">
                          {isBn ? wf.bn.label : wf.en.label}
                        </strong>
                        <span className="roi-workflow-detail">
                          {isBn ? wf.bn.detail : wf.en.detail}
                        </span>
                      </span>
                      <span className="roi-workflow-impact">
                        {checked && contrib ? (
                          <>
                            <AnimatedNumber value={contrib.hours} format="integer" variant="subtle" />{' '}
                            {isBn ? 'ঘণ্টা/বছর' : 'hrs/yr'}
                          </>
                        ) : (
                          '—'
                        )}
                      </span>
                    </label>
                  );
                })}
              </div>
            </fieldset>

            {/* Adoption pace */}
            <div className="roi-adoption-row">
              <span className="roi-sub-label">
                {isBn ? 'টিম অ্যাডপশন অনুমান' : 'Team adoption pace'}
              </span>
              <div
                className="roi-adoption-group"
                role="group"
                aria-label={isBn ? 'টিম অ্যাডপশন অনুমান' : 'Team adoption pace'}
              >
                {ADOPTION_OPTIONS.map((opt) => {
                  const isSelected = adoptionPace === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      aria-pressed={isSelected}
                      className={`roi-seg-btn roi-seg-btn-sm${isSelected ? ' is-active' : ''}`}
                      onClick={() => setAdoptionPace(opt.id)}
                    >
                      {isSelected && (
                        <motion.span
                          layoutId="geo-roi-adoption-plate"
                          className="geo-tab-plate"
                          aria-hidden="true"
                          transition={tabTransition}
                        />
                      )}
                      <span className="geo-tab-label">{isBn ? opt.bn : opt.en}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Right column: Live Annual ROI Output Panel */}
          <div
            ref={outputPanelRef}
            className="roi-output-panel"
            aria-live="polite"
            data-testid="roi-output-summary"
          >
            <div className="roi-hero-metric">
              <div className="roi-hero-kicker-row">
                <span className="roi-metric-kicker">
                  {isBn
                    ? 'আনুমানিক বার্ষিক সাশ্রয়কৃত সময়'
                    : 'Estimated annual hours reclaimed'}
                </span>
                {hoursShift && hoursDeltaLabel && (
                  <motion.span
                    key={hoursShift.seq}
                    className={`roi-delta-cue${hoursShift.delta > 0 ? ' is-up' : ' is-down'}`}
                    data-testid="roi-hours-delta"
                    initial={prefersReduced ? { opacity: 0 } : { opacity: 0, y: hoursShift.delta > 0 ? 5 : -5 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: prefersReduced ? 0.12 : 0.24, ease: [0.16, 1, 0.3, 1] }}
                  >
                    {hoursDeltaLabel} {isBn ? 'ঘণ্টা' : 'hrs'}
                  </motion.span>
                )}
              </div>
              <p className="roi-big-number">
                <AnimatedNumber
                  value={estimate.annualHoursSaved}
                  format="integer"
                  variant="hero"
                  animateOnView
                />
                <span>{isBn ? ' ঘণ্টা / বছর' : ' hrs / year'}</span>
              </p>
              <p className="roi-bdt-value">
                {isBn ? 'আনুমানিক বার্ষিক মূল্য: ' : 'Estimated annual value: '}
                <strong>
                  <AnimatedNumber
                    value={
                      currency === 'USD'
                        ? convertBdtToUsd(estimate.annualSavingsBdt, 50)
                        : estimate.annualSavingsBdt
                    }
                    format={moneyFormat}
                    variant="emphasis"
                    animateOnView
                  />
                </strong>
                <span>
                  {' '}
                  (
                  <AnimatedNumber
                    value={
                      currency === 'USD'
                        ? convertBdtToUsd(estimate.monthlySavingsBdt, 10)
                        : estimate.monthlySavingsBdt
                    }
                    format={moneyFormat}
                    variant="subtle"
                    animateOnView
                  />
                  {isBn ? '/মাস' : '/mo'})
                </span>
              </p>
            </div>

            {selectedWorkflows.length === 0 ? (
              <div className="roi-empty-state">
                <p>
                  {isBn
                    ? 'বার্ষিক সময় ও খরচ সাশ্রয় হিসাব করতে বাম পাশ থেকে অন্তত একটি Gemini AI বা Google Workspace ওয়ার্কফ্লো নির্বাচন করুন।'
                    : 'Select at least one Gemini AI or Google Workspace workflow on the left to model annual hours and taka savings.'}
                </p>
              </div>
            ) : (
              <>
                {/* Engineering vs Operations split bar */}
                <div className="roi-split-block">
                  <div className="roi-split-head">
                    <span className="roi-sub-label">
                      {isBn
                        ? 'ইঞ্জিনিয়ারিং বনাম অপারেশনস সময় বিভাজন'
                        : 'Engineering vs. Workspace operations split'}
                    </span>
                    <span className="roi-split-total">
                      <AnimatedNumber
                        value={Math.round(estimate.effectiveRecoveryRate * 100)}
                        format="percent"
                        variant="subtle"
                      />{' '}
                      {isBn ? 'পুনরুদ্ধার হার' : 'recovery'}
                    </span>
                  </div>
                  <div
                    className="roi-split-bar"
                    role="img"
                    aria-label={
                      isBn
                        ? `ইঞ্জিনিয়ারিং ${estimate.engineeringSharePercent}% (${estimate.annualEngineeringHoursSaved} ঘণ্টা), অপারেশনস ${estimate.opsSharePercent}% (${estimate.annualOpsHoursSaved} ঘণ্টা)`
                        : `Engineering ${estimate.engineeringSharePercent}% (${estimate.annualEngineeringHoursSaved} hours), Workspace operations ${estimate.opsSharePercent}% (${estimate.annualOpsHoursSaved} hours)`
                    }
                  >
                    <motion.div
                      className="roi-split-eng"
                      initial={prefersReduced ? false : { width: '0%' }}
                      animate={{
                        width: chartsActive ? `${estimate.engineeringSharePercent}%` : '0%',
                      }}
                      transition={getChartSpringTransition(0, prefersReduced, {
                        staggerSec: 0.08,
                        stiffness: 215,
                        damping: 22,
                        mass: 0.78,
                      })}
                    />
                    <motion.div
                      className="roi-split-ops"
                      initial={prefersReduced ? false : { width: '0%' }}
                      animate={{
                        width: chartsActive ? `${estimate.opsSharePercent}%` : '0%',
                      }}
                      transition={getChartSpringTransition(1, prefersReduced, {
                        staggerSec: 0.08,
                        stiffness: 215,
                        damping: 22,
                        mass: 0.78,
                      })}
                    />
                  </div>
                  <div className="roi-split-legend">
                    <motion.div
                      initial={prefersReduced ? false : { opacity: 0, y: 6 }}
                      animate={chartsActive ? { opacity: 1, y: 0 } : { opacity: 0, y: 6 }}
                      transition={getMetricCardTransition(0, prefersReduced, 0.06)}
                    >
                      <span className="roi-swatch roi-swatch-eng" aria-hidden="true" />
                      <span>
                        {isBn ? 'ইঞ্জিনিয়ারিং: ' : 'Engineering: '}
                        <strong>
                          <AnimatedNumber
                            value={estimate.annualEngineeringHoursSaved}
                            format="integer"
                            variant="subtle"
                          />{' '}
                          {isBn ? 'ঘণ্টা' : 'hrs'}
                        </strong>{' '}
                        (
                        <AnimatedNumber
                          value={estimate.engineeringSharePercent}
                          format="percent"
                          variant="subtle"
                        />
                        )
                      </span>
                    </motion.div>
                    <motion.div
                      initial={prefersReduced ? false : { opacity: 0, y: 6 }}
                      animate={chartsActive ? { opacity: 1, y: 0 } : { opacity: 0, y: 6 }}
                      transition={getMetricCardTransition(1, prefersReduced, 0.06)}
                    >
                      <span className="roi-swatch roi-swatch-ops" aria-hidden="true" />
                      <span>
                        {isBn ? 'Workspace অপারেশনস: ' : 'Workspace ops: '}
                        <strong>
                          <AnimatedNumber
                            value={estimate.annualOpsHoursSaved}
                            format="integer"
                            variant="subtle"
                          />{' '}
                          {isBn ? 'ঘণ্টা' : 'hrs'}
                        </strong>{' '}
                        (
                        <AnimatedNumber
                          value={estimate.opsSharePercent}
                          format="percent"
                          variant="subtle"
                        />
                        )
                      </span>
                    </motion.div>
                  </div>
                </div>

                {/* 3 secondary KPIs with staggered spring reveal and normalized hairline meters */}
                <div className="roi-kpi-strip">
                  <motion.div
                    className="roi-kpi-cell"
                    initial={prefersReduced ? false : { opacity: 0, y: 10 }}
                    animate={chartsActive ? { opacity: 1, y: 0 } : { opacity: 0, y: 10 }}
                    transition={getMetricCardTransition(0, prefersReduced, 0.06)}
                  >
                    <span>{isBn ? 'মাসিক সাশ্রয়' : 'Monthly hours'}</span>
                    <b>
                      <AnimatedNumber
                        value={estimate.monthlyHoursSaved}
                        format="integer"
                        variant="kpi"
                        animateOnView
                      />{' '}
                      {isBn ? 'ঘণ্টা' : 'hrs'}
                    </b>
                    <div className="roi-kpi-meter" aria-hidden="true">
                      <motion.div
                        className="roi-kpi-meter-fill is-gold"
                        initial={prefersReduced ? false : { scaleX: 0 }}
                        animate={{ scaleX: chartsActive ? kpiFillRatios.monthlyHours : 0 }}
                        transition={getChartSpringTransition(0, prefersReduced, {
                          baseDelaySec: 0.06,
                          staggerSec: 0.075,
                        })}
                      />
                    </div>
                  </motion.div>
                  <motion.div
                    className="roi-kpi-cell"
                    initial={prefersReduced ? false : { opacity: 0, y: 10 }}
                    animate={chartsActive ? { opacity: 1, y: 0 } : { opacity: 0, y: 10 }}
                    transition={getMetricCardTransition(1, prefersReduced, 0.06)}
                  >
                    <span>{isBn ? 'মুক্ত পূর্ণকালীন সক্ষমতা' : 'Capacity freed'}</span>
                    <b>
                      <AnimatedNumber
                        value={estimate.fteEquivalent}
                        format="decimal1"
                        variant="kpi"
                        animateOnView
                      />{' '}
                      {isBn ? 'FTE' : 'FTE'}
                    </b>
                    <div className="roi-kpi-meter" aria-hidden="true">
                      <motion.div
                        className="roi-kpi-meter-fill is-ivory"
                        initial={prefersReduced ? false : { scaleX: 0 }}
                        animate={{ scaleX: chartsActive ? kpiFillRatios.fteCapacity : 0 }}
                        transition={getChartSpringTransition(1, prefersReduced, {
                          baseDelaySec: 0.06,
                          staggerSec: 0.075,
                        })}
                      />
                    </div>
                  </motion.div>
                  <motion.div
                    className="roi-kpi-cell"
                    initial={prefersReduced ? false : { opacity: 0, y: 10 }}
                    animate={chartsActive ? { opacity: 1, y: 0 } : { opacity: 0, y: 10 }}
                    transition={getMetricCardTransition(2, prefersReduced, 0.06)}
                  >
                    <span>{isBn ? 'বর্তমান ম্যানুয়াল লোড' : 'Manual baseline'}</span>
                    <b>
                      <AnimatedNumber
                        value={estimate.annualManualHours}
                        format="integer"
                        variant="kpi"
                        animateOnView
                      />{' '}
                      {isBn ? 'ঘণ্টা/বছর' : 'hrs/yr'}
                    </b>
                    <div className="roi-kpi-meter" aria-hidden="true">
                      <motion.div
                        className="roi-kpi-meter-fill is-steel"
                        initial={prefersReduced ? false : { scaleX: 0 }}
                        animate={{ scaleX: chartsActive ? kpiFillRatios.manualBaseline : 0 }}
                        transition={getChartSpringTransition(2, prefersReduced, {
                          baseDelaySec: 0.06,
                          staggerSec: 0.075,
                        })}
                      />
                    </div>
                  </motion.div>
                </div>

                {/* Per-workflow breakdown with staggered horizontal spring bars */}
                <div className="roi-breakdown-block">
                  <span className="roi-sub-label">
                    {isBn ? 'নির্বাচিত ওয়ার্কফ্লো অনুযায়ী বিশ্লেষণ' : 'Savings by workflow'}
                  </span>
                  <ul className="roi-breakdown-list" role="list" data-testid="roi-breakdown-chart">
                    <AnimatePresence initial={false}>
                      {estimate.contributions.map((item, idx) => {
                        const wf = ROI_WORKFLOWS.find((entry) => entry.id === item.id);
                        if (!wf) return null;
                        const barScale = computeWorkflowBarScale(item.sharePercent);
                        const isEng = wf.category === 'engineering';
                        return (
                          <motion.li
                            key={item.id}
                            layout={prefersReduced ? undefined : 'position'}
                            className="roi-breakdown-item"
                            initial={prefersReduced ? false : { opacity: 0, y: 8 }}
                            animate={chartsActive ? { opacity: 1, y: 0 } : { opacity: 0, y: 8 }}
                            exit={prefersReduced ? { opacity: 0 } : { opacity: 0, y: -6 }}
                            transition={getMetricCardTransition(idx, prefersReduced, 0.03)}
                          >
                            <div className="roi-breakdown-row-top">
                              <span className="roi-breakdown-name">
                                {isBn ? wf.bn.label : wf.en.label}
                              </span>
                              <span className="roi-breakdown-vals">
                                <strong>
                                  <AnimatedNumber
                                    value={item.annualHoursSaved}
                                    format="integer"
                                    variant="subtle"
                                  />{' '}
                                  {isBn ? 'ঘণ্টা' : 'hrs'}
                                </strong>
                                <span aria-hidden="true">·</span>
                                <span>
                                  <AnimatedNumber
                                    value={
                                      currency === 'USD'
                                        ? convertBdtToUsd(item.annualSavingsBdt, 10)
                                        : item.annualSavingsBdt
                                    }
                                    format={moneyFormat}
                                    variant="subtle"
                                  />
                                </span>
                                <span aria-hidden="true">·</span>
                                <span className="roi-breakdown-share">
                                  <AnimatedNumber
                                    value={item.sharePercent}
                                    format="percent"
                                    variant="subtle"
                                  />
                                </span>
                              </span>
                            </div>
                            <div className="roi-breakdown-track" aria-hidden="true">
                              <motion.div
                                className={`roi-breakdown-fill ${isEng ? 'is-eng' : 'is-ops'}`}
                                initial={prefersReduced ? false : { scaleX: 0 }}
                                animate={{ scaleX: chartsActive ? barScale : 0 }}
                                transition={getChartSpringTransition(idx, prefersReduced, {
                                  baseDelaySec: 0.05,
                                  staggerSec: 0.07,
                                  stiffness: 205,
                                  damping: 22,
                                  mass: 0.78,
                                })}
                              />
                            </div>
                          </motion.li>
                        );
                      })}
                    </AnimatePresence>
                  </ul>
                </div>
              </>
            )}

            <p className="roi-assumptions">
              {isBn
                ? `হিসাবের ভিত্তি: বছরে ${WORKING_WEEKS_PER_YEAR} কর্মসপ্তাহ (ঈদ ও সরকারি ছুটি বাদে), সর্বোচ্চ ৬৫% রক্ষণশীল অটোমেশন সীমা${estimate.isCapped ? ' (এখন প্রযোজ্য)' : ''}। প্রথম ধাপে আমরা একটি ছোট প্রোডাকশন পাইলট দিয়ে প্রকৃত সময় সাশ্রয় যাচাই করি।`
                : `Model basis: ${WORKING_WEEKS_PER_YEAR} Dhaka working weeks/year and a conservative 65% ceiling${estimate.isCapped ? ' (active cap applied)' : ''}. We always validate real hours saved in a scoped pilot before rolling out wider automation.`}
            </p>

            <div className="roi-output-actions">
              <WhatsAppCta href={estimate.whatsappHref} className="roi-primary-cta">
                {isBn ? 'WhatsApp-এ পাইলট স্কোপ করুন' : 'Scope this pilot on WhatsApp'}
              </WhatsAppCta>
              <button
                type="button"
                className="proposal-trigger-btn"
                data-sound="cta"
                onClick={() => {
                  syncRoiBrief();
                  setProposalOpen(true);
                }}
              >
                {isBn ? 'এক্সিকিউটিভ ব্রিফ ডাউনলোড' : 'Generate Executive Brief'}
              </button>
              <a
                href="/contact"
                className="text-link brief-carry-link"
                data-sound="cta"
                onClick={(e) => {
                  syncRoiBrief();
                  handleNav('/contact', e);
                }}
              >
                {isBn ? 'এই হিসাবসহ প্রজেক্ট ব্রিফ পাঠান' : 'Carry ROI into Contact brief'}{' '}
                <span aria-hidden="true">›</span>
              </a>
            </div>
          </div>
        </div>
      </div>
      <ProposalBriefModal
        open={proposalOpen}
        onClose={() => setProposalOpen(false)}
        briefInput={proposalInput}
        onCarryToContact={handleCarryToContactFromModal}
        onOpenStudio={onNavigate ? () => onNavigate('/studio') : undefined}
      />
    </section>
  );
}
