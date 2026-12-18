export type Lang = 'en' | 'bn';

export type WorkflowScenarioId = 'supplier-po' | 'whatsapp-order' | 'ops-triage';

export type ApprovalDecision = 'pending' | 'approved' | 'flagged';

export interface ExtractedField {
  key: string;
  label: { en: string; bn: string };
  value: { en: string; bn: string };
  targetColumn: string;
}

export interface WorkflowPipelineStage {
  id: 'ingest' | 'extract' | 'validate' | 'gate';
  label: { en: string; bn: string };
  detail: { en: string; bn: string };
}

export interface WorkflowScenario {
  id: WorkflowScenarioId;
  tabLabel: { en: string; bn: string };
  sourceChannel: { en: string; bn: string };
  destinationLabel: { en: string; bn: string };
  rawInputTitle: { en: string; bn: string };
  rawInputText: { en: string; bn: string };
  extractedFields: ExtractedField[];
  approvalPrompt: { en: string; bn: string };
  approvedOutcome: { en: string; bn: string };
  flaggedOutcome: { en: string; bn: string };
  stages: WorkflowPipelineStage[];
}

export const WORKFLOW_SCENARIOS: readonly WorkflowScenario[] = [
  {
    id: 'supplier-po',
    tabLabel: { en: 'Bangla/EN Supplier PO', bn: 'বাংলা/ইংরেজি সাপ্লায়ার পিও' },
    sourceChannel: { en: 'Email PDF + Challan Scan', bn: 'ইমেইল পিডিএফ ও চালান স্ক্যান' },
    destinationLabel: { en: 'Google Sheets + Accounts Ledger', bn: 'গুগল শিটস ও অ্যাকাউন্টস লেজার' },
    rawInputTitle: { en: 'Incoming supplier email (sample)', bn: 'সাপ্লায়ার ইমেইল ইনপুট (নমুনা)' },
    rawInputText: {
      en: 'Challan #CH-4082 · Uttara Yarn & Trims\nItem: 40s Combed Cotton Cone — 180 kg @ ৳420/kg\nDelivery: Gazipur Shed-3 by Thursday 4 PM\nNote: "আগের বকেয়া ৳14,500 সমন্বয় করে বিল পাঠান"',
      bn: 'চালান #CH-4082 · উত্তরা ইয়ার্ন অ্যান্ড ট্রিমস\nপণ্য: ৪০এস কম্বড কটন কোন — ১৮০ কেজি @ ৳৪২০/কেজি\nডেলিভারি: গাজীপুর শেড-৩, বৃহস্পতিবার বিকাল ৪টা\nনোট: "আগের বকেয়া ৳১৪,৫০০ সমন্বয় করে বিল পাঠান"',
    },
    extractedFields: [
      {
        key: 'reference',
        label: { en: 'Challan ref', bn: 'চালান নম্বর' },
        value: { en: 'CH-4082', bn: 'CH-4082' },
        targetColumn: 'PO_REF',
      },
      {
        key: 'line_item',
        label: { en: 'Line item & qty', bn: 'পণ্য ও পরিমাণ' },
        value: { en: '40s Combed Cotton Cone · 180 kg', bn: '৪০এস কম্বড কটন কোন · ১৮০ কেজি' },
        targetColumn: 'SKU_QTY',
      },
      {
        key: 'line_total',
        label: { en: 'Computed subtotal', bn: 'হিসাবকৃত মোট' },
        value: { en: '৳75,600 (180 × ৳420)', bn: '৳৭৫,৬০০ (১৮০ × ৳৪২০)' },
        targetColumn: 'AMOUNT_BDT',
      },
      {
        key: 'adjustment',
        label: { en: 'Flagged Bangla note', bn: 'চিহ্নিত বাংলা নোট' },
        value: { en: 'Reconcile prior due ৳14,500 before payout', bn: 'পেমেন্টের আগে আগের বকেয়া ৳১৪,৫০০ যাচাই করুন' },
        targetColumn: 'REVIEW_FLAG',
      },
    ],
    approvalPrompt: {
      en: 'Human approval required before writing to Accounts Ledger (prior due adjustment detected).',
      bn: 'অ্যাকাউন্টস লেজারে লেখার আগে মানুষের অনুমোদন প্রয়োজন (আগের বকেয়া সমন্বয়ের নোট পাওয়া গেছে)।',
    },
    approvedOutcome: {
      en: 'Approved by Ops Lead: row appended to Google Sheets PO Tracker & Accounts alert queued.',
      bn: 'অপস লিড অনুমোদিত: গুগল শিটস পিও ট্র্যাকারে সারি যুক্ত হয়েছে এবং অ্যাকাউন্টস অ্যালার্ট পাঠানো হয়েছে।',
    },
    flaggedOutcome: {
      en: 'Held for manual edit: draft saved in Review Queue; nothing written to Accounts Ledger.',
      bn: 'ম্যানুয়াল সম্পাদনার জন্য রাখা হয়েছে: ড্রাফট রিভিউ কিউতে সংরক্ষিত, লেজারে কিছু লেখা হয়নি।',
    },
    stages: [
      {
        id: 'ingest',
        label: { en: 'Ingest', bn: 'ইনজেস্ট' },
        detail: { en: 'Gmail attachment & Bangla note captured', bn: 'জিমেইল অ্যাটাচমেন্ট ও বাংলা নোট সংগ্রহ' },
      },
      {
        id: 'extract',
        label: { en: 'Extract', bn: 'এক্সট্র্যাক্ট' },
        detail: { en: 'Gemini parses mixed Bangla/EN line items', bn: 'জেমিনি বাংলা/ইংরেজি তথ্য আলাদা করে' },
      },
      {
        id: 'validate',
        label: { en: 'Validate', bn: 'ভ্যালিডেট' },
        detail: { en: 'Math checked & prior-due exception flagged', bn: 'হিসাব যাচাই ও বকেয়া ব্যতিক্রম চিহ্নিত' },
      },
      {
        id: 'gate',
        label: { en: 'Human Gate', bn: 'মানব অনুমোদন' },
        detail: { en: 'Awaiting manager sign-off before ledger sync', bn: 'লেজার সিঙ্কের আগে ম্যানেজার অনুমোদনের অপেক্ষায়' },
      },
    ],
  },
  {
    id: 'whatsapp-order',
    tabLabel: { en: 'WhatsApp Retail Order', bn: 'হোয়াটসঅ্যাপ রিটেইল অর্ডার' },
    sourceChannel: { en: 'Customer WhatsApp Message', bn: 'গ্রাহকের হোয়াটসঅ্যাপ মেসেজ' },
    destinationLabel: { en: 'Order Sheet + Delivery Dispatch', bn: 'অর্ডার শিট ও ডেলিভারি ডিসপ্যাচ' },
    rawInputTitle: { en: 'Incoming WhatsApp chat (sample)', bn: 'হোয়াটসঅ্যাপ অর্ডার মেসেজ (নমুনা)' },
    rawInputText: {
      en: '"Bhai 2 ta ceramic mug set r 1 ta bamboo tray pathan — House 18, Road 7, Dhanmondi. Cash on delivery, after 6pm pls. 01711-000112"',
      bn: '"ভাই ২টা সিরামিক মগ সেট আর ১টা ব্যাম্বু ট্রে পাঠান — বাসা ১৮, রোড ৭, ধানমন্ডি। ক্যাশ অন ডেলিভারি, সন্ধ্যা ৬টার পর। ০১৭১১-০০০১১২"',
    },
    extractedFields: [
      {
        key: 'items',
        label: { en: 'Parsed cart', bn: 'শনাক্তকৃত পণ্য' },
        value: { en: '2× Ceramic Mug Set, 1× Bamboo Tray', bn: '২× সিরামিক মগ সেট, ১× ব্যাম্বু ট্রে' },
        targetColumn: 'ORDER_ITEMS',
      },
      {
        key: 'zone',
        label: { en: 'Delivery zone & window', bn: 'ডেলিভারি এলাকা ও সময়' },
        value: { en: 'Dhanmondi (Road 7) · After 18:00', bn: 'ধানমন্ডি (রোড ৭) · সন্ধ্যা ৬টার পর' },
        targetColumn: 'DISPATCH_SLOT',
      },
      {
        key: 'payment',
        label: { en: 'Payment mode', bn: 'পেমেন্ট মাধ্যম' },
        value: { en: 'Cash on Delivery (COD)', bn: 'ক্যাশ অন ডেলিভারি (COD)' },
        targetColumn: 'PAY_METHOD',
      },
      {
        key: 'reply',
        label: { en: 'Draft Bangla/EN reply', bn: 'খসড়া কনফার্মেশন রিপ্লাই' },
        value: { en: 'Order noted for Dhanmondi after 6 PM. Reply YES to confirm.', bn: 'ধানমন্ডিতে সন্ধ্যা ৬টার পর ডেলিভারির অর্ডার নেওয়া হয়েছে। নিশ্চিত করতে হ্যাঁ লিখুন।' },
        targetColumn: 'DRAFT_REPLY',
      },
    ],
    approvalPrompt: {
      en: 'Confirm stock availability & approve sending the drafted WhatsApp confirmation.',
      bn: 'স্টক নিশ্চিত করে খসড়া হোয়াটসঅ্যাপ কনফার্মেশন পাঠানোর অনুমোদন দিন।',
    },
    approvedOutcome: {
      en: 'Approved by Store Operator: order logged to Dispatch Sheet & customer confirmation queued.',
      bn: 'অপারেটর অনুমোদিত: ডিসপ্যাচ শিটে অর্ডার সংরক্ষিত ও গ্রাহকের রিপ্লাই পাঠানো হয়েছে।',
    },
    flaggedOutcome: {
      en: 'Held for edit: operator can adjust delivery charge or stock note before replying.',
      bn: 'সম্পাদনার জন্য রাখা হয়েছে: রিপ্লাই পাঠানোর আগে ডেলিভারি চার্জ বা স্টক নোট পরিবর্তন করা যাবে।',
    },
    stages: [
      {
        id: 'ingest',
        label: { en: 'Ingest', bn: 'ইনজেস্ট' },
        detail: { en: 'Banglish chat message received', bn: 'বাংলিশ অর্ডার মেসেজ গৃহীত' },
      },
      {
        id: 'extract',
        label: { en: 'Extract', bn: 'এক্সট্র্যাক্ট' },
        detail: { en: 'SKUs, Dhanmondi address & COD parsed', bn: 'পণ্য, ঠিকানা ও সিওডি শনাক্ত' },
      },
      {
        id: 'validate',
        label: { en: 'Validate', bn: 'ভ্যালিডেট' },
        detail: { en: 'Catalog match & delivery slot verified', bn: 'ক্যাটালগ ও ডেলিভারি সময় যাচাই' },
      },
      {
        id: 'gate',
        label: { en: 'Human Gate', bn: 'মানব অনুমোদন' },
        detail: { en: 'Draft reply waits for 1-click store approval', bn: 'খসড়া রিপ্লাই ১-ক্লিক অনুমোদনের অপেক্ষায়' },
      },
    ],
  },
  {
    id: 'ops-triage',
    tabLabel: { en: 'SOP & Support Triage', bn: 'এসওপি ও সাপোর্ট ট্রায়াজ' },
    sourceChannel: { en: 'Internal Team Query', bn: 'টিমের অভ্যন্তরীণ প্রশ্ন' },
    destinationLabel: { en: 'Grounded SOP Citation + Ticket', bn: 'এসওপি রেফারেন্স ও টিকিট' },
    rawInputTitle: { en: 'Incoming operations query (sample)', bn: 'অপারেশনস প্রশ্ন ইনপুট (নমুনা)' },
    rawInputText: {
      en: '"Client in Chattogram asked for 30-day credit on a ৳3.2L repeat order. Can sales approve directly or does finance need to sign off?"',
      bn: '"চট্টগ্রামের ক্লায়েন্ট ৳৩.২ লাখের রিপিট অর্ডারে ৩০ দিনের ক্রেডিট চেয়েছেন। সেলস কি সরাসরি অনুমোদন দিতে পারবে নাকি ফিন্যান্স সাইন-অফ লাগবে?"',
    },
    extractedFields: [
      {
        key: 'policy',
        label: { en: 'Grounded SOP section', bn: 'মিলিত এসওপি ধারা' },
        value: { en: 'Credit Policy §4.2 — Orders above ৳2,00,000', bn: 'ক্রেডিট পলিসি §৪.২ — ৳২,০০,০০০-এর বেশি অর্ডার' },
        targetColumn: 'SOP_CITATION',
      },
      {
        key: 'owner',
        label: { en: 'Required approver', bn: 'প্রয়োজনীয় অনুমোদনকারী' },
        value: { en: 'Finance Controller sign-off required', bn: 'ফিন্যান্স কন্ট্রোলার সাইন-অফ আবশ্যক' },
        targetColumn: 'APPROVER_ROLE',
      },
      {
        key: 'checklist',
        label: { en: 'Pre-check items', bn: 'প্রাথমিক যাচাই তালিকা' },
        value: { en: 'Verify zero overdue invoices > 15 days', bn: '১৫ দিনের বেশি কোনো বকেয়া না থাকা যাচাই' },
        targetColumn: 'CHECKLIST',
      },
      {
        key: 'ticket',
        label: { en: 'Draft escalation', bn: 'খসড়া অ্যাস্কেলেশন' },
        value: { en: 'Prepared credit review brief for Finance', bn: 'ফিন্যান্সের জন্য ক্রেডিট রিভিউ ব্রিফ তৈরি' },
        targetColumn: 'ESCALATION_DOC',
      },
    ],
    approvalPrompt: {
      en: 'Review the cited SOP rule before routing the escalation ticket to Finance.',
      bn: 'ফিন্যান্সে অ্যাস্কেলেশন টিকিট পাঠানোর আগে উদ্ধৃত এসওপি নিয়মটি যাচাই করুন।',
    },
    approvedOutcome: {
      en: 'Approved by Sales Lead: citation-backed credit request routed to Finance with audit log.',
      bn: 'সেলস লিড অনুমোদিত: এসওপি রেফারেন্সসহ ক্রেডিট অনুরোধ অডিট লগসহ ফিন্যান্সে পাঠানো হয়েছে।',
    },
    flaggedOutcome: {
      en: 'Held for revision: escalation paused so account owner can attach updated ledger statement.',
      bn: 'সংশোধনের জন্য বিরতি: হালনাগাদ লেজার যুক্ত করতে অ্যাস্কেলেশন আটকে রাখা হয়েছে।',
    },
    stages: [
      {
        id: 'ingest',
        label: { en: 'Ingest', bn: 'ইনজেস্ট' },
        detail: { en: 'Team question received in Workspace', bn: 'ওয়ার্কস্পেসে টিমের প্রশ্ন গৃহীত' },
      },
      {
        id: 'extract',
        label: { en: 'Retrieve', bn: 'রিট্রিভ' },
        detail: { en: 'Matched internal Credit Policy §4.2', bn: 'অভ্যন্তরীণ ক্রেডিট পলিসি §৪.২ শনাক্ত' },
      },
      {
        id: 'validate',
        label: { en: 'Ground', bn: 'গ্রাউন্ড' },
        detail: { en: 'Threshold rule verified against ৳3.2L amount', bn: '৳৩.২ লাখের বিপরীতে সীমা যাচাই' },
      },
      {
        id: 'gate',
        label: { en: 'Human Gate', bn: 'মানব অনুমোদন' },
        detail: { en: 'Escalation waits for Sales Lead review', bn: 'সেলস লিডের রিভিউয়ের অপেক্ষায়' },
      },
    ],
  },
];

