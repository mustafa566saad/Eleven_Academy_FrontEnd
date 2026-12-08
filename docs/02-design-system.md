# 02 — Brand Identity & Design System

This design system implements the **Eleven Academy Brand Identity System & Launch Blueprint (Master Edition — Gleem Campus, Alexandria)**.

---

## 1. Verbal Identity (Locked)

| Attribute | English (LTR) | Arabic (RTL) |
|---|---|---|
| **Official Name** | `Eleven Academy` | `أكاديمية إليفن` *(locked spelling)* |
| **Primary Slogan** | `Level Up to Eleven.` | `ارتقِ إلى المستوى الحادي عشر. (خطوة أبعد من المألوف)` |
| **Campus** | `Gleem Campus, Alexandria` | `حرم جليم، الإسكندرية` |
| **Preferred Vocabulary** | Campus, Studio, Track, Cohort, Builder, Capstone, Demo Day, Mastery, Mentor | حرم الأكاديمية، مسار، دفعة، مشروع تخرج، إتقان، موجّه |
| **Avoid** | Daycare, tutoring center, cheap, easy, hack, kiddie | أي صياغة طفولية أو تسويق رخيص |

---

## 2. Official Color Tokens (`src/app/globals.css`)

| Token | Hex | Tailwind Class | Approved Usage |
|---|---|---|---|
| `--eleven-obsidian` | `#090D10` | `bg-eleven-obsidian` / `text-eleven-obsidian` | Primary dark canvas, navbars, sidebars, hero sections |
| `--eleven-mint` | `#00FEA2` | `bg-eleven-mint` / `text-eleven-mint` | Dark-mode CTAs, active nav highlights, progress bars (**never** body text on light backgrounds) |
| `--eleven-teal` | `#254748` | `border-eleven-teal` / `bg-eleven-teal` | Dark card borders, structural dividers, subheaders |
| `--eleven-emerald` | `#059669` | `bg-eleven-emerald` / `text-eleven-emerald` | WCAG AA primary CTA, links, and headings on light backgrounds |
| `--eleven-silver` | `#CAC8C5` | `text-eleven-silver` | Muted text on dark surfaces, metallic accents |
| `--eleven-alabaster` | `#F7F8F7` | `bg-eleven-alabaster` | Light-mode page canvas |
| `--track-ai` | `#0E7490` | `text-track-ai` / `bg-track-ai` | Eleven Robotics & AI faculty accent |
| `--track-design` | `#8B5CF6` | `text-track-design` / `bg-track-design` | Eleven Design & Media faculty accent |
| `--eleven-gold` | `#F59E0B` | `text-eleven-gold` / `bg-eleven-gold` | Honors, graduation badges & Founders track |

---

## 3. Bilingual Typography

Loaded via `next/font/google` in `src/app/[locale]/layout.tsx`:

- **English (LTR):** `Plus Jakarta Sans` (`--font-plus-jakarta`) — Display & Body
- **Arabic (RTL):** `IBM Plex Sans Arabic` (`--font-ibm-arabic`) — Display & Body
- **Code & Technical IDs:** `JetBrains Mono` (`--font-jetbrains-mono`) — Cohort codes, API keys, code blocks

`src/app/globals.css` automatically switches the active font family based on `html[dir="rtl"]` vs `html[dir="ltr"]`.

---

## 4. Official Logo Suite (`public/logos/` & `<BrandLogo />`)

Always use `<BrandLogo variant="..." />` from `src/components/shared/brand-logo.tsx`:

| Variant | File in `public/logos/` | Surface Rule (Blueprint §12) |
|---|---|---|
| `lockup-dark` | `Logo with Name version.png` | Dark obsidian surfaces only (headers, sidebars, auth) |
| `wordmark-dark` | `Name version.png` | Compact dark navbars |
| `mark-color` | `Logo vl4 transperant.png` | 3D metallic Cyber-Quill emblem on light or dark backgrounds |
| `mark-vector` | `Vector logo version transparent.png` | Small icons (`< 32px`), badges, watermarks |
| `banner` | `Banner slogan transparent.png` | Hero banners & open-house visuals |

**Logo Don'ts (§12):**
- Never place white wordmarks on light/white backgrounds.
- Never stretch, tilt, rotate, recolor outside the palette, or add heavy drop shadows.
- Maintain clear space around the emblem (≥ 20% of width).

---

## 5. RTL / LTR Logical CSS Rules

Every layout and component MUST use **CSS Logical Properties** so Arabic (`rtl`) and English (`ltr`) mirror automatically without `rtl:` overrides:

| Avoid (Physical) | Use Instead (Logical) |
|---|---|
| `ml-*` / `mr-*` | `ms-*` / `me-*` |
| `pl-*` / `pr-*` | `ps-*` / `pe-*` |
| `left-*` / `right-*` | `start-*` / `end-*` |
| `text-left` / `text-right` | `text-start` / `text-end` |
| `border-l` / `border-r` | `border-s` / `border-e` |
| `rounded-l-*` / `rounded-r-*` | `rounded-s-*` / `rounded-e-*` |

Directional icons (arrows, chevrons) should mirror based on `isRtlLocale(locale)`.

---

## 6. Currency & Timezone Formatting

- **Currency (`src/lib/format/currency.ts`):** Always format monetary values with `formatEGP(amount, locale)` → `EGP` (`ج.م` in Arabic, `EGP` in English).
- **Dates & Times (`src/lib/format/datetime.ts`):** Backend stores UTC ISO 8601 timestamps. Always format with `formatCairoDate`, `formatCairoDateTime`, or `formatCairoTime` (`timeZone: "Africa/Cairo"`).
