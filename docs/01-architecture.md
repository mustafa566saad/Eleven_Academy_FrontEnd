# 01 — Frontend Architecture

## 1. Technology Stack

| Layer | Technology | Version / Notes |
|---|---|---|
| Framework | **Next.js** (App Router + Turbopack) | `16.5.1` (`src/proxy.ts` for request interception) |
| UI Runtime | **React** | `19.3.1` |
| Language | **TypeScript** (`strict: true`) | `^5`, path alias `@/*` → `./src/*` |
| Styling | **Tailwind CSS** (`@tailwindcss/turbopack`) | `4.3.3` (CSS-first `@theme inline` in `globals.css`) |
| Internationalization | **next-intl** | `ar` (default, `dir="rtl"`) and `en` (`dir="ltr"`) |
| Server State & Caching | **TanStack Query** (`@tanstack/react-query`) | Centralized key factory in `src/lib/api/query-keys.ts` |
| Forms & Validation | **React Hook Form + Zod** (`@hookform/resolvers`) | Mapped to backend `ValidationProblemDetails` |
| Icons & Utilities | **lucide-react**, `clsx`, `tailwind-merge`, `class-variance-authority` | Logical-property-first components |

---

## 2. High-Level Request & Rendering Flow

```mermaid
flowchart LR
  User["Browser Request"] --> Proxy["src/proxy.ts\n(Locale + Session Cookie Guard)"]
  Proxy -->|Unauthenticated on /student,/instructor,/admin| Login["/[locale]/login?redirect=..."]
  Proxy -->|Allowed| LocaleLayout["src/app/[locale]/layout.tsx\n(dir=rtl|ltr, Fonts, NextIntl, Providers)"]
  LocaleLayout --> Public["(public)/*\nSSR/SEO Public Pages"]
  LocaleLayout --> Auth["(auth)/*\nAuth Flows"]
  LocaleLayout --> Portal["(portal)/*\nRBAC Sidebar + Student / Instructor / Admin"]
  Public --> ApiClient["src/lib/api/client.ts\n(?lang= + Accept-Language + Bearer + 401 Refresh)"]
  Auth --> ApiClient
  Portal --> ApiClient
  ApiClient --> Backend[".NET 10 Web API\n/api/v1/..."]
```

---

## 3. Folder Structure

```text
├── docs/                                # Architecture, Design System, API/Auth, Roadmap, Standards
├── public/
│   └── logos/                           # Official Eleven Academy logo suite (10 assets)
├── src/
│   ├── proxy.ts                         # Next.js 16 request proxy (locale routing + auth guard)
│   ├── i18n/
│   │   ├── routing.ts                   # Supported locales ['ar', 'en'], defaultLocale: 'ar'
│   │   ├── request.ts                   # Server-side getRequestConfig + Africa/Cairo timezone
│   │   └── navigation.ts                # Locale-aware Link, redirect, usePathname, useRouter
│   ├── messages/
│   │   ├── ar.json                      # Arabic dictionary (RTL)
│   │   └── en.json                      # English dictionary (LTR)
│   ├── app/
│   │   ├── globals.css                  # Tailwind v4 @theme tokens & semantic variables
│   │   ├── layout.tsx                   # Passthrough root shell
│   │   ├── page.tsx                     # Root fallback redirect -> /ar
│   │   └── [locale]/
│   │       ├── layout.tsx               # <html> lang/dir, fonts, NextIntlClientProvider, AppProviders
│   │       ├── (public)/                # Public website (Navbar + Footer)
│   │       ├── (auth)/                  # Login, Register, Confirm Email, Forgot/Reset Password
│   │       └── (portal)/                # Shared RBAC portal shell (Student, Instructor, Admin)
│   ├── components/
│   │   ├── providers/app-providers.tsx  # QueryClientProvider + AuthProvider
│   │   ├── ui/                          # Base UI primitives (Button, Input, Card, Dialog, etc.)
│   │   ├── shared/                      # BrandLogo, LocaleSwitcher, PermissionGate, DataTable, etc.
│   │   ├── public/                      # Landing & catalog sections
│   │   └── portal/                      # Portal widgets (PaymentOverdueBanner, Roster, etc.)
│   ├── lib/
│   │   ├── api/
│   │   │   ├── client.ts                # Typed fetch wrapper, single-flight refresh, multipart & blobs
│   │   │   ├── errors.ts                # RFC 7807 ProblemDetails & RHF setError mapper
│   │   │   ├── query-keys.ts            # TanStack Query key factory
│   │   │   └── endpoints/               # Domain-grouped typed API modules (added per phase)
│   │   ├── auth/
│   │   │   ├── token-store.ts           # In-memory access token + refresh token & session cookie
│   │   │   ├── auth-context.tsx         # AuthProvider & useAuth() hook
│   │   │   └── rbac.ts                  # Permission constants & role/permission helpers
│   │   ├── format/
│   │   │   ├── currency.ts              # EGP formatting (Intl.NumberFormat)
│   │   │   └── datetime.ts              # UTC -> Africa/Cairo formatting
│   │   └── utils.ts                     # cn() class merger
│   └── types/
│       ├── api.ts                       # PagedResult<T>, ProblemDetails, ValidationProblemDetails
│       ├── auth.ts                      # UserDto, AuthResponseDto, Auth request payloads
│       └── enums.ts                     # Numeric domain enums matching Swagger
```

