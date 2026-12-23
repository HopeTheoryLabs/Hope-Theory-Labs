import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from 'react';
import { en } from '../content/en';
import type { SiteContent } from '../content/types';

export type Lang = 'en' | 'bn';

const LANG_STORAGE_KEY = 'htl-lang';
let bnCache: SiteContent | null = null;
let bnPromise: Promise<SiteContent | null> | null = null;
const loadBn = (): Promise<SiteContent | null> => {
  if (bnCache) return Promise.resolve(bnCache);
  if (!bnPromise) {
    bnPromise = Promise.all([
      import('../content/bn'),
      import('@fontsource/hind-siliguri/400.css'),
      import('@fontsource/hind-siliguri/600.css'),
    ])
      .then(([m]) => {
        bnCache = m.bn;
        return m.bn;
      })
      .catch(() => {
        bnPromise = null;
        return null;
      });
  }
  return bnPromise;
};

const listeners = new Set<() => void>();

function subscribe(onChange: () => void) {
  listeners.add(onChange);
  window.addEventListener('storage', onChange);
  return () => {
    listeners.delete(onChange);
    window.removeEventListener('storage', onChange);
  };
}

function getSnapshot(): Lang {
  try {
    return window.localStorage.getItem(LANG_STORAGE_KEY) === 'bn' ? 'bn' : 'en';
  } catch {
    return 'en';
  }
}

function getServerSnapshot(): Lang {
  return 'en';
}

function setLangEverywhere(lang: Lang) {
  try {
    window.localStorage.setItem(LANG_STORAGE_KEY, lang);
  } catch {
    /* ignore */
  }
  document.documentElement.lang = lang;
  document.documentElement.dataset.lang = lang;
  for (const notify of listeners) notify();
}

interface LanguageContextValue {
  lang: Lang;
  setLang: (lang: Lang) => void;
  content: SiteContent;
}

const LanguageContext = createContext<LanguageContextValue | null>(null);

export function LanguageProvider({ children }: { children: ReactNode }) {
  const lang = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dataset.lang = lang;
  }, [lang]);

  const [bn, setBn] = useState<SiteContent | null>(bnCache);
  useEffect(() => {
    if (lang !== 'bn' || bn) return;
    let cancelled = false;
    void loadBn().then((loaded) => {
      if (!cancelled && loaded) setBn(loaded);
    });
    return () => {
      cancelled = true;
    };
  }, [lang, bn]);

  const setLang = useCallback((next: Lang) => setLangEverywhere(next), []);
  const activeLang: Lang = lang === 'bn' && bn ? 'bn' : 'en';
  const content = activeLang === 'bn' && bn ? bn : en;
  const value = useMemo(
    () => ({ lang: activeLang, setLang, content }),
    [activeLang, setLang, content],
  );

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useContent(): SiteContent {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error('useContent must be used inside <LanguageProvider>');
  return ctx.content;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useLang(): { lang: Lang; setLang: (lang: Lang) => void } {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error('useLang must be used inside <LanguageProvider>');
  return { lang: ctx.lang, setLang: ctx.setLang };
}
