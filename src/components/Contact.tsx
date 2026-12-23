import { useCallback, useMemo, useState, type FormEvent } from 'react';
import {
  composeContactNeedPrefill,
  inferContactWorkTypeIndex,
} from '../utils/briefContext';
import { formatMoney, formatMoneyRange } from '../utils/currency';
import {
  formatDriveAttachmentsForBrief,
  type DriveAttachmentRecord,
} from '../utils/driveAttachments';
import type { ProposalBriefInput } from '../utils/proposalBrief';
import { buildContactWhatsAppHref, validateContactBrief } from '../utils/siteLogic';
import { getDhakaTeamStatus } from '../utils/whatsappLauncher';
import { useBriefContext } from './BriefContextProvider';
import { useCurrency } from './CurrencyProvider';
import { DriveBriefAttachments } from './DriveBriefAttachments';
import { useContent, useLang } from './LanguageProvider';
import { ProposalBriefModal } from './ProposalBriefModal';
import { SectionMarker } from './SectionMarker';

const FOUNDER_PORTRAIT_SRC = '/assets/aistudio/Smiling_portrait_with_soft_lighting_23cfe8ae.png';

export function Contact({ isPageHeading = false }: { isPageHeading?: boolean }) {
  const content = useContent();
  const { lang } = useLang();
  const isBn = lang === 'bn';
  const { currency } = useCurrency();
  const { briefContext, attachedCount, clearBriefSection, clearAllBriefContext } = useBriefContext();
  const dhakaStatus = getDhakaTeamStatus(new Date(), lang);
  const [proposalOpen, setProposalOpen] = useState(false);
  const [deskImgError, setDeskImgError] = useState(false);

  const [name, setName] = useState('');
  const [contactInfo, setContactInfo] = useState('');
  const [customWorkTypeIndex, setCustomWorkTypeIndex] = useState<number | null>(null);
  const [customNeed, setCustomNeed] = useState<string | null>(null);
  const [timeframeIndex, setTimeframeIndex] = useState(0);
  const [honeypot, setHoneypot] = useState('');
  const [driveAttachments, setDriveAttachments] = useState<DriveAttachmentRecord[]>([]);
  const handleDriveAttachmentsChange = useCallback((rows: DriveAttachmentRecord[]) => {
    setDriveAttachments(rows);
  }, []);

  const proposalInput = useMemo<Omit<ProposalBriefInput, 'preparedFor'>>(
    () => ({
      lang,
      currency,
      roi: briefContext.roi
        ? {
            presetLabel: briefContext.roi.presetLabel,
            teamSize: briefContext.roi.teamSize,
            annualHoursSaved: briefContext.roi.annualHoursSaved,
            annualSavingsBdt: briefContext.roi.annualSavingsBdt,
          }
        : null,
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
    [lang, currency, briefContext],
  );

  const prefilledNeed = composeContactNeedPrefill(briefContext, lang);
  const inferredWorkTypeIndex =
    inferContactWorkTypeIndex(briefContext, content.contact.typeOptions.length) ?? 0;
  const need = customNeed ?? prefilledNeed;
  const workTypeIndex = customWorkTypeIndex ?? inferredWorkTypeIndex;
  const [errors, setErrors] = useState<{ name?: string; contact?: string; need?: string }>({});
  const [submitting, setSubmitting] = useState(false);
  const [readyHref, setReadyHref] = useState<string | null>(null);
  const [deliveryStatus, setDeliveryStatus] = useState<{
    saved: boolean;
    notified: boolean;
    message: string;
  } | null>(null);
  const Heading = isPageHeading ? 'h1' : 'h2';
  const workType =
    content.contact.typeOptions[workTypeIndex] ?? content.contact.typeOptions[0] ?? 'Not sure yet';
  const timeframe =
    content.contact.timeframeOptions[timeframeIndex] ??
    content.contact.timeframeOptions[0] ??
    'As soon as possible';

  async function sendMessage(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const check = validateContactBrief(name, need, contactInfo, lang);
    setErrors(check.errors);
    if (!check.valid) {
      setReadyHref(null);
      setDeliveryStatus(null);
      return;
    }

    setSubmitting(true);
    setDeliveryStatus(null);
    const trimmedName = name.trim();
    const trimmedContact = contactInfo.trim();
    const trimmedNeed = need.trim();
    const driveSummary = formatDriveAttachmentsForBrief(driveAttachments, lang);
    const enrichedNeed = driveSummary ? `${trimmedNeed} | ${driveSummary}` : trimmedNeed;
    const fullNeed = `${enrichedNeed} (${isBn ? 'সময়সীমা' : 'Timeline'}: ${timeframe})`.slice(0, 600);
    const href = buildContactWhatsAppHref(trimmedName, enrichedNeed, {
      workType,
      timeframe,
      contact: trimmedContact,
    });
    setReadyHref(href);

    let firestoreSaved = false;
    let notified = false;

    try {
      if (!honeypot.trim()) {
        const { submitLeadToFirestore } = await import('../lib/firestoreStore');
        firestoreSaved = await submitLeadToFirestore({
          name: trimmedName,
          contact: trimmedContact,
          need: fullNeed,
          packageName: workType.slice(0, 60),
          lang,
        });
      }

      const response = await fetch('/api/lead', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          name: trimmedName,
          contact: trimmedContact,
          need: fullNeed,
          package: workType.slice(0, 60),
          lang,
          website: honeypot,
        }),
      });
      const data = (await response.json().catch(() => null)) as {
        notified?: boolean;
      } | null;
      notified = Boolean(data?.notified);
    } catch {
      /* Firestore status + WhatsApp fallback remain available */
    } finally {
      setSubmitting(false);
    }

    if (firestoreSaved && notified) {
      setDeliveryStatus({
        saved: true,
        notified: true,
        message: isBn
          ? `${trimmedName}, আপনার প্রজেক্ট ব্রিফ সংরক্ষিত হয়েছে এবং আমাদের টিমে ইমেইল অ্যালার্ট পাঠানো হয়েছে। দ্রুত আলোচনার জন্য WhatsApp-এও পাঠাতে পারেন।`
          : `Saved for ${trimmedName} and emailed to the studio team. You can also continue directly on WhatsApp below.`,
      });
    } else if (firestoreSaved) {
      setDeliveryStatus({
        saved: true,
        notified: false,
        message: isBn
          ? `${trimmedName}, আপনার প্রজেক্ট ব্রিফ স্টুডিও ইনবক্সে সংরক্ষিত হয়েছে। তাৎক্ষণিক উত্তরের জন্য WhatsApp-এ পাঠান।`
          : `Saved to the studio inbox for ${trimmedName}. Open WhatsApp below if you want an immediate reply.`,
      });
    } else if (notified) {
      setDeliveryStatus({
        saved: false,
        notified: true,
        message: isBn
          ? `${trimmedName}, আপনার ব্রিফ ইমেইলে পাঠানো হয়েছে। চাইলে WhatsApp-এও শুরু করতে পারেন।`
          : `Email alert sent for ${trimmedName}. You can also open WhatsApp below.`,
      });
    } else {
      setDeliveryStatus({
        saved: false,
        notified: false,
        message: isBn
          ? `${trimmedName}, আপনার WhatsApp ব্রিফ প্রস্তুত আছে—নিচের বাটনে ক্লিক করে পাঠান।`
          : `WhatsApp brief prepared for ${trimmedName}. Use the button below to send it directly.`,
      });
    }
  }

  return (
    <section
      id="contact"
      className="contact-section border-b border-paper/10"
      aria-labelledby="contact-heading"
    >
      <SectionMarker index={isPageHeading ? 'contact' : '009'} />
      <div className="contact-grid contact-editorial-grid">
        <div className="contact-intro scene-copy">
          <p className="eyebrow">{content.contact.eyebrow}</p>
          <Heading id="contact-heading">{content.contact.heading}</Heading>
          <p>{content.contact.note}</p>
          {attachedCount > 0 && (
            <div
              className="contact-context-dossier"
              aria-label={isBn ? 'যুক্ত ইঞ্জিনিয়ারিং তথ্য' : 'Attached studio tool context'}
            >
              <div className="contact-context-head">
                <span>
                  {isBn
                    ? `ইন্টারেক্টিভ টুল থেকে যুক্ত তথ্য (${attachedCount})`
                    : `Attached from studio tools (${attachedCount})`}
                </span>
                <div className="contact-context-head-actions">
                  <button
                    type="button"
                    className="contact-context-btn is-accent"
                    onClick={() => setProposalOpen(true)}
                  >
                    {isBn ? 'ব্রিফ প্রিভিউ / ডাউনলোড' : 'Preview / Download Brief'}
                  </button>
                  {customNeed !== null && (
                    <button
                      type="button"
                      className="contact-context-btn"
                      onClick={() => setCustomNeed(null)}
                    >
                      {isBn ? 'ব্রিফে বসান' : 'Insert into brief'}
                    </button>
                  )}
                  <button
                    type="button"
                    className="contact-context-btn"
                    onClick={() => {
                      clearAllBriefContext();
                      if (customNeed === null) setCustomNeed('');
                    }}
                  >
                    {isBn ? 'সব মুছুন' : 'Clear all'}
                  </button>
                </div>
              </div>
              <ul className="contact-context-list" role="list">
                {briefContext.scope && (
                  <li className="contact-context-item">
                    <div>
                      <strong>{isBn ? 'স্কোপ বিল্ডার' : 'Scope Builder'}</strong>
                      <span>
                        {briefContext.scope.trackLabel} · ~{briefContext.scope.totalWeeks}{' '}
                        {isBn ? 'সপ্তাহ' : 'wks'} ·{' '}
                        {formatMoneyRange(
                          briefContext.scope.minBdt,
                          briefContext.scope.maxBdt,
                          briefContext.scope.currency,
                        )}
                      </span>
                    </div>
                    <button
                      type="button"
                      className="contact-context-dismiss"
                      aria-label={isBn ? 'স্কোপ তথ্য সরান' : 'Remove scope context'}
                      onClick={() => clearBriefSection('scope')}
                    >
                      ×
                    </button>
                  </li>
                )}
                {briefContext.roi && (
                  <li className="contact-context-item">
                    <div>
                      <strong>{isBn ? 'AI ROI মডেল' : 'AI ROI Model'}</strong>
                      <span>
                        {briefContext.roi.presetLabel} ({briefContext.roi.teamSize}{' '}
                        {isBn ? 'জন' : 'ppl'}) · ~
                        {briefContext.roi.annualHoursSaved.toLocaleString('en-US')}{' '}
                        {isBn ? 'ঘণ্টা/বছর' : 'hrs/yr'} ·{' '}
                        {formatMoney(briefContext.roi.annualSavingsBdt, briefContext.roi.currency, {
                          roundUsdTo: 50,
                        })}
                      </span>
                    </div>
                    <button
                      type="button"
                      className="contact-context-dismiss"
                      aria-label={isBn ? 'ROI তথ্য সরান' : 'Remove ROI context'}
                      onClick={() => clearBriefSection('roi')}
                    >
                      ×
                    </button>
                  </li>
                )}
                {briefContext.sandbox && (
                  <li className="contact-context-item">
                    <div>
                      <strong>{isBn ? 'ওয়ার্কফ্লো স্যান্ডবক্স' : 'Workflow Sandbox'}</strong>
                      <span>
                        {briefContext.sandbox.scenarioLabel} · {briefContext.sandbox.decision}
                      </span>
                    </div>
                    <button
                      type="button"
                      className="contact-context-dismiss"
                      aria-label={isBn ? 'স্যান্ডবক্স তথ্য সরান' : 'Remove sandbox context'}
                      onClick={() => clearBriefSection('sandbox')}
                    >
                      ×
                    </button>
                  </li>
                )}
              </ul>
            </div>
          )}
          <DriveBriefAttachments onAttachmentsChange={handleDriveAttachmentsChange} />
          <form className="contact-form" onSubmit={(e) => void sendMessage(e)} noValidate>
            <label>
              {content.contact.nameLabel}
              <input
                name="name"
                autoComplete="name"
                maxLength={80}
                aria-invalid={Boolean(errors.name)}
                aria-describedby={errors.name ? 'contact-err-name' : undefined}
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  if (errors.name) setErrors((prev) => ({ ...prev, name: undefined }));
                }}
              />
            </label>
            {errors.name && (
              <p id="contact-err-name" className="contact-field-error" role="alert">
                {errors.name}
              </p>
            )}

            <label>
              {isBn ? 'WhatsApp নম্বর বা ইমেইল' : 'WhatsApp number or email'}
              <input
                name="contact"
                autoComplete="email"
                maxLength={120}
                aria-invalid={Boolean(errors.contact)}
                aria-describedby={errors.contact ? 'contact-err-contact' : undefined}
                placeholder={isBn ? '017XXXXXXXX বা you@company.com' : '017XXXXXXXX or you@company.com'}
                value={contactInfo}
                onChange={(e) => {
                  setContactInfo(e.target.value);
                  if (errors.contact) setErrors((prev) => ({ ...prev, contact: undefined }));
                }}
              />
            </label>
            {errors.contact && (
              <p id="contact-err-contact" className="contact-field-error" role="alert">
                {errors.contact}
              </p>
            )}

            <label>
              {content.contact.typeLabel}
              <select
                name="workType"
                value={workTypeIndex}
                onChange={(e) => setCustomWorkTypeIndex(Number(e.target.value))}
              >
                {content.contact.typeOptions.map((option, idx) => (
                  <option key={option} value={idx}>
                    {option}
                  </option>
                ))}
              </select>
            </label>

            <label>
              {content.contact.needLabel}
              <textarea
                name="need"
                rows={4}
                maxLength={540}
                aria-invalid={Boolean(errors.need)}
                aria-describedby={errors.need ? 'contact-err-need' : undefined}
                value={need}
                onChange={(e) => {
                  setCustomNeed(e.target.value);
                  if (errors.need) setErrors((prev) => ({ ...prev, need: undefined }));
                }}
              />
            </label>
            {errors.need && (
              <p id="contact-err-need" className="contact-field-error" role="alert">
                {errors.need}
              </p>
            )}

            <label>
              {content.contact.timeframeLabel}
              <select
                name="timeframe"
                value={timeframeIndex}
                onChange={(e) => setTimeframeIndex(Number(e.target.value))}
              >
                {content.contact.timeframeOptions.map((option, idx) => (
                  <option key={option} value={idx}>
                    {option}
                  </option>
                ))}
              </select>
            </label>

            <input
              type="text"
              name="website"
              className="contact-hp"
              tabIndex={-1}
              autoComplete="off"
              aria-hidden="true"
              value={honeypot}
              onChange={(e) => setHoneypot(e.target.value)}
            />

            <div className="contact-form-actions">
              <button className="primary-cta" type="submit" disabled={submitting}>
                {submitting
                  ? isBn
                    ? 'সংরক্ষণ হচ্ছে…'
                    : 'Saving brief…'
                  : isBn
                    ? 'ব্রিফ পাঠান ও সংরক্ষণ করুন'
                    : 'Save brief & prepare WhatsApp'}
              </button>
            </div>
          </form>

          {readyHref && (
            <div className="contact-preview-box" role="status">
              <span className="contact-delivery-note">
                {deliveryStatus?.message ??
                  (isBn
                    ? `${name.trim()}-এর জন্য WhatsApp ব্রিফ প্রস্তুত আছে।`
                    : `WhatsApp brief prepared for ${name.trim()}.`)}
              </span>
              <a
                className="primary-cta"
                href={readyHref}
                target="_blank"
                rel="noopener noreferrer"
              >
                {isBn ? 'WhatsApp চ্যাট খুলুন ›' : 'Open WhatsApp Chat ›'}
              </a>
            </div>
          )}
        </div>

        {/* Right Column: Dhaka Engineering Desk Direct Sidebar */}
        <aside
          className="contact-desk-sidebar"
          aria-label={isBn ? 'ঢাকা ইঞ্জিনিয়ারিং ডেস্ক সরাসরি যোগাযোগ' : 'Dhaka Engineering Desk direct contact'}
        >
          <figure className="contact-desk-figure">
            {!deskImgError ? (
              <img
                src={FOUNDER_PORTRAIT_SRC}
                alt={
                  isBn
                    ? 'ফাহাদ ইব্রাহিম — প্রতিষ্ঠাতা, Hope Theory Labs, ঢাকা'
                    : 'Fahad Ibrahim — Founder, Hope Theory Labs in Dhaka'
                }
                className="contact-desk-img"
                loading="lazy"
                decoding="async"
                referrerPolicy="no-referrer"
                onError={() => setDeskImgError(true)}
              />
            ) : (
              <div className="artifact-slide-fallback">
                <span>Dhaka · Engineering Desk</span>
                <strong>Hope Theory Labs</strong>
              </div>
            )}
            <figcaption className="contact-desk-caption">
              <span className="contact-desk-status">
                <span
                  className={`contact-desk-dot${dhakaStatus.isOnline ? ' is-online' : ''}`}
                  aria-hidden="true"
                />
                {dhakaStatus.statusLabel}
              </span>
              <span>{dhakaStatus.dhakaTimeLabel}</span>
            </figcaption>
          </figure>

          <div className="contact-desk-body">
            <p className="eyebrow">
              {isBn ? 'সরাসরি ঢাকা ইঞ্জিনিয়ারিং ডেস্ক' : 'Direct Dhaka Engineering Desk'}
            </p>
            <h2 className="contact-desk-title">
              {isBn
                ? 'কোনো সেলস লেয়ার ছাড়াই সরাসরি নির্মাতাদের সাথে কথা বলুন।'
                : 'Speak directly with the engineers who scope and ship the system.'}
            </h2>
            <p className="contact-desk-note">
              {isBn
                ? `${content.about.founder.name} (${content.about.founder.role}) প্রতিটি কারিগরি ব্রিফ নিজে রিভিউ করেন। সাধারণত একই কর্মদিবসে স্পষ্ট সময়সীমা ও পরবর্তী ধাপ জানানো হয়।`
                : `${content.about.founder.name} (${content.about.founder.role}) reviews every technical brief directly. Expect a clear scope response, honest fit check, and next steps within one Dhaka business day.`}
            </p>

            <dl className="contact-desk-specs">
              <div>
                <dt>{isBn ? 'প্রতিক্রিয়ার সময়' : 'Response rhythm'}</dt>
                <dd>{dhakaStatus.responseEstimate ?? dhakaStatus.detailLabel}</dd>
              </div>
              <div>
                <dt>{isBn ? 'মালিকানা ও পেমেন্ট' : 'Ownership & billing'}</dt>
                <dd>
                  {isBn
                    ? '১০০% ক্লায়েন্ট কোড ও ডোমেইন · ৫০/২৫/২৫ মাইলস্টোন'
                    : '100% client code & cloud IP · 50 / 25 / 25 milestones'}
                </dd>
              </div>
            </dl>

            <div className="contact-desk-actions">
              <a
                className="primary-cta"
                href={content.contact.phoneHref}
                target="_blank"
                rel="noopener noreferrer"
              >
                {content.contact.whatsappCta}
              </a>
              <a className="text-link" href={`mailto:${content.contact.email}`}>
                {content.contact.email}
              </a>
            </div>
            <p className="contact-phone">{content.contact.phone}</p>
          </div>
        </aside>
      </div>
      <ProposalBriefModal
        open={proposalOpen}
        onClose={() => setProposalOpen(false)}
        briefInput={proposalInput}
      />
    </section>
  );
}
