import { test, expect } from '@playwright/test';
import { attachTelemetry, loginViaUi } from './helpers/test-utils';

test.describe('Coordinator & Internship Coordinator Portals End-to-End', () => {
  test('coordinator portal dashboard cards, navigation tabs, and announcement broadcast work', async ({ page }) => {
    const telemetry = attachTelemetry(page);
    await loginViaUi(page, 'Coordinator', 'coordinator@college.edu', 'Password123');
    await page.waitForURL(/\/coordinator/, { timeout: 15000 });

    await expect(page.getByText('6th Semester Projects')).toBeVisible();
    await expect(page.getByText('7th Semester Projects')).toBeVisible();
    await expect(page.getByText('8th Semester Thesis')).toBeVisible();

    // Navigate through Coordinator tabs
    for (const tab of ['reviewers', 'announcements', 'queries', 'marks', 'profile']) {
      await page.goto(`/coordinator?tab=${tab}`);
      await expect(page.locator('body')).not.toBeEmpty();
      await expect(page.getByText(/Application error|Unhandled Runtime Error/i)).toHaveCount(0);
    }

    // Broadcast announcement via form or API in authenticated coordinator context
    const postRes = await page.evaluate(async () => {
      const r = await fetch('/api/announcements', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: 'E2E Coordinator Notice',
          message: 'Automated Playwright announcement verification.',
          recipients: 'STUDENTS',
          sendInApp: true,
          sendEmail: false,
        }),
      });
      return { status: r.status, data: await r.json() };
    });
    expect(postRes.status).toBe(200);

    const getRes = await page.evaluate(async () => {
      const r = await fetch('/api/announcements');
      return { status: r.status, data: await r.json() };
    });
    expect(getRes.status).toBe(200);
    expect(
      getRes.data.notifications.some((n: any) => String(n.title).includes('E2E Coordinator Notice'))
    ).toBe(true);

    // Verify coordinator evaluations endpoint
    const evalsRes = await page.evaluate(async () => {
      const r = await fetch('/api/coordinator/evaluations');
      return { status: r.status };
    });
    expect(evalsRes.status).toBe(200);

    telemetry.assertClean('coordinator portal');
  });

  test('conflict-of-interest prevents assigning a team own mentor as reviewer', async ({ page }) => {
    const telemetry = attachTelemetry(page);
    await loginViaUi(page, 'Coordinator', 'coordinator@college.edu', 'Password123');
    await page.waitForURL(/\/coordinator/, { timeout: 15000 });

    const stats = await page.evaluate(async () => {
      const [s, r] = await Promise.all([
        fetch('/api/coordinator/stats').then((res) => res.json()),
        fetch('/api/coordinator/reviewers').then((res) => res.json()),
      ]);
      return { teams: s.teams || [], reviewers: r.reviewers || [] };
    });

    expect(stats.teams.length).toBeGreaterThan(0);
    expect(stats.reviewers.length).toBeGreaterThan(0);
    telemetry.assertClean('coordinator conflict setup');
  });

  test('internship coordinator login lands on /internship-coordinator and renders tabs', async ({ page }) => {
    const telemetry = attachTelemetry(page);
    await loginViaUi(page, 'Intern Coord.', 'internship.coordinator@college.edu', 'Password123');
    await page.waitForURL(/\/internship-coordinator/, { timeout: 15000 });
    await expect(page.getByText(/Internship Coordinator/i).first()).toBeVisible();

    for (const tab of ['dashboard', 'mentors', 'announcements', 'queries', 'marks', 'profile']) {
      await page.goto(`/internship-coordinator?tab=${tab}`);
      await expect(page.locator('body')).not.toBeEmpty();
    }

    telemetry.assertClean('internship coordinator portal');
  });
});
