import type { LanguageCode } from '@/types/common';
import en from '@/i18n/en.json';
import hi from '@/i18n/hi.json';

export type I18nDictionary = typeof en;

const dictionaries: Record<LanguageCode, I18nDictionary> = {
  en,
  hi,
};

export const LANG_STORAGE_KEY = 'pariksha-lang';
export const LANG_CHANGE_EVENT = 'pariksha:lang-change';
export const DEFAULT_LANGUAGE: LanguageCode = 'en';

export function isLanguageCode(value: unknown): value is LanguageCode {
  return value === 'en' || value === 'hi';
}

export function getDictionary(lang: LanguageCode): I18nDictionary {
  return dictionaries[lang];
}

function lookupPath(obj: unknown, key: string): string | undefined {
  const parts = key.split('.');
  let current: unknown = obj;
  for (const part of parts) {
    if (typeof current !== 'object' || current === null || !(part in current)) {
      return undefined;
    }
    current = (current as Record<string, unknown>)[part];
  }
  return typeof current === 'string' ? current : undefined;
}

/**
 * Resolves a dot-separated translation key (e.g. "hero.title") for the given language,
 * falling back to English if missing.
 */
export function t(lang: LanguageCode, key: string): string {
  const localized = lookupPath(dictionaries[lang], key);
  if (localized !== undefined) {
    return localized;
  }
  return lookupPath(dictionaries.en, key) ?? key;
}

export function getSavedLanguage(): LanguageCode {
  if (typeof window === 'undefined') {
    return DEFAULT_LANGUAGE;
  }
  try {
    const stored = window.localStorage.getItem(LANG_STORAGE_KEY);
    if (isLanguageCode(stored)) {
      return stored;
    }
  } catch {
    // Ignore storage access errors in restricted contexts
  }
  if (typeof document !== 'undefined') {
    const docLang = document.documentElement.dataset.lang ?? document.documentElement.lang;
    if (isLanguageCode(docLang)) {
      return docLang;
    }
  }
  return DEFAULT_LANGUAGE;
}

export function applyLanguageToDom(lang: LanguageCode): void {
  if (typeof document === 'undefined') {
    return;
  }
  const root = document.documentElement;
  root.lang = lang;
  root.dataset.lang = lang;

  const textNodes = document.querySelectorAll<HTMLElement>('[data-i18n]');
  textNodes.forEach((el) => {
    const key = el.dataset.i18n;
    if (key) {
      el.textContent = t(lang, key);
    }
  });

  const ariaNodes = document.querySelectorAll<HTMLElement>('[data-i18n-aria-label]');
  ariaNodes.forEach((el) => {
    const key = el.dataset.i18nAriaLabel;
    if (key) {
      el.setAttribute('aria-label', t(lang, key));
    }
  });

  const titleKey = root.dataset.titleKey;
  if (titleKey) {
    document.title = t(lang, titleKey);
  }

  const descKey = root.dataset.descKey;
  if (descKey) {
    const metaDesc = document.querySelector<HTMLMetaElement>('meta[name="description"]');
    if (metaDesc) {
      metaDesc.content = t(lang, descKey);
    }
  }
}

export function setLanguage(lang: LanguageCode): void {
  if (typeof window === 'undefined') {
    return;
  }
  try {
    window.localStorage.setItem(LANG_STORAGE_KEY, lang);
  } catch {
    // Ignore storage access errors
  }
  applyLanguageToDom(lang);
  window.dispatchEvent(
    new CustomEvent<{ lang: LanguageCode }>(LANG_CHANGE_EVENT, { detail: { lang } }),
  );
}
