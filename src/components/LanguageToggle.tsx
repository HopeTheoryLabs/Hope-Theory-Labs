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
        {lang === 'en' && <span className="geo-tab-frame" aria-hidden="true" />}
        <span className="geo-tab-label">EN</span>
      </button>
      <button
        type="button"
        aria-pressed={lang === 'bn'}
        lang="bn"
        onClick={() => setLang('bn')}
        className={`lang-switch-btn lang-switch-btn-bn${lang === 'bn' ? ' is-active' : ''}`}
      >
        {lang === 'bn' && <span className="geo-tab-frame" aria-hidden="true" />}
        <span className="geo-tab-label">বাংলা</span>
      </button>
    </span>
  );
}
