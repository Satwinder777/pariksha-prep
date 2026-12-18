import { describe, expect, it } from 'vitest';
import en from '@/i18n/en.json';
import hi from '@/i18n/hi.json';
import { getDictionary, isLanguageCode, t } from '@/lib/i18n';

function collectLeafEntries(obj: unknown, prefix = ''): Array<{ key: string; value: unknown }> {
  if (typeof obj !== 'object' || obj === null || Array.isArray(obj)) {
    return [{ key: prefix, value: obj }];
  }

  const entries: Array<{ key: string; value: unknown }> = [];
  for (const [k, v] of Object.entries(obj)) {
    const nextPrefix = prefix ? `${prefix}.${k}` : k;
    if (typeof v === 'object' && v !== null && !Array.isArray(v)) {
      entries.push(...collectLeafEntries(v, nextPrefix));
    } else {
      entries.push({ key: nextPrefix, value: v });
    }
  }
  return entries;
}

describe('i18n dictionaries and helpers', () => {
  it('en.json and hi.json have identical key trees', () => {
    const enKeys = collectLeafEntries(en)
      .map((entry) => entry.key)
      .sort();
    const hiKeys = collectLeafEntries(hi)
      .map((entry) => entry.key)
      .sort();

    expect(hiKeys).toEqual(enKeys);
  });

  it('contains no empty or non-string translations in en.json and hi.json', () => {
    for (const [langName, dict] of [
      ['en.json', en],
      ['hi.json', hi],
    ] as const) {
      const leaves = collectLeafEntries(dict);
      expect(leaves.length).toBeGreaterThan(0);

      for (const { key, value } of leaves) {
        expect(typeof value, `${langName}:${key} must be a string`).toBe('string');
        expect(
          (value as string).trim().length,
          `${langName}:${key} must not be empty`,
        ).toBeGreaterThan(0);
      }
    }
  });

  it('t() returns localized values for nested keys in English and Hindi', () => {
    expect(t('en', 'brand')).toBe(en.brand);
    expect(t('hi', 'brand')).toBe(hi.brand);
    expect(t('en', 'hero.title')).toBe(en.hero.title);
    expect(t('hi', 'hero.title')).toBe(hi.hero.title);
    expect(t('en', 'categories.items.bank.name')).toBe(en.categories.items.bank.name);
    expect(t('hi', 'categories.items.bank.name')).toBe(hi.categories.items.bank.name);
  });

  it('t() falls back to the key string when a key does not exist', () => {
    expect(t('en', 'nonexistent.missing.key')).toBe('nonexistent.missing.key');
    expect(t('hi', 'nonexistent.missing.key')).toBe('nonexistent.missing.key');
  });

  it('validates language codes and retrieves dictionaries', () => {
    expect(isLanguageCode('en')).toBe(true);
    expect(isLanguageCode('hi')).toBe(true);
    expect(isLanguageCode('fr')).toBe(false);
    expect(isLanguageCode(null)).toBe(false);

    expect(getDictionary('en')).toEqual(en);
    expect(getDictionary('hi')).toEqual(hi);
  });
});
