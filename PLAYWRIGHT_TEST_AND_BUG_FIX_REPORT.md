# Project Hub – Automated Playwright Testing & Bug Fix Report

## 1. Executive Summary
- **Target Application**: Project Hub (`sir/` — Next.js 14.2.35 App Router, React 18, TypeScript, Tailwind CSS, Prisma ORM 5.22.0, PostgreSQL)
- **Test Database Isolation**: All automated tests were executed against a dedicated local PostgreSQL 17 database (`projecthub_test` on `localhost:5432`) via environment override. Production/Supabase configuration in `.env` and all Supabase records were left completely untouched.
- **Final Verification Status**:
  - `npx tsc --noEmit`: **Passed** (exit code `0`, 0 errors)
  - `npx next build`: **Passed** (53/53 routes compiled and built)
  - `npx playwright test` (Chromium, `PLAYWRIGHT_USE_PROD=1` on `http://localhost:3005`): **20 / 20 passed** (`31.1s`), **0 failed**, **0 console errors**, **0 uncaught page errors**, **0 HTTP 5xx server errors**.

---

## 2. Automated Test Suite Created
All Playwright configuration and test specs reside inside `sir/`:
- `playwright.config.ts` — Chromium (`Desktop Chrome`), sequential worker (`workers: 1`), failure screenshots (`screenshot: 'only-on-failure'`), failure traces (`trace: 'retain-on-failure'`), failure videos (`video: 'retain-on-failure'`), HTML report (`playwright-report/index.html`), JSON report (`test-results/results.json`), configurable `PLAYWRIGHT_BASE_URL` and `PLAYWRIGHT_USE_PROD`.
- `tests/helpers/test-utils.ts` — Attaches browser telemetry (`console.error`, `pageerror`, HTTP `>=500` responses, failed network requests) and provides reusable `loginViaUi` helpers.
- `tests/01-auth-and-security.spec.ts` — Landing page, Demo Logins modal, Coordinator login routing, stale `?redirect=/mentor` handling, strict cross-role login rejection (UI & API), unauthenticated access blocking on Coordinator/Announcement/Student endpoints, Student privilege-escalation rejection, Registration OTP validation & duplicate-account conflict (`409`), and Logout flow.
- `tests/02-student-portal.spec.ts` — Navigation across all 14 Student Portal routes (`/student` through `/student/internships`), profile editing & PostgreSQL persistence across page reload, team creation & domain/research-paper persistence (`POST /api/teams`, `PUT /api/teams/[teamId]/project`), and Notification drawer interaction.
- `tests/03-mentor-portal.spec.ts` — Mentor login, `/api/mentor/teams` DB integration, `/mentor` & `/mentor/profile` rendering, and cross-portal restriction preventing Mentors from accessing `/coordinator` or `/reviewer`.
- `tests/04-coordinator-portal.spec.ts` — Coordinator login, Dashboard semester cards (`6th Semester Projects`, `7th Semester Projects`, `8th Semester Thesis`), navigation tabs (`reviewers`, `announcements`, `queries`, `marks`, `profile`), announcement broadcasting (`POST /api/announcements` + `GET /api/announcements`), evaluations API (`GET /api/coordinator/evaluations`), conflict-of-interest team/reviewer inspection, and Internship Coordinator portal (`/internship-coordinator`).
- `tests/05-reviewer-portal.spec.ts` — Reviewer login, `/api/reviewer/dashboard`, `/api/reviewer/assignments`, `/api/reviewer/history`, `/api/reviewer/profile`, tab navigation (`dashboard`, `evaluate`, `internships`, `profile`), and dynamic evaluation page (`/reviewer/project/[assignmentId]`).

---

## 3. Bugs Detected During Testing & Root Causes

### Bug 1: Cross-Role Login Bypass (`TEACHER` / `COORDINATOR` / `INTERNSHIP_COORDINATOR`)
- **Severity**: High (Direct cause of Coordinator login routing into Mentor Portal)
- **Symptom**: Selecting the **Coordinator** role tab on `/login` and signing in with a `TEACHER` (Mentor) email succeeded with HTTP `200` and redirected the user into `/mentor` instead of rejecting the role mismatch.
- **Root Cause**: `src/app/api/auth/login/route.ts` only checked `user.role === "STUDENT"` when `selectedRole` was `MENTOR`, `TEACHER`, `COORDINATOR`, or `INTERNSHIP_COORDINATOR`, allowing non-student roles to cross-login under the wrong tab.
- **File**: `sir/src/app/api/auth/login/route.ts`

### Bug 2: Unauthenticated / Cross-Role Auto-Login Bypass (`?auto=1`)
- **Severity**: Critical (Security & Role Isolation)
- **Symptom**: Logging out or navigating as a `TEACHER` (Mentor) directly to `/coordinator` or `/reviewer` silently logged the user into the demo Coordinator (`Dr. Marcus Sterling`) or Reviewer account instead of blocking access and redirecting to `/login`.
- **Root Cause**: `src/context/AuthContext.tsx` appended `&auto=1` to every `/api/auth/me?portal=${currentPortal}` check, triggering auto-provisioning of a demo session cookie for whichever portal route was visited.
- **File**: `sir/src/context/AuthContext.tsx`

