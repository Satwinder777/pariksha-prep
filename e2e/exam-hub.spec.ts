import { AxeBuilder } from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import chdExam from '../content/exams/chandigarh-police-constable-it/exam.json' with { type: 'json' };
import chdSyllabus from '../content/exams/chandigarh-police-constable-it/syllabus.json' with { type: 'json' };
import ppExam from '../content/exams/punjab-police-constable/exam.json' with { type: 'json' };
import ppSyllabus from '../content/exams/punjab-police-constable/syllabus.json' with { type: 'json' };
import en from '../src/i18n/en.json' with { type: 'json' };
import hi from '../src/i18n/hi.json' with { type: 'json' };

const BASE = '/pariksha-prep/';
const ALL_CATEGORIES = [
  'bank',
  'ssc',
  'railway',
  'teaching',
  'police-defence',
  'engineering',
] as const;

const ppFirstStage = ppExam.stages[0];
const ppFirstSection = ppFirstStage?.sections[0];
const ppFirstSubject = ppSyllabus.subjects[0];
const ppFirstTopic = ppFirstSubject?.chapters[0]?.topics[0];
const chdStage0 = chdExam.stages[0];
const chdStage1 = chdExam.stages[1];

if (
  !ppFirstStage ||
  !ppFirstSection ||
  !ppFirstSubject ||
  !ppFirstTopic ||
  !chdStage0 ||
  !chdStage1
) {
  throw new Error('Expected launch exam stages and syllabus topics to be defined in content JSON');
}

const VIEWPORTS = [
  { name: 'desktop', width: 1280, height: 800 },
  { name: 'mobile-360', width: 360, height: 780 },
] as const;

