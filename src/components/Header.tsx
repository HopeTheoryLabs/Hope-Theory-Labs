import { useEffect, useRef, type MouseEvent } from 'react';
import type { AppRoute } from '../utils/siteLogic';
import { BrandMark } from './BrandMark';
import { useContent } from './LanguageProvider';
import { LanguageToggle } from './LanguageToggle';
import { WhatsAppCta } from './WhatsAppCta';

interface HeaderProps {
  currentRoute: AppRoute;
  onNavigate: (href: string) => void;
  onPrefetch?: (href: string) => void;
}

export function Header({ currentRoute, onNavigate, onPrefetch }: HeaderProps) {
  const content = useContent();
  const { header } = content;
  const headerRef = useRef<HTMLElement>(null);
  const detailsRef = useRef<HTMLDetailsElement>(null);

  useEffect(() => {
    let wasScrolled: boolean | null = null;
    const onScroll = () => {
      const node = headerRef.current;
      if (!node) return;
      const isScrolled = window.scrollY > 40;
      if (isScrolled !== wasScrolled) {
        wasScrolled = isScrolled;
        node.classList.toggle('is-scrolled', isScrolled);
      }
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && detailsRef.current?.open) {
        detailsRef.current.open = false;
      }
    };
    const onPointerDown = (e: PointerEvent) => {
      const menu = detailsRef.current;
      if (menu?.open && e.target instanceof Node && !menu.contains(e.target)) {
        menu.open = false;
      }
    };
    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('pointerdown', onPointerDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('pointerdown', onPointerDown);
    };
  }, []);

  const handleLinkClick = (e: MouseEvent<HTMLAnchorElement>, href: string) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    if (detailsRef.current) detailsRef.current.open = false;
    onNavigate(href);
  };

  const handlePrefetch = (href: string) => {
    onPrefetch?.(href);
  };

  return (
    <header ref={headerRef} className="site-header">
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
        <div className="desktop-nav-links">
          {header.nav.map((item) => {
            const isCurrent =
              !item.href.startsWith('#') && !item.href.startsWith('/#') && currentRoute === item.href;
            return (
              <a
                key={item.href}
                href={item.href}
                className={isCurrent ? 'is-current' : undefined}
                aria-current={isCurrent ? 'page' : undefined}
                onMouseEnter={() => handlePrefetch(item.href)}
                onFocus={() => handlePrefetch(item.href)}
                onClick={(e) => handleLinkClick(e, item.href)}
              >
                {item.label}
              </a>
            );
          })}
        </div>
        <div className="desktop-nav-actions">
          <LanguageToggle />
          <a
            href={header.cta.href}
            className={`nav-contact${currentRoute === header.cta.href ? ' is-current' : ''}`}
            aria-current={currentRoute === header.cta.href ? 'page' : undefined}
            onMouseEnter={() => handlePrefetch(header.cta.href)}
            onFocus={() => handlePrefetch(header.cta.href)}
            onClick={(e) => handleLinkClick(e, header.cta.href)}
          >
            {header.cta.label}
          </a>
        </div>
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
