export type CapabilitySlug =
  | 'forward-deployed-engineering'
  | 'custom-software'
  | 'ai-integration'
  | 'enterprise-systems-data'
  | 'ai-audit'
  | 'managed-engineering';

interface CapabilityMicroDiagramProps {
  slug: string;
}

export function CapabilityMicroDiagram({ slug }: CapabilityMicroDiagramProps) {
  switch (slug as CapabilitySlug) {
    case 'forward-deployed-engineering':
      return (
        <svg className="cap-diagram" viewBox="0 0 240 68" fill="none" aria-hidden="true">
          <path d="M12 34 H228" className="cap-axis" />
          <path d="M26 34 C68 12, 114 56, 156 34 C178 22, 198 22, 214 34" className="cap-signal-path" />
          <rect x="18" y="26" width="16" height="16" className="cap-node" />
          <polygon points="120,22 132,34 120,46 108,34" className="cap-node-core" />
          <rect x="206" y="26" width="16" height="16" className="cap-node" />
          <circle cx="72" cy="24" r="2.6" className="cap-pulse cap-pulse-a" />
          <circle cx="174" cy="27" r="2.6" className="cap-pulse cap-pulse-b" />
          <path d="M18 54 H58 M182 54 H222" className="cap-tick" />
        </svg>
      );

    case 'custom-software':
      return (
        <svg className="cap-diagram" viewBox="0 0 240 68" fill="none" aria-hidden="true">
          <rect x="16" y="10" width="96" height="48" className="cap-frame" />
          <path d="M16 21 H112" className="cap-axis" />
          <rect x="24" y="28" width="34" height="6" className="cap-bar-accent" />
          <rect x="24" y="39" width="62" height="4" className="cap-bar-muted" />
          <rect x="24" y="47" width="44" height="4" className="cap-bar-muted" />
          <path d="M112 34 H150" className="cap-signal-path" />
          <rect x="150" y="14" width="32" height="44" className="cap-frame" />
          <rect x="157" y="22" width="18" height="14" className="cap-node-core" />
          <rect x="157" y="42" width="18" height="4" className="cap-bar-muted" />
          <path d="M182 34 H204" className="cap-axis" />
          <rect x="204" y="22" width="20" height="24" className="cap-node" />
          <circle cx="131" cy="34" r="2.6" className="cap-pulse cap-pulse-a" />
        </svg>
      );

    case 'ai-integration':
      return (
        <svg className="cap-diagram" viewBox="0 0 240 68" fill="none" aria-hidden="true">
          <rect x="16" y="14" width="38" height="12" className="cap-node" />
          <rect x="16" y="42" width="38" height="12" className="cap-node" />
          <path d="M54 20 H86 L104 34 M54 48 H86 L104 34" className="cap-signal-path" />
          <polygon points="120,16 138,34 120,52 102,34" className="cap-node-core" />
          <path d="M138 34 H168" className="cap-signal-path" />
          <rect x="168" y="20" width="24" height="28" className="cap-frame" />
          <path d="M175 34 L179 38 L186 30" className="cap-check" />
          <path d="M192 34 H212" className="cap-axis" />
          <rect x="212" y="26" width="14" height="16" className="cap-node" />
          <circle cx="153" cy="34" r="2.6" className="cap-pulse cap-pulse-b" />
        </svg>
      );

    case 'enterprise-systems-data':
      return (
        <svg className="cap-diagram" viewBox="0 0 240 68" fill="none" aria-hidden="true">
          <rect x="16" y="12" width="44" height="44" className="cap-frame" />
          <path d="M24 24 H52 M24 34 H52 M24 44 H44" className="cap-axis" />
          <path d="M60 22 H180 M60 34 H180 M60 46 H180" className="cap-axis" />
          <path d="M60 34 H180" className="cap-signal-path" />
          <rect x="104" y="18" width="32" height="32" className="cap-node-core" />
          <rect x="180" y="12" width="44" height="44" className="cap-frame" />
          <path d="M188 44 V32 M198 44 V24 M208 44 V28 M216 44 V20" className="cap-bar-stroke" />
          <circle cx="82" cy="34" r="2.5" className="cap-pulse cap-pulse-a" />
          <circle cx="158" cy="34" r="2.5" className="cap-pulse cap-pulse-b" />
        </svg>
      );

    case 'ai-audit':
      return (
        <svg className="cap-diagram" viewBox="0 0 240 68" fill="none" aria-hidden="true">
          <path d="M16 54 H224 M16 14 V54" className="cap-axis" />
          <rect x="32" y="38" width="34" height="16" className="cap-node" />
          <rect x="78" y="26" width="34" height="28" className="cap-node" />
          <rect x="124" y="14" width="34" height="40" className="cap-node-core" />
          <rect x="170" y="30" width="34" height="24" className="cap-node" />
          <path d="M24 18 H220" className="cap-signal-path" />
          <circle cx="141" cy="18" r="2.8" className="cap-pulse cap-pulse-a" />
        </svg>
      );

    case 'managed-engineering':
    default:
      return (
        <svg className="cap-diagram" viewBox="0 0 240 68" fill="none" aria-hidden="true">
          <path d="M14 48 H226 M14 22 H226" className="cap-axis" />
          <polyline
            points="16,44 48,44 62,24 76,46 92,36 124,36 140,18 154,44 172,34 224,34"
            className="cap-signal-path"
          />
          <rect x="134" y="12" width="12" height="12" className="cap-node-core" />
          <circle cx="62" cy="24" r="2.5" className="cap-pulse cap-pulse-a" />
          <circle cx="172" cy="34" r="2.5" className="cap-pulse cap-pulse-b" />
        </svg>
      );
  }
}
