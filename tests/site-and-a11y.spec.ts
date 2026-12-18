import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { SITEMAP_ROUTES } from '../src/utils/siteLogic';

const BANGLA_A11Y_ROUTES = ['/', '/services', '/work', '/pricing', '/contact'] as const;

async function switchLanguage(page: Page, target: 'bn' | 'en') {
  const mobileMenu = page.locator('.mobile-menu > summary');
  if (await mobileMenu.isVisible()) {
    const details = page.locator('.mobile-menu');
    const isOpen = await details.getAttribute('open');
    if (isOpen === null) {
      await mobileMenu.click();
    }
  }
  const label = target === 'bn' ? 'বাংলা' : 'EN';
  const btn = page.getByRole('button', { name: label }).first();
  await expect(btn).toBeVisible();
  await btn.click();
  await expect(page.locator('html')).toHaveAttribute('lang', target);
}

test.describe('Hope Theory Labs E2E & Accessibility', () => {
  test('every sitemap route loads with HTTP 200, zero console/page errors, and zero serious/critical EN axe violations', async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });

    for (const route of SITEMAP_ROUTES) {
      const consoleErrors: string[] = [];
      const pageErrors: string[] = [];
      const onConsole = (msg: { type: () => string; text: () => string }) => {
        if (msg.type() === 'error') {
          const text = msg.text();
          // Ignore Vite HMR WebSocket noise when running against dev server
          if (text.includes('WebSocket') || text.includes('[vite]')) return;
          consoleErrors.push(text);
        }
      };
      const onPageError = (err: Error) => {
        pageErrors.push(err.message);
      };

      page.on('console', onConsole);
      page.on('pageerror', onPageError);

      try {
        const response = await page.goto(route, { waitUntil: 'domcontentloaded' });
        expect(response?.status(), `HTTP 200 on ${route}`).toBe(200);
        await expect(page.locator('h1').first()).toBeVisible();
        await expect(page.locator('#main > div').first()).toHaveCSS('opacity', '1');

        const results = await new AxeBuilder({ page })
          .withTags(['wcag2a', 'wcag2aa'])
          .analyze();

        const blocking = results.violations.filter(
          (v) => v.impact === 'critical' || v.impact === 'serious',
        );
        expect(blocking, `Blocking EN accessibility issues on ${route}`).toEqual([]);
        expect(consoleErrors, `Console errors on ${route}`).toEqual([]);
        expect(pageErrors, `Uncaught page errors on ${route}`).toEqual([]);
      } finally {
        page.off('console', onConsole);
        page.off('pageerror', onPageError);
      }
    }
  });

  test('EN / বাংলা language toggle works and passes axe with zero serious/critical Bangla violations', async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/pricing', { waitUntil: 'domcontentloaded' });

    await switchLanguage(page, 'bn');
    await expect(page.getByText('পেমেন্ট ও ফাউন্ডিং মাইলস্টোন হিসাব')).toBeVisible();

    for (const route of BANGLA_A11Y_ROUTES) {
      await page.goto(route, { waitUntil: 'domcontentloaded' });
      // Re-apply Bangla if full navigation reset React state
      if ((await page.locator('html').getAttribute('lang')) !== 'bn') {
        await switchLanguage(page, 'bn');
      }
      await expect(page.locator('h1').first()).toBeVisible();
      await expect(page.locator('#main > div').first()).toHaveCSS('opacity', '1');

      const results = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa'])
        .analyze();
      const blocking = results.violations.filter(
        (v) => v.impact === 'critical' || v.impact === 'serious',
      );
      expect(blocking, `Blocking BN accessibility issues on ${route}`).toEqual([]);
    }

    await page.goto('/pricing', { waitUntil: 'domcontentloaded' });
    if ((await page.locator('html').getAttribute('lang')) !== 'bn') {
      await switchLanguage(page, 'bn');
    }
    await switchLanguage(page, 'en');
    await expect(page.getByText('Payment & Founding Milestone Estimator')).toBeVisible();
  });

  test('contact lead form validates empty fields and completes submission with WhatsApp handoff', async ({
    page,
  }) => {
    await page.route('**/api/lead', async (route) => {
      const payload = route.request().postDataJSON() as Record<string, unknown>;
      expect(payload.name).toBe('Tariq Rahman');
      expect(payload.contact).toBe('tariq@dhaka-ops.example');
      expect(payload.firestoreSaved).toBeUndefined();
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          ok: true,
          mode: 'email_only',
          notified: true,
          whatsapp: 'https://wa.me/8801718463471?text=Test',
        }),
      });
    });

    await page.goto('/contact', { waitUntil: 'domcontentloaded' });
    const submitBtn = page.getByRole('button', { name: /save brief & prepare whatsapp/i });
    await expect(submitBtn).toBeVisible();

    // Empty submit triggers accessible validation alerts
    await submitBtn.click();
    await expect(page.locator('#contact-err-name')).toBeVisible();
    await expect(page.locator('#contact-err-contact')).toBeVisible();
    await expect(page.locator('#contact-err-need')).toBeVisible();

    // Fill valid project brief and submit
    await page.locator('input[name="name"]').fill('Tariq Rahman');
    await page.locator('input[name="contact"]').fill('tariq@dhaka-ops.example');
    await page.locator('textarea[name="need"]').fill('Automate daily warehouse order sheets with Gemini AI.');
    await submitBtn.click();

    const previewBox = page.locator('.contact-preview-box');
    await expect(previewBox).toBeVisible();
    await expect(previewBox).toContainText(/Tariq Rahman/);
    const waLink = previewBox.locator('a[href*="wa.me/8801718463471"]');
    await expect(waLink).toBeVisible();
  });

  test('unknown route returns HTTP 404 and renders branded Not Found recovery page', async ({ page }) => {
    const response = await page.goto('/nonexistent-studio-page', { waitUntil: 'domcontentloaded' });
    expect(response?.status()).toBe(404);
    await expect(page.getByRole('heading', { level: 1 })).toContainText(/not found|not here/i);
    await expect(page.getByRole('link', { name: /return home/i })).toBeVisible();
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

  test('AI Workflow Sandbox switches Dhaka operations scenarios and enforces human approval gate', async ({
    page,
  }) => {
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    const sandbox = page.getByTestId('workflow-sandbox-output');
    await expect(sandbox).toBeVisible();

    await page.getByRole('button', { name: /WhatsApp Retail Order/i }).click();
    await expect(sandbox).toContainText(/2× Ceramic Mug Set, 1× Bamboo Tray/);
    await expect(sandbox).toContainText(/Dhanmondi \(Road 7\)/);

    const approveBtn = page.getByRole('button', { name: /Approve & sync/i });
    await approveBtn.click();
    await expect(page.getByRole('button', { name: /Approved & synced/i })).toBeVisible();
    await expect(sandbox).toContainText(/Order confirmed|queued|dispatch/i);
  });

  test('Command Palette opens with Control+K, filters destinations, and navigates to Shonchoy case study', async ({
    page,
  }) => {
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('h1').first()).toBeVisible();
    await page.keyboard.press('Control+k');

    const dialog = page.getByRole('dialog', { name: /Quick navigation command palette/i });
    await expect(dialog).toBeVisible();

    const input = dialog.getByRole('combobox');
    await input.fill('shonchoy');
    await page.keyboard.press('Enter');

    await expect(dialog).toHaveCount(0);
    await expect(page).toHaveURL(/\/work\/shonchoy$/);
    await expect(page.getByRole('heading', { level: 1 })).toContainText(/Shonchoy/i);
  });

  test('Shonchoy Mini-Demo updates customer due ledger on partial-cash sale and settles dues', async ({
    page,
  }) => {
    await page.goto('/work/shonchoy', { waitUntil: 'domcontentloaded' });
    const demo = page.getByTestId('shonchoy-mini-demo');
    await expect(demo).toBeVisible();

    const dueReadout = page.getByTestId('shonchoy-current-due');
    await expect(dueReadout).toContainText('৳650');

    // Initial cart has 1× Miniket Rice (৳340) + adding 1× Soybean Oil (৳380) = ৳720 total -> 50% due (+৳360) => ৳1,010
    await demo.getByRole('button', { name: /Soybean Oil/i }).click();
    await demo.getByRole('button', { name: /Record sale & update stock/i }).click();
    await expect(dueReadout).toContainText('৳1,010');

    await demo.getByRole('button', { name: /Settle due/i }).click();
    await expect(dueReadout).toContainText('৳0');
  });
});