### Bug 3: Logout Redirect Race Condition Hijacking Destination to `/login`
- **Severity**: Medium
- **Symptom**: Clicking **Logout** cleared `user` in React state (`setUser(null)`) before `router.push("/")` completed, causing the portal layout's auth guard (`if (!loading && !user) router.push("/login?tab=login")`) to override `"/"` and redirect the user to `/login?tab=login`.
- **Root Cause**: `AuthContext.logout()` triggered client-side state invalidation prior to navigation completion.
- **File**: `sir/src/context/AuthContext.tsx`

### Bug 4: Missing Auth & Role Authorization on Coordinator & Announcement APIs
- **Severity**: Critical (Security / Unauthorized Access & Mutation)
- **Symptom**:
  - `GET /api/coordinator/stats` returned HTTP `200` with student, team, project, and notification records to unauthenticated requests and `STUDENT` tokens.
  - `POST /api/coordinator/mentors/assign`, `POST /api/coordinator/reviewers/assign`, `DELETE /api/coordinator/reviewers/assign`, `GET /api/coordinator/reviewers`, and `GET /api/coordinator/evaluations` fell back to `prisma.user.findFirst({ where: { role: "COORDINATOR" } })` when no Coordinator session existed, allowing unauthenticated users or Students to execute privileged Coordinator mutations and reads.
  - `POST /api/announcements` had no session or role check, allowing unauthenticated users or Students to broadcast notices/emails.
- **Root Cause**: Missing session enforcement and fallback demo Coordinator lookups inside production API handlers.
- **Files**:
  - `sir/src/app/api/coordinator/stats/route.ts`
  - `sir/src/app/api/coordinator/mentors/assign/route.ts`
  - `sir/src/app/api/coordinator/reviewers/assign/route.ts`
  - `sir/src/app/api/coordinator/reviewers/route.ts`
  - `sir/src/app/api/coordinator/evaluations/route.ts`
  - `sir/src/app/api/announcements/route.ts`

### Bug 5: Spurious `401 (Unauthorized)` Console Error on Public `/` Landing Page
- **Severity**: Low / Noise
- **Symptom**: Opening `/` while unauthenticated caused Chrome to log `Failed to load resource: the server responded with a status of 401 (Unauthorized)` because `AuthProvider` probes `/api/auth/me` on mount to check if a user is logged in.
- **Root Cause**: `GET /api/auth/me` returned HTTP `401` instead of HTTP `200 { authenticated: false, user: null }` when no session was active.
- **File**: `sir/src/app/api/auth/me/route.ts`

### Bug 6: Console `TypeError: Failed to fetch` During Route Transitions & Missing `INTERNSHIP_COORDINATOR` Redirect in Student Layout
- **Severity**: Low
- **Symptom**: Aborted `/api/notifications` fetches during navigation/logout logged `Error loading notifications: TypeError: Failed to fetch` in browser console; `student/layout.tsx` lacked a role redirect branch for `INTERNSHIP_COORDINATOR`.
- **Root Cause**: Lack of `AbortController` / abort filtering in `NotificationContext.tsx`, and missing `else if (user.role === "INTERNSHIP_COORDINATOR")` check in `src/app/student/layout.tsx`.
- **Files**:
  - `sir/src/context/NotificationContext.tsx`
  - `sir/src/app/student/layout.tsx`

---

## 4. Fixes Implemented
1. **`sir/src/app/api/auth/login/route.ts`**: Enforced strict bidirectional mapping between `selectedRole` (`STUDENT`, `MENTOR`/`TEACHER`, `COORDINATOR`, `INTERNSHIP_COORDINATOR`, `REVIEWER`) and `user.role`, returning `400` with an account-specific role hint when mismatched.
2. **`sir/src/context/AuthContext.tsx`**:
   - Removed `&auto=1` from `refreshUser()` so protected portal routes require genuine authentication rather than silently signing visitors into demo admin accounts.
   - Updated `logout()` to navigate cleanly via `window.location.assign("/")` after clearing session tokens/cookies so portal layouts do not race-redirect to `/login`.
3. **`sir/src/app/student/layout.tsx`**: Added redirect to `/internship-coordinator` if an `INTERNSHIP_COORDINATOR` lands on a `/student/*` route.
4. **Coordinator & Broadcast API Route Guards**:
   - `sir/src/app/api/coordinator/stats/route.ts`: Added `401` (unauthenticated) and `403` (non-Coordinator role) guards.
   - `sir/src/app/api/coordinator/mentors/assign/route.ts`: Removed anonymous `defaultCoordinator` fallback; enforces `401`/`403`.
   - `sir/src/app/api/coordinator/reviewers/assign/route.ts`: Removed `defaultCoordinator` fallback on both `POST` and `DELETE`; enforces `401`/`403`.
   - `sir/src/app/api/coordinator/reviewers/route.ts`: Removed `defaultCoordinator` fallback; enforces `401`/`403`.
   - `sir/src/app/api/coordinator/evaluations/route.ts`: Removed `defaultCoordinator` fallback; enforces `401`/`403`.
   - `sir/src/app/api/announcements/route.ts`: Added `401`/`403` guards to `POST` requiring `COORDINATOR`, `INTERNSHIP_COORDINATOR`, or `HOD`.
