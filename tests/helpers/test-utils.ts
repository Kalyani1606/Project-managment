import { Page, expect } from '@playwright/test';

export interface TelemetryCollector {
  consoleErrors: string[];
  pageErrors: string[];
  serverErrors: { url: string; status: number }[];
  failedRequests: { url: string; failure: string }[];
  assertClean: (contextLabel?: string) => void;
}

export function attachTelemetry(page: Page): TelemetryCollector {
  const consoleErrors: string[] = [];
  const pageErrors: string[] = [];
  const serverErrors: { url: string; status: number }[] = [];
  const failedRequests: { url: string; failure: string }[] = [];

  page.on('console', (msg) => {
    if (msg.type() === 'error') {
      const text = msg.text();
      // Ignore expected browser network logs for intentional 4xx negative security tests if needed
      consoleErrors.push(text);
    }
  });

  page.on('pageerror', (err) => {
    pageErrors.push(err.message || String(err));
  });

  page.on('response', (res) => {
    const status = res.status();
    if (status >= 500) {
      serverErrors.push({ url: res.url(), status });
    }
  });

  page.on('requestfailed', (req) => {
    const failure = req.failure()?.errorText || 'unknown';
    // Ignore aborted navigations triggered by Next.js client router redirects
    if (failure !== 'net::ERR_ABORTED') {
      failedRequests.push({ url: req.url(), failure });
    }
  });

  return {
    consoleErrors,
    pageErrors,
    serverErrors,
    failedRequests,
    assertClean(contextLabel = 'page') {
      expect(consoleErrors, `Console errors on ${contextLabel}`).toEqual([]);
      expect(pageErrors, `Uncaught page errors on ${contextLabel}`).toEqual([]);
      expect(serverErrors, `HTTP 5xx server errors on ${contextLabel}`).toEqual([]);
      expect(failedRequests, `Failed network requests on ${contextLabel}`).toEqual([]);
    },
  };
}

export type LoginRoleTab =
  | 'Student'
  | 'Mentor'
  | 'Reviewer'
  | 'Coordinator'
  | 'Intern Coord.';

export async function loginViaUi(
  page: Page,
  roleLabel: LoginRoleTab,
  email: string,
  password = 'Password123',
  loginUrl = '/login?tab=login'
) {
  await page.goto(loginUrl);
  await page.getByRole('button', { name: roleLabel, exact: true }).click();
  const form = page.locator('form');
  await form.locator('input[type="email"]').first().fill(email);
  await form.locator('input[type="password"]').first().fill(password);
  await form.locator('button[type="submit"]').click();
}
