import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import {
  BRIEF_CONTEXT_STORAGE_KEY,
  countAttachedBriefItems,
  parseBriefContext,
  serializeBriefContext,
  type RoiBriefSnapshot,
  type SandboxBriefSnapshot,
  type ScopeBriefSnapshot,
  type VisitorBriefContext,
} from '../utils/briefContext';

interface BriefContextValue {
  briefContext: VisitorBriefContext;
  attachedCount: number;
  setSandboxBrief: (snapshot: SandboxBriefSnapshot) => void;
  setRoiBrief: (snapshot: RoiBriefSnapshot) => void;
  setScopeBrief: (snapshot: ScopeBriefSnapshot) => void;
  clearBriefSection: (key: keyof VisitorBriefContext) => void;
  clearAllBriefContext: () => void;
}

const BriefContext = createContext<BriefContextValue>({
  briefContext: {},
  attachedCount: 0,
  setSandboxBrief: () => {},
  setRoiBrief: () => {},
  setScopeBrief: () => {},
  clearBriefSection: () => {},
  clearAllBriefContext: () => {},
});

function readInitialBriefContext(): VisitorBriefContext {
  if (typeof window === 'undefined') return {};
  try {
    return parseBriefContext(window.sessionStorage.getItem(BRIEF_CONTEXT_STORAGE_KEY));
  } catch {
    return {};
  }
}

function persistBriefContext(next: VisitorBriefContext): void {
  if (typeof window === 'undefined') return;
  try {
    if (countAttachedBriefItems(next) === 0) {
      window.sessionStorage.removeItem(BRIEF_CONTEXT_STORAGE_KEY);
    } else {
      window.sessionStorage.setItem(BRIEF_CONTEXT_STORAGE_KEY, serializeBriefContext(next));
    }
  } catch {
    /* ignore storage errors in restricted contexts */
  }
}

export function BriefContextProvider({ children }: { children: ReactNode }) {
  const [briefContext, setBriefContext] = useState<VisitorBriefContext>(() =>
    readInitialBriefContext(),
  );

  const updateAndPersist = useCallback(
    (updater: (prev: VisitorBriefContext) => VisitorBriefContext) => {
      setBriefContext((prev) => {
        const next = updater(prev);
        persistBriefContext(next);
        return next;
      });
    },
    [],
  );

  const setSandboxBrief = useCallback(
    (snapshot: SandboxBriefSnapshot) => {
      updateAndPersist((prev) => ({ ...prev, sandbox: snapshot }));
    },
    [updateAndPersist],
  );

  const setRoiBrief = useCallback(
    (snapshot: RoiBriefSnapshot) => {
      updateAndPersist((prev) => ({ ...prev, roi: snapshot }));
    },
    [updateAndPersist],
  );

  const setScopeBrief = useCallback(
    (snapshot: ScopeBriefSnapshot) => {
      updateAndPersist((prev) => ({ ...prev, scope: snapshot }));
    },
    [updateAndPersist],
  );

  const clearBriefSection = useCallback(
    (key: keyof VisitorBriefContext) => {
      updateAndPersist((prev) => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
    },
    [updateAndPersist],
  );

  const clearAllBriefContext = useCallback(() => {
    updateAndPersist(() => ({}));
  }, [updateAndPersist]);

  const value = useMemo(
    () => ({
      briefContext,
      attachedCount: countAttachedBriefItems(briefContext),
      setSandboxBrief,
      setRoiBrief,
      setScopeBrief,
      clearBriefSection,
      clearAllBriefContext,
    }),
    [
      briefContext,
      setSandboxBrief,
      setRoiBrief,
      setScopeBrief,
      clearBriefSection,
      clearAllBriefContext,
    ],
  );

  return <BriefContext.Provider value={value}>{children}</BriefContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useBriefContext(): BriefContextValue {
  return useContext(BriefContext);
}
