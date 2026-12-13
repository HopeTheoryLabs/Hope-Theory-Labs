import { useEffect, useRef, type MouseEvent } from 'react';
import type { AppRoute } from '../utils/siteLogic';
import { BrandMark } from './BrandMark';
import { useContent } from './LanguageProvider';
import { LanguageToggle } from './LanguageToggle';
import { WhatsAppCta } from './WhatsAppCta';

interface HeaderProps {
  currentRoute: AppRoute;
  onNavigate: (href: string) => void;
}

export function Header({ currentRoute, onNavigate }: HeaderProps) {
  const content = useContent();
  const { header } = content;
  const detailsRef = useRef<HTMLDetailsElement>(null);

  useEffect(() => {
    const onScroll = () => {
      const node = document.querySelector('.site-header');
      if (node) node.classList.toggle('is-scrolled', window.scrollY > 40);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const handleLinkClick = (e: MouseEvent<HTMLAnchorElement>, href: string) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    if (detailsRef.current) detailsRef.current.open = false;
    onNavigate(href);
  };

  return (
    <header className="site-header">
      <a
        href={header.homeHref}
        className="site-wordmark"
        aria-label={`${header.wordmark} — home`}
        onClick={(e) => handleLinkClick(e, header.homeHref)}
      >
        <BrandMark size={20} className="site-brand-mark" />
        <span>{header.wordmark}</span>
      </a>
      <nav className="desktop-nav" aria-label="Primary">
        {header.nav.map((item) => {
          const isCurrent =
            !item.href.startsWith('#') && !item.href.startsWith('/#') && currentRoute === item.href;
          return (
            <a
              key={item.href}
              href={item.href}
              className={isCurrent ? 'is-current' : undefined}
              aria-current={isCurrent ? 'page' : undefined}
              onClick={(e) => handleLinkClick(e, item.href)}
            >
              {item.label}
            </a>
          );
        })}
        <LanguageToggle />
        <a
          href={header.cta.href}
          className={`nav-contact${currentRoute === header.cta.href ? ' is-current' : ''}`}
          aria-current={currentRoute === header.cta.href ? 'page' : undefined}
          onClick={(e) => handleLinkClick(e, header.cta.href)}
        >
          {header.cta.label}
        </a>
      </nav>
      <details ref={detailsRef} className="mobile-menu">
        <summary aria-label={header.menu}>
          <span />
          <span />
        </summary>
        <nav aria-label="Mobile primary">
          {header.nav.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className={currentRoute === item.href ? 'is-current' : undefined}
              aria-current={currentRoute === item.href ? 'page' : undefined}
              onClick={(e) => handleLinkClick(e, item.href)}
            >
              {item.label}
            </a>
          ))}
          <a
            href={header.aboutLink.href}
            className={currentRoute === header.aboutLink.href ? 'is-current' : undefined}
            aria-current={currentRoute === header.aboutLink.href ? 'page' : undefined}
            onClick={(e) => handleLinkClick(e, header.aboutLink.href)}
          >
            {header.aboutLink.label}
          </a>
          <a
            href={header.cta.href}
            className="nav-contact"
            onClick={(e) => handleLinkClick(e, header.cta.href)}
          >
            {header.cta.label}
          </a>
          <LanguageToggle />
          <WhatsAppCta href={content.hero.whatsappLink}>{header.whatsapp}</WhatsAppCta>
        </nav>
      </details>
    </header>
  );
}
