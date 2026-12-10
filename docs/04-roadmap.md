# 04 — Implementation Plan & Milestone Roadmap

## Progress Overview

| Phase | Scope | UX Density Mode | Status |
|---|---|---|---|
| **Phase 0** | Core Scaffolding, i18n, Brand Tokens, API Client, Auth & RBAC | Foundation | **Completed** |
| **Phase 1** | Public Website (SSR/SEO) + Complete Auth Flows | Spacious (`4/10`) | **Completed** |
| **Phase 2** | Student Portal (`/me/...`) | Operational (`8/10`) | **Completed** |
| **Phase 3** | Instructor Portal (`/instructor/...`) | Operational (`8/10`) | **Completed** |
| **Phase 4** | Admin Dashboard (`/admin/...`) | Operational (`8/10`) | **Completed** |
| **Phase 5** | QA, RTL/LTR & Priority 1→10 UI/UX Hardening | Full Audit | **Completed** |

---

## Phase 0 — Core Scaffolding & Setup (Completed)
- [x] Next.js `16.5.1` (App Router + Turbopack), React 19, TypeScript strict, Tailwind CSS v4
- [x] Core packages installed (`next-intl`, `@tanstack/react-query`, `react-hook-form`, `zod`, `@hookform/resolvers`, `lucide-react`, `clsx`, `tailwind-merge`, `class-variance-authority`)
- [x] Official Eleven Academy logos copied to `public/logos/` + `<BrandLogo />` enforcing Blueprint §12
- [x] `next-intl` (`ar` RTL default + `en` LTR) + Next.js 16 `src/proxy.ts`
- [x] Official brand color tokens (`globals.css`) & fonts (`Plus Jakarta Sans`, `IBM Plex Sans Arabic`, `JetBrains Mono`)
- [x] Typed `apiClient` (`?lang=` + `Accept-Language`, single-flight `401` refresh, multipart upload, authorized blob download)
- [x] RFC 7807 `ProblemDetails` / `ValidationProblemDetails` parser + React Hook Form `setError` mapper
- [x] `AuthProvider`, `tokenStore`, `rbac.ts`, `<PermissionGate />`, `EGP` & `Africa/Cairo` formatters
- [x] Public, Auth (with working Login), and RBAC Portal layouts verified with `tsc`, `eslint`, and `next build`
- [x] Complete `docs/` suite including canonical `docs/brand-guidelines.md` and `docs/02-design-system.md`

---

## Phase 1 — Public Website & Complete Auth Flows
**Goal:** Ship a distinctive, non-generic bilingual SSR/SEO public campus site + complete authentication flows.

- **Public Website (`/[locale]/(public)/*`) — Density 4/10 (Dark Obsidian Flagship):**
  - Landing Page wired to `GET /site-settings`, `GET /courses`, `GET /gallery`, `GET /testimonials`, `GET /faq`
    - *UX Gate:* Accessible testimonials carousel (prev/next/pause, keyboard accessible, stops on hover/focus/reduced-motion); `next/image` with reserved aspect ratios (CLS < 0.1).
  - Course Catalog (`/[locale]/courses`) with URL-synced search (`q`), instructor filter, and pagination
  - Course Detail (`/[locale]/courses/[slug]`) with localized `whatYouLearn`, active instructors, and dynamic SEO `generateMetadata`
  - Instructors Directory (`/[locale]/instructors`) & Packages/Pricing Overview (`/[locale]/packages`)
- **Authentication (`/[locale]/(auth)/*`):**
  - Register (`POST /Auth/register`) with Zod + inline `ValidationProblemDetails`
  - Email Confirmation (`GET /Auth/confirm-email?userId=&token=`) + Resend Confirmation (`POST /Auth/resend-confirmation`)
  - Forgot Password (`POST /Auth/forgot-password`) & Reset Password (`POST /Auth/reset-password`)

---

## Phase 2 — Student Portal (`/[locale]/student/*`)
**Goal:** Self-service learner workspace backed by `/api/v1/me/...` (App Shell, Density 8/10).

