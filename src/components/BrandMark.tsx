/*
 * Hope Theory Labs geometric H-T-L monogram on a 120-unit grid with brass tip.
 * Uses currentColor for primary strokes and var(--color-gold) for the accent tip.
 */

const STROKES: ReadonlyArray<readonly [number, number, number, number]> = [
  [0, 16, 16, 88],
  [0, 52, 60, 16],
  [44, 0, 16, 120],
  [28, 0, 48, 16],
  [76, 40, 16, 80],
  [76, 104, 28, 16],
];

export function BrandMark({ size = 24, className }: { size?: number; className?: string }) {
  return (
    <svg
      viewBox="0 0 120 120"
      width={size}
      height={size}
      className={className}
      aria-hidden="true"
      focusable="false"
    >
      {STROKES.map(([x, y, width, height]) => (
        <rect key={`${x}-${y}`} x={x} y={y} width={width} height={height} fill="currentColor" />
      ))}
      <rect x={104} y={104} width={16} height={16} style={{ fill: 'var(--color-gold)' }} />
    </svg>
  );
}
