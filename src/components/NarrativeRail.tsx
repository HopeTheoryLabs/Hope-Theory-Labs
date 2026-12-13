import { useEffect, useState } from 'react';
import { useContent } from './LanguageProvider';
import { StateHud } from './StateHud';

const HOME_SECTIONS = [
  { id: 'top', label: 'Origin' },
  { id: 'method', label: 'Foundation' },
  { id: 'shift', label: 'Intelligence' },
  { id: 'flow', label: 'Living flow' },
  { id: 'how', label: 'Process' },
  { id: 'studio-overview', label: 'Overview' },
] as const;

const APPROACH_SECTIONS = [
  { id: 'method', label: 'Foundation' },
  { id: 'shift', label: 'Intelligence' },
  { id: 'flow', label: 'Living flow' },
  { id: 'how', label: 'Process' },
] as const;

export function NarrativeRail({ mode = 'home' }: { mode?: 'home' | 'approach' }) {
  const { studio } = useContent();
  const sections = mode === 'home' ? HOME_SECTIONS : APPROACH_SECTIONS;
  const [active, setActive] = useState(0);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    setActive(0);
    const onScroll = () => {
      const doc = document.documentElement;
      const max = doc.scrollHeight - doc.clientHeight;
      setProgress(max > 0 ? doc.scrollTop / max : 0);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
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
        if (idx >= 0) setActive(idx);
      },
      { rootMargin: '-30% 0px -45% 0px', threshold: [0, 0.15, 0.4] },
    );
    for (const { id } of sections) {
      const node = document.getElementById(id);
      if (node) observer.observe(node);
    }
    return () => observer.disconnect();
  }, [sections]);

  return (
    <nav className="narrative-rail" aria-label="Page narrative">
      <span className="narrative-rail-label">{studio.railLabel}</span>
      <div className="narrative-rail-track">
        <i className="narrative-rail-fill" style={{ height: `${Math.round(progress * 100)}%` }} />
        <ol className="narrative-rail-stops">
          {sections.map((section, index) => (
            <li key={section.id}>
              <a
                href={`#${section.id}`}
                className={index === active ? 'is-active' : undefined}
                aria-current={index === active ? 'true' : undefined}
              >
                <span className="narrative-rail-dot" aria-hidden="true" />
                <span className="narrative-rail-name">{section.label}</span>
              </a>
            </li>
          ))}
        </ol>
      </div>
      <StateHud />
    </nav>
  );
}
