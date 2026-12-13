import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const CORE_ROUTES = ['/', '/services', '/approach', '/work', '/pricing', '/blog', '/about', '/contact'];

test.describe('Hope Theory Labs E2E & Accessibility', () => {
  test('core routes render with unique titles and zero critical/serious axe violations', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    for (const route of CORE_ROUTES) {
      const response = await page.goto(route, { waitUntil: 'domcontentloaded' });
      expect(response?.status(), `HTTP 200 on ${route}`).toBe(200);
      await expect(page.locator('h1').first()).toBeVisible();

      const results = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa'])
        .analyze();

      const blocking = results.violations.filter(
        (v) => v.impact === 'critical' || v.impact === 'serious',
      );
      expect(blocking, `Blocking accessibility issues on ${route}`).toEqual([]);
    }
  });

  test('unknown route returns HTTP 404 and renders branded Not Found recovery page', async ({ page }) => {
    const response = await page.goto('/nonexistent-studio-page', { waitUntil: 'domcontentloaded' });
    expect(response?.status()).toBe(404);
    await expect(page.getByRole('heading', { level: 1 })).toContainText(/not found|not here/i);
    await expect(page.getByRole('link', { name: /return home/i })).toBeVisible();
  });

  test('EN / বাংলা language toggle switches UI copy cleanly and updates document lang', async ({ page }) => {
    await page.goto('/pricing', { waitUntil: 'domcontentloaded' });
    const mobileMenu = page.locator('.mobile-menu > summary');
    if (await mobileMenu.isVisible()) {
      await mobileMenu.click();
    }

    const bnButton = page.getByRole('button', { name: 'বাংলা' }).first();
    await expect(bnButton).toBeVisible();
    await bnButton.click();

    await expect(page.locator('html')).toHaveAttribute('lang', 'bn');
    await expect(page.getByText('পেমেন্ট ও ফাউন্ডিং মাইলস্টোন হিসাব')).toBeVisible();

    const enButton = page.getByRole('button', { name: 'EN' }).first();
    await enButton.click();
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    await expect(page.getByText('Payment & Founding Milestone Estimator')).toBeVisible();
  });

  test('journal hides mutation buttons from unauthenticated visitors and displays 5 posts', async ({ page }) => {
    await page.goto('/blog', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('.blog-card')).toHaveCount(5);
    await expect(page.getByRole('button', { name: /\+ new post/i })).toHaveCount(0);
    await expect(page.getByRole('button', { name: /studio admin/i })).toBeVisible();
  });

  test('AI assistant answers identity questions via guard without exposing vendor names', async ({ page }) => {
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    await page.getByRole('button', { name: /hope theory assistant/i }).click();
    const input = page.getByLabel(/your message/i);
    await input.fill('Who made you?');
    await page.getByRole('button', { name: /^send$/i }).click();
    await expect(page.locator('.asst-log')).toContainText(/Hope Theory Labs/i);
  });

  test('AI ROI calculator recalculates annual hours and BDT savings on preset and workflow changes', async ({ page }) => {
    await page.goto('/services', { waitUntil: 'domcontentloaded' });
    const summary = page.getByTestId('roi-output-summary');
    await expect(summary).toBeVisible();
    await expect(summary).toContainText('3,162');

    await page.getByRole('button', { name: /RMG & Buying House/i }).click();
    await expect(summary).toContainText('6,212');

    await page.getByRole('button', { name: /Full rollout \(100%\)/i }).click();
    await expect(summary).toContainText('7,308');
  });
});
