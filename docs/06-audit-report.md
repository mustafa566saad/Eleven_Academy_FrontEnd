# Eleven Academy Frontend — 4-Pillar Security, Functionality, Business Logic & Performance Audit

> **Reviewed Target:** `d:\projects\Eleven_Academy_Front_End`  
> **Reviewed Git Revision:** `b5de8df` (`main`, clean tracked worktree; source code left 100% read-only)  
> **Audit Methodology:** `security-audit` (Guidance Mode — source-grounded boundary & result verification), `code-review-and-quality` (5-axis review), `performance-optimization`, and full contract verification against OpenAPI 3.0.4 (`swagger.json`, 177 endpoints)  
> **Execution Policy:** Read-only static & compiled-artifact inspection; zero live probing of `elevenacademy.runasp.net`

---

## Executive Posture Summary

| Audit Pillar | Confirmed Findings | Key Takeaway |
|---|---|---|
| **1. Security & Trust Boundaries** | **3 Confirmed** (`2 Medium`, `1 Low`), **2 Needs Validation**, **7 Hardening Notes** | Zero DOM XSS sinks (`dangerouslySetInnerHTML`/`eval`) and strong React 19 + `next/image` defaults, **but** `QueryClient` retains authenticated portal records across logout/re-login (`SEC-01`), Next.js proxies credentials/JWTs over cleartext `http://` across WAN (`SEC-02`), and secondary tabs stay authenticated post-logout (`SEC-03`). |
| **2. Functionality & UX Flows** | **3 P0/P1 Blockers**, **8 P2 Issues**, **3 P3 Polish Gaps** | Tailwind v4 CSS cascade bug shifts the desktop sidebar off-screen in Arabic RTL (`FUN-01`); 4 already-written endpoints (`createAdminEnrollment`, `refundPayment`, `createAdminPricingPlan`, `updateAdminUserRoles`) are unwired in UI (`FUN-02`); 17 of 22 paginated list views hardcode `page = 1` (`FUN-05`); 4 of 6 file uploads skip `files.ts` validation (`FUN-07`). |
| **3. Business Logic & API Contracts** | **107 / 177 Swagger Endpoints Matched (0 path/verb mismatches)**, **9 Logic Defects** | `.NET` timestamps without `"Z"` parse as browser local time and shift assignment due dates by 2–3h per edit (`BIZ-01`); re-grading wipes existing instructor feedback (`BIZ-02`); expired reset-password token errors are swallowed (`BIZ-03`); bilingual course/instructor creation copies Arabic text into English (`BIZ-05`); 70 backend endpoints (Admin `PUT` edits, Rubrics CRUD, Packages CRUD, Recordings) remain unwired (`BIZ-08`, `BIZ-09`). |
| **4. Performance & Core Web Vitals** | **9 Quantified Bottlenecks** (`PERF-01` → `PERF-09`) | `public/logos/` contains `16.2 MB` of uncompressed PNG/JPG files including a `5.29 MB` PNG used as the `80×80` `priority` Hero LCP emblem (`PERF-01`); `SpotlightCard` triggers 60–144Hz React `useState` re-renders on `mousemove` (`PERF-02`); portal `F5` reload fires unauthenticated `GET -> 401 -> refresh -> GET` double round-trips (`PERF-03`); full `26.2 KB` `ar.json` is serialized into every public SSR page (`PERF-04`). |

---

## Pillar 1 — Security Audit (`security-audit` Methodology)

### 1.1 Confirmed Security Findings

| ID | Severity | Title | Crossed Boundary | Concrete Observed Result |
|---|---|---|---|---|
| **SEC-01** | **Medium** | Cross-User Authenticated Data Disclosure via Unpurged `QueryClient` Cache | Client session isolation (`User A` → `User B` on shared browser tab, including `Admin` → `Student`) | Within `staleTime: 60s` (and up to `gcTime: 5m`) after User A logs out, User B logging into the same tab sees User A's cached enrollments, payments, evaluations, notifications, and even `/admin/*` financial/PII tables with zero or failed (`403`) network requests. |
| **SEC-02** | **Medium** | Cleartext HTTP Upstream Proxy & Mixed-Content Bypass Over Public WAN | Browser `https://` origin → cleartext `http://elevenacademy.runasp.net/api/v1/:path*` upstream hop | Next.js `rewrites()` and SSR `fetch` forward login passwords, `Authorization: Bearer` tokens, rotating `refreshToken`s, and student PII in unencrypted TCP port 80 HTTP while presenting a valid HTTPS padlock to the browser. |
| **SEC-03** | **Low** | Incomplete Multi-Tab Logout & Missing `!refreshToken` Expiry Callback | Same-origin multi-tab post-logout session termination | Logging out in Tab 1 leaves Tab 2 holding a live `inMemoryAccessToken` for up to 15 minutes and never redirects Tab 2 to `/login` even after `401` errors begin. |

---

