# 01 — UI/UX Redesign Plan & Designed Screen Concepts

> **Owner:** UI/UX Designer · **Product:** FixFlow Tech — Teacher Platform (`منصتك التعليمية.. باسمك`)  
> **Target Market:** Egyptian Secondary / Thanaweya Amma Teachers, Educational Centers (`السناتر`), Students & Parents  
> **Frontend Stack:** Next.js 15 App Router · Tailwind CSS · Arabic-First RTL (`Cairo` + Monospace LTR tokens)

---

## 1. Executive UI Audit (Why the Current MVP Needs a Commercial Upgrade)

Auditing all 5 routes and 5 shared components in `apps/web/src/` revealed **5 high-impact UI/UX bottlenecks** holding the demo back from feeling like a **15,000–45,000 EGP** premium product:

| # | Area Audited | Current Issue in Code | Business & UX Impact |
|---|---|---|---|
| **1** | **White-Label Identity Collision**<br>`components/Navbar.tsx`<br>`app/t/[slug]/page.tsx` | Every screen shows the `FF FixFlow Tech` header and hardcoded `cyan-400` / `navy-950`, ignoring `tenant.brandColor` and `tenant.accentColor` already present in `packages/shared/src/types.ts`. The 4-button demo switcher lives inside the main navbar. | Contradicts the core pitch **"منصتك التعليمية.. باسمك"**. On mobile (360–390px), the navbar wraps into 2–3 rows (~130px tall). |
| **2** | **Monotonous Visual Hierarchy**<br>`app/globals.css`<br>`app/page.tsx` | Every container uses the identical `.glass-card` (`rgba(17, 27, 46, 0.78)`). Course cards on `/t/[slug]` use empty dark boxes with a generic `<PlayCircle>` icon. | Hero offers, primary CTAs, KPIs, and secondary tables share the same visual weight; lacks the prestige of top Egyptian teacher platforms. |
| **3** | **Passive Student Classroom & Long-Scroll Exam**<br>`app/student/page.tsx`<br>`app/student/courses/[id]/page.tsx` | No "Resume Last Lesson" (`استكمل آخر محاضرة`) hero, no course completion progress bar, no PDF handout (`ملزمة الحصة`) chip, and all exam questions render in one vertical dump. | Thanaweya Amma students expect a **3-tier syllabus** (`الفصل ← المحاضرة ← فيديو + ملزمة + امتحان`) and a focused **Ministry Tablet Exam** experience. |
| **4** | **Desktop-Heavy Center Operations & Table Print**<br>`app/teacher/page.tsx`<br>`components/QrScanner.tsx` | Horizontal wrapping tab pills instead of an RTL sidebar; 5–6 column tables overflow on phones; `window.print()` prints a raw HTML table. | Egyptian teachers sell physical **scratch/activation cards** (`كروت السنتر والمكتبات`) and assistants scan 150+ students at hall doors on mobile phones. |
| **5** | **Technical Parent Portal & Raw `<pre>` Block**<br>`app/parent/page.tsx` | Low-contrast `11px–12px` slate text on dark `#060B16`; WhatsApp preview rendered inside a raw `<pre>` block. | Parents (ages 40–60) check reports outdoors on mobile; a realistic **WhatsApp Chat Bubble** + **Daylight Mode** builds instant trust during sales demos. |

---

## 2. Research Insights: Egyptian EdTech & 2026 Arabic RTL Standards

1. **Why Egyptian Teachers Buy Independent Platforms Over Aggregators (`الخطة` / `أبواب` / `نون`):**
   - **Personal Brand Prestige:** The teacher wants *their* name, *their* subject identity (Physics Electric Blue, Chemistry Emerald, Arabic Royal Amber), and *their* student community front and center.
   - **Hybrid Center + Online Workflow:** Revenue flows through **printed center voucher cards**, **Vodafone Cash / InstaPay**, and **Fawry** — payment options must use familiar visual cues, not plain text buttons.
   - **Parent Peace of Mind:** Automated weekly WhatsApp reports are a decisive closer when pitching center owners and star teachers.
2. **Native Arabic RTL Ergonomics (Not "Mirrored English"):**
   - **Right-Anchored F-Pattern Gravity:** Primary navigation (RTL sidebar), teacher identity, status badges, and primary CTAs anchor on the **right**.
   - **Strict LTR Exceptions (`dir="ltr"`):** Video scrubbers, countdown timers (`14:22`), activation codes (`PHY-2026-A101`), student codes (`STU-1001`), phone numbers, and chronological revenue charts flow left-to-right.
   - **Arabic Script Breathing Room:** Line heights of `1.65–1.8` and minimum body size of `14px` (`15px–16px` on `/parent`) prevent Arabic ascenders/descenders and diacritics from crowding.

---

## 3. The 4 Designed UI Upgrades (Screen-by-Screen Blueprint)

### UI Design 1 — "Neo-Academy Prestige" (Dynamic White-Label Storefront & Sales Hero)
**Target Files:** `apps/web/src/app/t/[slug]/page.tsx`, `apps/web/src/app/page.tsx`, `apps/web/src/components/Navbar.tsx`

