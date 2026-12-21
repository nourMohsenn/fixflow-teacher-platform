# 02 — Dual-Mode (Dark & Light) Eye-Safe Color System & Psychology Plan

> **Owner:** UI/UX Designer · **Scope:** Complete Dark + Light UI Color Architecture for FixFlow Tech Teacher Platform  
> **Research Focus:** (1) Student Ocular Comfort in Night Study, (2) Student Attraction & Motivation, (3) Teacher Prestige & Conversion

---

## 1. Why Our Previous Dark Palette Needed Upgrading

| Optical / Psychological Problem | Old Palette (`globals.css` / v1) | Impact on Students & Teachers |
|---|---|---|
| **1. Halation & Astigmatism Blur** | `#FFFFFF` pure white text on `#050914` / `#060B16` (~19.8:1 extreme contrast) | Causes glowing halos around connected Arabic letters and dots (`نقاط`), straining the iris during 2–4 hour night study sessions. |
| **2. High Blue-Light Neon Glare** | Saturated Neon Cyan `#22D3EE` + Electric Blue `#3B82F6` | Peak short-wavelength (`450–490nm`) glare causes visual fatigue at night and feels like a developer/crypto tool rather than an academic institution. |
| **3. Missing Unified Dark/Light Toggle** | Hardcoded dark-only CSS in `globals.css` | Students studying in daylight, assistants in bright halls, and parents outdoors need a warm, glare-free Light UI alongside an eye-safe Dark UI. |
| **4. Missing Teacher Prestige Hues** | Cold cyan/slate everywhere | Teachers investing 15,000–45,000 EGP respond strongly to **Academic Royal Indigo** (authority), **Warm Gold/Amber** (excellence & revenue prestige), and **Emerald** (growth). |

---

## 2. Research Findings: Color Science for Students & Teachers

### A. Best Colors for Student Eyes (Long Study Sessions & Exam Focus)
1. **Anti-Halation Velvet Surfaces (`#12141C` → `#1A1D27` → `#232734`):** Shifting away from pitch black (`#000000` / `#050914`) to soft graphite-charcoal reduces pupil dilation shock and eliminates OLED scroll smearing.
2. **Warm Parchment Off-White Text (`#EAE7E1`):** Capping primary text luminance at ~88% with a subtle warm undertone achieves a **12.4:1 contrast ratio** (exceeding WCAG AAA) while eliminating letter-bleed halos on Arabic script.
3. **Warm Book-Paper Light Mode (`#F5F4EF` Canvas + `#181B25` Charcoal Ink):** Pure `#FFFFFF` full-screen backgrounds act like a lightbox; warm alabaster ivory mimics physical textbook paper and reduces daytime squinting.
4. **Sage-Emerald Wavelength (`#34D399` Dark / `#059669` Light):** Human photoreceptors process green-teal wavelengths (`~530–555nm`) with the least ciliary muscle effort, lowering heart rate and exam anxiety during timed quizzes.

### B. Best Colors for Attracting & Motivating Thanaweya Amma Students
1. **Soft Royal Indigo (`#818CF8` Dark / `#4338CA` Light):** Psychologically linked to intelligence, wisdom, and modern premium digital products (Coursera, Linear, Discord/Notion aesthetic that Gen-Z students love — sophisticated, never childish).
2. **Warm Amber-Gold Micro-Bursts (`#F59E0B` / `#E5A93C`):** Stimulates optimism, dopamine reward loops, streaks (`🔥 سلسلة ٥ أيام`), and progress milestones without the panic/cortisol spike of red or the eye burn of neon yellow.