export function getWorkflowScenario(id: WorkflowScenarioId): WorkflowScenario {
  return WORKFLOW_SCENARIOS.find((s) => s.id === id) ?? WORKFLOW_SCENARIOS[0];
}

export function getNextWorkflowStage(currentStep: number, totalStages: number): number {
  if (!Number.isFinite(currentStep) || currentStep < 0) return 0;
  return Math.min(Math.floor(currentStep) + 1, Math.max(0, totalStages - 1));
}

export function buildWorkflowWhatsAppHref(scenario: WorkflowScenario, decision: ApprovalDecision, lang: Lang): string {
  const name = scenario.tabLabel[lang];
  const stateLabel =
    decision === 'approved'
      ? lang === 'bn'
        ? 'অনুমোদিত সিমুলেশন'
        : 'approved workflow preview'
      : lang === 'bn'
        ? 'সিমুলেশন'
        : 'workflow preview';
  const text =
    lang === 'bn'
      ? `হ্যালো Hope Theory Labs, আমি আপনাদের "${name}" (${stateLabel}) দেখলাম। আমাদের টিমের জন্য এ ধরনের একটি মানব-অনুমোদিত AI ওয়ার্কফ্লো পাইলট নিয়ে কথা বলতে চাই।`
      : `Hi Hope Theory Labs, I tested the "${name}" (${stateLabel}) on your site. We'd like to scope a human-in-the-loop AI workflow pilot like this for our team.`;
  return `https://wa.me/8801718463471?text=${encodeURIComponent(text)}`;
}