- **True White-Label Header (`TenantNavbar`) + Floating Demo Switcher (`DemoFloatingDock`):**
  - On `/t/[slug]`, `/student`, `/teacher`, and `/parent`, replace the FixFlow header with the **Teacher's Academy Brand Header** (`logoText` monogram, academy name, grade selector, student login / WhatsApp support).
  - Move role switching (`المدرس | الطالب | ولي الأمر | صفحة المدرس`) into a compact, collapsible **Floating Demo Pill** pinned to `bottom-4 left-4` (with a `Powered by FixFlow Tech` subtle footer badge).
- **Dynamic Subject Theming via CSS Variables:**
  - Map `tenant.brandColor` and `tenant.accentColor` onto `--tenant-primary` and `--tenant-accent` at the layout boundary so Physics, Chemistry, Biology, and Arabic tenants automatically look bespoke.
- **Interactive "Try Your Name & Subject" Switcher on `/` (`HomePage`):**
  - Let visiting teacher leads toggle between **⚡ فيزياء**, **🧪 كيمياء**, and **📖 لغة عربية** (or type their own name `"منصة أ. ..."`) right in the landing hero to watch the platform re-brand live.
- **Rich Course Cards:**
  - Add grade badge (`الصف الثالث الثانوي`), chapter artwork header, content breakdown chips (`٦ محاضرات` • `٣ ملازم PDF` • `٢ امتحان`), free-preview badge (`الحصة ١ مجاناً`), price in bold EGP, and dual CTAs (`تفعيل بكود` + `فودافون كاش / فوري`).

---

### UI Design 2 — "Focus Classroom & Ministry Tablet Exam" (Student Experience)
**Target Files:** `apps/web/src/app/student/page.tsx`, `apps/web/src/app/student/courses/[id]/page.tsx`, `apps/web/src/components/WatermarkedVideo.tsx`

- **Bento Student Dashboard (`/student`):**
  - **Hero Card (Right 8 cols):** *"استكمل آخر محاضرة"* (`Resume Learning`) with lesson progress bar, completion percentage, streak chip (`🔥 سلسلة مذاكرة ٥ أيام`), and direct shortcuts to `ملزمة PDF` and `واجب المحاضرة`.
  - **Digital Hall Pass (Left 4 cols):** Wallet-style ID card displaying the student's QR code, `STU-1001`, center group schedule, attendance rate badge, and a **"تكبير الكارت لبوابة السنتر"** full-screen modal button.
  - **Segmented Scratch-Card Bar:** High-visibility activation code bar formatted for `PHY-2026-XXXX` with 1-click paste & demo fill.
- **Cinema Course Player & Syllabus Drawer (`/student/courses/[id]`):**
  - Ambient dark video theater stage with smooth anti-piracy dynamic watermark, quality selector badge (`720p توفير الباقة / 1080p`), and structured tabs below the video (`نظرة عامة`, `ملزمة الحصة PDF`, `امتحانات الفصل`).
- **Ministry Tablet-Style Exam Cockpit:**
  - Replace the long vertical question list with a **focused single-question card**, **numbered question navigator pills** (`1..N` showing answered ✓, current, and flagged ⚑), **sticky countdown timer**, `السابق / التالي` navigation, and rich post-submission answer review cards.
- **Egyptian Payment Drawer:**
  - Visual payment method cards for **Vodafone Cash**, **Fawry Reference Code**, and **Meeza / Visa** with clear step-by-step confirmation feedback.

---

### UI Design 3 — "Center Command & Printable Scratch Vouchers" (Teacher & Assistant Workspace)
**Target Files:** `apps/web/src/app/teacher/page.tsx`, `apps/web/src/components/RevenueChart.tsx`, `apps/web/src/components/QrScanner.tsx`

- **RTL SaaS Navigation Shell:**
  - **Desktop:** Persistent right-hand RTL sidebar (`نظرة عامة`, `الطلاب والمجموعات`, `كروت التفعيل`, `بنك الامتحانات`, `بوابة حضور QR`) + top quick-action bar (`+ توليد كروت`, `+ حصة حضور`).
  - **Mobile:** Sticky bottom 5-icon navigation bar so center assistants can operate one-handed.
- **Actionable KPI & Revenue Analytics:**
  - 4 KPI cards with trend badges and payment-channel breakdown (`كروت السنتر` vs. `فودافون كاش` vs. `فوري`).
- **A4 Printable Scratch-Card Voucher Grid (`@media print`):**
  - When the teacher clicks **`طباعة كروت السنتر (A4)`**, render an 8-card-per-page dashed cut-sheet where each voucher shows: Academy Name & Logo, Course Title, Price (`٢٥٠ ج.م`), Monospace Activation Code (`PHY-2026-A104`), Mini QR Code, and Redemption URL.
- **0.3-Second Door-Gate QR Check-in Mode:**
  - Large high-contrast verification card (`✓ مسموح بالدخول — مسدد الاشتراك` in emerald, or `⚠ غير مسجل بالكورس` in amber/rose) + mobile student cards instead of horizontal-scroll tables on small viewports.

---

