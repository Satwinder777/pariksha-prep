import { useEffect, useState } from 'react';
import type { LanguageCode } from '@/types/common';
import { DEFAULT_LANGUAGE, LANG_CHANGE_EVENT, getSavedLanguage, setLanguage, t } from '@/lib/i18n';

export default function LanguageToggle() {
  const [lang, setLangState] = useState<LanguageCode>(DEFAULT_LANGUAGE);

  useEffect(() => {
    setLangState(getSavedLanguage());

    const handleLangChange = (event: Event) => {
      const custom = event as CustomEvent<{ lang: LanguageCode }>;
      if (custom.detail?.lang) {
        setLangState(custom.detail.lang);
      }
    };

    window.addEventListener(LANG_CHANGE_EVENT, handleLangChange);
    return () => window.removeEventListener(LANG_CHANGE_EVENT, handleLangChange);
  }, []);

  const handleSelect = (nextLang: LanguageCode) => {
    setLangState(nextLang);
    setLanguage(nextLang);
  };

  return (
    <div
      role="group"
      aria-label={t(lang, 'controls.languageToggleAria')}
      className="inline-flex items-center rounded-lg border border-slate-300 bg-slate-100 p-0.5 dark:border-slate-700 dark:bg-slate-800"
    >
      <button
        type="button"
        onClick={() => handleSelect('en')}
        aria-pressed={lang === 'en'}
        aria-label="EN (English)"
        data-testid="lang-en"
        className={`inline-flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center rounded-md px-2.5 text-sm font-semibold transition-colors ${
          lang === 'en'
            ? 'bg-blue-700 text-white shadow-xs dark:bg-blue-500 dark:text-slate-950'
            : 'text-slate-700 hover:bg-slate-200 dark:text-slate-200 dark:hover:bg-slate-700'
        }`}
      >
        EN
      </button>
      <button
        type="button"
        onClick={() => handleSelect('hi')}
        aria-pressed={lang === 'hi'}
        aria-label="हिन्दी (Hindi)"
        data-testid="lang-hi"
        className={`inline-flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center rounded-md px-2.5 text-sm font-semibold transition-colors ${
          lang === 'hi'
            ? 'bg-blue-700 text-white shadow-xs dark:bg-blue-500 dark:text-slate-950'
            : 'text-slate-700 hover:bg-slate-200 dark:text-slate-200 dark:hover:bg-slate-700'
        }`}
      >
        हिन्दी
      </button>
    </div>
  );
}
