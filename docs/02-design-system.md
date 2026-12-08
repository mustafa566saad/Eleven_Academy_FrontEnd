# 02 — Design System & UI/UX Architecture

This specification synthesizes the **Eleven Academy Brand Blueprint**, **`frontend-design`** (intentional aesthetic direction & anti-slop discipline), **`design-system`** (three-layer tokens & component state matrices), and **`ui-ux-pro-max`** (OLED dark-mode `rtl_level: full` patterns, dual density dials, and Priority 1→10 UX quality gates).

---

## 1. Aesthetic Direction & Anti-Slop Principles

Eleven Academy is a **physical engineering & robotics studio in Alexandria** with a dark-obsidian hardware/code aesthetic — NOT a generic SaaS template.

### Deliberate Design Choices
- **Dark-Mode Flagship (OLED, `rtl_level: full`) for Public & Auth:** Deep Jet Obsidian (`#090D10`) surfaces paired with sculpted metallic dividers (`#254748`), crisp white typography, and disciplined Cyber Mint (`#00FEA2`) focal highlights.
- **High-Clarity Dual-Surface Portals:** Dark Obsidian navigation rail paired with high-contrast Alabaster (`#F7F8F7`) or Dark (`#11181D`) workspace canvases for long reading, grading, and tabular financial work.
- **Spend Boldness in One Place:** Each view has ONE memorable focal anchor (e.g., the Crossed Cyber-Quills emblem + live cohort status on the Hero; the KPI Strip on Admin; the Installment Progress Bar on Student). Everything around it stays quiet and disciplined.

### Explicit Anti-Patterns (Never Ship)
1. **No generic AI chrome:** No tracked-out ALL-CAPS eyebrows above every heading, no single-word italic accenting inside headlines, no `A · B · C` metadata spam, and no `→` text arrows hardcoded in copy.
2. **No uniform SaaS card grids:** Vary visual hierarchy by importance instead of chopping every section into identical rounded boxes with `rgba(0,0,0,.1)` shadows.
3. **No decorative numbering:** Only use `01 / 02 / 03` for true sequences (e.g., the 7-step Enrollment Flow or weekly syllabus).
4. **No emojis as UI icons:** Use `lucide-react` SVGs exclusively with `aria-hidden="true"` on decorative icons and `aria-label` on icon-only buttons.
5. **No scattered entrance animations:** Reserve motion for purposeful state transitions (`150–300ms`) and strictly respect `prefers-reduced-motion`.

---

## 2. Three-Layer Token Architecture (`src/app/globals.css`)

```text
Layer 1: Primitive Tokens (raw brand hex values)
   --eleven-obsidian: #090D10  |  --eleven-mint: #00FEA2  |  --eleven-emerald: #059669
        ↓
Layer 2: Semantic Tokens (surface & intent aliases — light & dark aware)
   --background, --foreground, --card, --primary, --muted, --border, --destructive, --ring
        ↓
Layer 3: Component Tokens (consistent states across Button, Input, Badge, Table, Sidebar)
   Button primary (light): bg-eleven-emerald / text-white
   Button mint (dark):     bg-eleven-mint / text-eleven-obsidian
   Status badges:          Paid/Present (emerald), Overdue/Absent (red), Pending/Late (gold), Info (track-ai)
```

---

## 3. Dual Density System (Marketing vs. Portals)

| Dimension | Public Website (`Density 4/10` — Spacious) | Portals: Student / Instructor / Admin (`Density 8/10` — Operational) |
|---|---|---|
| **Pattern** | Hero + Track Showcase + Social Proof + CTA | App Shell (Sidebar + Filter Bar + KPI Strip + Data Table + Detail Drawer) |
| **Container Max Width** | `max-w-7xl` (`1280px`) | Full-bleed fluid (`min-w-0 flex-1`) |
| **Section / Card Padding** | `py-16 lg:py-24`, card `p-6` | `p-4 sm:p-6`, compact card `p-4`, table cell `px-3 py-2.5` |
| **Line Length** | `< 75ch` for readable descriptions & syllabi | Tabular numbers (`tabular-nums`) for `EGP`, counts, percentages |
| **Motion** | Subtle purposeful reveals; accessible carousel pause/prev/next | Instant responsive feedback (`150ms`), zero distracting page transitions |

---

## 4. Component State Specification Matrix

All interactive components in `src/components/ui/` must implement every applicable state with visible focus rings and `cursor-pointer`:

| Component | Default | Hover | Active / Selected | Focus-Visible | Disabled | Error / Locked |
|---|---|---|---|---|---|---|
| **Primary Button (Light)** | `bg-eleven-emerald text-white` | `bg-eleven-emerald/90` | `scale-[0.99]` | `ring-2 ring-eleven-emerald ring-offset-2` | `opacity-50 pointer-events-none` | — |
| **Mint Button (Dark)** | `bg-eleven-mint text-eleven-obsidian` | `bg-eleven-mint/90` | `scale-[0.99]` | `ring-2 ring-eleven-mint ring-offset-2` | `opacity-50 pointer-events-none` | — |
| **Text Input** | `border-input bg-background` | `border-muted-foreground/50` | — | `border-ring ring-1 ring-ring` | `bg-muted opacity-60` | `border-destructive ring-destructive` + inline error below |
| **Sidebar Nav Item** | `text-eleven-silver` | `bg-white/5 text-white` | `bg-eleven-mint/15 text-eleven-mint` | `ring-2 ring-eleven-mint` | `opacity-40` | — |
| **Data Table Row** | `border-b border-border` | `bg-muted/50` | `bg-eleven-emerald/10` | `outline-2 outline-ring` | — | Overdue row: `bg-destructive/5` |
| **Touch Targets** | Minimum **44×44px** on mobile interactive controls (buttons, icon triggers, checkboxes, pagination) | — | — | — | — | — |