#### [SEC-01] Cross-User Authenticated Data Disclosure via Unpurged TanStack Query (`QueryClient`) Cache (`Medium`)
- **Lower-trust principal:** A subsequent user on the same browser tab (e.g., `Student` User B on a shared Gleem Campus studio workstation or shared family computer after `Student` or `Admin` User A signs out).
- **Accepted input / action:** User A clicks **Logout** (`src/app/[locale]/(portal)/layout.tsx:248`) or expires (`src/lib/auth/auth-context.tsx:61-64`); User B signs in (`src/app/[locale]/(auth)/login/page.tsx:42-49`) and opens `/student/*` or navigates directly to `/admin/*` or `/instructor/*`.
- **Intended control:** `AuthProvider.logout()` (`src/lib/auth/auth-context.tsx:118-135`) and `setSessionExpiredHandler` (`lines 61-64`) are intended to purge all authenticated client state on session end.
- **Crossed trust boundary:** Cross-principal client memory cache (`User A` → `User B`, including cross-role `Admin`/`Instructor` → `Student`).
- **Affected principal / resource:** User A's cached enrollments, tuition balances, payment history, rubric evaluations, notifications, instructor submission rosters, and admin dashboards/overdue student PII/audit logs.
- **Source trace (`entrypoint → propagation → sink`):**
  1. `src/app/[locale]/layout.tsx:85` mounts `<AppProviders>` above `(public)`, `(auth)`, and `(portal)`.
  2. `src/components/providers/app-providers.tsx:10-29` creates a singleton `QueryClient` (`staleTime: 60_000`, `gcTime: 300_000`) that survives soft `router.replace("/login")` transitions.
  3. `src/lib/api/query-keys.ts:14-63` (plus inline keys in `src/app/[locale]/(portal)/admin/page.tsx:26,31,36`, `admin/cms/page.tsx:53,58,63,68`, `admin/announcements/page.tsx:33`) omits `user.id` from every key.
  4. `src/lib/auth/auth-context.tsx:61-64,98-135` (`logout`, `login`, `register`, `setSessionExpiredHandler`) never calls `queryClient.clear()`.
  5. `src/app/[locale]/(portal)/layout.tsx:274` renders `{children}` without route-level role checks, allowing `Student` User B to visit `/ar/admin` where `admin/page.tsx:25-40,201` renders cached `Admin` User A `query.data` (even after background refetch fails with `403`, because `!query.isError` is not checked).
- **Smallest effective source fix:**
  - Call `const queryClient = useQueryClient()` inside `AuthProvider` (`src/lib/auth/auth-context.tsx`) and invoke `queryClient.clear()` in `logout()` (`finally`), `setSessionExpiredHandler`, `login()`, and `register()`.
  - Include `userId` (and `locale`) in `queryKeys.student.*`, `queryKeys.instructor.*`, and `queryKeys.admin.*` (`src/lib/api/query-keys.ts:14-63`), and clear `eleven_recent_instructor_cohorts` inside `tokenStore.clearSession()` (`src/lib/auth/token-store.ts:72-75`).

---

#### [SEC-02] Cleartext HTTP Upstream Proxy & Browser Mixed-Content Bypass Across Public WAN (`Medium`)
- **Lower-trust principal:** Passive network observer or active on-path MITM between the Next.js server host and `elevenacademy.runasp.net`.
- **Accepted input / action:** Any user or admin authenticating (`/Auth/login`, `/Auth/register`, `/Auth/reset-password`, `/Auth/refresh`) or performing portal operations over HTTPS to the Next.js frontend.
- **Intended control:** End-to-end TLS encryption and browser Mixed-Content blocking.
- **Crossed trust boundary:** Encrypted browser-to-Next.js HTTPS connection → cleartext `http://elevenacademy.runasp.net/api/v1/:path*` public Internet hop.
- **Affected principal / resource:** All user/admin passwords, `Authorization: Bearer` access tokens, rotating refresh tokens, and student/financial PII.
- **Source trace (`entrypoint → propagation → sink`):**
  1. `src/lib/api/client.ts:13-20` routes browser requests to `${window.location.origin}/api/v1` explicitly `"to avoid CORS and HTTPS->HTTP mixed-content blocks"`.
  2. `next.config.ts:8-19` defaults `backendBase` to `"http://elevenacademy.runasp.net"` and proxies `/api/v1/:path*` over cleartext HTTP; `src/lib/api/client.ts:5-11` uses the same `http://` default for SSR fetches; `next.config.ts:23-27` permits `protocol: "http"` for `elevenacademy.runasp.net` images.
- **Smallest effective source fix:**
  - Enable valid TLS (`https://`) on the `.NET 10` API host, update `next.config.ts:11`, `src/lib/api/client.ts:8`, and `.env.example:5` to `https://`, remove `protocol: "http"` for `elevenacademy.runasp.net` in `next.config.ts:23-27`, and fail fast in `NODE_ENV === "production"` if `backendBase` uses `http:` on a non-loopback host.

---

