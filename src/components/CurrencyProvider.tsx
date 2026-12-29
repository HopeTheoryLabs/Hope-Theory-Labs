import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import {
  INDICATIVE_BDT_PER_USD,
  readStoredCurrency,
  writeStoredCurrency,
  type DisplayCurrency,
} from '../utils/currency';
import { useLang } from './LanguageProvider';

interface CurrencyContextValue {
  currency: DisplayCurrency;
  setCurrency: (next: DisplayCurrency) => void;
  toggleCurrency: () => void;
}

const CurrencyContext = createContext<CurrencyContextValue>({
  currency: 'BDT',
  setCurrency: () => {},
  toggleCurrency: () => {},
});

export function CurrencyProvider({ children }: { children: ReactNode }) {
  const [currency, setCurrencyState] = useState<DisplayCurrency>(() => readStoredCurrency());

  const setCurrency = useCallback((next: DisplayCurrency) => {
    setCurrencyState(next);
    writeStoredCurrency(next);
  }, []);

  const toggleCurrency = useCallback(() => {
    setCurrencyState((prev) => {
      const next: DisplayCurrency = prev === 'BDT' ? 'USD' : 'BDT';
      writeStoredCurrency(next);
      return next;
    });
  }, []);

  const value = useMemo(
    () => ({ currency, setCurrency, toggleCurrency }),
    [currency, setCurrency, toggleCurrency],
  );

  return <CurrencyContext.Provider value={value}>{children}</CurrencyContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useCurrency(): CurrencyContextValue {
  return useContext(CurrencyContext);
}

export function CurrencyToggle({ idPrefix = 'global' }: { idPrefix?: string }) {
  const { currency, setCurrency } = useCurrency();
  const { lang } = useLang();
  const isBn = lang === 'bn';

  return (
    <div className="currency-toggle-wrap" data-currency-toggle={idPrefix}>
      <div
        className="currency-switch"
        role="group"
        aria-label={isBn ? 'মুদ্রা নির্বাচন করুন' : 'Select display currency'}
      >
        {(['BDT', 'USD'] as DisplayCurrency[]).map((code) => {
          const active = currency === code;
          return (
            <button
              key={code}
              type="button"
              aria-pressed={active}
              className={`currency-switch-btn${active ? ' is-active' : ''}`}
              onClick={() => setCurrency(code)}
            >
              {active && <span className="geo-tab-plate" aria-hidden="true" />}
              <span className="geo-tab-label">
                {code === 'BDT' ? '৳ BDT' : '$ USD'}
              </span>
            </button>
          );
        })}
      </div>
      {currency === 'USD' && (
        <span className="currency-rate-note">
          {isBn
            ? `শুধু উদাহরণ · বিল টাকায় · $1 ≈ ৳${INDICATIVE_BDT_PER_USD}`
            : `Example only, billed in BDT · $1 ≈ ৳${INDICATIVE_BDT_PER_USD}`}
        </span>
      )}
    </div>
  );
}
