import { useState, type FormEvent } from 'react';
import { validateNewsletterEmail } from '../utils/blogLogic';
import { useLang } from './LanguageProvider';

export function NewsletterSignup() {
  const { lang } = useLang();
  const isBn = lang === 'bn';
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
      setError(
        isBn
          ? 'অনুগ্রহ করে একটি সঠিক ইমেইল ঠিকানা লিখুন।'
          : (check.error ?? 'Please enter a valid email address.'),
      );
      return;
    }

    setError(null);
    setSubmitting(true);

    try {
      const { subscribeNewsletterInFirestore } = await import('../lib/firestoreStore');
      const result = await subscribeNewsletterInFirestore(check.email, 'blog');
      if (!result.ok) {
        setError(
          isBn
            ? 'এই মুহূর্তে সাবস্ক্রিপশন সংরক্ষণ করা যায়নি। একটু পরে আবার চেষ্টা করুন।'
            : (result.error ?? 'Could not subscribe just now. Please try again.'),
        );
        return;
      }

      setIsSubscribed(true);
      setEmail('');
      setStatusMessage(
        result.alreadySubscribed
          ? isBn
            ? 'আপনি ইতিমধ্যেই স্টুডিও নোটসের তালিকায় যুক্ত আছেন।'
            : "You're already on the list for studio notes."
          : isBn
            ? 'সাবস্ক্রাইব সম্পন্ন হয়েছে — নতুন ইঞ্জিনিয়ারিং নোট প্রকাশ হলেই ইমেইলে পাবেন।'
            : 'Subscribed — new engineering & case study notes will arrive in your inbox.',
      );
    } catch {
      setError(
        isBn
          ? 'এই মুহূর্তে সার্ভারের সাথে সংযোগ করা যাচ্ছে না। একটু পরে চেষ্টা করুন।'
          : 'Unable to reach the subscription service right now. Try again shortly.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <aside className="newsletter-card" aria-labelledby="newsletter-heading">
      <div className="newsletter-copy">
        <p className="eyebrow">{isBn ? 'স্টুডিও ডিসপ্যাচ' : 'Studio Dispatch'}</p>
        <h3 id="newsletter-heading">
          {isBn
            ? 'নতুন ইঞ্জিনিয়ারিং নোট প্রকাশিত হলেই সরাসরি ইনবক্সে পান।'
            : 'Get new engineering notes when they publish.'}
        </h3>
        <p className="newsletter-description">
          {isBn
            ? 'AI ওয়ার্কফ্লো, কাস্টম সিস্টেম ইন্টিগ্রেশন এবং মোবাইল কমার্স নিয়ে বাস্তব অভিজ্ঞতার লেখা — অপ্রয়োজনীয় সাপ্তাহিক ইমেইল নয়, কেবল পড়ার মতো নতুন লেখা এলেই পাঠাই।'
            : 'Practical write-ups on AI workflows, custom systems integration, and mobile commerce—sent only when we finish a piece worth reading. No weekly filler.'}
        </p>
      </div>

      <form className="newsletter-form" onSubmit={handleSubmit} noValidate>
        <div className="newsletter-input-row">
          <label className="newsletter-field">
            <span className="sr-only">
              {isBn ? 'স্টুডিও আপডেটের জন্য ইমেইল ঠিকানা' : 'Email address for studio updates'}
            </span>
            <input
              type="email"
              name="newsletter-email"
              autoComplete="email"
              placeholder={isBn ? 'name@company.com' : 'founder@company.com'}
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
            {submitting
              ? isBn
                ? 'সাবস্ক্রাইব হচ্ছে…'
                : 'Subscribing…'
              : isSubscribed
                ? isBn
                  ? 'সাবস্ক্রাইবড'
                  : 'Subscribed'
                : isBn
                  ? 'সাবস্ক্রাইব করুন'
                  : 'Subscribe'}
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