#### [SEC-03] Incomplete Multi-Tab Logout & Missing `!refreshToken` Expiry Callback (`Low`)
- **Lower-trust principal:** Subsequent user with physical access to an open secondary browser tab after User A logged out in Tab 1.
- **Accepted input / action:** Viewing or interacting with Tab 2 after Tab 1 runs `logout()`.
- **Intended control:** Origin-wide session termination and automatic `/login` redirect on missing/expired credentials.
- **Crossed trust boundary:** Cross-tab session termination boundary.
- **Affected principal / resource:** Tab 2's live `inMemoryAccessToken` (valid up to 15 min) and indefinitely rendered portal DOM/cache.
- **Source trace (`entrypoint → propagation → sink`):**
  1. `src/lib/auth/auth-context.tsx:118-135` clears `localStorage` (`eleven_refresh_token`) and Tab 1's module variable `inMemoryAccessToken` (`src/lib/auth/token-store.ts:7,68`), but `auth-context.tsx` has no `window.addEventListener("storage", ...)` listener.
  2. When Tab 2's `inMemoryAccessToken` expires and receives `401` (`src/lib/api/client.ts:163-168`), `refreshAccessToken()` hits `if (!refreshToken) { tokenStore.clearSession(); return null; }` (`src/lib/api/client.ts:71-74`) — **skipping `onSessionExpiredCallback?.()`** (only called at `line 89`). Tab 2 never redirects to `/login`.
- **Smallest effective source fix:**
  - Call `onSessionExpiredCallback?.()` at `src/lib/api/client.ts:72` when `!refreshToken`, and listen to `storage` events for `eleven_refresh_token` removal in `src/lib/auth/auth-context.tsx:60-96` to immediately purge memory tokens, clear `QueryClient`, and redirect sibling tabs to `/login`.

---

### 1.2 Needs-Validation Leads (External `.NET 10` Backend / Hosting Dependencies)

> Per `security-audit` rules, `NEEDS VALIDATION` items carry **no severity** until the external backend/deployment control is verified.

| ID | Lead Title | Frontend Source Trace | External Blocker | Safe Owner-Observed Check & Frontend Mitigation |
|---|---|---|---|---|
| **NV-01** | Same-Origin `/api/v1/files/:path*` Proxy + Unvalidated Upload Forms → Stored XSS / `localStorage` Refresh-Token Theft Risk | `validateDocumentUpload` (`src/lib/validation/files.ts:9,37-49`) is **never called anywhere in `src/`** and permits `.html`/`.htm`/`.xhtml`/`.xml`; 4 upload forms (`student/.../assignments/page.tsx:251`, `instructor/.../materials/page.tsx:253`, `instructor/.../assignments/page.tsx:552`, `admin/catalog/instructors/page.tsx:184`) perform zero client validation; `next.config.ts:15-18` proxies `/api/v1/files/*` on the SPA origin where `eleven_refresh_token` lives in `localStorage` (`token-store.ts:58`). | `.NET 10` upload validators and `GET /api/v1/files/{key}` response headers are outside this repository. | **Backend check:** Confirm `.NET` rejects `.html`/`.svg`/`.xml` by magic bytes + extension and serves `/api/v1/files/{key}` with `Content-Disposition: attachment` + `X-Content-Type-Options: nosniff` + Bearer auth on private keys. **Frontend fix:** Switch `files.ts` to a strict extension allowlist, wire all 4 upload inputs, and add `Content-Security-Policy: sandbox` headers on `/api/v1/files/:path*` in `next.config.ts`. |
| **NV-02** | Backend Authorization Policy Parity for Ungated `/admin/*` & `/instructor/*` Routes and Mutation Controls | `src/proxy.ts:34` checks only cookie `eleven_has_session === "1"`; `src/app/[locale]/(portal)/layout.tsx:274` renders `{children}` with zero route-role checks; `admin/cms/page.tsx`, `admin/announcements/page.tsx`, `admin/catalog/pricing/page.tsx`, `admin/catalog/courses/page.tsx:213-231` (reorder), and `admin/users/page.tsx:51-54` (`GET /admin/roles`) lack `<PermissionGate>` / `enabled` guards. | `.NET 10` controller `[Authorize(Policy = ...)]` attributes are outside this repository. | **Backend check:** Verify every `Admin` and `Instructor` controller action enforces granular permission policies rather than bare `[Authorize]`. **Frontend fix:** Add route-prefix RBAC guards in `(portal)/layout.tsx` and wrap all admin mutation controls and queries in `<PermissionGate>` / `enabled: hasPermission(...)`. |

---

### 1.3 Defense-in-Depth Hardening Notes & Verified Positive Controls

#### Hardening Notes
1. **`localStorage` Refresh Token & `eleven_has_session` Cookie Flags (`src/lib/auth/token-store.ts:17,58-59`):** Append `; Secure` when `window.location.protocol === "https:"`, align cookie `max-age` (`30d`) with the `7d` refresh-token TTL, and clear `eleven_has_session` in `hydrateSession()` (`auth-context.tsx:71-77`) if `localStorage` has no refresh token. Long-term, prefer an `HttpOnly; Secure; SameSite=Lax` BFF refresh-token cookie.
2. **Explicit Protocol-Relative Guard on `/login?redirect=` (`src/app/[locale]/(auth)/login/page.tsx:44-46`):** Currently safe *only* because `next-intl` with `localePrefix: "always"` (`src/i18n/routing.ts:6`) prepends `/${locale}` to `//evil.com` (`→ /ar//evil.com`). Harden explicitly with `redirectTo.startsWith("/") && !redirectTo.startsWith("//") && !redirectTo.includes("\\")`.
3. **URL Scheme Allowlist on `session.meetingLink` (`src/app/[locale]/(portal)/student/cohorts/[cohortId]/page.tsx:150-160`):** React `19.3.1` neutralizes `javascript:` in `<a href>` at runtime, and `rel="noopener noreferrer"` is present, but explicitly validate `https:` (or `http:` in dev) via `new URL()` before rendering.
4. **HTTP Security Headers (`next.config.ts`):** Configure `headers()` for `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy`, and `Content-Security-Policy` (`frame-ancestors 'none'`) so `/login`, `/register`, and `/reset-password` cannot be framed.
5. **Cross-Tab Refresh-Token Rotation Lock (`src/lib/api/client.ts:67-104`):** Wrap `refreshAccessToken()` in `navigator.locks?.request("eleven_auth_refresh", ...)` so two tabs reloading simultaneously do not race the same rotating refresh token and trigger false session revocation.
6. **Sanitize `5xx` Error Bodies (`src/lib/api/errors.ts:71-78`, `src/app/[locale]/error.tsx:32-34`):** Avoid rendering raw non-JSON `5xx` upstream HTML/stack-trace text in `problem.detail` / `{error.message}`.
7. **Git & `remotePatterns` Hygiene (`.gitignore:34`, `next.config.ts:33-44`):** Add `!.env.example` to `.gitignore` so `.env.example` is tracked, document `BACKEND_API_URL`, and restrict `localhost:5000/5001` `images.remotePatterns` to `process.env.NODE_ENV !== "production"`.

