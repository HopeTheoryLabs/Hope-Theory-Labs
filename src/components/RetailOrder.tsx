import { useState } from 'react';
import { useLang } from './LanguageProvider';
import './retail-order.css';

export function RetailOrder() {
  const bn = useLang().lang === 'bn';
  const [size, setSize] = useState<'M' | 'L' | null>(null);
  const [approved, setApproved] = useState(false);
  const status = approved
    ? (bn ? 'কর্মী যাচাই করেছেন। নমুনা অর্ডারটি প্যাক করা যাবে।' : 'Staff approved. The sample order is ready to pack.')
    : size === 'M'
      ? (bn ? 'M সাইজের ২টি আছে। কর্মীর অনুমোদন লাগবে।' : 'Two in stock in M. A staff member must approve.')
      : size === 'L'
        ? (bn ? 'L সাইজের মাত্র ১টি আছে। অর্ডার আটকে রাখুন।' : 'Only one in L. Hold the order and ask about an alternative.')
        : (bn ? 'সাইজ লেখা নেই। ক্রেতাকে জিজ্ঞেস করুন।' : 'Size missing. Ask the customer before checking stock.');

  return (
    <section className="retail-example" aria-labelledby="retail-title">
      <div>
        <p className="eyebrow">{bn ? 'খুচরা বিক্রি · নমুনা' : 'Retail · Interactive example'}</p>
        <h2 id="retail-title">{bn ? 'প্যাক করার আগে কী জানা দরকার?' : 'What’s missing from this order?'}</h2>
        <p>{bn ? 'AI অর্ডারের খসড়া করতে পারে। কর্মী স্টক মিলিয়ে সিদ্ধান্ত নেন। এখানে নির্দিষ্ট নমুনা ব্যবহার করা হয়েছে। কোনো বার্তা বা অর্ডার পাঠানো হয় না।' :
          'AI could draft the order. A person checks the stock and decides what happens next. This simulation uses fixed examples. It sends no messages or orders.'}</p>
      </div>
      <div className="retail-slip">
        <p className="eyebrow">{bn ? 'ক্রেতার বার্তা' : 'Customer message'}</p>
        <blockquote>{bn ? '“দুটো নীল টি-শার্ট চাই।”' : '“Can I get two blue T-shirts?”'}</blockquote>
        <fieldset disabled={approved}>
          <legend>{bn ? 'ক্রেতার উত্তর বেছে নিন' : 'Choose the customer’s reply'}</legend>
          {(['M', 'L'] as const).map(value => (
            <button key={value} type="button" aria-pressed={size === value}
              onClick={() => setSize(value)}>{bn ? 'সাইজ' : 'Size'} {value}</button>
          ))}
        </fieldset>
        <p role="status">{status}</p>
        <button type="button" disabled={size !== 'M' || approved}
          onClick={() => setApproved(true)}>{bn ? 'কর্মী হিসেবে অনুমোদন দিন' : 'Approve as staff'}</button>
        <button type="button" onClick={() => { setSize(null); setApproved(false); }}>
          {bn ? 'আবার শুরু' : 'Reset'}
        </button>
      </div>
    </section>
  );
}
