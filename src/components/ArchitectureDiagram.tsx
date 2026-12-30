import type { CSSProperties } from 'react';
import {
  SERVICE_DIAGRAMS,
  WORK_DIAGRAMS,
  type ArchitectureDiagramId,
} from '../utils/architectureDiagrams';

const BOX_FILL = '#0d1118';
const BOX_ACCENT_FILL = '#141a24';
const STROKE_BASE = '#293342';
const STROKE_GOLD = '#b8892f';
const STROKE_BLUE = '#5893c8';
const STROKE_TEAL = '#4ca38d';
const INK_MAIN = '#eef0f2';
const INK_MUTED = '#9ba5b3';

function DiagramDefs({ idPrefix }: { idPrefix: string }) {
  return (
    <defs>
      <pattern id={`${idPrefix}-grid`} width="28" height="28" patternUnits="userSpaceOnUse">
        <path d="M 28 0 L 0 0 0 28" fill="none" stroke="#171e29" strokeWidth="0.8" />
      </pattern>
      <marker
        id={`${idPrefix}-arrow`}
        viewBox="0 0 10 10"
        refX="8"
        refY="5"
        markerWidth="6"
        markerHeight="6"
        orient="auto-start-reverse"
      >
        <path d="M 1 1.5 L 8.5 5 L 1 8.5 z" fill={STROKE_GOLD} />
      </marker>
      <marker
        id={`${idPrefix}-arrow-muted`}
        viewBox="0 0 10 10"
        refX="8"
        refY="5"
        markerWidth="6"
        markerHeight="6"
        orient="auto-start-reverse"
      >
        <path d="M 1 1.5 L 8.5 5 L 1 8.5 z" fill="#637287" />
      </marker>
    </defs>
  );
}

interface NodeBoxProps {
  x: number;
  y: number;
  w: number;
  h: number;
  kicker: string;
  title: string;
  sub?: string;
  accent?: 'gold' | 'blue' | 'teal' | 'base';
}

function NodeBox({ x, y, w, h, kicker, title, sub, accent = 'base' }: NodeBoxProps) {
  const stroke =
    accent === 'gold'
      ? STROKE_GOLD
      : accent === 'blue'
        ? STROKE_BLUE
        : accent === 'teal'
          ? STROKE_TEAL
          : STROKE_BASE;
  const kickerColor = accent === 'gold' ? STROKE_GOLD : accent === 'teal' ? STROKE_TEAL : INK_MUTED;

  return (
    <g>
      <rect
        x={x}
        y={y}
        width={w}
        height={h}
        rx={8}
        fill={accent === 'gold' ? BOX_ACCENT_FILL : BOX_FILL}
        stroke={stroke}
        strokeWidth={accent === 'gold' ? 1.5 : 1.1}
      />
      <text
        x={x + 16}
        y={y + 24}
        fill={kickerColor}
        fontFamily="JetBrains Mono, ui-monospace, monospace"
        fontSize="10"
        letterSpacing="1.4"
      >
        {kicker.toUpperCase()}
      </text>
      <text
        x={x + 16}
        y={y + 48}
        fill={INK_MAIN}
        fontFamily="Instrument Sans, sans-serif"
        fontSize="15"
        fontWeight="600"
      >
        {title}
      </text>
      {sub && (
        <text
          x={x + 16}
          y={y + 69}
          fill={INK_MUTED}
          fontFamily="Instrument Sans, sans-serif"
          fontSize="12"
        >
          {sub}
        </text>
      )}
    </g>
  );
}

