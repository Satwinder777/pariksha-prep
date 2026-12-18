import { useEffect, useState } from 'react';
import type { LanguageCode } from '@/types/common';
import { DEFAULT_LANGUAGE, LANG_CHANGE_EVENT, getSavedLanguage, t } from '@/lib/i18n';
import { THEME_CHANGE_EVENT, type ThemeMode, getSavedTheme, setTheme } from '@/lib/theme';

export default function ThemeToggle() {
  const [theme, setThemeState] = useState<ThemeMode>('light');
  const [lang, setLangState] = useState<LanguageCode>(DEFAULT_LANGUAGE);

  useEffect(() => {
    setThemeState(getSavedTheme());
    setLangState(getSavedLanguage());

    const handleThemeChange = (event: Event) => {
      const custom = event as CustomEvent<{ theme: ThemeMode }>;
      if (custom.detail?.theme) {
        setThemeState(custom.detail.theme);
      }
    };

    const handleLangChange = (event: Event) => {
      const custom = event as CustomEvent<{ lang: LanguageCode }>;
      if (custom.detail?.lang) {
        setLangState(custom.detail.lang);
      }
    };

    window.addEventListener(THEME_CHANGE_EVENT, handleThemeChange);
    window.addEventListener(LANG_CHANGE_EVENT, handleLangChange);
    return () => {
      window.removeEventListener(THEME_CHANGE_EVENT, handleThemeChange);
      window.removeEventListener(LANG_CHANGE_EVENT, handleLangChange);
    };
  }, []);

  const isDark = theme === 'dark';

  const handleToggle = () => {
    const nextTheme: ThemeMode = isDark ? 'light' : 'dark';
    setThemeState(nextTheme);
    setTheme(nextTheme);
  };

  const label = isDark ? t(lang, 'controls.switchToLight') : t(lang, 'controls.switchToDark');
  const visibleText = isDark ? t(lang, 'controls.themeDark') : t(lang, 'controls.themeLight');

  return (
    <button
      type="button"
      onClick={handleToggle}
      aria-pressed={isDark}
      aria-label={`${visibleText} — ${label}`}
      data-testid="theme-toggle"
      className="inline-flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-3 text-sm font-semibold text-slate-800 transition-colors hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
    >
      {isDark ? (
        <svg
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="h-5 w-5"
          aria-hidden="true"
        >
          <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />
        </svg>
      ) : (
        <svg
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="h-5 w-5"
          aria-hidden="true"
        >
          <circle cx="12" cy="12" r="4" />
          <path d="M12 2v2" />
          <path d="M12 20v2" />
          <path d="m4.93 4.93 1.41 1.41" />
          <path d="m17.66 17.66 1.41 1.41" />
          <path d="M2 12h2" />
          <path d="M20 12h2" />
          <path d="m6.34 17.66-1.41 1.41" />
          <path d="m19.07 4.93-1.41 1.41" />
        </svg>
      )}
      <span className="hidden sm:inline">{visibleText}</span>
    </button>
  );
}