#### Verified Positive Security Controls
- **Zero DOM HTML/Script Injection Sinks:** Zero uses of `dangerouslySetInnerHTML`, `innerHTML`, `eval`, or `new Function` across all 91 files.
- **RAM-Only Access Tokens (`src/lib/auth/token-store.ts:7-8`):** JWT access tokens never touch `localStorage`, `sessionStorage`, or cookies.
- **Same-Origin Bearer Containment (`src/lib/api/client.ts:16-18`, `src/hooks/use-file-download.ts:16`):** Browser `apiClient` and `useFileDownload` strip external hosts and anchor requests to `${window.location.origin}/api/v1`, preventing `Authorization: Bearer` leakage to third-party domains.
- **SSR Slug UUID Guard (`src/lib/api/endpoints/public.ts:120-143`):** `UUID_REGEX` prevents path traversal in `/courses/${id}`, passing arbitrary slugs via `URLSearchParams`.
- **Clean Git History & Lockfile:** Zero secrets/tokens in `afface5..b5de8df`; minimal 13-package runtime dependency graph with SHA-512 lockfile integrity and `dangerouslyAllowSVG: false` in Next.js `16.5.1`.

---

## Pillar 2 — Functionality & UX Completeness Audit

### 2.1 Critical & High Functional Blockers (P0 / P1)

#### [FUN-01] P0 — Arabic RTL Desktop Sidebar Shifted Off-Screen (`tailwindcss@4.3.3` Cascade Bug)
- **Location:** `src/app/[locale]/(portal)/layout.tsx:187-192`
- **Verified in Compiled CSS (`.next/.../globals.css:2951` vs `3016`):**
  `<aside>` combines `"lg:static lg:translate-x-0"` with `sidebarOpen ? "translate-x-0" : "-translate-x-full rtl:translate-x-full"`. In Tailwind v4, `.lg\:translate-x-0` (`line 2951`, specificity `(0,1,0)`) is emitted **before** `.rtl\:translate-x-full:where(..., [dir="rtl"] *)` (`line 3016`, specificity `(0,1,0)`). On Arabic (`dir="rtl"`) desktop viewports (`>= 1024px`), `rtl:translate-x-full` wins, shifting the static 256px sidebar `+100%` (256px right, off the viewport edge), leaving an empty 256px column on the right and horizontal overflow across **every Student, Instructor, and Admin page**.
- **Fix:** Scope closed-drawer translation strictly below `lg`:
  `sidebarOpen ? "translate-x-0" : "max-lg:-translate-x-full max-lg:rtl:translate-x-full"`.

#### [FUN-02] P0 — Four Implemented Admin Endpoints Completely Unwired in UI (Including Student Enrollment Creation!)
1. **`createAdminEnrollment` (`src/lib/api/endpoints/admin.ts:238-240`)** — Never imported. Public "Enroll" CTAs link to `/register` (`courses/[slug]/page.tsx:81`), students have no self-enrollment API, and `/admin/enrollments/page.tsx` has no "Create Enrollment" form (despite `admin.enrollments.createEnrollment` existing in `ar.json:466`/`en.json:466`). **No student can be enrolled into a cohort from the UI.**
2. **`createAdminPricingPlan` (`src/lib/api/endpoints/admin.ts:207-209`)** — Never imported. `/admin/catalog/pricing/page.tsx` has no Pricing Plans table or Create Plan form (despite `admin.catalog.createPlan` in `ar.json:460`).
3. **`refundPayment` (`src/lib/api/endpoints/admin.ts:256-258`)** — Never imported. `/admin/enrollments/page.tsx` has no payment history view or refund action (`PERMISSIONS.PAYMENTS_REFUND` is unused).
4. **`updateAdminUserRoles` (`src/lib/api/endpoints/admin.ts:84-86`)** — Never imported. `/admin/users/page.tsx` cannot modify existing user roles and restricts user creation to a single `<select>` role without `phone`.

