# Eleven Academy — Brand Guidelines (Canonical Source of Truth)

> Extracted from **Eleven Academy Brand Identity System & Launch Blueprint (Master Edition — Gleem Campus, Alexandria)** and structured for the `brand` and `design-system` skills.

---

## 1. Brand Essence & Positioning

**Meaning of "Eleven":** Most academies stop at 10 out of 10. **Eleven Academy** stands for going one step beyond — turning passive technology consumers into builders, authors, and engineers.

**Visual Emblem — The Crossed Cyber-Quills:**
1. **Classical Scholarship:** Twin fountain nibs signal academic prestige and authorship.
2. **Futuristic Engineering:** Brushed Titanium Silver + Cyber Mint circuit armor expresses coding, robotics, and applied AI without childish mascots.
3. **Dual Mastery:** Two symmetrical quills crossing represent Theory + Hands-On Creation, Mentor + Learner, and Bilingual Fluency (`AR` + `EN`).

---

## 2. Multi-Audience Psychographic Alignment

Every public page and portal flow must simultaneously satisfy three distinct audiences:

| Audience | Role | Psychological Need | What Wins Them on the Web |
|---|---|---|---|
| **Parents (Kids 7–17)** | Economic Buyer | Security, measurable progress, pride | Clear structured tracks, transparent `1,000 EGP/mo` pricing, vetted mentors, real student projects, parent-friendly progress visibility |
| **Kids & Teens (7–17)** | Active Learner | Autonomy, competence, cool factor | Obsidian dark-mode studio aesthetic (never "babyish" clip-art), live Demo Day showcases, clear gamified mastery milestones |
| **Adults (18+)** | Direct Career Buyer | Mastery, career ROI, credibility | Architectural adult-ready UI, rigorous syllabus previews, production capstone portfolios, clean engineering typography |

---

## 3. Verbal Identity & Messaging Framework

### Locked Brand Copy
| Element | English (LTR) | Arabic (RTL) |
|---|---|---|
| **Official Name** | `Eleven Academy` | `أكاديمية إليفن` *(never alter spelling)* |
| **Primary Slogan** | `Level Up to Eleven.` | `ارتقِ إلى المستوى الحادي عشر. (خطوة أبعد من المألوف)` |
| **Kids & Robotics Hook** | `Level Up Their Minds to Eleven.` | `أطفال يبنون بالذكاء الاصطناعي... لا يستبدلهم` |
| **Adults & Core Tracks** | `Don't Just Code.. Level Up to Software Engineering.` | `تأسيس علمي ومهاري يصنع الفارق.. من الصغار إلى المحترفين` |
| **Campus** | `Gleem Campus, Alexandria` | `حرم جليم، الإسكندرية` |

### Voice Archetypes & UX Writing Rules
- **Primary Archetype — The Architect / Guide:** Structured, clear, rigorous, mentor-led.
- **Secondary Archetype — The Innovator:** Bold, builder-first, focused on what students ship.
- **Approved Vocabulary:** Campus (`حرم الأكاديمية`), Studio (`استوديو`), Track (`مسار`), Cohort (`دفعة`), Builder (`صانع`), Capstone (`مشروع تخرج`), Demo Day, Mastery (`إتقان`), Mentor (`موجّه`).
- **Forbidden Vocabulary:** Daycare, tutoring center, cheap, easy, hack, kiddie, passive watching.
- **Interface Microcopy Principles (from `frontend-design`):**
  - **Active voice & specific verbs:** Use *"Save course"*, *"Record cash payment"*, *"Upload assignment"* — never generic *"Submit"*.
  - **Consistent action naming:** If a button says *"Publish"*, the confirmation toast says *"Published"*.
  - **Constructive errors & empty states:** Never apologize vaguely (*"Oops! Something went wrong"*). State what happened and what the user can do next (e.g., *"Access to recordings is locked due to an overdue installment. View your installment schedule to resolve."*).
  - **Sentence case:** Avoid shouting ALL-CAPS labels across UI chrome.

---

## 4. Official Color Palette (Blueprint §5.2)

### Core Brand Primitives
| Name | Token | Hex | Role & Contrast Rule |
|---|---|---|---|
| **Jet Obsidian** | `--eleven-obsidian` | `#090D10` | Primary dark canvas, navbars, sidebars, hero surfaces |
| **Cyber Mint** | `--eleven-mint` | `#00FEA2` | Signature dark-mode highlight, primary dark CTA, active states (**NEVER** use for text on light `#F7F8F7` / `#FFFFFF` backgrounds) |
| **Deep Quill Teal** | `--eleven-teal` | `#254748` | Dark card borders, structural dividers, muted dark badges |
| **Campus Emerald** | `--eleven-emerald` | `#059669` | WCAG AA accessible green for light-mode CTAs, links, headings |
| **Brushed Titanium Silver** | `--eleven-silver` | `#CAC8C5` | Secondary text on dark surfaces, metallic accents |
| **Crisp Alabaster** | `--eleven-alabaster` | `#F7F8F7` | Light-mode page canvas |

### Faculty / Track Accents
| Faculty / Track | Token | Hex |
|---|---|---|
| **Eleven Code** | `--eleven-emerald` / `--eleven-mint` | `#059669` / `#00FEA2` |
| **Eleven Robotics & AI** | `--track-ai` | `#0E7490` |
| **Eleven Design & Media** | `--track-design` | `#8B5CF6` |
| **Eleven Founders & Honors** | `--eleven-gold` | `#F59E0B` |

---

## 5. Typography Specifications (Blueprint §5.3)

| Layer | English (LTR) | Arabic (RTL) | Usage |
|---|---|---|---|
| **Display & Body** | `Plus Jakarta Sans` (400–800) | `IBM Plex Sans Arabic` (400–700) | All web headings, navigation, UI copy, tables |
| **Technical & Code** | `JetBrains Mono` (400–600) | `JetBrains Mono` | Cohort codes (`ECODE-S1`), IDs, numeric tabular data, code blocks |
| **Certificates / Seals** | `Instrument Serif` | `Amiri` | Formal graduation certificates & honors |

- Never attempt to imitate the custom ELEVEN stencil or neon script in body copy; reserve those strictly for official logo lockups.

---

## 6. Official Logo Suite & Misuse Rules (`public/logos/`)

Always render logos via `<BrandLogo variant="..." />` (`src/components/shared/brand-logo.tsx`):

| Variant | Asset File | Allowed Surface |
|---|---|---|
| `lockup-dark` | `Logo with Name version.png` | Dark Obsidian (`#090D10`) headers, sidebars, auth screens |
| `wordmark-dark` | `Name version.png` | Compact dark navbars |
| `mark-color` | `Logo vl4 transperant.png` | Light or dark surfaces (hero emblem, footers, covers) |
| `mark-vector` | `Vector logo version transparent.png` | Small icons (`< 32px`), badges, watermarks |
| `banner` | `Banner slogan transparent.png` | Open-house & promotional banners |

**Prohibited Misuses (§12):**
1. Never place the white-silver wordmark on white/light backgrounds.
2. Never stretch, squash, rotate, tilt, or uncross the symmetrical quills.
3. Never place fine quill linework over busy photography without an Obsidian overlay.
4. Never recolor outside the official palette or apply heavy drop shadows / sticker strokes.
5. Maintain clear space of **≥ 20% of emblem width** on all sides.
