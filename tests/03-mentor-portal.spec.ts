import { test, expect } from '@playwright/test';
import { attachTelemetry, loginViaUi } from './helpers/test-utils';

test.describe('Mentor Portal End-to-End', () => {
  test.beforeEach(async ({ page }) => {
    await loginViaUi(page, 'Mentor', 'kalyanivilas990@gcu.edu.in', 'Password123');
    await page.waitForURL(/\/mentor/, { timeout: 15000 });
  });

  test('mentor dashboard and profile load cleanly with assigned teams from DB', async ({ page }) => {
    const telemetry = attachTelemetry(page);
    await expect(page.getByText(/Mentor Portal/i).first()).toBeVisible();

    const teamsRes = await page.evaluate(async () => {
      const r = await fetch('/api/mentor/teams');
      return { status: r.status, data: await r.json() };
    });
    expect(teamsRes.status).toBe(200);
    expect(Array.isArray(teamsRes.data.assignedTeams)).toBe(true);
    expect(Array.isArray(teamsRes.data.allRequests)).toBe(true);

    // Visit mentor profile and tabs
    await page.goto('/mentor/profile');
    await expect(page.locator('body')).not.toBeEmpty();
    await page.goto('/mentor');
    await expect(page.locator('body')).not.toBeEmpty();

    telemetry.assertClean('mentor portal');
  });

  test('mentor is blocked from accessing coordinator and reviewer portals', async ({ page }) => {
    await page.goto('/coordinator');
    await page.waitForURL(/\/login/, { timeout: 10000 });

    await page.goto('/reviewer');
    await page.waitForURL(/\/login/, { timeout: 10000 });
  });
});