---

## 5. Page Layout Wireframes (RTL/LTR Mirrorable)

### A. Public Landing Page (`/[locale]`)
```text
+-------------------------------------------------------------------+
| [Obsidian Sticky Header]  [BrandLogo]   Courses Packages Mentors  |
|                                         [AR/EN] [Sign In (Mint)]  |
+-------------------------------------------------------------------+
| [Hero — Obsidian Canvas, Centered / Asymmetric Focal Emblem]      |
|  Gleem Campus Badge -> Headline -> Subtitle -> [Explore] [Portal] |
+-------------------------------------------------------------------+
| [Tracks & Featured Courses — Live /api/v1/courses]                |
|  Eleven Code | Eleven Robotics & AI | Studio Cohorts              |
+-------------------------------------------------------------------+
| [Campus Gallery — /api/v1/gallery]  (WebP/lazy, reserved aspect)  |
+-------------------------------------------------------------------+
| [Verified Testimonials — /api/v1/testimonials] (Accessible controls)|
+-------------------------------------------------------------------+
| [FAQ Accordion — /api/v1/faq] + [Final Enrollment CTA]            |
+-------------------------------------------------------------------+
| [Obsidian Footer — Campus Address, WhatsApp, Legal]               |
+-------------------------------------------------------------------+
```

### B. Portal App Shell (`/[locale]/student | /instructor | /admin`)
```text
+--------------------+----------------------------------------------+
| [Obsidian Sidebar] | [Sticky Topbar: Mobile Menu | Breadcrumb |   |
|  start-0, w-64     |  Notifications Bell | LocaleSwitcher]        |
|  RBAC-filtered nav +----------------------------------------------+
|  - Dashboard       | [Optional Banner: e.g. 403 Payment Overdue]  |
|  - Enrollments     +----------------------------------------------+
|  - Payments        | [KPI / Status Strip — 3–4 compact metrics]   |
|  - Attendance      +----------------------------------------------+
|  - Notifications   | [Filter & Search Toolbar + Primary Action]   |
|                    +----------------------------------------------+
|  [User Card]       | [Primary Data Table / Workspace Tabs]        |
|  [Sign Out]        |  + Pagination (PagedResult<T>)               |
+--------------------+----------------------------------------------+
```

---

## 6. RTL / LTR Logical CSS & Localization Contract

- **Logical properties only:** `ms-*`, `me-*`, `ps-*`, `pe-*`, `start-*`, `end-*`, `text-start`, `text-end`, `border-s`, `border-e`, `rounded-s-*`, `rounded-e-*`.
- **Directional icons:** Mirror arrows/chevrons with `isRtlLocale(locale)`.
- **Numeric alignment:** Use `tabular-nums` + `dir="ltr"` on phone numbers, currency figures when needed, and cohort codes (`ECODE-S1`).
- **Formatting:** Always use `formatEGP(amount, locale)` (`EGP`) and `formatCairoDate*` (`Africa/Cairo`).

---

## 7. Priority 1→10 UI/UX Quality Gate (from `ui-ux-pro-max`)

| Priority | Category | Mandatory Requirement |
|---|---|---|
| 1 | **Accessibility** | Contrast ≥ 4.5:1 (light & dark), visible keyboard focus rings, `aria-label` on icon buttons, `alt` on images, semantic landmarks |
| 2 | **Touch & Interaction** | 44×44px min mobile targets, `cursor-pointer`, loading states on buttons/mutations, no hover-only critical actions |
| 3 | **Performance** | `next/image` with explicit dimensions (CLS < 0.1), lazy-load below-fold gallery/media |
| 4 | **Style Consistency** | Official Eleven tokens only, `lucide-react` SVGs (zero emojis), Obsidian + Emerald/Mint harmony |
| 5 | **Responsive & RTL** | Zero horizontal scroll at `375px`, `768px`, `1024px`, `1440px` in both `/ar` (RTL) and `/en` (LTR) |
| 6 | **Typography & Color** | 16px base body, `1.5` line-height, semantic tokens (no raw hex in components) |
| 7 | **Animation** | Purposeful `150–300ms` transitions, GPU-composited properties only, `prefers-reduced-motion` respected |
| 8 | **Forms & Feedback** | Visible `<label>` for every input, field-level `ValidationProblemDetails` errors directly under fields |
| 9 | **Navigation** | Predictable active states, deep-linkable tabs/filters via URL search params |
| 10 | **Charts & Data** | Accessible legends, tooltips, never rely on color alone (pair with icons/labels) |
