import { useState } from 'react';
import { whatsappFor } from '../content/types';
import { useLang } from './LanguageProvider';
import './retail-order.css';

export function RetailOrder() {
  const bn = useLang().lang === 'bn';
  const [size, setSize] = useState<'M' | 'L' | null>(null);
  const [approved, setApproved] = useState(false);

  const stateKey = approved
    ? 'approved'
    : size === 'M'
      ? 'ready'
      : size === 'L'
        ? 'hold'
        : 'pending';

  const stateBadge =
    stateKey === 'approved'
      ? bn
        ? 'অনুমোদিত'
        : 'Approved'
      : stateKey === 'ready'
        ? bn
          ? 'অনুমোদনের অপেক্ষায়'
          : 'Awaiting staff sign-off'
        : stateKey === 'hold'
          ? bn
            ? 'স্টক কম · স্থগিত'
            : 'Short stock · Hold'
          : bn
            ? 'তথ্য অসম্পূর্ণ'
            : 'Missing detail';

  const status = approved
    ? bn
      ? 'কর্মী যাচাই করেছেন। নমুনা অর্ডারটি প্যাক করা যাবে।'
      : 'Staff approved. The sample order is ready to pack.'
    : size === 'M'
      ? bn
        ? 'M সাইজের ২টি আছে। কর্মীর অনুমোদন লাগবে।'
        : 'Two in stock in M. A staff member must approve.'
      : size === 'L'
        ? bn
          ? 'L সাইজের মাত্র ১টি আছে। অর্ডার আটকে রাখুন।'
          : 'Only one in L. Hold the order and ask about an alternative.'
        : bn
          ? 'সাইজ লেখা নেই। ক্রেতাকে জিজ্ঞেস করুন।'
          : 'Size missing. Ask the customer before checking stock.';

  const workflowHref = whatsappFor('automating a retail order workflow with staff approval');

  return (
    <section className="retail-example border-b border-paper/10" aria-labelledby="retail-title">
      <div className="retail-example-inner">
        <div className="retail-example-copy">
          <p className="eyebrow">{bn ? 'খুচরা বিক্রি · নমুনা' : 'Retail · Interactive example'}</p>
          <h2 id="retail-title">
            {bn ? 'প্যাক করার আগে কী জানা দরকার?' : 'What’s missing from this order?'}
          </h2>
          <p className="retail-example-lead">
            {bn
              ? 'AI অর্ডারের খসড়া করতে পারে। কর্মী স্টক মিলিয়ে সিদ্ধান্ত নেন। এখানে নির্দিষ্ট নমুনা ব্যবহার করা হয়েছে। কোনো বার্তা বা অর্ডার পাঠানো হয় না।'
              : 'AI could draft the order. A person checks the stock and decides what happens next. This simulation uses fixed examples. It sends no messages or orders.'}
          </p>
          <div className="retail-example-handoff">
            <a
              href={workflowHref}
              target="_blank"
              rel="noopener noreferrer"
              className="text-link"
            >
              {bn
                ? 'অর্ডার ওয়ার্কফ্লো নিয়ে WhatsApp-এ কথা বলুন'
                : 'Discuss your order workflow on WhatsApp'}{' '}
              <span aria-hidden="true">›</span>
            </a>
          </div>
        </div>

        <div className="retail-slip">
          <div className="retail-slip-header">
            <span className="retail-slip-id">{bn ? 'নমুনা স্লিপ · HTL-01' : 'WORKFLOW SLIP · HTL-01'}</span>
            <span className="retail-slip-meta">{bn ? 'লোকাল সিমুলেশন' : 'Local simulation'}</span>
          </div>

          <div className="retail-slip-message">
            <p className="retail-slip-label">{bn ? 'ক্রেতার বার্তা' : 'Customer message'}</p>
            <blockquote>{bn ? '“দুটো নীল টি-শার্ট চাই।”' : '“Can I get two blue T-shirts?”'}</blockquote>
          </div>

          <fieldset className="retail-slip-fieldset" disabled={approved}>
            <legend>{bn ? 'ক্রেতার উত্তর বেছে নিন' : 'Choose the customer’s reply'}</legend>
            <div className="retail-size-group">
              {(['M', 'L'] as const).map((value) => (
                <button
                  key={value}
                  type="button"
                  className="retail-size-btn"
                  aria-pressed={size === value}
                  onClick={() => setSize(value)}
                >
                  {bn ? 'সাইজ' : 'Size'} {value}
                </button>
              ))}
            </div>
          </fieldset>

          <div className={`retail-status-box is-${stateKey}`} role="status" aria-live="polite">
            <span className="retail-status-kicker">{stateBadge}</span>
            <span className="retail-status-text">{status}</span>
          </div>

          <div className="retail-slip-actions">
            <button
              type="button"
              className="retail-approve-btn"
              disabled={size !== 'M' || approved}
              onClick={() => setApproved(true)}
            >
              {bn ? 'কর্মী হিসেবে অনুমোদন দিন' : 'Approve as staff'}
            </button>
            <button
              type="button"
              className="retail-reset-btn"
              onClick={() => {
                setSize(null);
                setApproved(false);
              }}
            >
              {bn ? 'আবার শুরু' : 'Reset'}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