- **Dashboard (`/student`):** Active enrollments summary, overdue balance alert, upcoming sessions (Cairo time), unread notifications count
- **Enrollments & Installments (`/student/enrollments`):** Enrollment cards + installment schedule (`Pending`, `PartiallyPaid`, `Paid`, `Overdue`) in `EGP`
- **Payment History (`/student/payments`):** Paginated payments with installment allocation breakdown & refund badges
- **Cohort Workspace (`/student/cohorts/[cohortId]`):**
  - Sessions timeline (room/meeting link, Cairo time)
  - Learning Materials & Recordings with graceful **`403` payment-overdue lock banner** (direct link to Installments)
  - Authorized private file downloads via `apiClient.downloadBlob`
- **Assignments (`/student/cohorts/[cohortId]/assignments`):** Late-policy badges, attempt counters, multipart file upload (`ResponseText` + `Files[]`) with client-side validation, submission history & grades/feedback
- **Attendance (`/student/attendance`):** Per-cohort attendance table & summary percentage
- **Evaluations & Progress (`/student/progress`):** Rubric breakdown & accessible criterion progress charts (legends + tooltips + non-color cues)
- **Notifications & Announcements (`/student/notifications`):** Unread filter, mark single/all as read, announcements feed

---

## Phase 3 — Instructor Portal (`/[locale]/instructor/*`)
**Goal:** High-speed teaching, attendance, and grading workflows backed by `/api/v1/instructor/...` (Density 8/10).

- **Assigned Cohorts & Sessions:** Overview of cohorts, sessions, and quick links
- **Attendance Roster:** `GET` & bulk `PUT /instructor/sessions/{sessionId}/attendance` + single-record `PATCH` with `windowClosesAt` countdown
- **Materials Management:** Upload (`multipart/form-data`), edit metadata/order, delete
- **Assignments & Grading:** Assignments CRUD, attachment uploads, submissions table (filter by `graded`, `late`), detail drawer with `earlierAttempts`, and `PATCH /grade`
- **Student Evaluations:** Rubric & student lookups, create/edit evaluations with optimistic concurrency (`rowVersion`) conflict handling (`409`)

---

## Phase 4 — Admin Dashboard (`/[locale]/admin/*`)
**Goal:** Full academy operations, finance, CMS, and governance backed by `/api/v1/admin/...` (strictly `<PermissionGate />` protected, Density 8/10).

- **Analytics & Reports (`/admin`):** Dashboard KPI strip, active cohort fill rates, Revenue/Enrollments/Attendance/Overdue reports
- **Users & RBAC (`/admin/users`):** Users CRUD, activate/deactivate, role assignment, dynamic custom Roles & Permissions matrix
- **Catalog CRUD (`/admin/catalog/*`):**
  - Bilingual Courses (`ar` required, `en` optional), thumbnail upload (`.jpg/.png/.webp`, reject SVG), reorder, instructor assignment
  - Instructors CRUD, photo upload, reorder, user account link
  - Cohorts, Sessions (reorder), and Recordings CRUD
  - Pricing Plans, Packages (course assignment), Discounts & Price Preview Calculator (`POST /admin/pricing/calculate`)
  - Rubrics & Criteria CRUD + reorder
- **Enrollments & Finance (`/admin/enrollments`):** Create enrollment, status actions (`Activate`/`Suspend`/`Complete`/`Cancel`), overdue queue, record cash payments (with `clientRequestId` idempotency), issue refunds
- **CMS (`/admin/cms`):** Bilingual Site Settings, FAQ, Testimonials, and Gallery upload + reorder
- **Announcements & Audit Logs (`/admin/announcements`, `/admin/audit-logs`):** Draft/edit/publish announcements (displaying recipient count), filterable Audit Logs viewer

---

## Phase 5 — QA, Accessibility & Production Hardening
- Full RTL (`ar`) and LTR (`en`) visual audit at `375px`, `768px`, `1024px`, `1440px`
- Priority 1→10 UI/UX Pro Max checklist pass (contrast ≥ 4.5:1, 44×44px touch targets, keyboard nav, reduced motion, zero emojis)
- Loading skeletons, constructive empty states, and route-level error boundaries
- Zero errors/warnings across `tsc --noEmit`, `npm run lint`, and `npm run build`
