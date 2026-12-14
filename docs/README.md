# Eleven Academy Frontend — Master Documentation

> **Product:** Eleven Academy (`أكاديمية إليفن`) — Bilingual (`ar` RTL + `en` LTR) Campus, Learning & Academy Management Platform  
> **Location:** Gleem Campus, Alexandria, Egypt · Currency: `EGP` · Timezone: `Africa/Cairo`  
> **Stack:** Next.js `16.5.1` (App Router + Turbopack) · React `19.3.1` · TypeScript `5` · Tailwind CSS `4.3` · `next-intl` · TanStack Query · React Hook Form + Zod  
> **Design Governance:** Grounded in the Official Brand Blueprint + `frontend-design` + `ui-ux-pro-max` + `design-system` + `brand` skills

---

## Documentation Map

| Document | Role | Primary Audience |
|---|---|---|
| [brand-guidelines.md](./brand-guidelines.md) | **Canonical Brand Source of Truth** — positioning, multi-audience voice, bilingual messaging, official color/type/logo rules, UX copywriting | Designers, Frontend Engineers, Content |
| [01-architecture.md](./01-architecture.md) | System architecture, Next.js 16 `proxy.ts`, folder structure, `/[locale]/...` route map, rendering & caching boundaries | Frontend Engineers |
| [02-design-system.md](./02-design-system.md) | Three-layer token architecture (`Primitive → Semantic → Component`), dual density modes, component state specs, ASCII wireframes, anti-slop rules, Priority 1→10 UX audit | UI/UX Designers, Frontend Engineers |
| [03-api-and-auth.md](./03-api-and-auth.md) | Live OpenAPI 3.0.4 endpoint map, `apiClient`, single-flight rotating refresh flow, RFC 7807 `ProblemDetails`, file uploads/downloads, Dynamic RBAC | Full-Stack & Frontend Engineers |
| [04-roadmap.md](./04-roadmap.md) | Phase 0–5 implementation plan, deliverables, routes, endpoints, and UX/accessibility acceptance gates | Product & Engineering |
| [05-coding-standards.md](./05-coding-standards.md) | Next.js 16 / React 19 rules, logical RTL/LTR CSS, token compliance, and the Pre-Delivery Quality Checklist | All Contributors |
| [06-audit-report.md](./06-audit-report.md) | **4-Pillar Security, Functionality, Business Logic & Performance Audit** — verified trust-boundary findings, OpenAPI coverage matrix, Core Web Vitals bottlenecks, and remediation roadmap | Security, Product & Engineering |

---

## Quick Start

### 1. Environment Setup
Copy `.env.example` to `.env.local`:

```env
# Production .NET 10 API
NEXT_PUBLIC_API_BASE_URL=http://elevenacademy.runasp.net

# Local .NET 10 API
# NEXT_PUBLIC_API_BASE_URL=http://localhost:5000
```

### 2. Development & Verification

```bash
npm install
npm run dev          # Starts Next.js 16 Turbopack dev server (default route redirects to /ar)

npx tsc --noEmit     # Strict TypeScript check
npm run lint         # ESLint (Next.js 16 + React 19 rules)
npm run build        # Production build verification
```