async function waitForIslandsHydration(page: Page): Promise<void> {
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

async function assertMinTapTargets(page: Page, selector: string, label: string): Promise<void> {
  const controls = page.locator(selector);
  const count = await controls.count();
  expect(count, `${label} must have at least one visible control`).toBeGreaterThan(0);

  for (let i = 0; i < count; i += 1) {
    const box = await controls.nth(i).boundingBox();
    expect(box, `${label} control #${i} must have a bounding box`).not.toBeNull();
    expect(box!.width, `${label} control #${i} width >= 44px`).toBeGreaterThanOrEqual(44);
    expect(box!.height, `${label} control #${i} height >= 44px`).toBeGreaterThanOrEqual(44);
  }
}

async function waitForCssTransitions(page: Page): Promise<void> {
  await page.evaluate(async () => {
    const animations = document.getAnimations();
    await Promise.allSettled(animations.map((animation) => animation.finished));
  });
}

async function runAxeWcagAaCheck(page: Page, contextLabel: string): Promise<void> {
  await waitForCssTransitions(page);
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

function attachErrorListeners(page: Page): {
  consoleErrors: string[];
  pageErrors: string[];
} {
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

  return { consoleErrors, pageErrors };
}

for (const viewport of VIEWPORTS) {
  test.describe(`Exam Hubs & Categories (${viewport.name} ${viewport.width}x${viewport.height})`, () => {
    test.use({
      viewport: { width: viewport.width, height: viewport.height },
      colorScheme: 'light',
    });

    test('home links to categories, police-defence lists both launch exams, bank shows honest empty state', async ({
      page,
    }) => {
      const { consoleErrors, pageErrors } = attachErrorListeners(page);

      const homeRes = await page.goto(BASE);
      expect(homeRes?.status()).toBe(200);
      await waitForIslandsHydration(page);

      await expect(page.locator('[data-exam-card="punjab-police-constable"]')).toBeVisible();
      await expect(page.locator('[data-exam-card="chandigarh-police-constable-it"]')).toBeVisible();

      const policeCategoryLink = page.getByTestId('category-link-police-defence');
      await expect(policeCategoryLink).toHaveAttribute('href', `${BASE}categories/police-defence/`);
      await policeCategoryLink.click();

      await page.waitForURL(`**${BASE}categories/police-defence/`);
      await waitForIslandsHydration(page);
      await assertNoHorizontalOverflow(page);

      const ppCard = page.locator('[data-exam-card="punjab-police-constable"]');
      const chdCard = page.locator('[data-exam-card="chandigarh-police-constable-it"]');
      await expect(ppCard).toBeVisible();
      await expect(chdCard).toBeVisible();
      await expect(ppCard).toContainText(ppExam.name.en);
      await expect(chdCard).toContainText(chdExam.name.en);

      await runAxeWcagAaCheck(page, `police-defence category ${viewport.name}`);

      // Verify empty category renders honest empty state without fake counts
      const bankRes = await page.goto(`${BASE}categories/bank/`);
      expect(bankRes?.status()).toBe(200);
      await waitForIslandsHydration(page);
      await assertNoHorizontalOverflow(page);
      await expect(page.locator('[data-i18n="categories.emptyTitle"]')).toHaveText(
        en.categories.emptyTitle,
      );
      await expect(page.locator('[data-i18n="categories.emptyBody"]')).toHaveText(
        en.categories.emptyBody,
      );
      await expect(page.getByText(en.categories.examCountZero)).toBeVisible();

      expect(consoleErrors).toEqual([]);
      expect(pageErrors).toEqual([]);
    });

    test('Punjab Police Constable Exam Hub: overview, syllabus persistence, Hindi toggle, dark mode & WCAG AA', async ({
      page,
    }) => {
      const { consoleErrors, pageErrors } = attachErrorListeners(page);

      await page.goto(`${BASE}categories/police-defence/`);
      await waitForIslandsHydration(page);
      await page.getByTestId('open-exam-punjab-police-constable').click();

      await page.waitForURL(`**${BASE}exams/punjab-police-constable/`);
      await waitForIslandsHydration(page);
      await assertNoHorizontalOverflow(page);

      // Verify Overview details: citations, eligibility, stages/pattern, important dates + TODO-CONTENT
      const overviewPanel = page.getByTestId('exam-panel-overview');
      await expect(overviewPanel).toBeVisible();
      await expect(page.locator(`a[href="${ppExam.source_url}"]`).first()).toBeVisible();
      await expect(overviewPanel).toContainText('2026-12-18');
      await expect(overviewPanel).toContainText('18–28 years');
      await expect(overviewPanel).toContainText('3,298 tentative posts');
      await expect(overviewPanel).toContainText(ppFirstStage.name.en);
      await expect(overviewPanel).toContainText(ppFirstSection.name.en);
      await expect(overviewPanel).toContainText(en.examHub.overview.todoNoticeTitle);
      await expect(overviewPanel).toContainText('TODO-CONTENT:');

      // Verify tap targets >= 44px on header and exam hub controls
      await assertMinTapTargets(page, 'header a:visible, header button:visible', 'Header');
      await assertMinTapTargets(
        page,
        '[role="tab"]:visible, [data-testid="exam-panel-overview"] a:visible',
        'Overview controls',
      );

      // Capture Phase 1 screenshot on Desktop and Mobile 360px
      const screenshotPath =
        viewport.name === 'desktop'
          ? 'test-results/screenshots/phase1-exam-hub-desktop.png'
          : 'test-results/screenshots/phase1-exam-hub-mobile-360.png';
      await page.screenshot({ path: screenshotPath, fullPage: true });

      // WCAG AA audit in light mode (Overview)
      await runAxeWcagAaCheck(page, `pp-exam-hub overview ${viewport.name} light`);

      // Switch to Syllabus tab and toggle topics
      const syllabusTab = page.getByTestId('exam-tab-syllabus');
      await syllabusTab.click();
      await expect(syllabusTab).toHaveAttribute('aria-selected', 'true');
      await expect(page).toHaveURL(/\?tab=syllabus/);

      const syllabusPanel = page.getByTestId('exam-panel-syllabus');
      await expect(syllabusPanel).toBeVisible();
      await assertNoHorizontalOverflow(page);
      await assertMinTapTargets(
        page,
        '[data-testid="exam-panel-syllabus"] button:visible, [data-testid="exam-panel-syllabus"] a:visible',
        'Syllabus controls',
      );

      const totalTopics = ppSyllabus.subjects.reduce(
        (sum, sub) => sum + sub.chapters.reduce((cSum, ch) => cSum + ch.topics.length, 0),
        0,
      );
      const expectedPercentAfterTwo = Math.round((2 / totalTopics) * 100);

      const topic1 = page.getByTestId('topic-toggle-pp-ga-constitution');
      const topic2 = page.getByTestId('topic-toggle-pp-ga-current-affairs');
      await expect(topic1).toHaveAttribute('aria-checked', 'false');

      await topic1.click();
      await topic2.click();

      await expect(topic1).toHaveAttribute('aria-checked', 'true');
      await expect(topic2).toHaveAttribute('aria-checked', 'true');
      await expect(page.getByTestId('syllabus-completed-count')).toHaveText('2');
      await expect(page.getByTestId('syllabus-overall-stats')).toContainText(
        `2 of ${totalTopics} topics completed (${expectedPercentAfterTwo}%)`,
      );

      // Reload and verify tab + ticked topics + percentage persist
      await page.reload();
      await waitForIslandsHydration(page);
      await expect(page.getByTestId('exam-tab-syllabus')).toHaveAttribute('aria-selected', 'true');
      await expect(page.getByTestId('topic-toggle-pp-ga-constitution')).toHaveAttribute(
        'aria-checked',
        'true',
      );
      await expect(page.getByTestId('topic-toggle-pp-ga-current-affairs')).toHaveAttribute(
        'aria-checked',
        'true',
      );
      await expect(page.getByTestId('syllabus-completed-count')).toHaveText('2');
      await expect(page.getByTestId('syllabus-overall-stats')).toContainText(
        `(${expectedPercentAfterTwo}%)`,
      );

      // Switch to Hindi, verify Exam Hub UI + exam/syllabus text, and persist across reload
      await page.getByTestId('lang-hi').click();
      await expect(page.locator('html')).toHaveAttribute('lang', 'hi');
      await expect(page.locator('h1')).toHaveText(ppExam.name.hi);
      await expect(page.getByTestId('exam-tab-overview')).toHaveText(hi.examHub.tabs.overview);
      await expect(page.getByTestId('exam-tab-syllabus')).toHaveText(hi.examHub.tabs.syllabus);
      await expect(syllabusPanel).toContainText(hi.examHub.syllabus.heading);
      await expect(syllabusPanel).toContainText(ppFirstSubject.name.hi);
      await expect(page.getByTestId('topic-toggle-pp-ga-constitution')).toContainText(
        ppFirstTopic.name.hi,
      );
      await assertNoHorizontalOverflow(page);

      await page.reload();
      await waitForIslandsHydration(page);
      await expect(page.locator('html')).toHaveAttribute('lang', 'hi');
      await expect(page.locator('h1')).toHaveText(ppExam.name.hi);
      await expect(page.getByTestId('topic-toggle-pp-ga-constitution')).toContainText(
        ppFirstTopic.name.hi,
      );
      await expect(page.getByTestId('syllabus-completed-count')).toHaveText('2');

      // Restore English
      await page.getByTestId('lang-en').click();
      await expect(page.locator('html')).toHaveAttribute('lang', 'en');
      await expect(page.locator('h1')).toHaveText(ppExam.name.en);
      await expect(page.getByTestId('exam-tab-overview')).toHaveText(en.examHub.tabs.overview);

      // Dark mode + WCAG AA check (reload ensures theme persists and CSS transitions have settled)
      const themeToggle = page.getByTestId('theme-toggle');
      await themeToggle.click();
      await expect(page.locator('html')).toHaveClass(/\bdark\b/);
      await page.reload();
      await waitForIslandsHydration(page);
      await expect(page.locator('html')).toHaveClass(/\bdark\b/);
      await assertNoHorizontalOverflow(page);
      await runAxeWcagAaCheck(page, `pp-exam-hub syllabus ${viewport.name} dark`);

      // Also verify Overview in dark mode
      await page.getByTestId('exam-tab-overview').click();
      await expect(page.getByTestId('exam-panel-overview')).toBeVisible();
      await runAxeWcagAaCheck(page, `pp-exam-hub overview ${viewport.name} dark`);

      // Switch back to light mode
      await themeToggle.click();
      await expect(page.locator('html')).not.toHaveClass(/\bdark\b/);

      expect(consoleErrors).toEqual([]);
      expect(pageErrors).toEqual([]);
    });

    test('Chandigarh Police Constable (IT) Exam Hub: overview, ?tab=syllabus deep link & persistence', async ({
      page,
    }) => {
      const { consoleErrors, pageErrors } = attachErrorListeners(page);

      const response = await page.goto(`${BASE}exams/chandigarh-police-constable-it/`);
      expect(response?.status()).toBe(200);
      await waitForIslandsHydration(page);
      await assertNoHorizontalOverflow(page);

      const overviewPanel = page.getByTestId('exam-panel-overview');
      await expect(overviewPanel).toBeVisible();
      await expect(page.locator('h1')).toHaveText(chdExam.name.en);
      await expect(page.locator(`a[href="${chdExam.source_url}"]`).first()).toBeVisible();
      await expect(overviewPanel).toContainText('2026-12-18');
      await expect(overviewPanel).toContainText('144 temporary posts');
      await expect(overviewPanel).toContainText(chdStage0.name.en);
      await expect(overviewPanel).toContainText(chdStage1.name.en);
      await expect(overviewPanel).toContainText('TODO-CONTENT:');

      await runAxeWcagAaCheck(page, `chd-it-exam-hub overview ${viewport.name} light`);

      // Deep link directly to ?tab=syllabus
      await page.goto(`${BASE}exams/chandigarh-police-constable-it/?tab=syllabus`);
      await waitForIslandsHydration(page);
      await expect(page.getByTestId('exam-tab-syllabus')).toHaveAttribute('aria-selected', 'true');
      await expect(page.getByTestId('exam-panel-syllabus')).toBeVisible();

      const totalTopics = chdSyllabus.subjects.reduce(
        (sum, sub) => sum + sub.chapters.reduce((cSum, ch) => cSum + ch.topics.length, 0),
        0,
      );
      const expectedPercent = Math.round((1 / totalTopics) * 100);

      const topicToggle = page.getByTestId('topic-toggle-chd-it-t1-gk-ca');
      await topicToggle.click();
      await expect(topicToggle).toHaveAttribute('aria-checked', 'true');
      await expect(page.getByTestId('syllabus-completed-count')).toHaveText('1');
      await expect(page.getByTestId('syllabus-overall-stats')).toContainText(
        `1 of ${totalTopics} topics completed (${expectedPercent}%)`,
      );

      await page.reload();
      await waitForIslandsHydration(page);
      await expect(topicToggle).toHaveAttribute('aria-checked', 'true');
      await expect(page.getByTestId('syllabus-completed-count')).toHaveText('1');

      // Dark mode WCAG AA check on Chandigarh Exam Hub (reload ensures CSS transitions settle)
      await page.getByTestId('theme-toggle').click();
      await expect(page.locator('html')).toHaveClass(/\bdark\b/);
      await page.reload();
      await waitForIslandsHydration(page);
      await expect(page.locator('html')).toHaveClass(/\bdark\b/);
      await runAxeWcagAaCheck(page, `chd-it-exam-hub syllabus ${viewport.name} dark`);

      expect(consoleErrors).toEqual([]);
      expect(pageErrors).toEqual([]);
    });
  });
}

test('sitemap.xml returns HTTP 200 XML with Home, all 6 categories, and both launch exams', async ({
  request,
}) => {
  const response = await request.get(`${BASE}sitemap.xml`);
  expect(response.status()).toBe(200);
  expect(response.headers()['content-type']).toContain('xml');

  const xml = await response.text();
  expect(xml).toContain('<urlset');
  expect(xml).toContain('<loc>https://satwinder777.github.io/pariksha-prep/</loc>');

  for (const category of ALL_CATEGORIES) {
    expect(xml).toContain(
      `<loc>https://satwinder777.github.io/pariksha-prep/categories/${category}/</loc>`,
    );
  }

  expect(xml).toContain(
    '<loc>https://satwinder777.github.io/pariksha-prep/exams/punjab-police-constable/</loc>',
  );
  expect(xml).toContain(
    '<loc>https://satwinder777.github.io/pariksha-prep/exams/chandigarh-police-constable-it/</loc>',
  );
});