### C. Best Colors for Attracting Teachers & Center Owners (B2B Conversion)
1. **Deep Royal Indigo & Midnight Slate (60% Structural Foundation):** Signals institutional stability, DRM security, and academic authority.
2. **Academic Gold / Ochre (10% Prestige Seal):** Evokes top honors, verified educator status, and financial prosperity (`٤٨,٥٠٠ ج.م` revenue highlights, Founding Client offer, printed center scratch cards).
3. **Action Emerald (Conversion CTA — Von Restorff Isolation Effect):** Against a calm indigo-graphite workspace, emerald CTAs (`ابدأ تجربتك`, `اشترك الآن`, `تأكيد الدفع`) stand out effortlessly as a non-threatening "Go / Growth" trigger.

---

## 3. Production Design Tokens (Dark UI + Light UI)

Every screen (`/`, `/t/[slug]`, `/student`, `/student/courses/[id]`, `/teacher`, `/parent`) inherits from these semantic CSS variables and supports instant `[🌙 ليلي مريح | ☀️ نهاري ورقي]` toggling via `data-theme="dark" | "light"` (persisted in `localStorage` with `prefers-color-scheme` fallback):

| Semantic Token | `🌙 Dark UI` ("Midnight Study Velvet") | `☀️ Light UI` ("Warm Academic Paper") | UI Usage |
|---|---|---|---|
| `--bg-canvas` | `#12141C` | `#F5F4EF` | Main page background (zero glare) |
| `--bg-surface-1` | `#1A1D27` | `#FFFFFF` | Cards, sidebar, header, exam container |
| `--bg-surface-2` | `#232734` | `#ECEAE2` | Inputs, pills, nested boxes, table headers |
| `--bg-elevated` | `#2B3040` | `#E2DFD5` | Hover states, active option cards, modals |
| `--border-subtle` | `#2E3344` | `#E2DFD7` | Calm structural card borders |
| `--text-primary` | `#EAE7E1` *(Anti-halation)* | `#181B25` *(Charcoal ink)* | Headings, Arabic lesson titles, exam questions |
| `--text-secondary` | `#A3A8B8` | `#575D6E` | Descriptions, metadata, timestamps (WCAG AA+) |
| `--brand-indigo` | `#818CF8` *(Soft Periwinkle)* | `#4338CA` *(Royal Indigo)* | Brand identity, active tabs, selected exam option, progress |
| `--action-emerald`| `#34D399` *(Soft Sage-Mint)* | `#059669` *(Deep Emerald)* | Primary conversion CTAs, unlocked status, attendance OK |
| `--prestige-gold` | `#E5A93C` *(Warm Ochre-Gold)* | `#D97706` *(Rich Amber)* | Verified Teacher seal, revenue highlights, streaks, timers |
| `--danger-soft` | `#F87171` *(Muted Coral)* | `#DC2626` *(Clean Crimson)* | Validation alerts (used sparingly to avoid "red-pen" stress) |

### Dynamic Per-Teacher Subject Presets (Eye-Safe in Both Modes)
Teachers can pick their subject signature while preserving anti-halation surfaces:
- **Physics / Math (`فيزياء / رياضيات`):** Royal Indigo (`#818CF8` / `#4338CA`) + Gold (`#E5A93C`)
- **Chemistry / Biology (`كيمياء / أحياء`):** Sage Emerald (`#34D399` / `#059669`) + Soft Indigo (`#818CF8`)
- **Arabic / Humanities (`لغة عربية / مواد أدبية`):** Warm Academic Gold-Amber (`#E5A93C` / `#B45309`) + Deep Teal (`#2DD4BF` / `#0F766E`)

---

## 4. 60–30–10 Application Rule Across Screens

- **60% Calm Eye-Safe Neutrals:** `--bg-canvas` and `--bg-surface-1` keep cognitive load low during reading, video lectures, and grading.
- **30% Trust & Clarity Structure:** `--text-primary`, `--text-secondary`, and `--brand-indigo` organize hierarchy, navigation, and active learning progress.
- **10% High-Value Motivators & Conversion CTAs:** `--action-emerald` drives enrollments/payments and `--prestige-gold` highlights streaks, timers, verified academy badges, and teacher revenue KPIs.
