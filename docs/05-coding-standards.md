# 05 — Coding Standards & Pre-Delivery Checklist

## 1. Next.js 16 & React 19 Engineering Rules
- Use **`src/proxy.ts`** (not `middleware.ts`) for request interception.
- Always import internal navigation (`Link`, `useRouter`, `usePathname`, `redirect`) from `@/i18n/navigation` — never from `next/link` or `next/navigation`.
- Never mutate browser globals like `window.location.href` inside handlers or render paths (enforced by React 19 `react-hooks/immutability`); use `router.push` / `router.replace`.
- Default to Server Components for `(public)` routes; mark `"use client"` only at interactive leaves or TanStack Query boundaries.

## 2. TypeScript, Tokens & API Hygiene
- `strict: true` is enforced; avoid `any`.
- Match all DTOs and numeric enums (`src/types/enums.ts`) directly to the live OpenAPI 3.0.4 Swagger schema (`PagedResult<T>` uses `items`).
- Register all TanStack Query keys in `src/lib/api/query-keys.ts`.
- **Token Compliance:** Never hardcode raw hex values in components — use the semantic/brand tokens defined in `src/app/globals.css` (see [02-design-system.md](./02-design-system.md)).

## 3. Forms, Validation & Copywriting
- Use **React Hook Form + Zod (`zodResolver`)** for all forms.
- Map backend `400 ValidationProblemDetails` using `applyValidationErrorsToForm(err, setError)` so errors render directly under their fields.
- Follow active-voice microcopy rules from [brand-guidelines.md](./brand-guidelines.md):
  - Specific action verbs (*"Save changes"*, *"Record payment"*) — never generic *"Submit"*.
  - Constructive errors that explain what happened and the next step — never vague apologies.
  - No hardcoded user-facing strings; add keys to both `src/messages/ar.json` and `src/messages/en.json`.

## 4. Bilingual RTL/LTR & Formatting
- Use **CSS Logical Properties exclusively** (`ms-*`, `me-*`, `ps-*`, `pe-*`, `start-*`, `end-*`, `text-start`, `border-s`, `border-e`).
- Format all currency with `formatEGP(amount, locale)` and all UTC dates/times with `formatCairoDate*` (`Africa/Cairo`).

## 5. Security & RBAC
- Never rely on client checks alone for security; backend JWT & permission policies are authoritative.
- Gate admin/instructor UI controls via `<PermissionGate />` or `useAuth().hasPermission(...)` using `PERMISSIONS` in `src/lib/auth/rbac.ts`.
- Handle `403` responses in Student Cohort materials/recordings gracefully with the payment-overdue lock banner.

---

## 6. Pre-Delivery Quality Checklist (Mandatory Before Merging Any Phase)

### Build & Static Analysis
- [ ] `npx tsc --noEmit` exits with code `0`
- [ ] `npm run lint` exits with code `0`
- [ ] `npm run build` succeeds cleanly

### UI/UX Pro Max & Brand Audit
- [ ] **No raw hex or unapproved fonts** in components; official Eleven tokens & `BrandLogo` used correctly
- [ ] **No emojis as UI icons** — `lucide-react` SVGs only (`aria-hidden="true"` on decorative icons, `aria-label` on icon-only buttons)
- [ ] **Accessibility:** Contrast ≥ 4.5:1 (never Cyber Mint `#00FEA2` text on light backgrounds), visible keyboard focus rings, `<label>` on every form input
- [ ] **Touch & Interaction:** `cursor-pointer` on clickable controls, ≥ 44×44px mobile tap targets, loading states on submit/mutation buttons
- [ ] **Motion:** Smooth `150–300ms` transitions, `prefers-reduced-motion` respected, no generic fade-up-everything AI chrome
- [ ] **Responsive & Bilingual:** Tested at `375px`, `768px`, `1024px`, `1440px` in both `/ar` (RTL) and `/en` (LTR) with zero horizontal overflow
