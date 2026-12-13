import { useState, type FormEvent } from 'react';
import { validateNewsletterEmail } from '../utils/blogLogic';

interface NewsletterResponse {
  ok?: boolean;
  subscribed?: boolean;
  alreadySubscribed?: boolean;
  count?: number;
  message?: string;
  error?: string;
}

export function NewsletterSignup() {
  const [email, setEmail] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [isSubscribed, setIsSubscribed] = useState(false);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setStatusMessage(null);
    const check = validateNewsletterEmail(email);
    if (!check.valid) {
      setError(check.error ?? 'Please enter a valid email address.');
      return;
    }

    setError(null);
    setSubmitting(true);

    try {
      const response = await fetch('/api/newsletter', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: check.email }),
      });

      const payload = (await response.json().catch(() => ({}))) as NewsletterResponse;

      if (!response.ok) {
        setError(payload.message ?? 'Could not subscribe just now. Please check your email.');
        return;
      }

      setIsSubscribed(true);
      setEmail('');
      setStatusMessage(
        payload.alreadySubscribed
          ? "You're already on the list for studio notes."
          : payload.message ?? 'Subscribed — new field notes will arrive in your inbox.',
      );
    } catch {
      setError('Unable to reach the subscription server right now. Try again shortly.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <aside className="newsletter-card" aria-labelledby="newsletter-heading">
      <div className="newsletter-copy">
        <p className="eyebrow">Studio Dispatch</p>
        <h3 id="newsletter-heading">Get new engineering notes when they publish.</h3>
        <p className="newsletter-description">
          Practical write-ups on AI workflows, custom systems integration, and mobile commerce—sent
          only when we finish a piece worth reading. No weekly filler.
        </p>
      </div>

      <form className="newsletter-form" onSubmit={handleSubmit} noValidate>
        <div className="newsletter-input-row">
          <label className="newsletter-field">
            <span className="sr-only">Email address for studio updates</span>
            <input
              type="email"
              name="newsletter-email"
              autoComplete="email"
              placeholder="founder@company.com"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (error) setError(null);
              }}
              aria-invalid={error ? 'true' : undefined}
              disabled={submitting}
            />
          </label>
          <button type="submit" className="newsletter-submit-btn" disabled={submitting}>
            {submitting ? 'Subscribing…' : isSubscribed ? 'Subscribed' : 'Subscribe'}
          </button>
        </div>

        {error && (
          <p className="newsletter-feedback is-error" role="alert">
            {error}
          </p>
        )}
        {statusMessage && (
          <p className="newsletter-feedback is-success" role="status">
            {statusMessage}
          </p>
        )}
      </form>
    </aside>
  );
}
