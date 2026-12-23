import { useEffect, useRef, type MouseEvent } from 'react';
import { BrandMark } from './BrandMark';
import { useContent } from './LanguageProvider';

interface FooterProps {
  onNavigate?: (href: string) => void;
  onPrefetch?: (href: string) => void;
}

export function Footer({ onNavigate, onPrefetch }: FooterProps) {
  const content = useContent();
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    const node = ref.current;
    if (!node || typeof IntersectionObserver === 'undefined') return;
    const root = document.documentElement;
    const observer = new IntersectionObserver(
      ([entry]) => root.classList.toggle('footer-in-view', Boolean(entry?.isIntersecting)),
      { rootMargin: '0px 0px 120px 0px' },
    );
    observer.observe(node);
    return () => {
      observer.disconnect();
      root.classList.remove('footer-in-view');
    };
  }, []);

  const handleLinkClick = (e: MouseEvent<HTMLAnchorElement>, href: string) => {
    if (!onNavigate) return;
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    onNavigate(href);
  };

  return (
    <footer ref={ref} className="site-footer">
      <div className="footer-brand">
        <BrandMark size={18} className="site-brand-mark" />
        <p>{content.footer.text}</p>
      </div>
      <nav className="footer-nav" aria-label={content.footer.navLabel}>
        {content.footer.nav.map((item) => (
          <a
            key={item.href}
            href={item.href}
            onMouseEnter={() => onPrefetch?.(item.href)}
            onFocus={() => onPrefetch?.(item.href)}
            onClick={(e) => handleLinkClick(e, item.href)}
          >
            {item.label}
          </a>
        ))}
      </nav>
      <div className="footer-utilities">
        <nav className="footer-social" aria-label="Social">
          <a
            href={content.footer.social.href}
            className="social-link"
            target="_blank"
            rel="noopener noreferrer"
            aria-label={content.footer.social.aria}
          >
            {content.footer.social.label}
          </a>
        </nav>
      </div>
    </footer>
  );
}
