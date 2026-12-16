# Tech Stack Decision

> Team track: **Next.js · React · Node.js · Express · PostgreSQL**
> Verdict: ✅ **Yes, they work together very well.** No real conflict — just a few overlaps to decide on.

---

## 1. The overlaps (not conflicts)

| Overlap | Explanation | Rule we follow |
|---------|-------------|----------------|
| **Next.js vs React** | Next.js *is* React + routing + server. Not two choices. | Use Next.js for everything with UI. Plain React (Vite) only for embedded widgets. |
| **Next.js API vs Express** | Next.js has its own backend (Route Handlers, Server Actions). Two backends = double work. | **Websites & simple systems → Next.js full-stack only.** **Use a separate Express API only when** a mobile app / desktop app / third party must share the same API, or heavy background jobs / real-time. |

## 2. Recommended additions (same JS/TS skills, no new language)

| Area | Choice | Why |
|------|--------|-----|
| Language | **TypeScript everywhere** | Fewer bugs, shared types between front and back |
| Database | **PostgreSQL** ✅ | Perfect for management systems (relations, reports) |
| ORM | **Prisma** (or Drizzle) | Fast development, migrations, type-safe |
| Validation | **Zod** | Same schemas for forms and API |
| Auth | **Better Auth** / Auth.js | Roles (admin, staff, teacher, doctor) |
| UI | **Tailwind CSS + shadcn/ui** | Fast, professional dashboards |
| Arabic | **next-intl** + `dir="rtl"` + Tailwind logical classes (`ms-`, `me-`, `ps-`) | Arabic-first is our selling point |
| Mobile | **React Native + Expo** | Same React skills → iOS + Android. Avoid Flutter (new language). |
| Desktop | **PWA first**, **Electron** only when offline/hardware needed (printers, barcode, no internet) | Most Egyptian SME "desktop" needs are solved by an installable web app |
| Monorepo | **Turborepo + pnpm workspaces** | Share UI, types, DB between web / API / mobile |
| WhatsApp | **WhatsApp Cloud API** (Meta) | Reminders, invoices, parent notifications |
| Payments | **Paymob / Fawry / Kashier** (Egypt), Stripe/Paddle for international where available | Local payment methods + InstaPay/wallets |
| Hosting | Next.js on **Vercel**; API + Postgres on a **VPS (Hetzner/DigitalOcean) with Coolify + Docker**, or managed Postgres (**Neon/Supabase**) | One cheap VPS can host many small clients → good margin on monthly fees |

## 3. Architecture patterns

**A. Website / simple system (most first clients)**
```
Next.js (UI + Server Actions + Route Handlers) ──> Prisma ──> PostgreSQL
```

**B. Product with mobile/desktop apps (center/clinic system v2)**
```
apps/web     (Next.js dashboard)  ─┐
apps/mobile  (Expo app)           ─┼──> apps/api (Express + Zod) ──> Prisma ──> PostgreSQL
apps/desktop (Electron, optional) ─┘                │
packages/ui, packages/db, packages/types           └──> WhatsApp API, Paymob, jobs (BullMQ + Redis)
```

## 4. Fix Flow Starter Kit (Developer's first job)

Build once, reuse for every client → deliver in days, not months:
- Auth + roles & permissions
- Arabic/English RTL dashboard layout
- Generic CRUD tables with search/filter/export (Excel/PDF)
- Invoices & payments module
- Reports/charts page
- WhatsApp notification service
- Multi-tenant ready (one deployment, many centers/clinics) → enables the monthly SaaS model

First product on top of it: the **Teacher Platform** (the one the Facebook ad promotes), using architecture **B**, since the web and mobile app share one Express API. The Center edition reuses the same modules.

### Teacher Platform: the technically hard parts
| Feature | Approach |
|---------|----------|
| Video protection | Use a DRM / secure video host (**VdoCipher** or **Bunny Stream** with token auth and HLS). Overlay the student's name and phone as a dynamic watermark. Limit how many devices one student can use. Block screenshots and recording on Android (`FLAG_SECURE`) and detect screen recording on iOS. |
| Activation codes | Batch-generate one-time codes that unlock a course or month. The teacher prints them and sells them in centers or bookshops. |
| Online payments | Paymob or Kashier (cards, Vodafone Cash and other wallets, Fawry reference numbers). Unlock the course automatically from the payment webhook. |
| Exams | Question bank, timed exams, auto-grading for multiple choice, results visible to parents |
| QR attendance | Each student has a QR code. The teacher or assistant scans it with the mobile app in the hall. |
| Parent reports | Weekly WhatsApp message (Cloud API): attendance, exam scores, payments due |
| White-label | Each teacher gets their own domain or subdomain, logo and colors. One multi-tenant codebase serves all of them. |
