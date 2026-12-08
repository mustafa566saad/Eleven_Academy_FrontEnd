# Eleven Academy Frontend — Documentation

> **Platform:** Eleven Academy (`أكاديمية إليفن`) — Bilingual (Arabic `ar` RTL + English `en` LTR) Learning & Academy Management Platform  
> **Stack:** Next.js 16.5.1 (App Router + Turbopack) · React 19 · TypeScript 5 · Tailwind CSS 4 · `next-intl` · TanStack Query · React Hook Form + Zod  
> **Backend API:** .NET 10 ASP.NET Core Web API (`/api/v1/...`, OpenAPI 3.0.4)

---

## Documentation Index

| # | Document | What It Covers |
|---|---|---|
| **01** | [01-architecture.md](./01-architecture.md) | Tech stack, folder structure, route map, Next.js 16 `proxy.ts`, i18n (`ar`/`en`) & RTL/LTR strategy |
| **02** | [02-design-system.md](./02-design-system.md) | Official Eleven Academy color tokens, typography, logo usage rules, logical CSS, `EGP` & `Africa/Cairo` formatting |
| **03** | [03-api-and-auth.md](./03-api-and-auth.md) | Complete Swagger endpoint map, `apiClient`, JWT + single-flight refresh flow, RFC 7807 `ProblemDetails`, file uploads/downloads, RBAC permissions |
| **04** | [04-roadmap.md](./04-roadmap.md) | Phase-by-phase implementation plan (Phase 0–5), routes, endpoints, and completion checklist |
| **05** | [05-coding-standards.md](./05-coding-standards.md) | Coding conventions, RTL/LTR rules, React 19 & Next.js 16 guidelines, and verification checklist |

---

## Quick Start

### 1. Environment Variables
Copy `.env.example` to `.env.local` and set the backend API URL:

```env
# Production
NEXT_PUBLIC_API_BASE_URL=https://elevenacademy.runasp.net

# Local .NET API
# NEXT_PUBLIC_API_BASE_URL=http://localhost:5000
```

### 2. Run Locally

```bash
npm install
npm run dev
```

Open `http://localhost:3000` (automatically redirects to `/ar`, the default Arabic RTL locale, or visit `/en` for English LTR).

### 3. Quality Checks

```bash
npx tsc --noEmit   # TypeScript strict check
npm run lint       # ESLint (Next.js + React 19 rules)
npm run build      # Production build (Turbopack)
```