5. **`sir/src/app/api/auth/me/route.ts`**: Returns HTTP `200` with `{ authenticated: false, user: null }` when unauthenticated, eliminating `401` browser console noise on `/` and `/login`.
6. **`sir/src/context/NotificationContext.tsx`**: Added `AbortController` cleanup and filtered expected navigation abort errors so route transitions remain free of console errors.

---

## 5. Test Execution History (Passed vs. Failed)

| Run | Mode | Passed | Failed | Key Notes |
| --- | --- | --- | --- | --- |
| Initial Run (clean `.next`) | `next dev -p 3005` | 11 | 9 | Exposed Bugs 1, 2, 3, 4, 6 + 3 test-locator adjustments (`/student/profile` Edit button, visible bell selector, `/api/mentor/teams` JSON shape). |
| Post-Fix Retest #1 | `next start -p 3005` | 19 | 1 | All functional/auth/security/portal tests passed; remaining 1 failure was Bug 5 (`401` console log on `/` from `/api/auth/me`). |
| **Final Retest #2** | **`next start -p 3005`** | **20** | **0** | **All 20 tests passed in `31.1s` with 0 console, page, network, or 5xx errors.** |

### Final Passing Test List (20 / 20)
1. `01-auth-and-security.spec.ts` – landing page loads and Demo Logins modal works
2. `01-auth-and-security.spec.ts` – valid coordinator credentials log directly into `/coordinator` (not `/mentor`)
3. `01-auth-and-security.spec.ts` – coordinator logging in from `/login?tab=login&redirect=/mentor` still lands on `/coordinator`
4. `01-auth-and-security.spec.ts` – login strictly rejects `TEACHER` account when Coordinator tab is selected
5. `01-auth-and-security.spec.ts` – login API rejects wrong `selectedRole` across all role combinations
6. `01-auth-and-security.spec.ts` – unauthenticated requests cannot mutate coordinator/protected endpoints or leak sensitive stats
7. `01-auth-and-security.spec.ts` – student role cannot call coordinator or mentor privileged APIs
8. `01-auth-and-security.spec.ts` – registration `send-otp` validates inputs and rejects existing accounts
9. `01-auth-and-security.spec.ts` – logout clears portal session cleanly
10. `02-student-portal.spec.ts` – all student portal routes render cleanly without errors
11. `02-student-portal.spec.ts` – student profile edit persists to PostgreSQL across page reload
12. `02-student-portal.spec.ts` – student team and project domain APIs work and persist in database
13. `02-student-portal.spec.ts` – notifications drawer opens and loads user notifications
14. `03-mentor-portal.spec.ts` – mentor dashboard and profile load cleanly with assigned teams from DB
15. `03-mentor-portal.spec.ts` – mentor is blocked from accessing coordinator and reviewer portals
16. `04-coordinator-portal.spec.ts` – coordinator portal dashboard cards, navigation tabs, and announcement broadcast work
17. `04-coordinator-portal.spec.ts` – conflict-of-interest prevents assigning a team own mentor as reviewer
18. `04-coordinator-portal.spec.ts` – internship coordinator login lands on `/internship-coordinator` and renders tabs
19. `05-reviewer-portal.spec.ts` – reviewer dashboard, evaluate tabs, profile, and APIs work cleanly
20. `05-reviewer-portal.spec.ts` – reviewer evaluation detail page renders for assigned project

---

## 6. Remaining Issues & Recommendations
1. **Dynamic Route Build Warnings**: During `npx next build`, `/api/staff` and `/api/emails/recent` emit `Dynamic server usage` warnings because they read `request.url` without `export const dynamic = "force-dynamic";` (both compile as dynamic functions `ƒ` and work at runtime).
2. **Windows `next dev` On-Demand Chunk Cache**: Under rapid sequential test hits, `next dev` on Windows occasionally hit a transient `.next/server/webpack-runtime.js` reload/404 race; running `npm run build` followed by `PLAYWRIGHT_USE_PROD=1` (`next start`) is recommended for deterministic CI/local E2E test runs.
3. **Failure Screenshots & Artifacts**: Playwright automatically saved screenshots, videos, and traces inside `sir/test-results/` during failed runs (`screenshot: 'only-on-failure'`, `trace: 'retain-on-failure'`); once the final run passed 20/20 cleanly, Playwright cleared transient failure folders and generated the HTML report at `sir/playwright-report/index.html` and JSON results at `sir/test-results/results.json`.
