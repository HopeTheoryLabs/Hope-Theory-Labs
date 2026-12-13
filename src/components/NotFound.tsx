import type { MouseEvent } from 'react';
import { useContent, useLang } from './LanguageProvider';
import { SectionMarker } from './SectionMarker';

interface NotFoundProps {
  onNavigate: (href: string) => void;
}

export function NotFound({ onNavigate }: NotFoundProps) {
  const { lang } = useLang();
  const content = useContent();

  const handleClick = (e: MouseEvent<HTMLAnchorElement>, href: string) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    onNavigate(href);
  };

  const isBn = lang === 'bn';

  return (
    <section
      id="not-found"
      className="not-found-section border-b border-paper/10"
      aria-labelledby="not-found-heading"
    >
      <SectionMarker index="404" />
      <div className="not-found-inner scene-copy">
        <p className="eyebrow">{isBn ? 'ত্রুটি ৪০৪ · পৃষ্ঠা পাওয়া যায়নি' : 'Error 404 · Route not found'}</p>
        <h1 id="not-found-heading">
          {isBn
            ? 'আপনি যে পৃষ্ঠাটি খুঁজছেন তা এখানে নেই।'
            : 'The page you are looking for is not here.'}
        </h1>
        <p className="not-found-copy">
          {isBn
            ? 'লিঙ্কটি পুরোনো হতে পারে অথবা ঠিকানায় বানান ভুল থাকতে পারে। নিচের যেকোনো মূল বিভাগে ফিরে যান।'
            : 'The link may be outdated or mistyped. Jump straight back into our main studio routes below.'}
        </p>
        <div className="not-found-actions">
          <a href="/" className="primary-cta" onClick={(e) => handleClick(e, '/')}>
            {isBn ? 'হোমপেজে ফিরুন' : 'Return home'}
          </a>
          <a href="/services" className="text-link" onClick={(e) => handleClick(e, '/services')}>
            {content.header.nav[0]?.label ?? 'Services'} <span aria-hidden="true">›</span>
          </a>
          <a href="/work" className="text-link" onClick={(e) => handleClick(e, '/work')}>
            {content.header.nav[2]?.label ?? 'Work'} <span aria-hidden="true">›</span>
          </a>
          <a href="/contact" className="text-link" onClick={(e) => handleClick(e, '/contact')}>
            {content.header.cta.label} <span aria-hidden="true">›</span>
          </a>
        </div>
      </div>
    </section>
  );
}
