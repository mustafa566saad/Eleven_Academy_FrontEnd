# 05 — Coding Standards & Conventions

## 1. Next.js 16 & React 19 Rules
- Use **`src/proxy.ts`** (not `middleware.ts`) for request interception.
- Always import locale-aware navigation (`Link`, `useRouter`, `usePathname`, `redirect`) from `@/i18n/navigation` — never from `next/link` or `next/navigation` for internal routes.
- Never mutate browser globals like `window.location.href` inside event handlers or render paths (enforced by React 19 `react-hooks/immutability`); use `router.push` / `router.replace`.
- Keep Server Components as the default for `(public)` pages; add `"use client"` only where hooks, interactivity, or TanStack Query are needed.

## 2. TypeScript & API Contracts
- `strict: true` is enforced; avoid `any`.
- Define all API DTOs to match the live OpenAPI 3.0.4 Swagger schemas (e.g., `PagedResult<T>` uses `items`, numeric enums live in `src/types/enums.ts`).
- Register all TanStack Query keys in `src/lib/api/query-keys.ts` so cache invalidation stays predictable.

## 3. Forms & Validation
- Use **React Hook Form + Zod (`zodResolver`)** for all forms.
- Always handle API mutations with `applyValidationErrorsToForm(err, setError)` so `400 ValidationProblemDetails` map directly onto form fields and non-field `ProblemDetails.detail` renders in an accessible `role="alert"` banner.

## 4. Bilingual & RTL/LTR Hygiene
- Never hardcode user-visible strings in components — add keys to both `src/messages/ar.json` and `src/messages/en.json`.
- Use **logical Tailwind classes only** (`ms-*`, `me-*`, `ps-*`, `pe-*`, `start-*`, `end-*`, `text-start`, `border-s`, `border-e`).
- Format all prices with `formatEGP(amount, locale)` and all dates/times with `formatCairoDate*` (`Africa/Cairo`).

## 5. Security & RBAC
- Never trust client-only route guards for security; backend JWT & permission policies are the source of truth.
- Gate admin/instructor UI elements via `<PermissionGate />` or `useAuth().hasPermission(...)` using `PERMISSIONS` constants from `src/lib/auth/rbac.ts`.
- Handle `403` responses in Student Cohort materials/recordings gracefully by rendering the payment-overdue lock banner instead of a generic crash screen.

## 6. Verification Checklist (Before Completing Any Feature)
1. `npx tsc --noEmit` exits with code `0`.
2. `npm run lint` exits with code `0`.
3. `npm run build` completes cleanly.
4. Both `/ar` (RTL) and `/en` (LTR) render without layout overlap or missing translation keys.
