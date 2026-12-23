import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  buildProposalDossier,
  buildProposalFilename,
  buildProposalHtmlDocument,
  buildProposalMarkdown,
  buildShareableBriefUrl,
  type ProposalBriefInput,
} from '../utils/proposalBrief';
import { formatMoney, formatMoneyRange } from '../utils/currency';
import { buildProjectBriefFromDossier } from '../utils/studioDashboard';
import { useFirebaseAuth } from './FirebaseProvider';
import { WhatsAppCta } from './WhatsAppCta';

interface ProposalBriefModalProps {
  open: boolean;
  onClose: () => void;
  briefInput: Omit<ProposalBriefInput, 'preparedFor'> & { preparedFor?: string };
  onCarryToContact?: () => void;
  onOpenStudio?: () => void;
  sharedBanner?: boolean;
}

function triggerFileDownload(filename: string, content: string, mimeType: string) {
  if (typeof document === 'undefined' || typeof URL === 'undefined') return;
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function ProposalBriefModal({
  open,
  onClose,
  briefInput,
  onCarryToContact,
  onOpenStudio,
  sharedBanner = false,
}: ProposalBriefModalProps) {
  const isBn = briefInput.lang === 'bn';
  const { user, signingIn, signInClient } = useFirebaseAuth();
  const [preparedForOverride, setPreparedForOverride] = useState<string | null>(null);
  const [copiedSummary, setCopiedSummary] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [savingToStudio, setSavingToStudio] = useState(false);
  const [studioSaveNote, setStudioSaveNote] = useState<{ ok: boolean; text: string } | null>(null);
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);
  const summaryTimerRef = useRef<number | null>(null);
  const linkTimerRef = useRef<number | null>(null);

  const preparedFor = preparedForOverride ?? briefInput.preparedFor ?? '';
  const setPreparedFor = (value: string) => setPreparedForOverride(value);

  const handleClose = useCallback(() => {
    setStudioSaveNote(null);
    setCopiedLink(false);
    setCopiedSummary(false);
    setPreparedForOverride(null);
    onClose();
  }, [onClose]);

  const effectiveInput = useMemo<ProposalBriefInput>(
    () => ({
      ...briefInput,
      preparedFor,
    }),
    [briefInput, preparedFor],
  );

  const dossier = useMemo(() => buildProposalDossier(effectiveInput), [effectiveInput]);

  const shareUrl = useMemo(() => {
    if (!open) return '';
    return buildShareableBriefUrl(effectiveInput);
  }, [open, effectiveInput]);

  useEffect(() => {
    return () => {
      if (summaryTimerRef.current !== null) window.clearTimeout(summaryTimerRef.current);
      if (linkTimerRef.current !== null) window.clearTimeout(linkTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    const prevFocused = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    document.body.style.overflow = 'hidden';
    const focusTimer = window.setTimeout(() => closeBtnRef.current?.focus(), 0);
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        handleClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.clearTimeout(focusTimer);
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
      prevFocused?.focus?.();
    };
  }, [open, handleClose]);

  if (!open || typeof document === 'undefined') return null;

  const handleDownloadHtml = () => {
    const html = buildProposalHtmlDocument(dossier);
    triggerFileDownload(
      buildProposalFilename(dossier, 'html'),
      html,
      'text/html;charset=utf-8',
    );
  };

  const handleDownloadMarkdown = () => {
    const md = buildProposalMarkdown(dossier);
    triggerFileDownload(
      buildProposalFilename(dossier, 'md'),
      md,
      'text/markdown;charset=utf-8',
    );
  };

  const handleCopySummary = async () => {
    const md = buildProposalMarkdown(dossier);
    try {
      await navigator.clipboard.writeText(md);
      setCopiedSummary(true);
      if (summaryTimerRef.current !== null) window.clearTimeout(summaryTimerRef.current);
      summaryTimerRef.current = window.setTimeout(() => setCopiedSummary(false), 2200);
    } catch {
      /* fallback silently if clipboard API restricted */
    }
  };

  const handleCopyShareLink = async () => {
    if (!shareUrl) return;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedLink(true);
      if (linkTimerRef.current !== null) window.clearTimeout(linkTimerRef.current);
      linkTimerRef.current = window.setTimeout(() => setCopiedLink(false), 2600);
    } catch {
      /* fallback: update URL bar so visitor can copy directly */
      try {
        const parsed = new URL(shareUrl);
        window.history.replaceState(null, '', `${parsed.pathname}${parsed.search}`);
        setCopiedLink(true);
        if (linkTimerRef.current !== null) window.clearTimeout(linkTimerRef.current);
        linkTimerRef.current = window.setTimeout(() => setCopiedLink(false), 2600);
      } catch {
        /* ignore */
      }
    }
  };

  const handleSaveToStudio = async () => {
    if (savingToStudio) return;
    setStudioSaveNote(null);
    setSavingToStudio(true);
    try {
      const activeUser = user ?? (await signInClient());
      if (!activeUser) {
        setStudioSaveNote({
          ok: false,
          text: isBn
            ? 'ব্রিফ সংরক্ষণ করতে Google সাইন-ইন সম্পন্ন করুন।'
            : 'Sign in with Google to save this brief to your Studio workspace.',
        });
        return;
      }
      const { createProjectBriefInFirestore } = await import('../lib/firestoreStore');
      const draft = buildProjectBriefFromDossier(
        dossier,
        activeUser.email || 'hopetheorylabs@gmail.com',
      );
      await createProjectBriefInFirestore(activeUser.uid, draft);
      setStudioSaveNote({
        ok: true,
        text: isBn
          ? 'স্টুডিও ব্রিফ ড্যাশবোর্ডে সংরক্ষিত হয়েছে — আমাদের ঢাকা টিম এটি দেখতে পারবে।'
          : 'Saved to Studio Briefs — visible in your workspace and our Dhaka review queue.',
      });
    } catch {
      setStudioSaveNote({
        ok: false,
        text: isBn
          ? 'এই মুহূর্তে Firestore-এ সংরক্ষণ করা যায়নি। নিচের লিংক বা WhatsApp ব্যবহার করুন।'
          : 'Could not save to Firestore right now. Use the share link or WhatsApp below.',
      });
    } finally {
      setSavingToStudio(false);
    }
  };

  return createPortal(
    <div
      className="proposal-modal-backdrop"
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget) handleClose();
      }}
    >
      <div
        className="proposal-modal-sheet"
        role="dialog"
        aria-modal="true"
        aria-labelledby="proposal-modal-title"
      >
        <div className="proposal-modal-toolbar">
          <div className="proposal-toolbar-meta">
            {sharedBanner && (
              <>
                <span className="proposal-shared-tag">
                  {isBn ? 'শেয়ার করা ব্রিফ' : 'Shared Executive Brief'}
                </span>
                <span aria-hidden="true">·</span>
              </>
            )}
            <span>{dossier.referenceId}</span>
            <span aria-hidden="true">·</span>
            <span>{dossier.dateLabel}</span>
          </div>
          <button
            ref={closeBtnRef}
            type="button"
            className="proposal-close-btn"
            aria-label={isBn ? 'প্রস্তাবনা ব্রিফ বন্ধ করুন' : 'Close proposal brief'}
            onClick={handleClose}
          >
            {isBn ? 'বন্ধ করুন ×' : 'Close ×'}
          </button>
        </div>

        <div className="proposal-paper-body">
          <header className="proposal-paper-head">
            <div>
              <p className="proposal-paper-eyebrow">{dossier.subtitle}</p>
              <h2 id="proposal-modal-title">{dossier.title}</h2>
            </div>
            <label className="proposal-for-field">
              <span>{isBn ? 'প্রতিষ্ঠান বা টিমের নাম (ঐচ্ছিক)' : 'Prepared for (optional)'}</span>
              <input
                type="text"
                maxLength={80}
                value={preparedFor}
                onChange={(e) => setPreparedFor(e.target.value)}
                placeholder={isBn ? 'যেমন: Apex Group Dhaka' : 'e.g. Acme Operations Dhaka'}
              />
            </label>
          </header>

          <dl className="proposal-kpi-grid">
            {dossier.kpis.map((kpi) => (
              <div key={kpi.label} className="proposal-kpi-card">
                <dt>{kpi.label}</dt>
                <dd>{kpi.value}</dd>
              </div>
            ))}
          </dl>

          <div className="proposal-section">
            <h3>{isBn ? 'সংক্ষিপ্ত সারসংক্ষেপ' : 'Executive Summary'}</h3>
            <p>{dossier.executiveSummary}</p>
          </div>

          {dossier.roi && dossier.roi.workflows && dossier.roi.workflows.length > 0 && (
            <div className="proposal-section">
              <h3>{isBn ? 'নির্বাচিত AI ও Workspace ওয়ার্কফ্লো' : 'Modeled AI & Workspace Workflows'}</h3>
              <ul className="proposal-table-list" role="list">
                {dossier.roi.workflows.map((wf) => (
                  <li key={wf.label}>
                    <span>{wf.label}</span>
                    <b>
                      {wf.annualHoursSaved.toLocaleString('en-US')} {isBn ? 'ঘণ্টা' : 'hrs'} ·{' '}
                      {formatMoney(wf.annualSavingsBdt, dossier.currency, { roundUsdTo: 10 })} (
                      {wf.sharePercent}%)
                    </b>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {dossier.scope && (
            <div className="proposal-section">
              <h3>{isBn ? 'স্কোপ ও স্প্রিন্ট রোডম্যাপ' : 'Scope & Sprint Roadmap'}</h3>
              <p className="proposal-scope-line">
                <strong>{dossier.scope.trackLabel}</strong> · {dossier.scope.totalWeeks}{' '}
                {isBn ? 'সপ্তাহ' : 'weeks'} ·{' '}
                {formatMoneyRange(dossier.scope.minBdt, dossier.scope.maxBdt, dossier.currency)}
              </p>
              {dossier.scope.modules.length > 0 && (
                <p className="proposal-modules-line">
                  {isBn ? 'মডিউল: ' : 'Modules: '}
                  {dossier.scope.modules.join(' · ')}
                </p>
              )}
              {dossier.scope.phases && dossier.scope.phases.length > 0 && (
                <ul className="proposal-table-list" role="list">
                  {dossier.scope.phases.map((phase) => (
                    <li key={`${phase.weekSpan}-${phase.title}`}>
                      <span>
                        <strong>{phase.weekSpan}</strong> — {phase.title}
                      </span>
                      <b>{phase.deliverable}</b>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}

          <div className="proposal-section proposal-share-strip">
            <div className="proposal-share-copy">
              <h3>{isBn ? 'শেয়ারযোগ্য এক্সিকিউটিভ লিংক' : 'Shareable Executive Link'}</h3>
              <p>
                {isBn
                  ? 'এই লিংকটি শেয়ার করলে আপনার পার্টনার বা ফাউন্ডার সরাসরি এই পূর্ণ প্রস্তাবনা ব্রিফটি দেখতে পারবেন — কোনো লগইন ছাড়াই।'
                  : 'Send this direct URL to stakeholders or co-founders to open this exact modeled brief in any browser with zero sign-in required.'}
              </p>
            </div>
            <div className="proposal-share-btns">
              <button
                type="button"
                className="proposal-secondary-btn is-accent"
                data-testid="copy-shareable-brief-link"
                onClick={() => void handleCopyShareLink()}
              >
                {copiedLink
                  ? isBn
                    ? 'শেয়ার লিংক কপি হয়েছে ✓'
                    : 'Shareable link copied ✓'
                  : isBn
                    ? 'শেয়ার লিংক কপি করুন'
                    : 'Copy shareable link'}
              </button>
              <button
                type="button"
                className="proposal-secondary-btn"
                disabled={savingToStudio || signingIn}
                onClick={() => void handleSaveToStudio()}
              >
                {savingToStudio
                  ? isBn
                    ? 'সংরক্ষণ হচ্ছে…'
                    : 'Saving…'
                  : user
                    ? isBn
                      ? 'স্টুডিও ব্রিফে জমা দিন'
                      : 'Submit to Studio Briefs'
                    : isBn
                      ? 'Google দিয়ে সংরক্ষণ করুন'
                      : 'Sign in & Save Brief'}
              </button>
            </div>
            {studioSaveNote && (
              <p
                className={`proposal-save-feedback${studioSaveNote.ok ? ' is-ok' : ' is-err'}`}
                role="status"
              >
                <span>{studioSaveNote.text}</span>
                {studioSaveNote.ok && onOpenStudio && (
                  <button
                    type="button"
                    className="proposal-quiet-action"
                    onClick={() => {
                      handleClose();
                      onOpenStudio();
                    }}
                  >
                    {isBn ? 'স্টুডিও ড্যাশবোর্ড খুলুন ›' : 'Open Studio Dashboard ›'}
                  </button>
                )}
              </p>
            )}
          </div>

          <div className="proposal-section proposal-two-col">
            <div>
              <h3>{isBn ? 'ইঞ্জিনিয়ারিং নিশ্চয়তা' : 'Operating Guarantees'}</h3>
              <ul className="proposal-bullet-list">
                {dossier.guarantees.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
            <div>
              <h3>{isBn ? 'পরবর্তী ধাপ' : 'Recommended Kickoff'}</h3>
              <ol className="proposal-numbered-list">
                {dossier.kickoffSteps.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ol>
            </div>
          </div>
        </div>

        <div className="proposal-modal-actions">
          <button
            type="button"
            className="primary-cta proposal-download-btn"
            onClick={handleDownloadHtml}
          >
            {isBn ? 'প্রিন্টযোগ্য ব্রিফ (.html)' : 'Download Printable (.html)'}
          </button>
          <button
            type="button"
            className="proposal-secondary-btn"
            onClick={handleDownloadMarkdown}
          >
            {isBn ? 'মার্কডাউন (.md)' : 'Markdown (.md)'}
          </button>
          <button
            type="button"
            className="proposal-secondary-btn"
            onClick={() => void handleCopySummary()}
          >
            {copiedSummary
              ? isBn
                ? 'কপি হয়েছে ✓'
                : 'Copied ✓'
              : isBn
                ? 'সারাংশ কপি করুন'
                : 'Copy summary'}
          </button>
          <div className="proposal-actions-right">
            {onCarryToContact && (
              <button
                type="button"
                className="proposal-quiet-action"
                onClick={() => {
                  onCarryToContact();
                  handleClose();
                }}
              >
                {isBn ? 'কনট্যাক্ট ব্রিফে নিন ›' : 'Carry to Contact ›'}
              </button>
            )}
            <WhatsAppCta href={dossier.whatsappHref} size="sm">
              {isBn ? 'WhatsApp-এ পাঠান' : 'Share on WhatsApp'}
            </WhatsAppCta>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}
