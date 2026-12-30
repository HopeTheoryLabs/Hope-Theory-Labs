import { BrandMark } from './BrandMark';

interface StudioMonogramPlateProps {
  lang: 'en' | 'bn';
  variant?: 'feature' | 'compact';
  className?: string;
}

export function StudioMonogramPlate({
  lang,
  variant = 'feature',
  className,
}: StudioMonogramPlateProps) {
  const isBn = lang === 'bn';
  const isCompact = variant === 'compact';

  return (
    <figure
      className={`studio-monogram-plate is-${variant}${className ? ` ${className}` : ''}`}
      aria-label={isBn ? 'Hope Theory Labs ঢাকা স্টুডিও মনোগ্রাম' : 'Hope Theory Labs Dhaka studio monogram'}
    >
      <div className="studio-monogram-stage" aria-hidden="true">
        <span className="studio-monogram-tick is-tl" />
        <span className="studio-monogram-tick is-tr" />
        <span className="studio-monogram-tick is-bl" />
        <span className="studio-monogram-tick is-br" />
        <div className="studio-monogram-emblem">
          <BrandMark size={isCompact ? 54 : 96} className="studio-monogram-mark" />
        </div>
        <span className="studio-monogram-coords">
          {isCompact ? 'HTL · DHAKA' : 'HTL · 23.81°N 90.41°E'}
        </span>
      </div>
      <figcaption className="studio-monogram-caption">
        <span>Hope Theory Labs</span>
        <span>{isBn ? 'ঢাকা · UTC+6' : 'Dhaka · UTC+6'}</span>
      </figcaption>
    </figure>
  );
}
