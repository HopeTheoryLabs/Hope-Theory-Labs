import { useContent, useLang } from './LanguageProvider';

export function LanguageToggle() {
  const { lang, setLang } = useLang();
  const content = useContent();
  if (!content.header.banglaEnabled) {
    return null;
  }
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
        EN
      </button>
      <span className="lang-switch-sep" aria-hidden="true">
        /
      </span>
      <button
        type="button"
        aria-pressed={lang === 'bn'}
        lang="bn"
        onClick={() => setLang('bn')}
        className={`lang-switch-btn lang-switch-btn-bn${lang === 'bn' ? ' is-active' : ''}`}
      >
        বাংলা
      </button>
    </span>
  );
}