export function ArchitectureDiagram({
  id,
  className,
  style,
}: {
  id: ArchitectureDiagramId;
  className?: string;
  style?: CSSProperties;
}) {
  const prefix = `diag-${id}`;

  return (
    <svg
      viewBox="0 0 800 440"
      role="img"
      aria-label={
        SERVICE_DIAGRAMS[id]?.title ??
        Object.values(WORK_DIAGRAMS).find((d) => d.id === id)?.title ??
        'System architecture diagram'
      }
      className={className}
      style={style}
    >
      <DiagramDefs idPrefix={prefix} />
      <rect width="800" height="440" fill="#07090c" />
      <rect width="800" height="440" fill={`url(#${prefix}-grid)`} />

      {/* Top technical frame header */}
      <text
        x="32"
        y="34"
        fill={STROKE_GOLD}
        fontFamily="JetBrains Mono, ui-monospace, monospace"
        fontSize="11"
        letterSpacing="2"
      >
        HOPE THEORY LABS · SYSTEM BLUEPRINT
      </text>
      <line x1="32" y1="48" x2="768" y2="48" stroke="#1d2530" strokeWidth="1" />

      {id === 'forward-deployed-engineering' && (
        <>
          <NodeBox x={36} y={90} w={164} h={96} kicker="01 · On-floor" title="Team Discovery" sub="Live ops shadowing" />
          <NodeBox x={228} y={90} w={164} h={96} kicker="02 · Spec" title="Workflow Map" sub="Bottlenecks & metrics" accent="blue" />
          <NodeBox x={420} y={90} w={164} h={96} kicker="03 · Build" title="Embedded Ship" sub="Working prototype" accent="gold" />
          <NodeBox x={612} y={90} w={156} h={96} kicker="04 · Ownership" title="Handoff & Keys" sub="Repo, docs, training" accent="teal" />

          <line x1="200" y1="138" x2="224" y2="138" stroke={STROKE_GOLD} strokeWidth="1.5" markerEnd={`url(#${prefix}-arrow)`} />
          <line x1="392" y1="138" x2="416" y2="138" stroke={STROKE_GOLD} strokeWidth="1.5" markerEnd={`url(#${prefix}-arrow)`} />
          <line x1="584" y1="138" x2="608" y2="138" stroke={STROKE_GOLD} strokeWidth="1.5" markerEnd={`url(#${prefix}-arrow)`} />

          {/* Feedback loop */}
          <path
            d="M 502 186 L 502 252 L 118 252 L 118 192"
            fill="none"
            stroke="#637287"
            strokeWidth="1.2"
            strokeDasharray="5 4"
            markerEnd={`url(#${prefix}-arrow-muted)`}
          />
          <rect x={235} y={236} width={150} height={30} rx={6} fill="#0d1118" stroke="#293342" />
          <text x="310" y="255" textAnchor="middle" fill={INK_MUTED} fontFamily="JetBrains Mono, monospace" fontSize="10.5">
            REAL-USAGE FEEDBACK
          </text>

          <NodeBox x={36} y={300} w={732} h={96} kicker="HANDOVER" title="Agree on who manages each account" sub="Repository · Cloud account · Domain · Support" accent="base" />
        </>
      )}

      {id === 'custom-software' && (
        <>
          <NodeBox x={36} y={84} w={210} h={86} kicker="Client · Web" title="Web Portal / App" sub="Responsive React UI" />
          <NodeBox x={36} y={194} w={210} h={86} kicker="Client · Mobile" title="Mobile / PWA" sub="Offline-safe workflows" />
          <NodeBox x={300} y={120} w={200} h={124} kicker="Application Core" title="Typed API Layer" sub="Auth · RBAC · Validation" accent="gold" />
          <NodeBox x={554} y={84} w={210} h={86} kicker="Persistence" title="Primary Database" sub="Migrations & backups" accent="teal" />
          <NodeBox x={554} y={194} w={210} h={86} kicker="Integrations" title="External Services" sub="WhatsApp · Email · Billing" accent="blue" />

          <line x1="246" y1="127" x2="296" y2="162" stroke={STROKE_GOLD} strokeWidth="1.4" markerEnd={`url(#${prefix}-arrow)`} />
          <line x1="246" y1="237" x2="296" y2="202" stroke={STROKE_GOLD} strokeWidth="1.4" markerEnd={`url(#${prefix}-arrow)`} />
          <line x1="500" y1="162" x2="550" y2="127" stroke={STROKE_GOLD} strokeWidth="1.4" markerEnd={`url(#${prefix}-arrow)`} />
          <line x1="500" y1="202" x2="550" y2="237" stroke={STROKE_GOLD} strokeWidth="1.4" markerEnd={`url(#${prefix}-arrow)`} />

          <NodeBox x={36} y={312} w={728} h={86} kicker="VERIFICATION PIPELINE" title="Automated tests, type safety, and staging sign-off before deployment" sub="Define acceptance checks for the agreed workflow" />
        </>
      )}

      {id === 'ai-integration' && (
        <>
          <NodeBox x={36} y={88} w={162} h={92} kicker="Sources" title="Company Data" sub="PDFs · DB · Tickets" />
          <NodeBox x={228} y={88} w={162} h={92} kicker="Grounding" title="Retrieval Index" sub="Citations & context" accent="blue" />
          <NodeBox x={420} y={88} w={162} h={92} kicker="Synthesis" title="LLM Engine" sub="Structured drafts" />
          <NodeBox x={612} y={88} w={156} h={92} kicker="Guardrail" title="Human Review" sub="Approve / Edit / Reject" accent="gold" />

          <line x1="198" y1="134" x2="224" y2="134" stroke={STROKE_GOLD} strokeWidth="1.5" markerEnd={`url(#${prefix}-arrow)`} />
          <line x1="390" y1="134" x2="416" y2="134" stroke={STROKE_GOLD} strokeWidth="1.5" markerEnd={`url(#${prefix}-arrow)`} />
          <line x1="582" y1="134" x2="608" y2="134" stroke={STROKE_GOLD} strokeWidth="1.5" markerEnd={`url(#${prefix}-arrow)`} />

          <path d="M 690 180 L 690 232 L 548 232" fill="none" stroke={STROKE_GOLD} strokeWidth="1.5" markerEnd={`url(#${prefix}-arrow)`} />
          <NodeBox x={294} y={208} w={250} h={86} kicker="Verified Output" title="Live System Action" sub="CRM update · Reply · Report" accent="teal" />
          <NodeBox x={36} y={208} w={224} h={86} kicker="Audit Trail" title="Logged Decisions" sub="Prompts, sources & edits" />

          <line x1="294" y1="251" x2="264" y2="251" stroke="#637287" strokeWidth="1.3" markerEnd={`url(#${prefix}-arrow-muted)`} />
          <NodeBox x={36} y={322} w={732} h={78} kicker="SAFETY RULE" title="Models draft and classify — your staff approve high-impact actions" sub="Require review before sending a customer reply or authorising payment" />
        </>
      )}

      {id === 'enterprise-systems-data' && (
        <>
          <NodeBox x={36} y={78} w={174} h={74} kicker="Legacy 01" title="ERP & Accounting" />
          <NodeBox x={36} y={168} w={174} h={74} kicker="Legacy 02" title="CRM & Support" />
          <NodeBox x={36} y={258} w={174} h={74} kicker="Legacy 03" title="Sheets & Email" />

          <NodeBox x={296} y={118} w={212} h={172} kicker="Integration Bus" title="Sync & Mapping" sub="Webhooks · Retries · Schema" accent="gold" />
          <rect x={312} y={214} width={180} height={54} rx={6} fill="#080b10" stroke="#2a3444" />
          <text x="326" y="236" fill={STROKE_TEAL} fontFamily="JetBrains Mono, monospace" fontSize="10">
            CANONICAL RECORD
          </text>
          <text x="326" y="254" fill={INK_MUTED} fontFamily="Instrument Sans, sans-serif" fontSize="11.5">
            One source of truth
          </text>

          <NodeBox x={586} y={108} w={182} h={88} kicker="Visibility" title="Ops Dashboards" sub="Live KPIs & alerts" accent="teal" />
          <NodeBox x={586} y={220} w={182} h={88} kicker="Automation" title="Clean Exports" sub="Audit-ready reports" accent="blue" />

          <line x1="210" y1="115" x2="292" y2="165" stroke={STROKE_GOLD} strokeWidth="1.3" markerEnd={`url(#${prefix}-arrow)`} />
          <line x1="210" y1="205" x2="292" y2="205" stroke={STROKE_GOLD} strokeWidth="1.3" markerEnd={`url(#${prefix}-arrow)`} />
          <line x1="210" y1="295" x2="292" y2="245" stroke={STROKE_GOLD} strokeWidth="1.3" markerEnd={`url(#${prefix}-arrow)`} />
          <line x1="508" y1="175" x2="582" y2="152" stroke={STROKE_GOLD} strokeWidth="1.3" markerEnd={`url(#${prefix}-arrow)`} />
          <line x1="508" y1="235" x2="582" y2="262" stroke={STROKE_GOLD} strokeWidth="1.3" markerEnd={`url(#${prefix}-arrow)`} />

          <text x="36" y="388" fill={INK_MUTED} fontFamily="JetBrains Mono, monospace" fontSize="11">
            WRAP, DON&apos;T RIP-AND-REPLACE · SHIPPED ONE WORKFLOW AT A TIME
          </text>
        </>
      )}

      {id === 'ai-audit' && (
        <>
          <NodeBox x={36} y={88} w={218} h={102} kicker="Interviews" title="Workflow Discovery" sub="Where hours & errors pool" />
          <NodeBox x={36} y={214} w={218} h={102} kicker="Inspection" title="Data Readiness" sub="Access, format & gaps" accent="blue" />

          {/* 2x2 Matrix visual */}
          <rect x={294} y={88} width={250} height={228} rx={10} fill={BOX_FILL} stroke={STROKE_GOLD} strokeWidth="1.3" />
          <text x="312" y="114" fill={STROKE_GOLD} fontFamily="JetBrains Mono, monospace" fontSize="10.5" letterSpacing="1.2">
            OPPORTUNITY RANKING MATRIX
          </text>
          <line x1="419" y1="130" x2="419" y2="296" stroke="#263140" strokeDasharray="4 4" />
          <line x1="312" y1="214" x2="526" y2="214" stroke="#263140" strokeDasharray="4 4" />
          <rect x={428} y={136} width={96} height={68} rx={6} fill="rgba(184, 137, 47, 0.16)" stroke={STROKE_GOLD} />
          <text x="476" y="166" textAnchor="middle" fill={INK_MAIN} fontFamily="Instrument Sans, sans-serif" fontSize="12" fontWeight="600">
            Build First
          </text>
          <text x="476" y="185" textAnchor="middle" fill={STROKE_GOLD} fontFamily="JetBrains Mono, monospace" fontSize="9.5">
            HIGH ROI · READY
          </text>
          <text x="366" y="176" textAnchor="middle" fill={INK_MUTED} fontFamily="Instrument Sans, sans-serif" fontSize="11">
            Prep Data
          </text>
          <text x="366" y="260" textAnchor="middle" fill={INK_MUTED} fontFamily="Instrument Sans, sans-serif" fontSize="11">
            Skip / Defer
          </text>
          <text x="476" y="260" textAnchor="middle" fill={INK_MUTED} fontFamily="Instrument Sans, sans-serif" fontSize="11">
            Quick Wins
          </text>

          <NodeBox x={582} y={136} w={186} h={132} kicker="Deliverable" title="Written Roadmap" sub="Scope, cost & ROI" accent="teal" />

          <line x1="254" y1="139" x2="290" y2="164" stroke={STROKE_GOLD} strokeWidth="1.4" markerEnd={`url(#${prefix}-arrow)`} />
          <line x1="254" y1="265" x2="290" y2="240" stroke={STROKE_GOLD} strokeWidth="1.4" markerEnd={`url(#${prefix}-arrow)`} />
          <line x1="544" y1="202" x2="578" y2="202" stroke={STROKE_GOLD} strokeWidth="1.4" markerEnd={`url(#${prefix}-arrow)`} />

          <NodeBox x={36} y={342} w={732} h={64} kicker="INDEPENDENT OUTPUT" title="Take the written roadmap to build with us or with your own team" />
        </>
      )}

      {id === 'managed-engineering' && (
        <>
          <NodeBox x={36} y={102} w={164} h={96} kicker="01 · Watch" title="Health & Alerts" sub="Uptime & error logs" accent="blue" />
          <NodeBox x={228} y={102} w={164} h={96} kicker="02 · Triage" title="Root-Cause Fix" sub="Reproduce & patch" />
          <NodeBox x={420} y={102} w={164} h={96} kicker="03 · Evolve" title="Scoped Upgrades" sub="Deps & new workflows" accent="gold" />
          <NodeBox x={612} y={102} w={156} h={96} kicker="04 · Verify" title="Clean Release" sub="Checks & changelog" accent="teal" />

          <line x1="200" y1="150" x2="224" y2="150" stroke={STROKE_GOLD} strokeWidth="1.5" markerEnd={`url(#${prefix}-arrow)`} />
          <line x1="392" y1="150" x2="416" y2="150" stroke={STROKE_GOLD} strokeWidth="1.5" markerEnd={`url(#${prefix}-arrow)`} />
          <line x1="584" y1="150" x2="608" y2="150" stroke={STROKE_GOLD} strokeWidth="1.5" markerEnd={`url(#${prefix}-arrow)`} />
          <path d="M 690 198 L 690 256 L 118 256 L 118 202" fill="none" stroke="#637287" strokeWidth="1.2" strokeDasharray="5 4" markerEnd={`url(#${prefix}-arrow-muted)`} />

          <NodeBox x={36} y={292} w={732} h={100} kicker="WRITTEN SCOPE" title="Predictable monthly engineering capacity without agency bloat" sub="Clear response windows · Transparent monthly changelog · Direct engineer access" />
        </>
      )}

      {id === 'work-verba' && (
        <>
          <NodeBox x={36} y={84} w={210} h={102} kicker="Client · WebAudio DSP" title="Studio Console PWA" sub="512 ms pre-roll · 32-band FFT" accent="gold" />
          <NodeBox x={294} y={84} w={212} h={102} kicker="Server · Auth & Quotas" title="Stateless Edge Proxy" sub="RS256 JWT · HMAC WS tickets" accent="blue" />
          <NodeBox x={554} y={84} w={214} h={102} kicker="Realtime AI · Audio" title="Gemini Live Audio" sub="19 languages · spoken reply" accent="teal" />

          <line x1="246" y1="135" x2="290" y2="135" stroke={STROKE_GOLD} strokeWidth="1.5" markerEnd={`url(#${prefix}-arrow)`} />
          <line x1="506" y1="135" x2="550" y2="135" stroke={STROKE_GOLD} strokeWidth="1.5" markerEnd={`url(#${prefix}-arrow)`} />

          <NodeBox x={36} y={226} w={348} h={160} kicker="Hospitality & Offline Surfaces" title="Face-to-Face · Show Card · Phrasebook" sub="9 offline packs (67 phrases) · EN / BN / ES / JA / AR RTL" accent="base" />
          <NodeBox x={416} y={226} w={352} h={160} kicker="Verification & Security" title="171 CI Checks · Audited Rules" sub="Firebase Firestore owner-scoped history · CSP & HSTS · 41 KB gz" accent="teal" />

          <line x1="140" y1="186" x2="140" y2="222" stroke="#637287" strokeWidth="1.3" strokeDasharray="4 4" markerEnd={`url(#${prefix}-arrow-muted)`} />
          <line x1="400" y1="186" x2="520" y2="222" stroke={STROKE_GOLD} strokeWidth="1.3" markerEnd={`url(#${prefix}-arrow)`} />
        </>
      )}

      {id === 'work-shonchoy' && (
        <>
          <NodeBox x={36} y={84} w={206} h={112} kicker="Counter · Bangla UI" title="Walk-In Cash Sale" sub="No customer signup needed" accent="gold" />
          <NodeBox x={294} y={84} w={212} h={112} kicker="Sample record" title="Sample sale" sub="Receipt + Stock −1 + Dues" accent="blue" />
          <NodeBox x={558} y={84} w={210} h={112} kicker="Asia/Dhaka · Close" title="Day-End Report" sub="Sales vs. Cash Received" accent="teal" />

          <line x1="242" y1="140" x2="290" y2="140" stroke={STROKE_GOLD} strokeWidth="1.5" markerEnd={`url(#${prefix}-arrow)`} />
          <line x1="506" y1="140" x2="554" y2="140" stroke={STROKE_GOLD} strokeWidth="1.5" markerEnd={`url(#${prefix}-arrow)`} />

          {/* Sample receipt verification panel */}
          <rect x={36} y={232} width={732} height={164} rx={10} fill={BOX_FILL} stroke="#263140" />
          <text x="56" y="260" fill={STROKE_GOLD} fontFamily="JetBrains Mono, monospace" fontSize="10.5" letterSpacing="1.5">
            SAMPLE RECORDS ONLY · DEMONSTRATION
          </text>
          <text x="56" y="294" fill={INK_MAIN} fontFamily="Instrument Sans, sans-serif" fontSize="15" fontWeight="500">
            1 Cash Sale  →  1 Printable Receipt  +  Stock Decremented Once  +  Balanced Day-End Total
          </text>
          <text x="56" y="324" fill={INK_MUTED} fontFamily="Instrument Sans, sans-serif" fontSize="13">
            Compare cash received against the outstanding customer balance.
          </text>
          <text x="56" y="366" fill={STROKE_TEAL} fontFamily="JetBrains Mono, monospace" fontSize="11">
            FOR DEMONSTRATION ONLY · NO LIVE SHOP DATA
          </text>
        </>
      )}

      {id === 'work-rollers-republic' && (
        <>
          <NodeBox x={36} y={96} w={172} h={104} kicker="01 · Browse" title="Mobile Catalog" sub="Browse on mobile" />
          <NodeBox x={236} y={96} w={172} h={104} kicker="02 · Select" title="Zero-Login Cart" sub="Tap to add items" accent="blue" />
          <NodeBox x={436} y={96} w={172} h={104} kicker="03 · Prefill" title="WhatsApp Link" sub="Clean itemised text" accent="gold" />
          <NodeBox x={636} y={96} w={132} h={104} kicker="04 · Fulfil" title="COD Dispatch" sub="Dhaka delivery" accent="teal" />

          <line x1="208" y1="148" x2="232" y2="148" stroke={STROKE_GOLD} strokeWidth="1.5" markerEnd={`url(#${prefix}-arrow)`} />
          <line x1="408" y1="148" x2="432" y2="148" stroke={STROKE_GOLD} strokeWidth="1.5" markerEnd={`url(#${prefix}-arrow)`} />
          <line x1="608" y1="148" x2="632" y2="148" stroke={STROKE_GOLD} strokeWidth="1.5" markerEnd={`url(#${prefix}-arrow)`} />

          <NodeBox x={36} y={248} w={732} h={132} kicker="DESIGN EXAMPLE" title="Check quantities before sending" sub="The sample cart shows what an editable order could look like." accent="base" />
        </>
      )}

      {id === 'work-emberfall' && (
        <>
          <NodeBox x={36} y={88} w={172} h={98} kicker="Simulation" title="Game loop" sub="Fixed timestep physics" accent="gold" />
          <NodeBox x={236} y={88} w={172} h={98} kicker="Renderer" title="HTML5 Canvas 2D" sub="Procedural sprites & FX" />
          <NodeBox x={436} y={88} w={172} h={98} kicker="Audio" title="Web Audio Synth" sub="Sound effects" accent="blue" />
          <NodeBox x={636} y={88} w={132} h={98} kicker="Offline" title="PWA Cache" sub="Service Worker" accent="teal" />

          <line x1="208" y1="137" x2="232" y2="137" stroke={STROKE_GOLD} strokeWidth="1.5" markerEnd={`url(#${prefix}-arrow)`} />
          <line x1="408" y1="137" x2="432" y2="137" stroke={STROKE_GOLD} strokeWidth="1.5" markerEnd={`url(#${prefix}-arrow)`} />
          <line x1="608" y1="137" x2="632" y2="137" stroke={STROKE_GOLD} strokeWidth="1.5" markerEnd={`url(#${prefix}-arrow)`} />

          <NodeBox x={36} y={238} w={732} h={146} kicker="GAME DESIGN EXAMPLE" title="Browser controls and visual feedback" sub="Try the game on your own device to assess responsiveness." />
        </>
      )}

      {id === 'work-hope-theory-labs-site' && (
        <>
          <NodeBox x={36} y={86} w={218} h={96} kicker="Experience Layer" title="WebGL Intelligence Core" sub="Three.js + static fallback" accent="gold" />
          <NodeBox x={290} y={86} w={220} h={96} kicker="Application Shell" title="Multi-Page React SPA" sub="EN / বাংলা" />
          <NodeBox x={546} y={86} w={222} h={96} kicker="Editorial CMS" title="Markdown Journal" sub="CRUD · Filter · Carousel" accent="blue" />

          <line x1="254" y1="134" x2="286" y2="134" stroke={STROKE_GOLD} strokeWidth="1.5" markerEnd={`url(#${prefix}-arrow)`} />
          <line x1="510" y1="134" x2="542" y2="134" stroke={STROKE_GOLD} strokeWidth="1.5" markerEnd={`url(#${prefix}-arrow)`} />

          <NodeBox x={36} y={230} w={348} h={146} kicker="Server · Express & Vercel API" title="/api/chat & /api/lead" sub="Grounded KB + price guardrails · Resend alerts & Firestore" accent="teal" />
          <NodeBox x={420} y={230} w={348} h={146} kicker="Quality & Privacy" title="Design checks" sub="Unit tests · Keyboard nav · Reduced-motion support" />

          <line x1="400" y1="182" x2="240" y2="226" stroke={STROKE_GOLD} strokeWidth="1.3" markerEnd={`url(#${prefix}-arrow)`} />
          <line x1="400" y1="182" x2="560" y2="226" stroke={STROKE_GOLD} strokeWidth="1.3" markerEnd={`url(#${prefix}-arrow)`} />
        </>
      )}
    </svg>
  );
}