---

## 4. Route Map (`/[locale]/...`)

| Area | Route Pattern | Rendering Strategy | Access |
|---|---|---|---|
| **Public Website** | `/[locale]` | SSR / Server Components | Public |
| | `/[locale]/courses` | SSR + Client Filters | Public |
| | `/[locale]/courses/[slug]` | SSR (SEO metadata) | Public |
| | `/[locale]/packages` | SSR | Public |
| | `/[locale]/instructors` | SSR | Public |
| **Authentication** | `/[locale]/login` | Client Form | Public |
| | `/[locale]/register` | Client Form | Public |
| | `/[locale]/confirm-email` | Client (calls `GET /Auth/confirm-email`) | Public |
| | `/[locale]/forgot-password` | Client Form | Public |
| | `/[locale]/reset-password` | Client Form | Public |
| **Student Portal** | `/[locale]/student` | Client + TanStack Query | Authenticated (`Student`) |
| | `/[locale]/student/enrollments` | Client + TanStack Query | Authenticated |
| | `/[locale]/student/payments` | Client + TanStack Query | Authenticated |
| | `/[locale]/student/cohorts/[cohortId]` | Client + TanStack Query | Authenticated (handles `403` overdue lock) |
| | `/[locale]/student/cohorts/[cohortId]/assignments` | Client + Multipart Upload | Authenticated |
| | `/[locale]/student/attendance` | Client + TanStack Query | Authenticated |
| | `/[locale]/student/progress` | Client + Charts | Authenticated |
| | `/[locale]/student/notifications` | Client + TanStack Query | Authenticated |
| **Instructor Portal** | `/[locale]/instructor` | Client + TanStack Query | Authenticated (`Instructor`) |
| | `/[locale]/instructor/cohorts/[cohortId]/sessions` | Client + Bulk Attendance | Authenticated |
| | `/[locale]/instructor/cohorts/[cohortId]/materials` | Client + Multipart Upload | Authenticated |
| | `/[locale]/instructor/cohorts/[cohortId]/assignments` | Client + Grading | Authenticated |
| | `/[locale]/instructor/cohorts/[cohortId]/evaluations` | Client + Rubrics | Authenticated |
| **Admin Dashboard** | `/[locale]/admin` | Client + KPIs/Reports | Permission-gated (`Admin` / `SuperAdmin` / Custom) |
| | `/[locale]/admin/users` | Client + Roles/Permissions | `users.read` / `roles.manage` |
| | `/[locale]/admin/catalog/courses` | Client + Bilingual CRUD | `courses.read` / `courses.write` |
| | `/[locale]/admin/catalog/instructors` | Client + Photo Upload | `instructors.read` / `instructors.write` |
| | `/[locale]/admin/catalog/cohorts` | Client + Sessions/Recordings | `cohorts.read` / `sessions.write` |
| | `/[locale]/admin/catalog/pricing` | Client + Plans/Packages/Discounts | `pricing.read` / `pricing.write` |
| | `/[locale]/admin/enrollments` | Client + Cash Payments & Refunds | `enrollments.read` / `payments.write` |
| | `/[locale]/admin/cms` | Client + Site Settings, FAQ, Testimonials, Gallery | `site-settings.manage`, `faq.manage`, etc. |
| | `/[locale]/admin/announcements` | Client + Publish | `announcements.write` |
| | `/[locale]/admin/audit-logs` | Client + Filters | `audit-logs.read` |

---

## 5. Next.js 16 `proxy.ts` Behavior

In Next.js 16, `middleware.ts` is replaced by `src/proxy.ts` exporting `proxy(request: NextRequest)`.

- **Locale Resolution:** Runs `next-intl` middleware for all non-static routes (`ar` default, `en` secondary, `localePrefix: "always"`).
- **Optimistic Auth Guard:** Checks the lightweight `eleven_has_session=1` cookie on `/student`, `/instructor`, and `/admin` routes. If absent, redirects to `/[locale]/login?redirect=<originalPath>`.
- **Authoritative Auth:** Always enforced by the backend JWT Bearer validation and client `AuthProvider` silent refresh.
