export type ArchitectureDiagramId =
  | 'forward-deployed-engineering'
  | 'custom-software'
  | 'ai-integration'
  | 'enterprise-systems-data'
  | 'ai-audit'
  | 'managed-engineering'
  | 'work-verba'
  | 'work-shonchoy'
  | 'work-rollers-republic'
  | 'work-emberfall'
  | 'work-hope-theory-labs-site';

export interface DiagramMeta {
  id: ArchitectureDiagramId;
  code: string;
  label: string;
  title: string;
  caption: string;
  specs: string[];
}

export const SERVICE_DIAGRAMS: Record<string, DiagramMeta> = {
  'forward-deployed-engineering': {
    id: 'forward-deployed-engineering',
    code: 'ARCH / 01',
    label: 'Architecture diagram',
    title: 'Forward-deployed engineering loop',
    caption:
      'Engineers sit alongside operations teams to map live bottlenecks, ship working software into production, and hand over code and credentials cleanly.',
    specs: ['On-floor discovery', 'Tight build-test loop', 'Client-owned repo & keys'],
  },
  'custom-software': {
    id: 'custom-software',
    code: 'ARCH / 02',
    label: 'Architecture diagram',
    title: 'Custom web, mobile & API topology',
    caption:
      'Typed client applications backed by authenticated APIs, relational persistence, and automated verification built to match real business roles.',
    specs: ['Web & mobile clients', 'Role-guarded APIs', 'Clean schema & backups'],
  },
  'ai-integration': {
    id: 'ai-integration',
    code: 'ARCH / 03',
    label: 'Architecture diagram',
    title: 'Human-in-the-loop grounded AI pipeline',
    caption:
      'Company documents and operational records ground model drafts, while mandatory human approval gates verify actions before anything writes to live systems.',
    specs: ['Source-grounded retrieval', 'Structured draft output', 'Mandatory human sign-off'],
  },
  'enterprise-systems-data': {
    id: 'enterprise-systems-data',
    code: 'ARCH / 04',
    label: 'Architecture diagram',
    title: 'Connected ERP, CRM & data bridge',
    caption:
      'Event workers and typed connectors unify email, spreadsheets, CRM, and ERP tools into one reliable operational record without ripping out legacy software.',
    specs: ['Non-invasive wrappers', 'Idempotent sync workers', 'Unified reporting record'],
  },
  'ai-audit': {
    id: 'ai-audit',
    code: 'ARCH / 05',
    label: 'Architecture diagram',
    title: 'AI Audit discovery & ranking matrix',
    caption:
      'Workflow interviews and data readiness checks feed a transparent scoring matrix that separates high-payoff automation from low-value noise.',
    specs: ['Workflow friction map', 'Data quality check', 'Ranked build roadmap'],
  },
  'managed-engineering': {
    id: 'managed-engineering',
    code: 'ARCH / 06',
    label: 'Architecture diagram',
    title: 'Managed engineering & reliability loop',
    caption:
      'Continuous production monitoring, error triage, dependency hygiene, and scoped incremental improvements under clear written boundaries.',
    specs: ['Health telemetry', 'Scoped maintenance', 'Zero-surprise releases'],
  },
};

export const WORK_DIAGRAMS: Record<string, DiagramMeta> = {
  verba: {
    id: 'work-verba',
    code: 'CASE / 01',
    label: 'System blueprint',
    title: 'Verba — Live voice interpreter & stateless WebSocket architecture',
    caption:
      'Browser WebAudio DSP (512 ms pre-roll, adaptive noise gate, half-duplex echo guard) streams PCM audio over authenticated single-use HMAC-SHA256 WebSocket tickets to Gemini Live, with offline phrasebooks and per-user Firestore history.',
    specs: ['19 languages · 5 UI locales', 'HMAC-SHA256 WS tickets & quotas', 'Offline PWA · 67 phrases'],
  },
  shonchoy: {
    id: 'work-shonchoy',
    code: 'CASE / 02',
    label: 'System blueprint',
    title: 'Shonchoy (সঞ্চয়) — Bangla retail ledger & day-end flow',
    caption:
      'One walk-in cash sale issues a receipt, updates sample inventory, records partial customer dues, and reconciles into a Bangladesh-time day-end close.',
    specs: ['Sample stock deduction', 'Walk-in & dues ledger', 'Asia/Dhaka day-end close'],
  },
  'rollers-republic': {
    id: 'work-rollers-republic',
    code: 'CASE / 03',
    label: 'System blueprint',
    title: 'Rollers Republic — Mobile catalog to WhatsApp COD flow',
    caption:
      'Lightweight mobile storefront compiles selected catalog items into a structured WhatsApp order payload for review without sending an order.',
    specs: ['Zero-account mobile cart', 'Structured WhatsApp payload', 'Sample totals only'],
  },
  emberfall: {
    id: 'work-emberfall',
    code: 'CASE / 04',
    label: 'Engine blueprint',
    title: 'EMBERFALL — HTML5 Canvas & offline PWA architecture',
    caption:
      'This example shows how a browser game can combine canvas rendering, procedural audio and local caching.',
    specs: ['Fixed-step canvas loop', 'Procedural Web Audio', 'Installable offline PWA'],
  },
  'hope-theory-labs-site': {
    id: 'work-hope-theory-labs-site',
    code: 'CASE / 05',
    label: 'System blueprint',
    title: 'Hope Theory Labs — Studio platform & WebGL architecture',
    caption:
      'Multi-page React & Vite studio platform with a progressive Three.js intelligence core, accessible static fallback, Markdown journal, and Express API handlers.',
    specs: ['Progressive WebGL core', 'Markdown journal & CRUD', 'Express API routes'],
  },
};
