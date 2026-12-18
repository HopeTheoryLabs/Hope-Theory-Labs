import { useId } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { getGeometricTabTransition } from '../utils/tabMotion';
import { useContent, useLang } from './LanguageProvider';

export function LanguageToggle() {
  const { lang, setLang } = useLang();
  const content = useContent();
  const prefersReduced = useReducedMotion();
  const switchId = useId();
  if (!content.header.banglaEnabled) {
    return null;
  }
  const transition = getGeometricTabTransition(prefersReduced);
  return (
    <span
      role="group"
      aria-label={content.header.language}
      className="lang-switch"
    >
      <button
        type="button"
        aria-pressed={lang === 'en'}
        onClick={() => setLang('en')}
        className={`lang-switch-btn${lang === 'en' ? ' is-active' : ''}`}
      >
        {lang === 'en' && (
          <motion.span
            layoutId={`lang-indicator-${switchId}`}
            className="geo-tab-frame"
            aria-hidden="true"
            transition={transition}
          />
        )}
        <span className="geo-tab-label">EN</span>
      </button>
      <button
        type="button"
        aria-pressed={lang === 'bn'}
        lang="bn"
        onClick={() => setLang('bn')}
        className={`lang-switch-btn lang-switch-btn-bn${lang === 'bn' ? ' is-active' : ''}`}
      >
        {lang === 'bn' && (
          <motion.span
            layoutId={`lang-indicator-${switchId}`}
            className="geo-tab-frame"
            aria-hidden="true"
            transition={transition}
          />
        )}
        <span className="geo-tab-label">বাংলা</span>
      </button>
    </span>
  );
}
