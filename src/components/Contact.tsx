import { deliverLead } from '../utils/deliverLead';
import { useState, type FormEvent } from 'react';
import { buildContactWhatsAppHref, validateContactBrief } from '../utils/siteLogic';
import { getDhakaTeamStatus } from '../utils/whatsappLauncher';
import { whatsappFor } from '../content/types';
import { useContent, useLang } from './LanguageProvider';
import { SectionMarker } from './SectionMarker';
import { StudioMonogramPlate } from './StudioMonogramPlate';


export function Contact({ isPageHeading = false }: { isPageHeading?: boolean }) {
  const content = useContent();
  const { lang } = useLang();
  const isBn = lang === 'bn';
  const dhakaStatus = getDhakaTeamStatus(new Date(), lang);

  const [name, setName] = useState('');
  const [contactInfo, setContactInfo] = useState('');
  const [workTypeIndex, setWorkTypeIndex] = useState(0);
  const [need, setNeed] = useState('');
  const [timeframeIndex, setTimeframeIndex] = useState(0);
  const [honeypot, setHoneypot] = useState('');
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

    if (submitting || honeypot.trim()) return;
    setSubmitting(true);
    setDeliveryStatus(null);
    const trimmedName = name.trim();
    const trimmedContact = contactInfo.trim();
    const trimmedNeed = need.trim();
    const fullNeed = `${trimmedNeed} (${isBn ? 'সময়সীমা' : 'Timeline'}: ${timeframe})`.slice(0, 600);
    const href = buildContactWhatsAppHref(trimmedName, trimmedNeed, {
      workType,
      timeframe,
      contact: trimmedContact,
    });
    setReadyHref(href);

    const { saved: firestoreSaved, notified } = await deliverLead({
      name: trimmedName, contact: trimmedContact, need: fullNeed,
      packageName: workType.slice(0, 60), lang, website: honeypot,
    });
    setSubmitting(false);

    if (firestoreSaved && notified) {
      setDeliveryStatus({
        saved: true,
        notified: true,
        message: isBn
          ? `${trimmedName}, আপনার প্রজেক্ট ব্রিফ সংরক্ষিত হয়েছে এবং আমাদের টিমে ইমেইল সেবা অনুরোধটি গ্রহণ করেছে। দ্রুত আলোচনার জন্য WhatsApp-এও পাঠাতে পারেন।`
          : `Saved for ${trimmedName} and accepted by the email service. You can also continue directly on WhatsApp below.`,
      });
    } else if (firestoreSaved) {
      setDeliveryStatus({
        saved: true,
        notified: false,
        message: isBn
          ? `${trimmedName}, আপনার প্রজেক্ট ব্রিফ স্টুডিও ইনবক্সে সংরক্ষিত হয়েছে। সরাসরি যোগাযোগের জন্য WhatsApp-এ পাঠান।`
          : `Saved to the studio inbox for ${trimmedName}. Open WhatsApp below to contact us directly.`,
      });
    } else if (notified) {
      setDeliveryStatus({
        saved: false,
        notified: true,
        message: isBn
          ? `${trimmedName}, ইমেইল সেবা আপনার অনুরোধ গ্রহণ করেছে। চাইলে WhatsApp-এও শুরু করতে পারেন।`
          : `Email request accepted for ${trimmedName}. You can also open WhatsApp below.`,
      });
    } else {
      setDeliveryStatus({
        saved: false,
        notified: false,
        message: isBn
          ? `${trimmedName}, পাঠানো নিশ্চিত হয়নি। আপনার WhatsApp ব্রিফ প্রস্তুত আছে—নিচের বাটনে ক্লিক করে পাঠান।`
          : `Delivery unconfirmed. WhatsApp brief prepared for ${trimmedName}. Use the button below to send it directly.`,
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
                onChange={(e) => setWorkTypeIndex(Number(e.target.value))}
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
                  setNeed(e.target.value);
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
              <p>{isBn ? 'পাঠালে স্টুডিও আপনার তথ্য সংরক্ষণ ও ইমেইলে পেতে পারে। WhatsApp আলাদাভাবে খুলবে।' :
                'Submitting may save your brief and email it to the studio. WhatsApp opens separately.'}</p>
              <button className="primary-cta" type="submit" disabled={submitting}>
                {submitting
                  ? isBn
                    ? 'সংরক্ষণ হচ্ছে…'
                    : 'Saving brief…'
                  : isBn
                    ? 'ব্রিফ পাঠান ও সংরক্ষণ করুন'
                    : 'Submit brief & prepare WhatsApp'}
              </button>
            </div>
          </form>

          {readyHref && (
            <div className="contact-preview-box" role="status">
              <span className="contact-delivery-note">
                {deliveryStatus?.message ??
                  (isBn
                    ? `${name.trim()}-এর জন্য WhatsApp ব্রিফ প্রস্তুত আছে।`
                    : `Delivery unconfirmed. WhatsApp brief prepared for ${name.trim()}.`)}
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
          <StudioMonogramPlate lang={lang} variant="compact" className="contact-desk-monogram" />

          <div className="contact-desk-body">
            <p className="eyebrow">
              {isBn ? 'সরাসরি ঢাকা ইঞ্জিনিয়ারিং ডেস্ক' : 'Direct Dhaka Engineering Desk'}
            </p>
            <h2 className="contact-desk-title">
              {isBn ? '১৫ মিনিটে একটি কাজ নিয়ে কথা বলি।' : 'Let’s spend 15 minutes on one task.'}
            </h2>
            <p className="contact-desk-note">
              {isBn ? 'কীভাবে কাজটি শুরু হয়, কোথায় আটকে যায় এবং কে অনুমোদন দেন তা জানান।' :
                'Tell us how it starts, where it gets stuck and who approves the final step.'}
            </p>
            <p className="contact-desk-clock">{dhakaStatus.detailLabel}</p>

            <div className="contact-desk-actions">
              <a
                className="primary-cta"
                href={content.contact.phoneHref}
                target="_blank"
                rel="noopener noreferrer"
              >
                {content.contact.whatsappCta}
              </a>
              <a
                className="text-link"
                href={whatsappFor('a 5-minute demo of Verba and the $10 Starter Pack')}
                target="_blank"
                rel="noopener noreferrer"
              >
                {isBn ? 'Verba ৫ মিনিটের ডেমো ($10 প্যাক) ›' : 'Book a 5-min Verba demo ($10 Pack) ›'}
              </a>
              <a className="text-link" href={`mailto:${content.contact.email}`}>
                {content.contact.email}
              </a>
            </div>
            <p className="contact-phone">{content.contact.phone}</p>
          </div>
        </aside>
      </div>
    </section>
  );
}