### UI Design 4 — "Daylight-Clear Parent Portal & Authentic WhatsApp Bubble"
**Target Files:** `apps/web/src/app/parent/page.tsx`

- **Daylight / High-Contrast Theme Option:**
  - Default `/parent` (or provide a 1-tap `☀️ وضع نهاري واضح / 🌙 وضع ليلي` toggle) to a crisp, high-contrast light surface (`#F8FAFC` background, `#0F172A` text, `15px–16px` font size) tailored for parents reading on smartphones outdoors.
- **Traffic-Light Reassurance Header:**
  - Plain-Arabic summary banner at the very top:
    - Emerald: `● حالة مطمئنة — يوسف حضر ٤ من ٤ حصص هذا الشهر ومتوسط درجاته ٩٠٪`
    - Amber/Rose when attendance `< 75%` or recent exam failed.
- **Visual Attendance Pills & Grade Comparison Bar:**
  - Session-by-session visual pills (`حاضر ✓`, `متأخر`, `غائب`) and exam score bars comparing the student's score against the group average.
- **Authentic WhatsApp Chat Bubble Preview:**
  - Replace the `<pre>` tag with a realistic WhatsApp message bubble (header, formatted bold lines, timestamp `04:30 PM ✓✓`, and large emerald **`إرسال التقرير على واتساب الآن`** CTA).

---

## 4. Design System Token Architecture (`tailwind.config.ts` & `globals.css`)

Replace single-surface `.glass-card` styling with a **4-layer semantic token system** supporting both Dark Mode (default for Student/Teacher) and Daylight Mode (optional toggle + Parent Portal), plus dynamic tenant colors:

```css
:root {
  /* Dynamic Tenant Brand (injected from TenantDTO.brandColor & accentColor) */
  --tenant-primary: 34 211 238;   /* Default Cyan #22D3EE — overridden per teacher */
  --tenant-accent: 59 130 246;    /* Default Blue #3B82F6 — overridden per teacher */

  /* 4-Level Surface Hierarchy (Dark Theme) */
  --bg-canvas: #070B14;           /* Page background */
  --bg-surface-1: #0D1526;        /* Primary cards & sidebar */
  --bg-surface-2: #131F36;        /* Nested cells, inputs, subtle boxes */
  --bg-surface-elevated: #192846; /* Hover states, modals, active pills */
  --border-subtle: rgba(148, 163, 184, 0.14);
  --border-strong: rgba(148, 163, 184, 0.28);
}

[data-theme="daylight"] {
  --bg-canvas: #F8FAFC;
  --bg-surface-1: #FFFFFF;
  --bg-surface-2: #F1F5F9;
  --bg-surface-elevated: #E2E8F0;
  --border-subtle: rgba(15, 23, 42, 0.10);
  --border-strong: rgba(15, 23, 42, 0.20);
}
```

### Typography Scale (Arabic `Cairo` + Monospace `JetBrains Mono` / `ui-monospace`)
- **Hero Display:** `32px–44px`, `font-extrabold (800)`, `line-height: 1.3`
- **Section Heading:** `20px–24px`, `font-extrabold (800)`, `line-height: 1.4`
- **Card Title:** `15px–17px`, `font-bold (700)`, `line-height: 1.5`
- **Body Copy:** `14px` (`15.5px` on `/parent`), `font-medium (500)`, `line-height: 1.75`
- **LTR Codes / Timers / Currency:** Monospace with `dir="ltr"` and `tabular-nums`

---

## 5. Phased Implementation Plan (Zero Backend Breaking Changes)

All 4 UI designs work 100% against the existing `@fixflow/api` endpoints and `@fixflow/shared` DTOs:

1. **Phase 1 — Brand Separation & High-Converting Storefront (Highest Sales Impact)**
   - Add dynamic `--tenant-primary` / `--tenant-accent` CSS variables powered by `TenantDTO`.
   - Split `Navbar.tsx` into `FixFlowNavbar` (for `/`), `TenantHeader` (for `/t/[slug]`, `/student`, `/teacher`, `/parent`), and `DemoRoleDock` (floating bottom-left switcher).
   - Redesign `/` with the live **"جرّب منصتك باسمك وتخصصك"** interactive preview and upgrade `/t/[slug]` into the **Neo-Academy Prestige** storefront.
2. **Phase 2 — Student Focus Classroom, Tablet Exam & Daylight Parent Portal**
   - Upgrade `/student` into the Bento Resume + Wallet QR Pass layout + visual Egyptian Payment Drawer.
   - Upgrade `/student/courses/[id]` exam runner into the single-question **Ministry Tablet Exam Cockpit**.
   - Redesign `/parent` with Daylight Mode, Traffic-Light Reassurance Header, and the **WhatsApp Chat Bubble** component.
3. **Phase 3 — Center Operations Command & Printable A4 Scratch Cards**
   - Upgrade `/teacher` to an RTL Sidebar + Mobile Bottom Tab Bar layout.
   - Add the `@media print` **A4 Cut-Ready Scratch Voucher Sheet** for activation codes and the **Door-Gate QR Verification Card** in `QrScanner.tsx`.
