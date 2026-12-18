import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  filterCommands,
  stepCommandIndex,
  type CommandGroup,
  type CommandItem,
} from '../utils/commandPalette';
import { useLang } from './LanguageProvider';

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
  onNavigate: (href: string) => void;
  onToggleLanguage: () => void;
  onToggleCurrency: () => void;
  onToggleSound: () => void;
}

const GROUP_LABELS: Record<CommandGroup, { en: string; bn: string }> = {
  navigate: { en: 'Pages', bn: 'পৃষ্ঠা' },
  tools: { en: 'Interactive tools', bn: 'ইন্টারেক্টিভ টুল' },
  work: { en: 'Case studies', bn: 'কেস স্টাডি' },
  actions: { en: 'Studio actions', bn: 'দ্রুত কাজ' },
};

function CommandPaletteDialog({
  onClose,
  onNavigate,
  onToggleLanguage,
  onToggleCurrency,
  onToggleSound,
}: Omit<CommandPaletteProps, 'open'>) {
  const { lang } = useLang();
  const isBn = lang === 'bn';
  const prefersReduced = useReducedMotion() ?? false;
  const inputRef = useRef<HTMLInputElement>(null);

  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);

  const filtered = useMemo(() => filterCommands(query, lang), [query, lang]);
  const safeActiveIndex = filtered.length > 0 ? Math.min(activeIndex, filtered.length - 1) : 0;

  useEffect(() => {
    const id = window.requestAnimationFrame(() => inputRef.current?.focus());
    return () => window.cancelAnimationFrame(id);
  }, []);

  const executeItem = (item: CommandItem) => {
    onClose();
    if (item.action.type === 'navigate') {
      onNavigate(item.action.href);
    } else if (item.action.type === 'toggle-lang') {
      onToggleLanguage();
    } else if (item.action.type === 'toggle-currency') {
      onToggleCurrency();
    } else if (item.action.type === 'toggle-sound') {
      onToggleSound();
    } else if (item.action.type === 'external') {
      const a = document.createElement('a');
      a.href = item.action.href;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      a.click();
    }
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setActiveIndex((prev) => stepCommandIndex(prev, 1, filtered.length));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setActiveIndex((prev) => stepCommandIndex(prev, -1, filtered.length));
      } else if (e.key === 'Enter' && filtered[safeActiveIndex]) {
        e.preventDefault();
        executeItem(filtered[safeActiveIndex]);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  const grouped = useMemo(() => {
    const order: CommandGroup[] = ['tools', 'navigate', 'work', 'actions'];
    const buckets: Array<{ group: CommandGroup; items: Array<{ item: CommandItem; flatIndex: number }> }> = [];
    let cursor = 0;
    for (const group of order) {
      const matches = filtered.filter((i) => i.group === group);
      if (matches.length > 0) {
        buckets.push({
          group,
          items: matches.map((item) => ({ item, flatIndex: cursor++ })),
        });
      }
    }
    return buckets;
  }, [filtered]);

  return (
    <motion.div
      className="cmdk-backdrop"
      role="presentation"
      initial={prefersReduced ? false : { opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={prefersReduced ? undefined : { opacity: 0 }}
      transition={{ duration: 0.16 }}
      onPointerDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <motion.div
        className="cmdk-dialog"
        role="dialog"
        aria-modal="true"
        aria-label={isBn ? 'দ্রুত নেভিগেশন কমান্ড প্যালেট' : 'Quick navigation command palette'}
        initial={prefersReduced ? false : { opacity: 0, y: -12, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={prefersReduced ? undefined : { opacity: 0, y: -8, scale: 0.98 }}
        transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
      >
        <div className="cmdk-input-row">
          <span className="cmdk-icon" aria-hidden="true">
            ⌘
          </span>
          <input
            ref={inputRef}
            type="text"
            role="combobox"
            aria-expanded="true"
            aria-controls="cmdk-listbox"
            aria-activedescendant={
              filtered[safeActiveIndex] ? `cmdk-opt-${filtered[safeActiveIndex].id}` : undefined
            }
            aria-label={isBn ? 'পৃষ্ঠা, টুল বা কেস স্টাডি খুঁজুন' : 'Search pages, tools, or case studies'}
            className="cmdk-input"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActiveIndex(0);
            }}
            placeholder={
              isBn
                ? 'খুঁজুন: স্যান্ডবক্স, ROI, সঞ্চয়, মূল্য, বাংলা…'
                : 'Jump to: sandbox, ROI, Shonchoy, pricing, Bangla…'
            }
          />
          <button
            type="button"
            className="cmdk-close-btn"
            onClick={onClose}
            aria-label={isBn ? 'কমান্ড প্যালেট বন্ধ করুন' : 'Close command palette'}
          >
            ESC
          </button>
        </div>

        <div id="cmdk-listbox" role="listbox" className="cmdk-list">
          {grouped.length === 0 ? (
            <p className="cmdk-empty">
              {isBn
                ? `"${query}" এর সাথে কোনো কমান্ড মেলেনি।`
                : `No matching destinations for "${query}".`}
            </p>
          ) : (
            grouped.map((section) => (
              <div key={section.group} className="cmdk-group">
                <p className="cmdk-group-title">{GROUP_LABELS[section.group][lang]}</p>
                {section.items.map(({ item, flatIndex }) => {
                  const isActive = flatIndex === safeActiveIndex;
                  return (
                    <button
                      key={item.id}
                      id={`cmdk-opt-${item.id}`}
                      type="button"
                      role="option"
                      aria-selected={isActive}
                      className={`cmdk-option${isActive ? ' is-active' : ''}`}
                      onMouseEnter={() => setActiveIndex(flatIndex)}
                      onClick={() => executeItem(item)}
                    >
                      <span className="cmdk-option-main">
                        <span className="cmdk-option-label">{item.label[lang]}</span>
                        <span className="cmdk-option-hint">{item.hint[lang]}</span>
                      </span>
                      {item.shortcut && <kbd className="cmdk-kbd">{item.shortcut}</kbd>}
                    </button>
                  );
                })}
              </div>
            ))
          )}
        </div>

        <div className="cmdk-foot">
          <span>{isBn ? '↑↓ নেভিগেট · Enter নির্বাচন · Esc বন্ধ' : '↑↓ Navigate · Enter Select · Esc Close'}</span>
          <span>{isBn ? 'যেকোনো সময় ⌘K বা / চাপুন' : 'Press ⌘K or / anytime'}</span>
        </div>
      </motion.div>
    </motion.div>
  );
}

export function CommandPalette({
  open,
  onClose,
  onNavigate,
  onToggleLanguage,
  onToggleCurrency,
  onToggleSound,
}: CommandPaletteProps) {
  return (
    <AnimatePresence>
      {open && (
        <CommandPaletteDialog
          onClose={onClose}
          onNavigate={onNavigate}
          onToggleLanguage={onToggleLanguage}
          onToggleCurrency={onToggleCurrency}
          onToggleSound={onToggleSound}
        />
      )}
    </AnimatePresence>
  );
}
