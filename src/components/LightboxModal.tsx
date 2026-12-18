import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import type { ArchitectureDiagramId } from '../utils/architectureDiagrams';
import {
  getNextZoom,
  LIGHTBOX_MAX_ZOOM,
  LIGHTBOX_MIN_ZOOM,
  stepLightboxIndex,
} from '../utils/lightboxLogic';
import { ArchitectureDiagram } from './ArchitectureDiagram';
import { useLang } from './LanguageProvider';

export interface LightboxItem {
  id: string;
  kind: 'image' | 'diagram';
  code: string;
  badge: string;
  title: string;
  caption: string;
  specs?: string[];
  src?: string;
  alt?: string;
  diagramId?: ArchitectureDiagramId;
  externalHref?: string;
  externalLabel?: string;
}

interface LightboxModalProps {
  items: LightboxItem[];
  activeIndex: number | null;
  onClose: () => void;
  onChangeIndex: (nextIndex: number) => void;
}

const SIGNATURE_EASE = [0.16, 1, 0.3, 1] as const;

export function LightboxModal({
  items,
  activeIndex,
  onClose,
  onChangeIndex,
}: LightboxModalProps) {
  const { lang } = useLang();
  const isBn = lang === 'bn';
  const isOpen = activeIndex !== null && items.length > 0;
  const safeIndex = isOpen ? Math.min(Math.max(activeIndex, 0), items.length - 1) : 0;
  const current = isOpen ? items[safeIndex] : null;

  const viewKey = `${safeIndex}:${isOpen ? 'open' : 'closed'}`;
  const [viewState, setViewState] = useState<{ key: string; zoom: number; imgError: boolean }>({
    key: viewKey,
    zoom: LIGHTBOX_MIN_ZOOM,
    imgError: false,
  });
  const zoom = viewState.key === viewKey ? viewState.zoom : LIGHTBOX_MIN_ZOOM;
  const imgError = viewState.key === viewKey ? viewState.imgError : false;
  const setZoom = useCallback(
    (updater: number | ((z: number) => number)) => {
      setViewState((prev) => {
        const baseZoom = prev.key === viewKey ? prev.zoom : LIGHTBOX_MIN_ZOOM;
        const baseErr = prev.key === viewKey ? prev.imgError : false;
        const nextZoom = typeof updater === 'function' ? updater(baseZoom) : updater;
        return { key: viewKey, zoom: nextZoom, imgError: baseErr };
      });
    },
    [viewKey],
  );
  const setImgError = (nextErr: boolean) => {
    setViewState((prev) => ({
      key: viewKey,
      zoom: prev.key === viewKey ? prev.zoom : LIGHTBOX_MIN_ZOOM,
      imgError: nextErr,
    }));
  };
  const closeBtnRef = useRef<HTMLButtonElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const prefersReduced = useReducedMotion();

  useEffect(() => {
    if (!isOpen) return;
    previousFocusRef.current = document.activeElement as HTMLElement | null;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const focusTimer = window.setTimeout(() => {
      closeBtnRef.current?.focus();
    }, 20);

    return () => {
      window.clearTimeout(focusTimer);
      document.body.style.overflow = prevOverflow;
      previousFocusRef.current?.focus?.();
    };
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
      } else if (event.key === 'ArrowRight' && items.length > 1) {
        event.preventDefault();
        onChangeIndex(stepLightboxIndex(safeIndex, 1, items.length));
      } else if (event.key === 'ArrowLeft' && items.length > 1) {
        event.preventDefault();
        onChangeIndex(stepLightboxIndex(safeIndex, -1, items.length));
      } else if (event.key === '+' || event.key === '=') {
        event.preventDefault();
        setZoom((z) => getNextZoom(z, 'in'));
      } else if (event.key === '-') {
        event.preventDefault();
        setZoom((z) => getNextZoom(z, 'out'));
      } else if (event.key === '0') {
        event.preventDefault();
        setZoom(getNextZoom(1, 'reset'));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, items.length, safeIndex, onClose, onChangeIndex, setZoom]);

  if (typeof document === 'undefined') return null;

  return createPortal(
    <AnimatePresence>
      {isOpen && current && (
        <motion.div
          className="lightbox-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="lightbox-title"
          aria-describedby="lightbox-caption"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: prefersReduced ? 0.12 : 0.22 }}
          onClick={(event) => {
            if (event.target === event.currentTarget) onClose();
          }}
        >
          <motion.div
            className="lightbox-dialog"
            initial={prefersReduced ? { opacity: 0 } : { opacity: 0, y: 18, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={prefersReduced ? { opacity: 0 } : { opacity: 0, y: 12, scale: 0.985 }}
            transition={{ duration: prefersReduced ? 0.14 : 0.28, ease: SIGNATURE_EASE }}
          >
            <header className="lightbox-header">
              <div className="lightbox-meta">
                <span className="lightbox-code">{current.code}</span>
                <span aria-hidden="true">·</span>
                <span className="lightbox-badge">{current.badge}</span>
                {items.length > 1 && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="lightbox-counter">
                      {String(safeIndex + 1).padStart(2, '0')} / {String(items.length).padStart(2, '0')}
                    </span>
                  </>
                )}
              </div>

              <div className="lightbox-controls">
                <button
                  type="button"
                  className="lightbox-tool-btn"
                  aria-label={isBn ? 'জুম কমান' : 'Zoom out'}
                  disabled={zoom <= LIGHTBOX_MIN_ZOOM}
                  onClick={() => setZoom((z) => getNextZoom(z, 'out'))}
                >
                  −
                </button>
                <button
                  type="button"
                  className="lightbox-zoom-readout"
                  aria-label={isBn ? 'জুম ১০০% রিসেট করুন' : 'Reset zoom to 100%'}
                  onClick={() => setZoom(getNextZoom(zoom, 'reset'))}
                >
                  {Math.round(zoom * 100)}%
                </button>
                <button
                  type="button"
                  className="lightbox-tool-btn"
                  aria-label={isBn ? 'জুম বাড়ান' : 'Zoom in'}
                  disabled={zoom >= LIGHTBOX_MAX_ZOOM}
                  onClick={() => setZoom((z) => getNextZoom(z, 'in'))}
                >
                  +
                </button>
                <button
                  ref={closeBtnRef}
                  type="button"
                  className="lightbox-close-btn"
                  aria-label={isBn ? 'প্রিভিউ বন্ধ করুন' : 'Close preview'}
                  onClick={onClose}
                >
                  {isBn ? 'বন্ধ করুন' : 'Close'} <span aria-hidden="true">×</span>
                </button>
              </div>
            </header>

            <div className="lightbox-stage-wrap">
              {items.length > 1 && (
                <button
                  type="button"
                  className="lightbox-nav-btn lightbox-nav-prev"
                  aria-label={isBn ? 'আগের প্রিভিউ' : 'Previous preview'}
                  onClick={() => onChangeIndex(stepLightboxIndex(safeIndex, -1, items.length))}
                >
                  ‹
                </button>
              )}

              <div className="lightbox-stage">
                <div
                  className="lightbox-canvas"
                  style={{ transform: `scale(${zoom})` }}
                >
                  {current.kind === 'image' && current.src && !imgError ? (
                    <picture>
                      {current.src.startsWith('/work/') && current.src.endsWith('.png') && (
                        <>
                          <source
                            srcSet={current.src.replace(/\.png$/i, '.avif')}
                            type="image/avif"
                          />
                          <source
                            srcSet={current.src.replace(/\.png$/i, '.webp')}
                            type="image/webp"
                          />
                        </>
                      )}
                      <img
                        src={current.src}
                        alt={current.alt ?? current.title}
                        width={1280}
                        height={720}
                        className="lightbox-image"
                        referrerPolicy="no-referrer"
                        onError={() => setImgError(true)}
                      />
                    </picture>
                  ) : current.diagramId ? (
                    <ArchitectureDiagram
                      id={current.diagramId}
                      className="lightbox-diagram"
                    />
                  ) : (
                    <div className="lightbox-fallback">
                      <span>{current.code}</span>
                      <strong>{current.title}</strong>
                    </div>
                  )}
                </div>
              </div>

              {items.length > 1 && (
                <button
                  type="button"
                  className="lightbox-nav-btn lightbox-nav-next"
                  aria-label={isBn ? 'পরের প্রিভিউ' : 'Next preview'}
                  onClick={() => onChangeIndex(stepLightboxIndex(safeIndex, 1, items.length))}
                >
                  ›
                </button>
              )}
            </div>

            <footer className="lightbox-footer">
              <div className="lightbox-caption-col">
                <h2 id="lightbox-title">{current.title}</h2>
                <p id="lightbox-caption">{current.caption}</p>
                {current.specs && current.specs.length > 0 && (
                  <ul className="lightbox-specs" role="list">
                    {current.specs.map((spec) => (
                      <li key={spec}>{spec}</li>
                    ))}
                  </ul>
                )}
              </div>

              {current.externalHref && current.externalLabel && (
                <a
                  href={current.externalHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-link lightbox-ext-link"
                >
                  {current.externalLabel} <span aria-hidden="true">›</span>
                </a>
              )}
            </footer>

            {items.length > 1 && (
              <div className="lightbox-strip" role="tablist" aria-label="Preview gallery">
                {items.map((item, idx) => (
                  <button
                    key={item.id}
                    type="button"
                    role="tab"
                    aria-selected={idx === safeIndex}
                    className={`lightbox-strip-btn${idx === safeIndex ? ' is-active' : ''}`}
                    onClick={() => onChangeIndex(idx)}
                  >
                    <span className="lightbox-strip-code">{item.code}</span>
                    <span className="lightbox-strip-title">{item.title}</span>
                  </button>
                ))}
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
}
