# 04 — Frontend Implementation Plan & Milestone Roadmap

## Progress Overview

| Phase | Scope | Status |
|---|---|---|
| **Phase 0** | Core Scaffolding, i18n, Brand Design System, API Client, Auth & RBAC | **Completed** |
| **Phase 1** | Public Website (SSR/SEO) + Complete Auth Flows | Next |
| **Phase 2** | Student Portal (`/me/...`) | Planned |
| **Phase 3** | Instructor Portal (`/instructor/...`) | Planned |
| **Phase 4** | Admin Dashboard (`/admin/...`) | Planned |
| **Phase 5** | QA, RTL/LTR Audit, Performance & Production Hardening | Planned |

---

## Phase 0 — Core Scaffolding & Setup (Completed)
- [x] Next.js `16.5.1` (App Router + Turbopack), React 19, TypeScript strict, Tailwind CSS v4
- [x] Core packages installed (`next-intl`, `@tanstack/react-query`, `react-hook-form`, `zod`, `@hookform/resolvers`, `lucide-react`, `clsx`, `tailwind-merge`, `class-variance-authority`)
- [x] Official Eleven Academy logos copied to `public/logos/` + `<BrandLogo />` component
- [x] `next-intl` configured (`ar` RTL default + `en` LTR) + Next.js 16 `src/proxy.ts`
- [x] Official brand color tokens & fonts (`Plus Jakarta Sans`, `IBM Plex Sans Arabic`, `JetBrains Mono`)
- [x] Typed `apiClient` (`?lang=` + `Accept-Language`, single-flight `401` refresh, multipart upload, authorized blob download)
- [x] RFC 7807 `ProblemDetails` / `ValidationProblemDetails` parser + React Hook Form `setError` mapper
- [x] `AuthProvider`, `tokenStore`, `rbac.ts`, `<PermissionGate />`, `EGP` & `Africa/Cairo` formatters
- [x] Public, Auth (with working Login), and RBAC Portal layouts verified with `tsc`, `eslint`, and `next build`

---

## Phase 1 — Public Website & Complete Auth Flows
**Goal:** Launch the bilingual SSR/SEO public marketing site and complete authentication flows.

- **Public Website (`/[locale]/(public)/*`):**
  - Landing Page wired to `GET /site-settings`, `GET /courses`, `GET /gallery`, `GET /testimonials`, `GET /faq`
  - Course Catalog (`/[locale]/courses`) with search (`q`), instructor filter, and pagination
  - Course Detail (`/[locale]/courses/[slug]`) with syllabus/outcomes (`whatYouLearn`), instructors list, and SEO `generateMetadata`
  - Instructors Directory (`/[locale]/instructors`) & Packages/Pricing Overview (`/[locale]/packages`)
- **Authentication (`/[locale]/(auth)/*`):**
  - Register (`POST /Auth/register`) with Zod validation
  - Email Confirmation (`GET /Auth/confirm-email?userId=&token=`) + Resend Confirmation (`POST /Auth/resend-confirmation`)
  - Forgot Password (`POST /Auth/forgot-password`) & Reset Password (`POST /Auth/reset-password`)

---

## Phase 2 — Student Portal (`/[locale]/student/*`)
**Goal:** Full self-service student experience backed by `/api/v1/me/...`.

- **Dashboard (`/student`):** Active enrollments summary, balance/overdue alert, upcoming sessions, unread notifications badge
- **Enrollments & Installments (`/student/enrollments`):** Enrollment cards + installment schedule (`Pending`, `PartiallyPaid`, `Paid`, `Overdue`) in `EGP`
- **Payment History (`/student/payments`):** Paginated payments with allocation breakdowns & refund status
- **Cohort Workspace (`/student/cohorts/[cohortId]`):**
  - Sessions timeline (Cairo time, room/meeting link)
  - Learning Materials & Recordings with graceful **`403` payment-overdue lock banner**
  - Authorized file downloads via `apiClient.downloadBlob`
- **Assignments (`/student/cohorts/[cohortId]/assignments`):** Late-policy badges, attempt counters, multipart file upload (`ResponseText` + `Files[]`), submission history & grades/feedback
- **Attendance (`/student/attendance`):** Per-cohort attendance table & summary percentage
- **Evaluations & Progress (`/student/progress`):** Rubric evaluation details & criterion progress charts
- **Notifications & Announcements (`/student/notifications`):** Unread filter, mark single/all as read, announcements feed

---

## Phase 3 — Instructor Portal (`/[locale]/instructor/*`)
**Goal:** Complete teaching & grading workflows backed by `/api/v1/instructor/...`.

- **Assigned Cohorts & Sessions:** Overview of cohorts, sessions, and quick links
- **Attendance Roster:** `GET` & bulk `PUT /instructor/sessions/{sessionId}/attendance` + single-record `PATCH` with marking window countdown (`windowClosesAt`)
- **Materials Management:** Upload (`multipart/form-data`), edit metadata/order, delete
- **Assignments & Grading:** Assignments CRUD, attachment uploads, submissions list (filter by `graded`, `late`), detail review with `earlierAttempts`, and `PATCH /grade`
- **Student Evaluations:** Rubric & student lookups, create/edit evaluations with optimistic concurrency (`rowVersion`)

---

## Phase 4 — Admin Dashboard (`/[locale]/admin/*`)
**Goal:** Full academy operations, finance, CMS, and governance backed by `/api/v1/admin/...` (strictly permission-gated).

- **Analytics & Reports (`/admin`):** Dashboard KPIs, active cohort fill rates, Revenue/Enrollments/Attendance/Overdue reports
- **Users & RBAC (`/admin/users`):** Users CRUD, activate/deactivate, role assignment, dynamic custom Roles & Permissions matrix
- **Catalog CRUD (`/admin/catalog/*`):**
  - Bilingual Courses (AR required, EN optional), thumbnail upload, drag/drop reorder, instructor assignment
  - Instructors CRUD, photo upload, reorder, user account link
  - Cohorts, Sessions (reorder), and Recordings CRUD
  - Pricing Plans, Packages (course assignment), Discounts & Price Preview Calculator (`/admin/pricing/calculate`)
  - Rubrics & Criteria CRUD + reorder
- **Enrollments & Finance (`/admin/enrollments`):** Create enrollment, status actions (`Activate`/`Suspend`/`Complete`/`Cancel`), overdue enrollments queue, record cash payments (with `clientRequestId` idempotency), issue refunds
- **CMS (`/admin/cms`):** Bilingual Site Settings, FAQ, Testimonials, and Gallery upload + reorder
- **Announcements & Audit Logs (`/admin/announcements`, `/admin/audit-logs`):** Draft/edit/publish announcements (with recipient count), filterable Audit Logs viewer

---

## Phase 5 — QA & Production Hardening
- Full RTL (`ar`) and LTR (`en`) visual & keyboard navigation pass
- Loading skeletons, empty states, and error boundaries across all route groups
- Client-side file size/type validation aligned with backend guards (`.jpg/.png/.webp`, no SVG)
- Zero warnings/errors across `tsc --noEmit`, `npm run lint`, and `npm run build`
