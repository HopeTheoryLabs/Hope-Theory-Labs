import { useEffect, useRef, useState, type MouseEvent } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { getGeometricTabTransition } from '../utils/tabMotion';
import {
  WORKFLOW_SCENARIOS,
  buildWorkflowWhatsAppHref,
  getWorkflowScenario,
  type ApprovalDecision,
  type WorkflowScenarioId,
} from '../utils/workflowSandbox';
import { useLang } from './LanguageProvider';
import { useBriefContext } from './BriefContextProvider';
import { SectionMarker } from './SectionMarker';
import { WhatsAppCta } from './WhatsAppCta';

interface AiWorkflowSandboxProps {
  onNavigate?: (href: string) => void;
  markerIndex?: string;
}

export function AiWorkflowSandbox({ onNavigate, markerIndex = '005B' }: AiWorkflowSandboxProps) {
  const { lang } = useLang();
  const isBn = lang === 'bn';
  const { setSandboxBrief } = useBriefContext();
  const prefersReduced = useReducedMotion() ?? false;
  const tabTransition = getGeometricTabTransition(prefersReduced);

  const [scenarioId, setScenarioId] = useState<WorkflowScenarioId>('supplier-po');
  const [activeStage, setActiveStage] = useState<number>(3);
  const [decision, setDecision] = useState<ApprovalDecision>('pending');
  const timersRef = useRef<number[]>([]);

  const scenario = getWorkflowScenario(scenarioId);

  const clearTimers = () => {
    for (const id of timersRef.current) window.clearTimeout(id);
    timersRef.current = [];
  };

  useEffect(() => clearTimers, []);

  const runStageTrace = () => {
    clearTimers();
    if (prefersReduced) {
      setActiveStage(3);
      return;
    }
    setActiveStage(0);
    timersRef.current = [
      window.setTimeout(() => setActiveStage(1), 150),
      window.setTimeout(() => setActiveStage(2), 320),
      window.setTimeout(() => setActiveStage(3), 490),
    ];
  };

  const handleSelectScenario = (id: WorkflowScenarioId) => {
    setScenarioId(id);
    setDecision('pending');
    runStageTrace();
  };

  const handleReplay = () => {
    setDecision('pending');
    runStageTrace();
  };

  const handleNav = (e: MouseEvent<HTMLAnchorElement>, href: string) => {
    if (!onNavigate) return;
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    onNavigate(href);
  };

  const waHref = buildWorkflowWhatsAppHref(scenario, decision, lang);

  return (
    <section
      id="workflow-sandbox"
      className="sandbox-section border-b border-paper/10"
      aria-labelledby="sandbox-heading"
    >
      <SectionMarker index={markerIndex} />
      <div className="sandbox-inner scene-copy">
        <div className="sandbox-head">
          <div>
            <p className="eyebrow">
              {isBn ? 'ইন্টারেক্টিভ ওয়ার্কফ্লো প্রিভিউ · নমুনা ডেটা' : 'Interactive workflow preview · Sample data'}
            </p>
            <h2 id="sandbox-heading">
              {isBn
                ? 'এআই কীভাবে অগোছালো ইনপুট গুছিয়ে মানুষের অনুমোদনের জন্য তৈরি করে।'
                : 'See how AI turns messy inputs into human-approved actions.'}
            </h2>
            <p className="sandbox-intro">
              {isBn
                ? 'নিচের যেকোনো একটি ঢাকা অপারেশনস নমুনা বেছে নিন। সিস্টেমটি বাংলা ও ইংরেজি তথ্য আলাদা করে কাঠামোবদ্ধ রেকর্ড তৈরি করে—তবে আপনার টিমের অনুমোদন ছাড়া কোনো লেজার বা গ্রাহককে বার্তা পাঠায় না।'
                : 'Pick a real Dhaka operations scenario below. The pipeline structures mixed Bangla and English inputs into clean records, then pauses at an explicit human approval gate before writing to your ledger or messaging a customer.'}
            </p>
          </div>
        </div>

        <div className="sandbox-toolbar">
          <div
            className="sandbox-tabs"
            role="group"
            aria-label={isBn ? 'ওয়ার্কফ্লো নমুনা বেছে নিন' : 'Choose a workflow scenario'}
          >
            {WORKFLOW_SCENARIOS.map((item) => {
              const active = item.id === scenario.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-pressed={active}
                  data-cursor="RUN"
                  className={`sandbox-tab-btn${active ? ' is-active' : ''}`}
                  onClick={() => handleSelectScenario(item.id)}
                >
                  {active && (
                    <motion.span
                      layoutId="geo-sandbox-scenario-plate"
                      className="geo-tab-plate"
                      transition={tabTransition}
                      aria-hidden="true"
                    />
                  )}
                  <span className="geo-tab-label">{item.tabLabel[lang]}</span>
                </button>
              );
            })}
          </div>
          <button
            type="button"
            className="roi-reset-btn"
            data-cursor="RUN"
            onClick={handleReplay}
          >
            {isBn ? 'আবার চালান' : 'Replay trace'}
          </button>
        </div>

        <ol
          className="sandbox-pipeline"
          aria-label={isBn ? 'ওয়ার্কফ্লো ধাপসমূহ' : 'Workflow pipeline stages'}
        >
          {scenario.stages.map((stage, idx) => {
            const isComplete = idx < activeStage || (idx === 3 && decision !== 'pending');
            const isCurrent = idx === activeStage && (idx < 3 || decision === 'pending');
            return (
              <li
                key={stage.id}
                className={`sandbox-stage${isComplete ? ' is-complete' : ''}${isCurrent ? ' is-current' : ''}`}
              >
                <span className="sandbox-stage-index" aria-hidden="true">
                  0{idx + 1}
                </span>
                <strong>{stage.label[lang]}</strong>
                <span>{stage.detail[lang]}</span>
              </li>
            );
          })}
        </ol>

        <div className="sandbox-workspace" data-testid="workflow-sandbox-output">
          <div className="sandbox-panel sandbox-panel-input">
            <div className="sandbox-panel-meta">
              <span>{scenario.rawInputTitle[lang]}</span>
              <span aria-hidden="true">·</span>
              <span>{scenario.sourceChannel[lang]}</span>
            </div>
            <AnimatePresence mode="wait">
              <motion.pre
                key={`${scenario.id}-${lang}-raw`}
                className="sandbox-raw-text"
                initial={prefersReduced ? false : { opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={prefersReduced ? undefined : { opacity: 0, y: -4 }}
                transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              >
                {scenario.rawInputText[lang]}
              </motion.pre>
            </AnimatePresence>
            <p className="sandbox-panel-note">
              {isBn
                ? 'লক্ষ্য সিস্টেম: '
                : 'Target destination: '}
              <strong>{scenario.destinationLabel[lang]}</strong>
            </p>
          </div>

          <div className="sandbox-panel sandbox-panel-output">
            <div className="sandbox-panel-meta">
              <span>{isBn ? 'কাঠামোবদ্ধ আউটপুট রেকর্ড' : 'Structured output record'}</span>
              <span aria-hidden="true">·</span>
              <span>
                {decision === 'approved'
                  ? isBn
                    ? 'অনুমোদিত'
                    : 'Approved'
                  : decision === 'flagged'
                    ? isBn
                      ? 'রিভিউতে রাখা'
                      : 'Held for edit'
                    : isBn
                      ? 'অনুমোদনের অপেক্ষায়'
                      : 'Awaiting review'}
              </span>
            </div>

            <dl className="sandbox-fields">
              {scenario.extractedFields.map((field, idx) => {
                const visible = activeStage >= 1 || prefersReduced;
                return (
                  <motion.div
                    key={`${scenario.id}-${field.key}`}
                    className="sandbox-field-row"
                    initial={prefersReduced ? false : { opacity: 0, x: -6 }}
                    animate={{ opacity: visible ? 1 : 0.25, x: 0 }}
                    transition={{ duration: 0.22, delay: prefersReduced ? 0 : idx * 0.05 }}
                  >
                    <dt>
                      <span>{field.label[lang]}</span>
                      <code className="sandbox-col-key">{field.targetColumn}</code>
                    </dt>
                    <dd>{field.value[lang]}</dd>
                  </motion.div>
                );
              })}
            </dl>

            <div className={`sandbox-gate is-${decision}`} aria-live="polite">
              <p className="sandbox-gate-prompt">
                {decision === 'approved'
                  ? scenario.approvedOutcome[lang]
                  : decision === 'flagged'
                    ? scenario.flaggedOutcome[lang]
                    : scenario.approvalPrompt[lang]}
              </p>
              <div className="sandbox-gate-actions">
                <button
                  type="button"
                  className={`sandbox-approve-btn${decision === 'approved' ? ' is-confirmed' : ''}`}
                  data-cursor="APPROVE"
                  onClick={() => setDecision('approved')}
                >
                  {decision === 'approved'
                    ? isBn
                      ? 'অনুমোদিত ও সিঙ্ক হয়েছে'
                      : 'Approved & synced'
                    : isBn
                      ? 'অনুমোদন ও সিঙ্ক করুন'
                      : 'Approve & sync'}
                </button>
                <button
                  type="button"
                  className={`sandbox-flag-btn${decision === 'flagged' ? ' is-confirmed' : ''}`}
                  data-cursor="EDIT"
                  onClick={() => setDecision('flagged')}
                >
                  {isBn ? 'সম্পাদনার জন্য রাখুন' : 'Hold for manual edit'}
                </button>
              </div>
            </div>
          </div>
        </div>

        <div className="sandbox-footer">
          <p className="sandbox-disclaimer">
            {isBn
              ? 'এটি একটি ব্রাউজার-ভিত্তিক নমুনা সিমুলেশন—কোনো বাহ্যিক ডেটা পাঠানো হচ্ছে না। বাস্তব প্রজেক্টে আমরা আপনার নিজস্ব ডেটা, অনুমোদন নিয়ম ও অডিট লগের সাথে এটি যুক্ত করি।'
              : 'Deterministic browser preview using sample data—no external records are written. In production builds we wire this to your real documents, approval rules, and audit logs.'}
          </p>
          <div className="sandbox-footer-actions">
            <WhatsAppCta href={waHref} size="sm">
              {isBn ? 'এ ধরনের ওয়ার্কফ্লো পাইলট আলোচনা করুন' : 'Scope a workflow like this'}
            </WhatsAppCta>
            <button
              type="button"
              className="text-link brief-carry-link"
              data-sound="cta"
              onClick={() => {
                setSandboxBrief({
                  scenarioId: scenario.id,
                  scenarioLabel: scenario.tabLabel[lang],
                  decision,
                  summary:
                    decision === 'approved'
                      ? scenario.approvedOutcome[lang]
                      : decision === 'flagged'
                        ? scenario.flaggedOutcome[lang]
                        : scenario.approvalPrompt[lang],
                  capturedAt: Date.now(),
                });
                if (onNavigate) {
                  onNavigate('/contact');
                } else if (typeof window !== 'undefined') {
                  window.location.href = '/contact';
                }
              }}
            >
              {isBn ? 'কনট্যাক্ট ব্রিফে যুক্ত করুন' : 'Carry into Contact brief'}{' '}
              <span aria-hidden="true">›</span>
            </button>
            {onNavigate && (
              <a
                href="#roi-calculator"
                className="text-link"
                onClick={(e) => handleNav(e, '#roi-calculator')}
              >
                {isBn ? 'সময় সাশ্রয় হিসাব করুন' : 'Model hours saved'} <span aria-hidden="true">›</span>
              </a>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
