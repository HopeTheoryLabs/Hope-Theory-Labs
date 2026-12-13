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
      className="inline-flex items-center rounded-md border border-paper/15 p-0.5 font-mono text-xs"
    >
      <button
        type="button"
        aria-pressed={lang === 'en'}
        onClick={() => setLang('en')}
        className={`min-h-9 rounded px-2 uppercase tracking-widest transition-colors ${
          lang === 'en' ? 'bg-paper/10 text-paper' : 'text-paper/50 hover:text-paper'
        }`}
      >
        EN
      </button>
      <button
        type="button"
        aria-pressed={lang === 'bn'}
        lang="bn"
        onClick={() => setLang('bn')}
        className={`min-h-9 rounded px-2 font-bangla transition-colors ${
          lang === 'bn' ? 'bg-paper/10 text-paper' : 'text-paper/50 hover:text-paper'
        }`}
      >
        বাংলা
      </button>
    </span>
  );
}
