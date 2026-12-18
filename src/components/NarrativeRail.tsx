import { useEffect, useRef, useState } from 'react';
import { useContent, useLang } from './LanguageProvider';
import { StateHud } from './StateHud';

const HOME_SECTIONS = [
  { id: 'top', en: 'Origin', bn: 'শুরু' },
  { id: 'method', en: 'Foundation', bn: 'ভিত্তি' },
  { id: 'shift', en: 'Intelligence', bn: 'ইন্টেলিজেন্স' },
  { id: 'flow', en: 'Living flow', bn: 'প্রবাহ' },
  { id: 'how', en: 'Process', bn: 'পদ্ধতি' },
  { id: 'studio-overview', en: 'Overview', bn: 'সারসংক্ষেপ' },
  { id: 'roi-calculator', en: 'AI ROI', bn: 'AI ROI' },
  { id: 'faq', en: 'FAQ', bn: 'প্রশ্নোত্তর' },
] as const;

const APPROACH_SECTIONS = [
  { id: 'method', en: 'Foundation', bn: 'ভিত্তি' },
  { id: 'shift', en: 'Intelligence', bn: 'ইন্টেলিজেন্স' },
  { id: 'flow', en: 'Living flow', bn: 'প্রবাহ' },
  { id: 'how', en: 'Process', bn: 'পদ্ধতি' },
] as const;

export function NarrativeRail({ mode = 'home' }: { mode?: 'home' | 'approach' }) {
  const { studio } = useContent();
  const { lang } = useLang();
  const sections = mode === 'home' ? HOME_SECTIONS : APPROACH_SECTIONS;
  const [activeState, setActiveState] = useState<{ mode: 'home' | 'approach'; index: number }>({
    mode,
    index: 0,
  });
  const active = activeState.mode === mode ? activeState.index : 0;
  const fillRef = useRef<HTMLElement>(null);

  useEffect(() => {
    let rafId = 0;
    const updateFill = () => {
      rafId = 0;
      const node = fillRef.current;
      if (!node) return;
      const doc = document.documentElement;
      const max = doc.scrollHeight - doc.clientHeight;
      const ratio = max > 0 ? Math.max(0, Math.min(1, doc.scrollTop / max)) : 0;
      node.style.transform = `scaleY(${ratio.toFixed(4)})`;
    };
    const onScroll = () => {
      if (!rafId) rafId = window.requestAnimationFrame(updateFill);
    };
    updateFill();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', onScroll);
    };
  }, [mode]);

  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
        if (!visible) return;
        const idx = sections.findIndex((s) => s.id === visible.target.id);
        if (idx >= 0) setActiveState({ mode, index: idx });
      },
      { rootMargin: '-30% 0px -45% 0px', threshold: [0, 0.15, 0.4] },
    );
    for (const { id } of sections) {
      const node = document.getElementById(id);
      if (node) observer.observe(node);
    }
    return () => observer.disconnect();
  }, [sections, mode]);

  return (
    <nav className="narrative-rail" aria-label={lang === 'bn' ? 'পৃষ্ঠার ধারাবাহিকতা' : 'Page narrative'}>
      <span className="narrative-rail-label">{studio.railLabel}</span>
      <div className="narrative-rail-track">
        <i ref={fillRef} className="narrative-rail-fill" />
        <ol className="narrative-rail-stops">
          {sections.map((section, index) => (
            <li key={section.id}>
              <a
                href={`#${section.id}`}
                className={index === active ? 'is-active' : undefined}
                aria-current={index === active ? 'true' : undefined}
              >
                <span className="narrative-rail-dot" aria-hidden="true" />
                <span className="narrative-rail-name">{lang === 'bn' ? section.bn : section.en}</span>
              </a>
            </li>
          ))}
        </ol>
      </div>
      <StateHud />
    </nav>
  );
}
