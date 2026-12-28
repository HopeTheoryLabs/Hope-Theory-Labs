import { useEffect, useRef, type MouseEvent } from 'react';
import { BrandMark } from './BrandMark';
import { useContent, useLang } from './LanguageProvider';

interface FooterProps {
  onNavigate?: (href: string) => void;
  onPrefetch?: (href: string) => void;
}

export function Footer({ onNavigate, onPrefetch }: FooterProps) {
  const content = useContent();
  const { lang } = useLang();
  const isBn = lang === 'bn';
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
      <div className="footer-inner">
        <div className="footer-col footer-col-brand">
          <div className="footer-brand">
            <BrandMark size={18} className="site-brand-mark" />
            <strong className="footer-wordmark">{content.header.wordmark}</strong>
          </div>
          <p className="footer-statement">{content.footer.text}</p>
          <p className="footer-coords">
            {isBn ? 'ঢাকা, বাংলাদেশ · GMT+6' : 'Dhaka, Bangladesh · GMT+6'}
          </p>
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
          <a
            href={content.hero.whatsappLink}
            className="footer-direct-link"
            target="_blank"
            rel="noopener noreferrer"
          >
            {isBn ? 'WhatsApp · 01718463471' : 'WhatsApp · 01718463471'}
          </a>
          <a
            href={`mailto:${content.contact.email}`}
            className="footer-direct-link"
          >
            {content.contact.email}
          </a>
          <nav className="footer-social" aria-label="Social">
            <a
              href={content.footer.social.href}
              className="social-link"
              target="_blank"
              rel="noopener noreferrer"
              aria-label={content.footer.social.aria}
            >
              {content.footer.social.label} <span aria-hidden="true">↗</span>
            </a>
          </nav>
        </div>
      </div>
    </footer>
  );
}
