import { useEffect, useRef, useState, type MouseEvent } from 'react';
import type { AppRoute } from '../utils/siteLogic';
import {
  isUiAudioMuted,
  subscribeUiAudioMuted,
  toggleUiAudioMuted,
} from '../utils/uiAudio';
import { BrandMark } from './BrandMark';
import { useContent, useLang } from './LanguageProvider';
import { LanguageToggle } from './LanguageToggle';
import { WhatsAppCta } from './WhatsAppCta';

interface HeaderProps {
  currentRoute: AppRoute;
  onNavigate: (href: string) => void;
  onPrefetch?: (href: string) => void;
  onOpenPalette?: () => void;
}

export function Header({ currentRoute, onNavigate, onPrefetch, onOpenPalette }: HeaderProps) {
  const content = useContent();
  const { lang } = useLang();
  const isBn = lang === 'bn';
  const { header } = content;
  const headerRef = useRef<HTMLElement>(null);
  const detailsRef = useRef<HTMLDetailsElement>(null);
  const [soundMuted, setSoundMuted] = useState<boolean>(() => isUiAudioMuted());

  useEffect(() => subscribeUiAudioMuted(setSoundMuted), []);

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

  const handleOpenPalette = () => {
    if (detailsRef.current) detailsRef.current.open = false;
    onOpenPalette?.();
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
        {onOpenPalette && (
          <button
            type="button"
            className="nav-cmdk-btn"
            data-cursor="OPEN"
            aria-label={isBn ? 'দ্রুত কমান্ড প্যালেট খুলুন (⌘K)' : 'Open quick command palette (⌘K)'}
            onClick={handleOpenPalette}
          >
            <span aria-hidden="true">⌘K</span>
          </button>
        )}
        <button
          type="button"
          className={`nav-sound-btn${soundMuted ? ' is-muted' : ''}`}
          data-sound="off"
          aria-pressed={!soundMuted}
          aria-label={
            soundMuted
              ? isBn
                ? 'UI সাউন্ড চালু করুন'
                : 'Unmute UI sound effects'
              : isBn
                ? 'UI সাউন্ড মিউট করুন'
                : 'Mute UI sound effects'
          }
          title={
            soundMuted
              ? isBn
                ? 'সাউন্ড মিউট আছে (চালু করতে ক্লিক করুন)'
                : 'UI sound muted (click to enable)'
              : isBn
                ? 'সাউন্ড চালু আছে (মিউট করতে ক্লিক করুন)'
                : 'UI sound on (click to mute)'
          }
          onClick={() => toggleUiAudioMuted()}
        >
          <svg
            width="15"
            height="15"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.9"
            strokeLinecap="square"
            strokeLinejoin="miter"
            aria-hidden="true"
          >
            <path d="M11 5L6 9H2v6h4l5 4V5z" />
            {soundMuted ? (
              <path d="M22 9l-6 6M16 9l6 6" />
            ) : (
              <>
                <path d="M15.5 8.5a5 5 0 0 1 0 7" />
                <path d="M19 6a8.5 8.5 0 0 1 0 12" />
              </>
            )}
          </svg>
        </button>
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
          {onOpenPalette && (
            <button
              type="button"
              className="mobile-cmdk-btn"
              onClick={handleOpenPalette}
            >
              {isBn ? 'দ্রুত খুঁজুন (⌘K)' : 'Quick jump (⌘K)'}
            </button>
          )}
          <button
            type="button"
            className="mobile-cmdk-btn"
            data-sound="off"
            aria-pressed={!soundMuted}
            onClick={() => toggleUiAudioMuted()}
          >
            {soundMuted
              ? isBn
                ? 'UI সাউন্ড: মিউট (চালু করুন)'
                : 'UI sound: Muted (Enable)'
              : isBn
                ? 'UI সাউন্ড: চালু (মিউট করুন)'
                : 'UI sound: On (Mute)'}
          </button>
          <LanguageToggle />
          <WhatsAppCta href={content.hero.whatsappLink}>{header.whatsapp}</WhatsAppCta>
        </nav>
      </details>
    </header>
  );
}
