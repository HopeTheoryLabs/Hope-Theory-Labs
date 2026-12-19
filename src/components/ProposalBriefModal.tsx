import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  buildProposalDossier,
  buildProposalFilename,
  buildProposalHtmlDocument,
  buildProposalMarkdown,
  type ProposalBriefInput,
} from '../utils/proposalBrief';
import { formatMoney, formatMoneyRange } from '../utils/currency';
import { WhatsAppCta } from './WhatsAppCta';

interface ProposalBriefModalProps {
  open: boolean;
  onClose: () => void;
  briefInput: Omit<ProposalBriefInput, 'preparedFor'>;
  onCarryToContact?: () => void;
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
}: ProposalBriefModalProps) {
  const isBn = briefInput.lang === 'bn';
  const [preparedFor, setPreparedFor] = useState('');
  const [copied, setCopied] = useState(false);

  const dossier = useMemo(
    () =>
      buildProposalDossier({
        ...briefInput,
        preparedFor,
      }),
    [briefInput, preparedFor],
  );

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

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
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      /* fallback silently if clipboard API restricted */
    }
  };

  return createPortal(
    <div
      className="proposal-modal-backdrop"
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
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
            <span>{dossier.referenceId}</span>
            <span aria-hidden="true">·</span>
            <span>{dossier.dateLabel}</span>
          </div>
          <button
            type="button"
            className="proposal-close-btn"
            aria-label={isBn ? 'প্রস্তাবনা ব্রিফ বন্ধ করুন' : 'Close proposal brief'}
            onClick={onClose}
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
            {isBn ? 'প্রিন্টযোগ্য ব্রিফ ডাউনলোড (.html)' : 'Download Printable Brief (.html)'}
          </button>
          <button
            type="button"
            className="proposal-secondary-btn"
            onClick={handleDownloadMarkdown}
          >
            {isBn ? 'মার্কডাউন (.md)' : 'Download Markdown (.md)'}
          </button>
          <button
            type="button"
            className="proposal-secondary-btn"
            onClick={() => void handleCopySummary()}
          >
            {copied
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
                  onClose();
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
