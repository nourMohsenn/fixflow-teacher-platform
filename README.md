# FixFlow Teacher Platform — منصتك التعليمية.. باسمك

[![Live Demo](https://img.shields.io/badge/Live_Demo-fixflow--teacher--platform.vercel.app-059669?style=for-the-badge&logo=vercel&logoColor=white)](https://fixflow-teacher-platform.vercel.app)

[![TypeScript](https://img.shields.io/badge/TypeScript-5.8-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Next.js 15](https://img.shields.io/badge/Next.js-15_App_Router-000000?logo=next.js&logoColor=white)](https://nextjs.org/)
[![Express](https://img.shields.io/badge/Express-REST_API-000000?logo=express&logoColor=white)](https://expressjs.com/)
[![Drizzle ORM](https://img.shields.io/badge/Drizzle-PostgreSQL_/_PGlite-C5F74F?logo=postgresql&logoColor=black)](https://orm.drizzle.team/)
[![Arabic RTL](https://img.shields.io/badge/UI-Arabic_First_RTL-059669)](#dual-mode-eye-safe-design-system)

A **white-label, multi-tenant, Arabic-first (RTL) EdTech SaaS platform** built by **FixFlow Tech** for Egyptian secondary teachers (*Thanaweya Amma*) and educational centers (*السناتر*). Every teacher gets their own branded academy, watermarked video classroom, timed tablet exams, printable A4 scratch-card activation codes, QR center attendance scanner, Egyptian payment flows, and automated parent WhatsApp progress reports.

> **Try the Live Interactive Demo:** **[https://fixflow-teacher-platform.vercel.app](https://fixflow-teacher-platform.vercel.app)**
>
> Direct portals: [Landing & Demo Launcher](https://fixflow-teacher-platform.vercel.app/) · [Teacher Storefront (`/t/ahmed-samir`)](https://fixflow-teacher-platform.vercel.app/t/ahmed-samir) · [Student Classroom (`/student`)](https://fixflow-teacher-platform.vercel.app/student) · [Teacher Dashboard (`/teacher`)](https://fixflow-teacher-platform.vercel.app/teacher) · [Parent Portal (`/parent`)](https://fixflow-teacher-platform.vercel.app/parent)

---

## Visual Preview

| Branded Teacher Storefront (Dark & Light) | Eye-Safe Student Classroom & Exams |
| :---: | :---: |
| ![Teacher Storefront Dark & Light](docs/design/images/final-01-storefront-dark-light.png) | ![Student Classroom Eye-Safe Dark](docs/design/images/final-02-student-eyesafe-dark.png) |

| Warm Paper Daylight Study Mode | Teacher Command Center & Operations |
| :---: | :---: |
| ![Student Warm Paper Light](docs/design/images/final-03-student-warmpaper-light.png) | ![Teacher Command Center Dark & Light](docs/design/images/final-04-teacher-dark-light.png) |

---

## Key Features

- **White-Label Multi-Tenant Storefront (`/t/[slug]`)** — Each teacher runs under their own academy brand, subject theme, bio, course catalog, and strict tenant data isolation.
- **Dual-Mode Eye-Safe Design System** — Instant switching between **Midnight Study Velvet (Dark)** and **Warm Academic Paper (Light)** designed specifically for anti-halation Arabic legibility during long study sessions (`docs/design/02-eye-safe-dark-light-color-plan.md`).
- **Protected Video Classroom (`/student/courses/[id]`)** — Moving dynamic student watermark (name + student code + phone), anti-download controls, lesson syllabus, and pluggable `VideoProvider` interface (ready for **Bunny Stream** / **VdoCipher** DRM).
- **Tablet-Style Auto-Graded Exams** — Question-by-question navigation map, drift-free countdown timer with automatic submission at `00:00`, server-side grading, hidden answer keys before submission, and detailed post-exam breakdown.
- **Printable A4 Scratch Cards & Activation Codes** — One-click batch code generation (`PHY-2026-XXXX`), transactional single-use redemption, print-optimized A4 voucher layout, and formula-injection-safe CSV export.
- **Egyptian Payments Ready** — Instant enrollment flow supporting **Vodafone Cash**, **Fawry**, and **Meeza / Visa**, backed by a clean `PaymentProvider` abstraction (ready for **Paymob** / **Kashier** webhooks).
- **QR Center Attendance System** — Digital student hall-pass QR cards (`STU-1001`), live webcam QR scanning + manual code entry for hall assistants, session rosters, and attendance analytics.
- **Parent Portal & WhatsApp Reports (`/parent`)** — Daylight-friendly dashboard showing active courses, exam grades, attendance history, and one-click Arabic WhatsApp weekly report sharing.
- **Standalone Vercel Beta Mode** — Works out-of-the-box on Vercel via a built-in client-side seeded demo store (`apps/web/src/lib/betaStore.ts`) when no external API is configured, or connects seamlessly to the Express + PostgreSQL backend.

---

## Monorepo Architecture

```text
fixflow-teacher-platform/
├── apps/
│   ├── api/                 # Express REST API, JWT auth, RBAC, multi-tenant routes, Vitest suite
│   └── web/                 # Next.js 15 App Router, Tailwind CSS, Arabic RTL, Dark/Light theme, Beta store
├── packages/
│   ├── shared/              # Shared Zod validation schemas & TypeScript DTOs
│   └── db/                  # Drizzle ORM PostgreSQL schema, pg/PGlite auto-switch, Arabic demo seed
├── docs/
│   ├── business/            # Business plan, positioning & tech stack decision
│   ├── design/              # UI/UX redesign plan, eye-safe color science & high-res mockups
│   ├── dev/                 # Engineering guide, provider abstractions & production checklist
│   ├── marketing/           # Go-to-market content calendar, reels, page setup & ad plan
│   ├── qa/                  # Live demo QA report & pre-beta 29-bug audit
│   ├── reviews/             # Final launch review & release gate
│   └── sales/               # ICP, outreach playbooks, Arabic proposal & 21-day sprint
├── vercel.json              # Monorepo Vercel deployment config
└── .env.example             # Environment variables template
```

### Pluggable Production Providers (`apps/api/src/providers.ts`)

| Capability | Demo Implementation | Production Drop-In |
|---|---|---|
| **Video & DRM** | `DemoVideoProvider` | **Bunny Stream** (signed HLS) or **VdoCipher** (Widevine/FairPlay) |
| **Payments** | `MockPaymentProvider` | **Paymob** / **Kashier** webhooks (Vodafone Cash, Fawry, Meeza/Visa) |
| **WhatsApp** | `WaMeWhatsAppProvider` | **Meta WhatsApp Cloud API** automated weekly parent reports |

---

## Quick Start (Zero Database Setup)

By default, `@fixflow/db` uses **PGlite** (embedded PostgreSQL stored in `./data/pglite`), so the entire stack runs locally with zero Docker or database setup.

```bash
# 1. Install dependencies
npm install

# 2. Seed fresh Arabic demo data (idempotent)
npm run db:seed

# 3. Start API (http://localhost:4000) and Web (http://localhost:3000)
npm run dev
```

Open **http://localhost:3000** and click any one-click demo role button.

### Demo Accounts (Tenant: `ahmed-samir` — أ. أحمد سمير • فيزياء ثانوية عامة)

| Role | Name | Phone | Password | Route |
|---|---|---|---|---|
| **Teacher** | أ. أحمد سمير | `01000000001` | `Demo@1234` | `/teacher` |
| **Assistant** | أ. كريم طارق | `01000000002` | `Demo@1234` | `/teacher` |
| **Student** | يوسف محمد (`STU-1001`) | `01011111111` | `Demo@1234` | `/student` |
| **Parent** | م. محمد علي | `01022222222` | `Demo@1234` | `/parent` |
| **Public Storefront** | Teacher Branded Page | — | — | `/t/ahmed-samir` |

**Unused demo activation codes:**
- `PHY-2026-A101` .. `PHY-2026-A105` (unlocks Course 2)
- `PHY-2026-B201` .. `PHY-2026-B203` (unlocks Course 3)

---

## Scripts & Quality Gates

```bash
npm run dev          # Run Express API + Next.js web app concurrently
npm run db:seed      # Seed/reset demo tenant 'ahmed-samir'
npm run typecheck    # TypeScript check across all 4 workspaces
npm run test         # Vitest + Supertest API & multi-tenant isolation suite
npm run build        # Full production build (shared + db + api + web)
```

---

## Deployment

### Instant Standalone Demo on Vercel
1. Import this repository into **Vercel** (root directory `.` — `vercel.json` handles building `@fixflow/shared` and `apps/web`).
2. Leave `NEXT_PUBLIC_API_URL` unset to run in **Standalone Interactive Beta Mode** with full seeded demo flows directly in the browser.

### Full-Stack Production Deployment
1. **Database:** Provision PostgreSQL on **Neon**, **Supabase**, or a VPS and set `DATABASE_URL`.
2. **API (`apps/api`):** Deploy to **Railway**, **Render**, or **Coolify/Docker** with `DATABASE_URL`, a strong random `JWT_SECRET`, `CORS_ORIGIN`, and `ENABLE_DEMO_LOGIN=false` for client deployments.
3. **Web (`apps/web`):** Deploy to **Vercel** with `NEXT_PUBLIC_API_URL` pointing to your deployed API.

---

## Full Workspace Documentation

<details>
<summary><strong>Browse all project documentation (Engineering, Design, QA, Business, Marketing, Sales)</strong></summary>

### Engineering, Design & QA
- [Developer Guide & Architecture](docs/dev/README.md)
- [UI/UX Redesign Plan](docs/design/01-ui-redesign-plan.md)
- [Eye-Safe Dark & Light Color Science](docs/design/02-eye-safe-dark-light-color-plan.md)
- [Live Demo QA Report](docs/qa/01-demo-qa-report.md)
- [Pre-Beta Bug Audit (29 Issues Identified & Resolved)](docs/qa/02-beta-bug-audit.md)
- [Final Launch Quality Review](docs/reviews/01-final-launch-review.md)

### Business & Go-To-Market
- [Business Plan (Phase 1)](docs/business/01-business-plan.md)
- [Tech Stack Decision](docs/business/02-tech-stack.md)
- [Facebook Page & Post Audit](docs/marketing/00-page-audit.md)
- [Page Setup & WhatsApp Business Copy](docs/marketing/01-page-setup.md)
- ["PRO" Auto-Reply Flow](docs/marketing/02-pro-autoreply-flow.md)
- [14-Day Content Calendar](docs/marketing/03-content-calendar.md)
- [Reel & Demo Video Scripts](docs/marketing/04-reel-scripts.md)
- [Paid Ads & Organic Groups Plan](docs/marketing/05-ads-and-groups.md)
- [Ideal Client Profiles & Lead Sourcing](docs/sales/01-lead-sourcing-and-icp.md)
- [Outreach Scripts](docs/sales/02-outreach-scripts.md)
- [Discovery Call, Demo & 15 Objections](docs/sales/03-discovery-demo-objections.md)
- [Arabic Proposal Template & One-Pager](docs/sales/04-proposal-and-onepager.md)
- [Freelance Profiles](docs/sales/05-freelance-profiles.md)
- [21-Day Sales Sprint](docs/sales/06-21-day-sprint.md)

</details>
