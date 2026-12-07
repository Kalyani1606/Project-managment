import { test, expect } from '@playwright/test';
import { attachTelemetry, loginViaUi } from './helpers/test-utils';

test.describe('Authentication, Role Enforcement & API Security', () => {
  test('landing page loads and Demo Logins modal works', async ({ page }) => {
    const telemetry = attachTelemetry(page);
    await page.goto('/');
    await expect(page.getByText('Project Hub').first()).toBeVisible();
    await page.getByRole('button', { name: /Demo Logins/i }).click();
    await expect(page.getByText(/Dr\. Marcus Sterling/i)).toBeVisible();
    telemetry.assertClean('landing page');
    expect(telemetry.consoleErrors).toEqual([]);
  });

  test('valid coordinator credentials log directly into /coordinator (not /mentor)', async ({ page }) => {
    const telemetry = attachTelemetry(page);
    await loginViaUi(page, 'Coordinator', 'coordinator@college.edu', 'Password123');
    await page.waitForURL(/\/coordinator/, { timeout: 15000 });
    await expect(page).toHaveURL(/\/coordinator/);
    await expect(page.getByText('Coordinator Portal').first()).toBeVisible();
    telemetry.assertClean('coordinator login');
  });

  test('coordinator logging in from /login?tab=login&redirect=/mentor still lands on /coordinator', async ({ page }) => {
    const telemetry = attachTelemetry(page);
    await loginViaUi(
      page,
      'Coordinator',
      'coordinator@college.edu',
      'Password123',
      '/login?tab=login&redirect=%2Fmentor'
    );
    await page.waitForURL(/\/coordinator/, { timeout: 12000 });
    await expect(page).toHaveURL(/\/coordinator/);
    telemetry.assertClean('coordinator login with stale mentor redirect');
  });

  test('login strictly rejects TEACHER account when Coordinator tab is selected', async ({ page }) => {
    await loginViaUi(page, 'Coordinator', 'kalyanivilas990@gcu.edu.in', 'Password123');
    // Must stay on /login and display a role mismatch error rather than silently logging into /mentor
    await page.waitForTimeout(1500);
    await expect(page).toHaveURL(/\/login/);
    await expect(page.getByText(/This email is registered as a Faculty Mentor account/i)).toBeVisible();
  });

  test('login API rejects wrong selectedRole across all role combinations', async ({ request }) => {
    const cases = [
      { email: '24btice186@gcu.edu.in', selectedRole: 'MENTOR', label: 'student as mentor' },
      { email: '24btice186@gcu.edu.in', selectedRole: 'COORDINATOR', label: 'student as coordinator' },
      { email: 'kalyanivilas990@gcu.edu.in', selectedRole: 'COORDINATOR', label: 'teacher as coordinator' },
      { email: 'kalyanivilas990@gcu.edu.in', selectedRole: 'STUDENT', label: 'teacher as student' },
      { email: 'coordinator@college.edu', selectedRole: 'MENTOR', label: 'coordinator as mentor' },
      { email: 'coordinator@college.edu', selectedRole: 'STUDENT', label: 'coordinator as student' },
      { email: '455btit@gcu.edu.in', selectedRole: 'COORDINATOR', label: 'reviewer as coordinator' },
    ];

    for (const c of cases) {
      const res = await request.post('/api/auth/login', {
        data: { email: c.email, password: 'Password123', selectedRole: c.selectedRole },
      });
      expect(res.status(), `Expected 400 rejection for ${c.label}`).toBe(400);
    }
  });

  test('unauthenticated requests cannot mutate coordinator/protected endpoints or leak sensitive stats', async ({ request }) => {
    const statsRes = await request.get('/api/coordinator/stats');
    expect(statsRes.status(), 'Unauthenticated GET /api/coordinator/stats should be rejected').toBe(401);

    const assignMentorRes = await request.post('/api/coordinator/mentors/assign', {
      data: { teamName: 'InnovateX', mentorEmail: 'kalyanivilas990@gcu.edu.in' },
    });
    expect(assignMentorRes.status(), 'Unauthenticated mentor assign should be rejected').toBe(401);

    const assignReviewerRes = await request.post('/api/coordinator/reviewers/assign', {
      data: { teamId: 'fake', reviewerId: 'fake' },
    });
    expect(assignReviewerRes.status(), 'Unauthenticated reviewer assign should be rejected').toBe(401);

    const announcementPost = await request.post('/api/announcements', {
      data: { title: 'Unauthorized Test', message: 'Should fail' },
    });
    expect(announcementPost.status(), 'Unauthenticated announcement broadcast should be rejected').toBe(401);

    const profileRes = await request.get('/api/profile');
    expect(profileRes.status()).toBe(401);

    const teamsRes = await request.get('/api/teams');
    expect(teamsRes.status()).toBe(401);
  });

  test('student role cannot call coordinator or mentor privileged APIs', async ({ request }) => {
    const loginRes = await request.post('/api/auth/login', {
      data: { email: '24btice186@gcu.edu.in', password: 'Password123', selectedRole: 'STUDENT' },
    });
    expect(loginRes.status()).toBe(200);
    const { sessionToken } = await loginRes.json();

    const headers = { 'x-tab-auth-token': sessionToken };
    const statsRes = await request.get('/api/coordinator/stats', { headers });
    expect([401, 403]).toContain(statsRes.status());

    const assignMentorRes = await request.post('/api/coordinator/mentors/assign', {
      headers,
      data: { teamName: 'InnovateX', mentorEmail: 'kalyanivilas990@gcu.edu.in' },
    });
    expect([401, 403]).toContain(assignMentorRes.status());

    const mentorTeamsRes = await request.get('/api/mentor/teams', { headers });
    expect([401, 403]).toContain(mentorTeamsRes.status());
  });

  test('registration send-otp validates inputs and rejects existing accounts', async ({ request }) => {
    const badEmailRes = await request.post('/api/auth/register/send-otp', {
      data: {
        role: 'STUDENT',
        name: 'Test Student',
        collegeEmail: 'invalid-email',
        mobileNumber: '9876543210',
        rollNumber: '24TEST001',
        semester: 6,
      },
    });
    expect(badEmailRes.status()).toBe(400);

    const dupRes = await request.post('/api/auth/register/send-otp', {
      data: {
        role: 'STUDENT',
        name: 'Kalyani',
        collegeEmail: '24btice186@gcu.edu.in',
        mobileNumber: '9876543210',
        rollNumber: '24BTCE186',
        semester: 6,
      },
    });
    expect(dupRes.status()).toBe(409);
  });

  test('logout clears portal session cleanly', async ({ page }) => {
    const telemetry = attachTelemetry(page);
    await loginViaUi(page, 'Student', '24btice186@gcu.edu.in', 'Password123');
    await page.waitForURL(/\/student/, { timeout: 15000 });
    await page.getByRole('button', { name: /Logout/i }).first().click();
    await page.waitForURL(/^http:\/\/[^/]+\/$/, { timeout: 15000 });
    telemetry.assertClean('logout');
  });
});
