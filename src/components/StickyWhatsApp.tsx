import { useEffect, useRef, useState, type CSSProperties, type PointerEvent } from 'react';
import type { Lang } from './LanguageProvider';
import {
  WHATSAPP_QUICK_MESSAGES,
  buildWhatsAppQuickMessageUrl,
  getDhakaTeamStatus,
} from '../utils/whatsappLauncher';

const HOVER_CLOSE_DELAY_MS = 220;

export function StickyWhatsApp({
  href,
  label,
  lang = 'en',
  currentRoute = '/',
}: {
  href: string;
  label: string;
  lang?: Lang;
  currentRoute?: string;
}) {
  const isContactRoute = currentRoute === '/contact';
  const [observedContact, setObservedContact] = useState<{
    route: string;
    visible: boolean;
  }>({ route: currentRoute, visible: false });
  const [hoverOpen, setHoverOpen] = useState(false);
  const [pinnedOpen, setPinnedOpen] = useState(false);
  const [now, setNow] = useState(() => new Date());

  const wrapRef = useRef<HTMLDivElement | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);
  const closeTimerRef = useRef<number | null>(null);

  const contactVisible =
    isContactRoute ||
    (observedContact.route === currentRoute && observedContact.visible);
  const isOpen = !contactVisible && (hoverOpen || pinnedOpen);
  const dhakaStatus = getDhakaTeamStatus(now, lang);
  const isBn = lang === 'bn';

  useEffect(() => {
    const timer = window.setInterval(() => {
      setNow(new Date());
    }, 60_000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    if (isContactRoute) return;
    const contact = document.getElementById('contact');
    if (!contact || typeof IntersectionObserver === 'undefined') return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = Boolean(entries[0]?.isIntersecting);
        setObservedContact({ route: currentRoute, visible });
        if (visible) {
          setHoverOpen(false);
          setPinnedOpen(false);
        }
      },
      { threshold: 0.25 },
    );
    observer.observe(contact);
    return () => observer.disconnect();
  }, [currentRoute, isContactRoute]);

  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setHoverOpen(false);
        setPinnedOpen(false);
      }
    };

    const handlePointerDownOutside = (event: globalThis.PointerEvent) => {
      const target = event.target as Node | null;
      if (wrapRef.current && target && !wrapRef.current.contains(target)) {
        setHoverOpen(false);
        setPinnedOpen(false);
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    document.addEventListener('pointerdown', handlePointerDownOutside);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('pointerdown', handlePointerDownOutside);
    };
  }, [isOpen]);

  useEffect(() => {
    return () => {
      if (closeTimerRef.current !== null) {
        window.clearTimeout(closeTimerRef.current);
      }
    };
  }, []);

  const clearCloseTimer = () => {
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  };

  const handleWrapPointerEnter = (e: PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'touch' || contactVisible) return;
    clearCloseTimer();
    setHoverOpen(true);
  };

  const handleWrapPointerLeave = (e: PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'touch') return;
    clearCloseTimer();
    closeTimerRef.current = window.setTimeout(() => {
      setHoverOpen(false);
    }, HOVER_CLOSE_DELAY_MS);
  };

  const handleMenuPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'touch' || !menuRef.current) return;
    const rect = menuRef.current.getBoundingClientRect();
    const x = Math.round(e.clientX - rect.left);
    const y = Math.round(e.clientY - rect.top);
    menuRef.current.style.setProperty('--wa-pointer-x', `${x}px`);
    menuRef.current.style.setProperty('--wa-pointer-y', `${y}px`);
  };

  const handleTriggerClick = () => {
    if (contactVisible) return;
    clearCloseTimer();
    setPinnedOpen((prev) => {
      const next = !prev;
      if (!next) {
        setHoverOpen(false);
      }
      return next;
    });
  };

  const handleCloseClick = () => {
    clearCloseTimer();
    setHoverOpen(false);
    setPinnedOpen(false);
  };

  const handleQuickMessageClick = () => {
    setHoverOpen(false);
    setPinnedOpen(false);
  };

  const tooltipCopy = isBn ? 'ঢাকা স্টুডিওর সাথে সরাসরি কথা বলুন' : 'Direct line to Dhaka';
  const kickerCopy = isBn ? 'সরাসরি হোয়াটসঅ্যাপ' : 'Direct dispatch';
  const headingCopy = isBn ? 'সরাসরি ইঞ্জিনিয়ারদের সাথে।' : 'Direct to the studio.';
  const availabilityCopy = dhakaStatus.isOnline
    ? dhakaStatus.responseEstimate
      ? `${dhakaStatus.statusLabel} · ${dhakaStatus.responseEstimate}`
      : dhakaStatus.statusLabel
    : isBn
      ? 'এখন অফলাইন · পরবর্তী কর্মদিবসে উত্তর পাবেন'
      : 'Offline now · Replies next Dhaka morning';
  const directNumberLabel = '01718463471';

  return (
    <div
      ref={wrapRef}
      className={`floating-whatsapp-wrap ${contactVisible ? 'is-hidden' : ''} ${
        isOpen ? 'is-open' : ''
      }`}
      onPointerEnter={handleWrapPointerEnter}
      onPointerLeave={handleWrapPointerLeave}
    >
      <div
        ref={menuRef}
        id="floating-whatsapp-menu"
        role="dialog"
        aria-label={
          isBn ? 'WhatsApp কুইক মেসেজ অপশন' : 'WhatsApp quick message options'
        }
        aria-hidden={!isOpen}
        className={`floating-whatsapp-menu ${isOpen ? 'is-visible' : ''}`}
        style={
          {
            '--wa-pointer-x': '82%',
            '--wa-pointer-y': '12%',
          } as CSSProperties
        }
        onPointerMove={handleMenuPointerMove}
      >
        <div className="floating-whatsapp-menu-head">
          <div className="floating-whatsapp-menu-intro">
            <div className="floating-whatsapp-menu-kicker">
              <span>{kickerCopy}</span>
              <span aria-hidden="true">·</span>
              <span className="floating-whatsapp-menu-clock">
                {dhakaStatus.dhakaTimeLabel}
              </span>
            </div>
            <p className="floating-whatsapp-menu-title">{headingCopy}</p>
            <p
              className={`floating-whatsapp-menu-sub ${
                dhakaStatus.isOnline ? 'is-online' : 'is-offline'
              }`}
            >
              {availabilityCopy}
            </p>
          </div>
          <button
            type="button"
            className="floating-whatsapp-menu-close"
            data-sound="off"
            aria-label={isBn ? 'কুইক মেসেজ বন্ধ করুন' : 'Close quick messages'}
            tabIndex={isOpen ? 0 : -1}
            onClick={handleCloseClick}
          >
            <svg
              aria-hidden="true"
              width="12"
              height="12"
              viewBox="0 0 12 12"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.35"
              strokeLinecap="square"
            >
              <path d="M2 2l8 8M10 2L2 10" />
            </svg>
          </button>
        </div>

        <ul className="floating-whatsapp-menu-list">
          {WHATSAPP_QUICK_MESSAGES.map((item, idx) => (
            <li key={item.id} className="floating-whatsapp-menu-item">
              <a
                href={buildWhatsAppQuickMessageUrl(item.message, href)}
                target="_blank"
                rel="noopener noreferrer"
                className="floating-whatsapp-option"
                data-sound="off"
                tabIndex={isOpen ? 0 : -1}
                onClick={handleQuickMessageClick}
              >
                <span className="floating-whatsapp-option-num" aria-hidden="true">
                  {String(idx + 1).padStart(2, '0')}
                </span>
                <span className="floating-whatsapp-option-body">
                  <span className="floating-whatsapp-option-tag">{item.tag[lang]}</span>
                  <span className="floating-whatsapp-option-title">
                    {item.title[lang]}
                  </span>
                  <span className="floating-whatsapp-option-sub">
                    {item.subtitle[lang]}
                  </span>
                </span>
                <span className="floating-whatsapp-option-arrow" aria-hidden="true">
                  ↗
                </span>
              </a>
            </li>
          ))}
        </ul>

        <a
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          className="floating-whatsapp-direct"
          data-sound="off"
          tabIndex={isOpen ? 0 : -1}
          onClick={handleQuickMessageClick}
        >
          <span className="floating-whatsapp-direct-copy">
            <span>{isBn ? 'সরাসরি চ্যাট খুলুন' : 'Open blank chat'}</span>
            <span className="floating-whatsapp-direct-num">{directNumberLabel}</span>
          </span>
          <span className="floating-whatsapp-direct-arrow" aria-hidden="true">
            →
          </span>
        </a>
      </div>

      <span
        id="floating-whatsapp-tooltip"
        role="tooltip"
        className="floating-whatsapp-tooltip"
      >
        <span className="floating-whatsapp-tooltip-text">{tooltipCopy}</span>
        <span
          className={`floating-whatsapp-tooltip-status ${
            dhakaStatus.isOnline ? 'is-online' : 'is-offline'
          }`}
        >
          {dhakaStatus.responseEstimate
            ? `${dhakaStatus.statusLabel} · ${dhakaStatus.responseEstimate}`
            : dhakaStatus.statusLabel}
        </span>
      </span>

      <button
        type="button"
        aria-label={label}
        aria-haspopup="dialog"
        aria-expanded={isOpen}
        aria-controls="floating-whatsapp-menu"
        aria-describedby="floating-whatsapp-tooltip"
        aria-hidden={contactVisible || undefined}
        tabIndex={contactVisible ? -1 : undefined}
        className={`floating-whatsapp ${isOpen ? 'is-open' : ''}`}
        onClick={handleTriggerClick}
      >
        <span className="floating-whatsapp-rim" aria-hidden="true" />
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.65"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          {isOpen ? (
            <path d="M7 7l10 10M17 7L7 17" />
          ) : (
            <path d="M21 12a8.5 8.5 0 0 1-12.6 7.4L3 21l1.7-5.2A8.5 8.5 0 1 1 21 12z" />
          )}
        </svg>
      </button>
    </div>
  );
}
