import { AxeBuilder } from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import en from '../src/i18n/en.json' with { type: 'json' };
import hi from '../src/i18n/hi.json' with { type: 'json' };

const HOME_URL = '/pariksha-prep/';

const VIEWPORTS = [
  { name: 'desktop', width: 1280, height: 800 },
  { name: 'mobile-360', width: 360, height: 780 },
] as const;

async function waitForHeaderHydration(page: Page): Promise<void> {
  // Astro removes the `ssr` attribute or runs client:load scripts; waiting for networkidle
  // and ensuring astro-island hydration settles avoids clicking before React binds handlers.
  await page.waitForLoadState('networkidle');
  await page.waitForFunction(() => {
    const islands = Array.from(document.querySelectorAll('astro-island'));
    return islands.length > 0 && islands.every((el) => !el.hasAttribute('ssr'));
  });
}

async function assertNoHorizontalOverflow(page: Page): Promise<void> {
  const overflow = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
  }));
  expect(overflow.scrollWidth).toBeLessThanOrEqual(overflow.clientWidth);
}

async function runAxeWcagAaCheck(page: Page, contextLabel: string): Promise<void> {
  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
    .analyze();

  const blocking = results.violations.filter(
    (violation) => violation.impact === 'critical' || violation.impact === 'serious',
  );

  expect
    .soft(
      blocking,
      `Expected 0 critical/serious WCAG AA violations (${contextLabel}), got: ${JSON.stringify(
        blocking.map((v) => ({
          id: v.id,
          impact: v.impact,
          tags: v.tags,
          targets: v.nodes.map((n) => n.target),
        })),
      )}`,
    )
    .toEqual([]);
}

for (const viewport of VIEWPORTS) {
  test.describe(`Home page (${viewport.name} ${viewport.width}x${viewport.height})`, () => {
    test.use({
      viewport: { width: viewport.width, height: viewport.height },
      colorScheme: 'light',
    });

    test('renders cleanly, persists language & theme toggles, satisfies tap targets & WCAG AA', async ({
      page,
    }) => {
      const consoleErrors: string[] = [];
      const pageErrors: string[] = [];

      page.on('console', (msg) => {
        if (msg.type() === 'error') {
          consoleErrors.push(msg.text());
        }
      });
      page.on('pageerror', (err) => {
        pageErrors.push(err.message);
      });

      const response = await page.goto(HOME_URL);
      expect(response).not.toBeNull();
      expect(response?.status()).toBe(200);

      await waitForHeaderHydration(page);

      const title = await page.title();
      expect(title.trim().length).toBeGreaterThan(0);
      expect(title).toBe(en.meta.homeTitle);

      await assertNoHorizontalOverflow(page);

      // Verify tap target sizes >= 44x44px for all visible header interactive controls
      const headerControls = page.locator('header a:visible, header button:visible');
      const controlCount = await headerControls.count();
      expect(controlCount).toBeGreaterThanOrEqual(4);
      for (let i = 0; i < controlCount; i += 1) {
        const box = await headerControls.nth(i).boundingBox();
        expect(box, `Header control #${i} must have a bounding box`).not.toBeNull();
        expect(box!.width, `Header control #${i} width >= 44px`).toBeGreaterThanOrEqual(44);
        expect(box!.height, `Header control #${i} height >= 44px`).toBeGreaterThanOrEqual(44);
      }

      // Capture desktop English light-mode screenshot
      if (viewport.name === 'desktop') {
        await page.screenshot({
          path: 'test-results/screenshots/desktop-en.png',
          fullPage: true,
        });
      }

      // WCAG AA accessibility audit in light mode
      await runAxeWcagAaCheck(page, `${viewport.name} light`);

      // Switch language to Hindi and verify DOM updates + reload persistence
      const langHiBtn = page.getByTestId('lang-hi');
      const langEnBtn = page.getByTestId('lang-en');

      await langHiBtn.click();
      await expect(page.locator('html')).toHaveAttribute('lang', 'hi');
      await expect(langHiBtn).toHaveAttribute('aria-pressed', 'true');
      await expect(page.locator('[data-i18n="hero.badge"]')).toHaveText(hi.hero.badge);
      await expect(page.locator('[data-i18n="hero.title"]')).toHaveText(hi.hero.title);
      await expect(page.locator('[data-i18n="categories.items.bank.name"]')).toHaveText(
        hi.categories.items.bank.name,
      );
      await assertNoHorizontalOverflow(page);

      await page.reload();
      await waitForHeaderHydration(page);
      await expect(page.locator('html')).toHaveAttribute('lang', 'hi');
      await expect(langHiBtn).toHaveAttribute('aria-pressed', 'true');
      await expect(page.locator('[data-i18n="hero.title"]')).toHaveText(hi.hero.title);
      await expect(page.locator('[data-i18n="categories.items.bank.name"]')).toHaveText(
        hi.categories.items.bank.name,
      );

      // Capture mobile 360px Hindi screenshot
      if (viewport.name === 'mobile-360') {
        await page.screenshot({
          path: 'test-results/screenshots/mobile-360-hi.png',
          fullPage: true,
        });
      }

      // Switch language back to English and verify
      await langEnBtn.click();
      await expect(page.locator('html')).toHaveAttribute('lang', 'en');
      await expect(langEnBtn).toHaveAttribute('aria-pressed', 'true');
      await expect(page.locator('[data-i18n="hero.title"]')).toHaveText(en.hero.title);
      await expect(page.locator('[data-i18n="categories.items.bank.name"]')).toHaveText(
        en.categories.items.bank.name,
      );

      // Toggle dark theme and verify class + reload persistence
      const themeToggle = page.getByTestId('theme-toggle');
      await expect(page.locator('html')).not.toHaveClass(/\bdark\b/);

      await themeToggle.click();
      await expect(page.locator('html')).toHaveClass(/\bdark\b/);
      await expect(themeToggle).toHaveAttribute('aria-pressed', 'true');

      await page.reload();
      await waitForHeaderHydration(page);
      await expect(page.locator('html')).toHaveClass(/\bdark\b/);
      await expect(themeToggle).toHaveAttribute('aria-pressed', 'true');

      // WCAG AA accessibility audit in dark mode
      await runAxeWcagAaCheck(page, `${viewport.name} dark`);

      // Toggle back to light theme and verify persistence
      await themeToggle.click();
      await expect(page.locator('html')).not.toHaveClass(/\bdark\b/);
      await expect(themeToggle).toHaveAttribute('aria-pressed', 'false');

      expect(consoleErrors).toEqual([]);
      expect(pageErrors).toEqual([]);
    });
  });
}