#### [FUN-03] P1 — `LocaleSwitcher` Strips Query Parameters (Breaks `/reset-password` & `/confirm-email` Links)
- **Location:** `src/components/shared/locale-switcher.tsx:20-22`
- **Defect:** `router.replace(pathname, { locale: nextLocale })` discards `window.location.search` (`?email=...&token=...`, `?userId=...&token=...`, `?q=...&page=...`). Switching language on an email confirmation or password-reset link permanently loses the token.
- **Fix:** Append `useSearchParams().toString()` to `pathname` when calling `router.replace`.

---

### 2.2 Medium & Minor Functional Gaps (P2 / P3)

- **[FUN-04] Portal Shell Hydration Flash, Missing Route Guards & Missing `/instructor/cohorts/[cohortId]/page.tsx` (`(portal)/layout.tsx:39,47-49,211-216`):**
  - `isLoading` from `useAuth()` is ignored; while `user === null` during hydration, `isStudent` evaluates to `true`, flashing Student navigation to Admins/Instructors.
  - Navigating to `/instructor/cohorts/[cohortId]` returns `404` (only sub-routes `materials`, `assignments`, `sessions`, `evaluations` have `page.tsx`).
  - Navigating to `/student/cohorts/[cohortId]/assignments` strands the student with **no back button or cohort tabs** (`student/cohorts/[cohortId]/assignments/page.tsx:90-92`).
