import { test, expect } from '@playwright/test';
import { attachTelemetry, loginViaUi } from './helpers/test-utils';

test.describe('Reviewer Portal End-to-End', () => {
  test.beforeEach(async ({ page }) => {
    await loginViaUi(page, 'Reviewer', '455btit@gcu.edu.in', 'Password123');
    await page.waitForURL(/\/reviewer/, { timeout: 15000 });
  });

  test('reviewer dashboard, evaluate tabs, profile, and APIs work cleanly', async ({ page }) => {
    const telemetry = attachTelemetry(page);
    await expect(page.getByText(/Reviewer Portal/i).first()).toBeVisible();

    const [dashRes, assignRes, histRes, profRes] = await page.evaluate(async () => {
      const urls = [
        '/api/reviewer/dashboard',
        '/api/reviewer/assignments',
        '/api/reviewer/history',
        '/api/reviewer/profile',
      ];
      return Promise.all(urls.map((u) => fetch(u).then((r) => ({ url: u, status: r.status }))));
    });

    for (const r of [dashRes, assignRes, histRes, profRes]) {
      expect(r.status, `Expected 200 on ${r.url}`).toBe(200);
    }

    for (const tab of ['dashboard', 'evaluate', 'internships', 'profile']) {
      await page.goto(`/reviewer?tab=${tab}`);
      await expect(page.locator('body')).not.toBeEmpty();
      await expect(page.getByText(/Application error|Unhandled Runtime Error/i)).toHaveCount(0);
    }

    await page.goto('/reviewer/profile');
    await expect(page.locator('body')).not.toBeEmpty();

    telemetry.assertClean('reviewer portal');
  });

  test('reviewer evaluation detail page renders for assigned project', async ({ page }) => {
    const telemetry = attachTelemetry(page);
    const assignments = await page.evaluate(async () => {
      const r = await fetch('/api/reviewer/assignments');
      return r.json();
    });

    const firstId = assignments?.assignments?.[0]?.id;
    if (firstId) {
      await page.goto(`/reviewer/project/${firstId}`);
      await expect(page.locator('body')).not.toBeEmpty();
      await expect(page.getByText(/Application error|Unhandled Runtime Error/i)).toHaveCount(0);
    }

    telemetry.assertClean('reviewer evaluation detail');
  });
});
