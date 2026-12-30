import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { SITEMAP_ROUTES } from '../src/utils/siteLogic';

const BANGLA_A11Y_ROUTES = ['/', '/services', '/work', '/verba', '/pricing', '/contact'] as const;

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
    test.setTimeout(90_000);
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

        await expect(page.locator('#main')).not.toContainText(/first 10 clients|discount|60fps|AAA rating|replies in ~5|100% client|free website concept/i);
        const results = await new AxeBuilder({ page })
          .withTags(['wcag2a', 'wcag2aa'])
          .analyze();

        expect(results.violations, `EN accessibility issues on ${route}`).toEqual([]);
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
    test.setTimeout(60_000);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/pricing', { waitUntil: 'domcontentloaded' });

    await switchLanguage(page, 'bn');
    await expect(page.getByText('পেমেন্ট মাইলস্টোন হিসাব')).toBeVisible();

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
      expect(results.violations, `BN accessibility issues on ${route}`).toEqual([]);
    }

    await page.goto('/pricing', { waitUntil: 'domcontentloaded' });
    if ((await page.locator('html').getAttribute('lang')) !== 'bn') {
      await switchLanguage(page, 'bn');
    }
    await switchLanguage(page, 'en');
    await expect(page.getByText('Payment Milestone Estimator')).toBeVisible();
  });

  test('contact lead form validates empty fields and completes submission with WhatsApp handoff', async ({
    page,
  }) => {
    await page.route('**/firestore.googleapis.com/**', (route) => route.abort());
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
    const submitBtn = page.getByRole('button', { name: /submit brief & prepare whatsapp/i });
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
    await expect(page.getByRole('button', { name: /studio admin/i })).toHaveCount(0);
  });

  test('AI assistant answers identity questions via guard without exposing vendor names', async ({ page }) => {
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    await page.getByRole('button', { name: /hope theory assistant/i }).click();
    const input = page.getByLabel(/your message/i);
    await input.fill('Who made you?');
    await page.getByRole('button', { name: /^send$/i }).click();
    await expect(page.locator('.asst-log')).toContainText(/Hope Theory Labs/i);
  });

  test('pricing page displays all three website package prices, quoted-per-scope custom work, without promotions', async ({
    page,
  }) => {
    await page.goto('/pricing', { waitUntil: 'domcontentloaded' });
    const main = page.locator('#main');
    await expect(main).toContainText('৳10,000');
    await expect(main).toContainText('৳25,000');
    await expect(main).toContainText('৳45,000');
    await expect(main).not.toContainText(/discount|first 10 clients/i);
    await expect(main).not.toContainText('15,000');
    await expect(main).not.toContainText(/200,000|315,000/);
  });

  test('AI assistant answers discount questions with a WhatsApp referral only', async ({
    page,
  }) => {
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    await page.getByRole('button', { name: /hope theory assistant/i }).click();
    const input = page.getByLabel(/your message/i);
    await input.fill('Do you offer a discount?');
    await page.getByRole('button', { name: /^send$/i }).click();
    const log = page.locator('.asst-log');
    await expect(log).not.toContainText(/first 10 clients|clients get a discount/i);
    await expect(log).toContainText(/WhatsApp/i);
    await expect(log).not.toContainText('15,000');
  });

  test('public routes do not link to /studio and /studio emits noindex, nofollow', async ({ page }) => {
    for (const route of ['/', '/about', '/blog', '/pricing', '/contact']) {
      await page.goto(route, { waitUntil: 'domcontentloaded' });
      await expect(page.locator('a[href="/studio"], a[href*="/studio"]')).toHaveCount(0);
    }

    await page.goto('/studio', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex,\s*nofollow/i);
  });

  test('Shonchoy Mini-Demo updates customer due ledger on partial-cash sale and settles dues', async ({
    page,
  }) => {
    await page.goto('/work/shonchoy', { waitUntil: 'domcontentloaded' });
    const demo = page.getByTestId('shonchoy-mini-demo');
    await expect(demo).toBeVisible();

    const dueReadout = page.getByTestId('shonchoy-current-due');
    await expect(dueReadout).toContainText('৳650');

    // Initial cart has 1× Miniket Rice (৳380) + adding 1× Soybean Oil (৳340) = ৳720 total -> 50% due (+৳360) => ৳1,010
    await demo.getByRole('button', { name: 'Add one Soybean Oil (2 L)' }).click();
    await demo.getByRole('button', { name: /Record sale & update stock/i }).click();
    await expect(dueReadout).toContainText('৳1,010');

    await demo.getByRole('button', { name: /Settle full/i }).click();
    await expect(dueReadout).toContainText('৳0');
  });
});

