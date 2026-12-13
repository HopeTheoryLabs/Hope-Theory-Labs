import { useState, type FormEvent } from 'react';
import { buildContactWhatsAppHref, validateContactBrief } from '../utils/siteLogic';
import { useContent } from './LanguageProvider';
import { SectionMarker } from './SectionMarker';

export function Contact({ isPageHeading = false }: { isPageHeading?: boolean }) {
  const content = useContent();
  const [name, setName] = useState('');
  const [workType, setWorkType] = useState('Not sure yet');
  const [need, setNeed] = useState('');
  const [timeframe, setTimeframe] = useState(
    content.contact.timeframeOptions[0] ?? 'As soon as possible',
  );
  const [errors, setErrors] = useState<{ name?: string; need?: string }>({});
  const [readyHref, setReadyHref] = useState<string | null>(null);
  const Heading = isPageHeading ? 'h1' : 'h2';

  function sendMessage(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const check = validateContactBrief(name, need);
    setErrors(check.errors);
    if (!check.valid) {
      setReadyHref(null);
      return;
    }
    const href = buildContactWhatsAppHref(name, need, { workType, timeframe });
    setReadyHref(href);
  }

  return (
    <section
      id="contact"
      className="contact-section border-b border-paper/10"
      aria-labelledby="contact-heading"
    >
      <SectionMarker index={isPageHeading ? 'contact' : '009'} />
      <div className="contact-grid contact-grid-html">
        <div className="contact-intro scene-copy">
          <p className="eyebrow">{content.contact.eyebrow}</p>
          <Heading id="contact-heading">{content.contact.heading}</Heading>
          <p>{content.contact.note}</p>
          <form className="contact-form" onSubmit={sendMessage} noValidate>
            <label>
              {content.contact.nameLabel}
              <input
                name="name"
                autoComplete="name"
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  if (errors.name) setErrors((prev) => ({ ...prev, name: undefined }));
                }}
              />
            </label>
            {errors.name && (
              <p className="contact-field-error" role="alert">
                {errors.name}
              </p>
            )}

            <label>
              {content.contact.typeLabel}
              <select
                name="workType"
                value={workType}
                onChange={(e) => setWorkType(e.target.value)}
              >
                {content.contact.typeOptions.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
            </label>

            <label>
              {content.contact.needLabel}
              <textarea
                name="need"
                rows={3}
                value={need}
                onChange={(e) => {
                  setNeed(e.target.value);
                  if (errors.need) setErrors((prev) => ({ ...prev, need: undefined }));
                }}
              />
            </label>
            {errors.need && (
              <p className="contact-field-error" role="alert">
                {errors.need}
              </p>
            )}

            <label>
              {content.contact.timeframeLabel}
              <select
                name="timeframe"
                value={timeframe}
                onChange={(e) => setTimeframe(e.target.value)}
              >
                {content.contact.timeframeOptions.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
            </label>

            <div className="contact-form-actions">
              <button className="primary-cta" type="submit">
                {content.contact.submit}
              </button>
            </div>
          </form>

          {readyHref && (
            <div className="contact-preview-box" role="status">
              <span>WhatsApp brief prepared for {name.trim()}.</span>
              <a
                className="primary-cta"
                href={readyHref}
                target="_blank"
                rel="noopener noreferrer"
              >
                Open WhatsApp Chat ›
              </a>
            </div>
          )}

          <div className="contact-links">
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
      </div>
      <div className="ticker" aria-hidden="true">
        <div className="ticker-track">
          {[...content.footer.ticker, ...content.footer.ticker].map((item, i) => (
            <span key={`${item}-${i}`}>{item}</span>
          ))}
        </div>
      </div>
    </section>
  );
}