- **[FUN-05] 17 of 22 Paginated Queries Hardcode `page = 1` With No `Next`/`Prev` Controls:**
  - Affects: `(public)/instructors/page.tsx:39`, `(public)/courses/page.tsx:49`, `student/cohorts/[cohortId]/assignments/page.tsx:45`, `student/progress/page.tsx:27`, `student/notifications/page.tsx:28,37`, `instructor/page.tsx:64`, `instructor/.../assignments/page.tsx:84,100`, `instructor/.../evaluations/page.tsx:54`, `admin/page.tsx:37` (overdue report truncated at 10), `admin/users/page.tsx:47` (>30 users unreachable), `admin/catalog/courses/page.tsx:35` (also truncates `reorderAdminCourses` payload to page 1!), `admin/catalog/instructors/page.tsx:31`, `admin/catalog/cohorts/page.tsx:48,53`, `admin/catalog/pricing/page.tsx:36,41`, `admin/enrollments/page.tsx:33` (**critical: enrollments > #30 unreachable for cash payment recording**), and `admin/announcements/page.tsx:34`.
- **[FUN-06] Instructor Cohort & Session UUID Paste Friction (`instructor/page.tsx:60-66`, `instructor/cohorts/[cohortId]/sessions/page.tsx:150-175`):**
  - Swagger lacks `GET /api/v1/instructor/cohorts` and `GET /api/v1/instructor/cohorts/{id}/sessions`. Instructors without admin `cohorts.read` see no cohort cards, and **every user (even `SuperAdmin`)** must manually paste a 36-char Session UUID on `sessions/page.tsx` because `listCohortSessions(cohortId)` isn't wired into a session `<select>`.
- **[FUN-07] File Upload Validation Skipped on 4 of 6 Inputs & Download Errors Swallowed (`src/lib/validation/files.ts:37`, `src/hooks/use-file-download.ts:15-28`):**
  - `validateDocumentUpload` has zero callers; `admin/catalog/instructors/page.tsx:184` skips `validateImageUpload`.
  - `useFileDownload` has no `catch`/error state, fails with `404` if passed a raw storage key (missing `/files/` prefix unlike `buildFileUrl`), and revokes `objectUrl` synchronously after `anchor.click()` (aborting downloads in Safari/Firefox).
- **[FUN-08] Non-`403` Query Errors Render Misleading Empty States & 9 Mutations Swallow Errors:**
  - Across Student, Instructor (except `materials`/`sessions`), and Admin pages, `500`/network failures leave `query.data === undefined` and render *"No enrollments"* / *"No payments"* instead of an error banner with Retry.
  - Clicking **"Installment Schedule"** on a Full-Payment enrollment (`student/enrollments/page.tsx:32`) renders `null` (appears dead).
  - 9 delete/read/reorder mutations lack `onError` handlers, and 3 CMS forms (`admin/cms/page.tsx:239,300,366`) + 15 row action buttons lack `disabled={mutation.isPending}` or delete confirmations.
- **[FUN-09] `ScrollProgressBar` Invalid Tailwind v4 `origin-start` Class (`src/components/motion/scroll-progress-bar.tsx:17`):**
  - `origin-start` emits zero CSS in Tailwind v4 (`transform-origin` falls back to `center`); replace with `origin-left rtl:origin-right`.
- **[FUN-10] i18n Key Mismatch & Hardcoded English Strings in Arabic Views (`src/messages/ar.json:4`, `src/messages/en.json:4`):**
  - `brand.nameEn` is missing in `en.json`; `brand.nameAr` is missing in `ar.json`.
  - Hardcoded English table headers, placeholders, Zod messages, and labels appear on Arabic `/ar/*` views in `admin/page.tsx:163,193-197`, `admin/users/page.tsx:204-263,348-355`, `admin/enrollments/page.tsx:141-145,207-210`, `admin/cms/page.tsx:219-361`, `admin/catalog/pricing/page.tsx:123-226`, `admin/announcements/page.tsx:103-125`, `instructor/.../sessions/page.tsx:275-277`, `student/attendance/page.tsx:119`, and `reset-password/page.tsx:141`.
  - `public-header.tsx:80,146` labels the portal button `"Student Portal"` even for logged-in Admins/Instructors, and `hero-stage.tsx:170` hardcodes `href="/login"` for authenticated users.

---

## Pillar 3 — Business Logic & OpenAPI Contract Audit

### 3.1 Critical & High Business Logic Defects

1. **[BIZ-01] `.NET` Timestamps Missing `"Z"` Parsed as Local Time + 2–3h Drift on Every Assignment Re-Save (`src/lib/format/datetime.ts:14,29,46`, `src/lib/auth/token-store.ts:54`, `instructor/.../assignments/page.tsx:37-42,121`):**
   - ASP.NET/SQL Server UTC timestamps serialized without `"Z"` (`"2026-12-14T10:00:00"`) are interpreted by `new Date()` as **browser local time**, shifting displayed Cairo times by +2/+3 hours and shifting assignment `dueDate` by 2–3 hours on every edit-save cycle. Passing `null`/`undefined` to `datetime.ts` also throws `TypeError`, and `evaluations/page.tsx:34` (`new Date().toISOString().slice(0, 10)`) picks yesterday's date between 00:00–02:00/03:00 Cairo time.
2. **[BIZ-02] Re-Grading a Submission Wipes Existing Instructor Feedback (`instructor/cohorts/[cohortId]/assignments/page.tsx:201-204,699-705,815-818`):**
   - Opening the Grade drawer resets `gradeFeedback` to `""` and renders existing feedback only as `placeholder`, so updating a score sends `feedback: null` and erases prior feedback.
3. **[BIZ-03] Expired/Invalid Password-Reset Token Fails Silently With Zero UI Feedback (`(auth)/reset-password/page.tsx:112-155`, `src/lib/api/errors.ts:95-109`):**
   - When `?email=...&token=...` are in the URL, the `email` and `token` inputs are unrendered. A `400 ValidationProblemDetails` error on `Token` maps via `setError("token", ...)` to the unmounted field while `applyValidationErrorsToForm` returns `error.problem.detail ?? null` (`null`), rendering nothing. Furthermore, all 13 non-RHF portal forms display only `err.message` (`"One or more validation errors occurred."`) instead of flattening `err.errors`.
4. **[BIZ-04] Targeted Cohort & Role Announcements Always Submit `undefined` Target (`admin/announcements/page.tsx:38-43,108-120`):**
   - Selecting `Cohort` (`1`) or `Role` (`2`) renders no `audienceCohortId` or `audienceRoleName` picker, always submitting `undefined`.
5. **[BIZ-05] Bilingual Catalog Corruption — Arabic Text Copied Into English (`admin/catalog/courses/page.tsx:41-46`, `admin/catalog/instructors/page.tsx:45-53`, `admin/cms/page.tsx:102-104`):**
   - Course creation writes `descAr` into `languageCode: "en"` (omitting `descEn`, `shortDescription`, and `whatYouLearn`); Instructor creation writes `specAr` into `languageCode: "en"` (omitting `specEn`, `bio`, and `userId`); FAQ creation silently drops the English translation if only one of English Question/Answer is filled.
6. **[BIZ-06] Financial, Date, Rubric & Assignment Boundary Gaps:**
   - **Cash payment idempotency (`admin/enrollments/page.tsx:43-46`):** `clientRequestId: crypto.randomUUID()` is generated *inside* `mutationFn` on every click instead of once per payment drawer session — retrying after a network timeout risks double-recording cash payments. Also `min={1}` blocks fractional EGP balances while lacking `max={outstanding}` overpayment protection.
   - **Evaluation edit date blank (`instructor/.../evaluations/page.tsx:124,240`):** `setEvaluationDate(detail.evaluationDate)` feeds a full ISO string into `<input type="date">`, rendering blank unless sliced to `.slice(0, 10)`.
   - **Cohort/Session/Discount bounds (`admin/catalog/cohorts/page.tsx:70,122-132`, `admin/catalog/pricing/page.tsx:64`):** No validation that `endDate >= startDate` or `endsAt > startsAt`; `Number(capacity) || 10` turns empty/`0` into `10` and permits negative capacities; `SessionType` is hardcoded to `InPerson` (cannot create `Online`/`Hybrid` sessions with `meetingLink`); discount `value` allows `> 100%` or `< 0`.
   - **Student assignment `LatePolicy.Reject` (`student/.../assignments/page.tsx:127`):** `canSubmit = !sub || sub.canResubmit` still shows the upload form after `dueDate` has passed on a first attempt when `latePolicy.policy === LatePolicy.Reject`, and `403` overdue locks on `downloadFile`, `historyQuery`, `submitMutation`, and `/student/attendance` do not render `<PaymentOverdueBanner />`.
7. **[BIZ-07] Cross-Locale Stale Portal Cache & Initial `/en` Fetch Race (`src/lib/api/query-keys.ts:14-63`, `src/lib/api/client.ts:22`, `src/lib/auth/auth-context.tsx:56-58`):**
   - `currentClientLocale` starts as `"ar"` and updates only inside `AuthProvider`'s `useEffect` (after child `useQuery` hooks fire on initial mount of `/en/*`!), and `queryKeys.student/instructor/admin` omit `locale`, serving wrong-language DTOs after switching locales.

---

### 3.2 OpenAPI (`swagger.json`) Coverage Matrix (107 Implemented / 70 Unwired)

- **Contract Accuracy:** All **107 implemented frontend API calls** match `swagger.json` paths, HTTP verbs, query param names, multipart field names, and numeric enums with **0 mismatches**.
- **[BIZ-08] Missing Admin Rubrics & Criteria CRUD Blocks Instructor Evaluations Workflow:**
  - `GET/POST /api/v1/admin/courses/{courseId}/rubrics`, `GET/PUT/DELETE /api/v1/admin/rubrics/{id}`, `GET/POST /api/v1/admin/rubrics/{rubricId}/criteria`, `PUT/DELETE /api/v1/admin/criteria/{id}`, `PUT /api/v1/admin/rubrics/{rubricId}/criteria/reorder` are unwired. Without SQL seeding, Admins cannot configure rubrics, leaving Instructor Evaluations (`getCohortRubricsLookup`) empty.
- **[BIZ-09] Missing `PUT` Update Endpoints, Course-Instructor Linking, Packages CRUD, Recordings & Reports:**
  - **No `PUT` update UI** for Users, Roles, Courses, Instructors, Cohorts, Sessions, Pricing Plans, Discounts, Site Settings (`POST /admin/site-settings` cannot update existing keys!), FAQ, Testimonials, or Announcements.
  - **Missing Course → Instructor assignment:** `GET/PUT /api/v1/admin/courses/{id}/instructors`.
  - **Missing Packages CRUD:** `GET/POST/PUT/DELETE /api/v1/admin/pricing/packages` & `PUT .../courses` (and note: `swagger.json` has no public `GET /api/v1/packages` endpoint, so `(public)/packages/page.tsx` renders static copy).
  - **Missing Session Recordings:** `GET/POST /api/v1/admin/sessions/{sessionId}/recordings` & `PUT/DELETE /api/v1/admin/recordings/{id}` (and `swagger.json` exposes no `/me/.../recordings` student endpoint).
  - **Missing Admin Reports & Enrollment Detail:** `GET /api/v1/admin/reports/attendance`, `GET /api/v1/admin/reports/enrollments`, `GET /api/v1/admin/cohorts/{cohortId}/attendance`, `GET /api/v1/admin/enrollments/{id}`, `GET /api/v1/admin/enrollments/{id}/installments`, `GET /api/v1/admin/enrollments/overdue`.

---

## Pillar 4 — Performance, Caching & Core Web Vitals Audit

| ID | Impact Area | Location | Measured Bottleneck | Remedy |
|---|---|---|---|---|
| **PERF-01** | **LCP / Bandwidth** | `public/logos/*`, `src/components/shared/brand-logo.tsx:35-40`, `hero-stage.tsx:108-112` | `public/logos/` totals **`16.2 MB`**, including **`5.29 MB`** `Logo vl4 transperant.png` used for the `80×80` `priority` Hero LCP emblem (declared at `48×48`), `858 KB` `Logo with Name version.png`, and **`9.27 MB`** of completely unused print assets (`Banner.png` `6.0 MB`, `Logo vl4.jpg` `1.43 MB`, `Vector logo version.jpg` `1.15 MB`, etc.). | Export properly sized WebP/PNG web assets (`< 25 KB` each), match `width`/`height` to rendered CSS size (`80×80`), and remove unused multi-MB print files from `public/logos/`. |
| **PERF-02** | **INP / Main Thread** | `src/components/motion/spotlight-card.tsx:21-28,43-46` | Every `onMouseMove` across 13–50 cards/page calls `getBoundingClientRect()` + React `setPosition({ x, y })`, causing **60–144Hz React re-renders** during pointer movement. | Use Framer Motion `useMotionValue` + `useMotionTemplate` (or CSS custom properties) and cache `rect` on `onMouseEnter` for **0 React re-renders**. |
| **PERF-03** | **Portal Load Latency** | `src/app/[locale]/(portal)/layout.tsx:274`, `src/lib/auth/auth-context.tsx:67-90` | On `F5` reload, `{children}` mount while `inMemoryAccessToken === null`; every portal `useQuery` fires unauthenticated `GET → 401 → POST /Auth/refresh → retry GET`, **doubling initial API requests**; `AuthProvider` also fires `/Auth/refresh` on public marketing pages. | Hold portal `{children}` behind `<PortalLoading />` while `AuthProvider.isLoading` is `true` so `hydrateSession()` populates `inMemoryAccessToken` first (cuts initial portal requests by 50%). |
| **PERF-04** | **SSR HTML / RSC Size** | `src/app/[locale]/layout.tsx:73,84`, `src/messages/{ar,en}.json` | Root `NextIntlClientProvider` serializes all 403 keys (`26.2 KB` `ar.json` / `19.9 KB` `en.json`, including `admin.*`, `instructor.*`, `student.*`) into every public SSR page's HTML + RSC stream (~52 KB raw payload). | Pass only `["brand", "common", "nav"]` at root/`(public)` and scope portal namespaces to `(portal)/layout.tsx`. |
| **PERF-05** | **JS Bundle & GPU** | `src/components/providers/app-providers.tsx:4,32`, `hero-stage.tsx:66-114` | Full `framer-motion` (`motion.*`) + `@tanstack/react-query` load on every public SSR page; `HeroStage` runs **5 simultaneous `repeat: Infinity` JS animations** including two `blur-3xl` radial-gradient layers animating `scale` + `opacity`. | Switch to `<LazyMotion features={domAnimation}>` + `m.*`, scope `QueryClientProvider` to `(portal)`, and move infinite hero loops to GPU-friendly CSS `@keyframes`. |
| **PERF-06** | **SSR TTFB Waterfall** | `src/lib/api/endpoints/public.ts:126-143`, `courses/[slug]/page.tsx:17,37` | `getPublicCourseBySlugOrId` executes **2 sequential HTTP round-trips** (`GET /courses?slug=...` then `GET /courses/{id}`) and is called in both `generateMetadata` and `CourseDetailPage` without `React.cache()`. | Wrap `getPublicCourseBySlugOrId` in `React.cache()` (and add a direct `GET /api/v1/courses/by-slug/{slug}` endpoint if backend can be extended). |
| **PERF-07** | **API Query Storm** | `admin/users/page.tsx:46-48,179`, `admin/audit-logs/page.tsx:22-26,38` | `search` and `entityName` inputs update `queryKey` on every keystroke with no debounce (12-char query = 12 backend SQL queries). | Debounce search inputs by `300ms` (or `useDeferredValue` + local debounce hook) before updating `queryKey`. |
| **PERF-08** | **Font Preload Contention** | `src/app/[locale]/layout.tsx:14-33` | Loads 12 Google Font faces (`Plus Jakarta Sans` ×5, `IBM Plex Sans Arabic` ×4, `JetBrains Mono` ×3) all preloaded by default on both locales. | Set `preload: false` on `JetBrains_Mono` (trim to `400, 600`) and avoid preloading Latin display weights on `/ar` (and vice versa). |
| **PERF-09** | **Image Delivery** | `src/lib/api/client.ts:34-39`, `src/lib/api/ client.ts:87-91` | `buildFileUrl` emits absolute `http://elevenacademy.runasp.net/...` URLs (fragile under HTTPS outside `next/image`), and `refreshAccessToken` wipes sessions on transient `502`/`503` upstream blips (`!response.ok`). | Return relative `/api/v1/files/...` paths from `buildFileUrl` in browser/HTTPS mode, and only clear session in `refreshAccessToken` on `400`/`401`/`403`. |

---

## Prioritized Remediation Roadmap (Awaiting Approval Before Code Changes)

1. **Wave 1 — P0 Security, Data Isolation & RTL Layout Blockers (~1–2 hrs):**
   - Fix `SEC-01` + `BIZ-07` (`queryClient.clear()` on auth transitions, `userId` + `locale` in `queryKeys`, synchronous `setApiClientLocale`), `SEC-03` (`onSessionExpiredCallback` on `!refreshToken` + cross-tab `storage` listener + `navigator.locks`), `FUN-01` (`max-lg:` RTL sidebar fix in `(portal)/layout.tsx` + route-level RBAC + hydration loading gate fixing `PERF-03`), `FUN-03` (`LocaleSwitcher` query-param preservation), and `NV-01`/`FUN-07` (strict upload allowlist wired across all 6 upload forms + `useFileDownload` error/key/revoke fix + `next.config.ts` security headers).
2. **Wave 2 — Core Business Logic & Unwired Flows (~3–4 hrs):**
   - Fix `BIZ-01` (`.NET` UTC `"Z"` normalization & Cairo date helpers), `BIZ-02` (preserve instructor feedback on re-grade), `BIZ-03` (`applyValidationErrorsToForm` unrendered-field fallback + portal validation error flattener), `BIZ-04` (Cohort/Role selectors on Announcements), `BIZ-05` (bilingual Course/Instructor/CMS fields), `BIZ-06` (stable `clientRequestId`, evaluation date `.slice(0, 10)`, date/capacity/discount/late-policy guards), and `FUN-02` (wire `createAdminEnrollment`, `createAdminPricingPlan`, `refundPayment`, `updateAdminUserRoles`, and Instructor Session picker).
3. **Wave 3 — Performance, Assets & Bundle Optimization (~1.5–2 hrs):**
   - Compress active `public/logos/` (`5.29 MB → ~20 KB`) and remove unused multi-MB print files (`PERF-01`), refactor `SpotlightCard` to `useMotionValue` (`PERF-02`), scope `NextIntlClientProvider` namespaces (`PERF-04`), adopt `LazyMotion` + CSS hero loops (`PERF-05`), wrap `getPublicCourseBySlugOrId` in `React.cache()` (`PERF-06`), debounce admin search inputs (`PERF-07`), and tune font preloads (`PERF-08`).
4. **Wave 4 — Full Pagination, `PUT` Edit CRUD, Rubrics & Bilingual Copy Parity (~4–6 hrs):**
   - Wire shared `<PaginationBar />` across all 17 unpaginated list views (`FUN-05`), implement Admin Rubrics/Criteria CRUD (`BIZ-08`), wire `PUT` edit modals + Packages & Recordings CRUD (`BIZ-09`), and move all remaining hardcoded English table headers/placeholders/Zod errors into `ar.json` & `en.json` (`FUN-10`).
