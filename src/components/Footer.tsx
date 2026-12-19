import { useEffect, useRef, useState, type MouseEvent } from 'react';
import {
  isUiAudioMuted,
  subscribeUiAudioMuted,
  toggleUiAudioMuted,
} from '../utils/uiAudio';
import { BrandMark } from './BrandMark';
import { useContent, useLang } from './LanguageProvider';

interface FooterProps {
  onNavigate?: (href: string) => void;
  onPrefetch?: (href: string) => void;
  onOpenPalette?: () => void;
}

export function Footer({ onNavigate, onPrefetch, onOpenPalette }: FooterProps) {
  const content = useContent();
  const { lang } = useLang();
  const isBn = lang === 'bn';
  const ref = useRef<HTMLElement>(null);
  const [soundMuted, setSoundMuted] = useState<boolean>(() => isUiAudioMuted());

  useEffect(() => subscribeUiAudioMuted(setSoundMuted), []);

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
        <a
          href="/studio"
          className="footer-util-btn"
          onMouseEnter={() => onPrefetch?.('/studio')}
          onFocus={() => onPrefetch?.('/studio')}
          onClick={(e) => handleLinkClick(e, '/studio')}
        >
          <span>{isBn ? 'স্টুডিও ড্যাশবোর্ড' : 'Studio Desk'}</span>
        </a>
        {onOpenPalette && (
          <button
            type="button"
            className="footer-util-btn"
            aria-label={isBn ? 'দ্রুত কমান্ড প্যালেট খুলুন (⌘K)' : 'Open quick command palette (⌘K)'}
            onClick={onOpenPalette}
          >
            <span aria-hidden="true">⌘K</span>
            <span>{isBn ? 'খুঁজুন' : 'Jump'}</span>
          </button>
        )}
        <button
          type="button"
          className={`footer-util-btn${soundMuted ? ' is-muted' : ''}`}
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
          onClick={() => toggleUiAudioMuted()}
        >
          <span>{soundMuted ? (isBn ? 'সাউন্ড: বন্ধ' : 'Sound: Off') : isBn ? 'সাউন্ড: চালু' : 'Sound: On'}</span>
        </button>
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
