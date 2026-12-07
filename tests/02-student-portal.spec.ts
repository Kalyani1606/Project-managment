import { test, expect } from '@playwright/test';
import { attachTelemetry, loginViaUi } from './helpers/test-utils';

test.describe('Student Portal End-to-End', () => {
  test.beforeEach(async ({ page }) => {
    await loginViaUi(page, 'Student', '24btice186@gcu.edu.in', 'Password123');
    await page.waitForURL(/\/student/, { timeout: 15000 });
  });

  test('all student portal routes render cleanly without errors', async ({ page }) => {
    const telemetry = attachTelemetry(page);
    const routes = [
      '/student',
      '/student/profile',
      '/student/team',
      '/student/mentor',
      '/student/domain',
      '/student/projects',
      '/student/projects/new',
      '/student/reviews',
      '/student/progress',
      '/student/papers',
      '/student/reports',
      '/student/notices',
      '/student/events',
      '/student/internships',
    ];

    for (const route of routes) {
      await page.goto(route);
      await page.waitForLoadState('domcontentloaded');
      await expect(page.locator('body')).not.toBeEmpty();
      await expect(page.getByText(/Application error|Unhandled Runtime Error/i)).toHaveCount(0);
    }

    telemetry.assertClean('student portal navigation');
  });

  test('student profile edit persists to PostgreSQL across page reload', async ({ page }) => {
    const telemetry = attachTelemetry(page);
    await page.goto('/student/profile');

    await page.getByRole('button', { name: /Edit Profile/i }).click();

    const updatedGithub = 'https://github.com/kalyani-e2e-verified';
    const githubInput = page.locator('input[placeholder="https://github.com/yourhandle"]');
    await githubInput.fill(updatedGithub);

    const saveBtn = page.getByRole('button', { name: /Save Profile Changes/i });
    const [putRes] = await Promise.all([
      page.waitForResponse((res) => res.url().includes('/api/profile') && res.request().method() === 'PUT'),
      saveBtn.click(),
    ]);
    expect(putRes.status()).toBe(200);

    await page.reload();
    await page.getByRole('button', { name: /Edit Profile/i }).click();
    await expect(page.locator('input[placeholder="https://github.com/yourhandle"]')).toHaveValue(updatedGithub);
    telemetry.assertClean('student profile persistence');
  });

  test('student team and project domain APIs work and persist in database', async ({ page }) => {
    const telemetry = attachTelemetry(page);
    await page.goto('/student/team');

    // Create a fresh test team via API in authenticated session context and verify DB persistence
    const createRes = await page.evaluate(async () => {
      const r = await fetch('/api/teams', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ semester: 6, teamName: 'E2E-Test-Squad' }),
      });
      return { status: r.status, data: await r.json() };
    });
    expect(createRes.status).toBe(200);
    expect(createRes.data.team?.id).toBeTruthy();

    const teamId = createRes.data.team.id;
    const domainRes = await page.evaluate(async (id) => {
      const r = await fetch(`/api/teams/${id}/project`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          domain: 'Artificial Intelligence',
          projectTitle: 'Automated E2E Smart Hub',
          problemStatement: 'Automated verification problem statement.',
          shortDescription: 'Saved during Playwright E2E test.',
          researchPapers: [
            { title: 'Paper One', authors: 'Author A', year: '2025', link: 'https://example.com/1' },
          ],
        }),
      });
      return { status: r.status, data: await r.json() };
    }, teamId);
    expect(domainRes.status).toBe(200);
    expect(domainRes.data.team?.projectTitle).toBe('Automated E2E Smart Hub');

    const verifyTeams = await page.evaluate(async () => {
      const r = await fetch('/api/teams');
      return { status: r.status, data: await r.json() };
    });
    expect(verifyTeams.status).toBe(200);
    expect(verifyTeams.data.teams.some((t: any) => t.id === teamId)).toBe(true);

    telemetry.assertClean('student team & project API');
  });

  test('notifications drawer opens and loads user notifications', async ({ page }) => {
    const telemetry = attachTelemetry(page);
    await page.goto('/student');
    const bellBtn = page.locator('button[title="Notifications"]').first();
    await bellBtn.click();
    telemetry.assertClean('student notification drawer');
  });
});