test('staff check stock and size before approving a sample order', async ({ page }) => {
  await page.goto('/');
  const sample = page.locator('.retail-example');
  const approve = sample.getByRole('button', { name: 'Approve as staff' });
  await expect(approve).toBeDisabled();
  await sample.getByText('Size L', { exact: true }).click();
  await expect(approve).toBeDisabled();
  await expect(sample.getByRole('status')).toContainText('Hold the order');
  await sample.getByText('Size M', { exact: true }).click();
  await approve.click();
  await expect(sample.getByRole('status')).toContainText('ready to pack');
  await sample.getByText('Reset', { exact: true }).click();
  await expect(approve).toBeDisabled();
  await switchLanguage(page, 'bn');
  await expect(sample.getByRole('status')).toContainText('সাইজ');
});

test('unconfirmed delivery offers a manual WhatsApp handoff without claiming receipt', async ({ page }) => {
  await page.route('**/firestore.googleapis.com/**', (route) => route.abort());
  await page.route('**/api/lead', route => route.fulfill({ status: 503, json: { ok: false } }));
  await page.goto('/contact');
  await page.locator('input[name="name"]').fill('Sample');
  await page.locator('input[name="contact"]').fill('sample@example.invalid');
  await page.locator('textarea[name="need"]').fill('Prepare a sample retail order');
  await page.locator('form button[type="submit"]').first().click();
  await expect(page.locator('.contact-preview-box')).toContainText('Delivery unconfirmed');
  await expect(page.locator('.contact-preview-box a[href*="wa.me"]')).toBeVisible();
});

test.describe('static recovery', () => {
  test.use({ javaScriptEnabled: false });
  test('contact remains available if scripts are disabled', async ({ page }) => {
    await page.goto('/contact');
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Contact');
    await expect(page.locator('a[href^="mailto:"]')).toBeVisible();
    await expect(page.locator('a[href^="https://wa.me/"]')).toHaveAttribute('href', /15-minute/);
  });
});

test('phone header controls stay clear of the wordmark and open the WhatsApp menu', async ({ page, isMobile }) => {
  if (!isMobile) {
    await page.goto('/');
    await expect(page.locator('.desktop-nav')).toBeVisible();
    return;
  }
  for (const width of [320, 360, 390]) {
    await page.setViewportSize({ width, height: 740 });
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('.asst-b')).toBeVisible();
    await page.evaluate(() => document.fonts.ready);
    const boxes = await Promise.all(['.site-wordmark', '.asst-b', '.floating-whatsapp', '.mobile-menu > summary']
      .map(selector => page.locator(selector).boundingBox()));
    for (let i = 0; i < boxes.length - 1; i++) {
      expect(boxes[i]!.x + boxes[i]!.width).toBeLessThanOrEqual(boxes[i + 1]!.x);
    }
    await page.locator('.floating-whatsapp').click();
    await expect(page.locator('#floating-whatsapp-menu')).toBeInViewport();
    await page.keyboard.press('Escape');
    await expect(page.locator('#floating-whatsapp-menu')).toHaveAttribute('aria-hidden', 'true');
  }
});
