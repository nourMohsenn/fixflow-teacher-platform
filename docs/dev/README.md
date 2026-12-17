# FixFlow Tech — Teacher Platform Live Demo (`منصتك التعليمية.. باسمك`)

A white-label, multi-tenant, Arabic-first (RTL) demo platform for Egyptian teachers and educational centers built with **Next.js 15, Express, TypeScript, Drizzle ORM, and PostgreSQL**.

## Quick Start (Zero Database Setup)

By default, the app uses **PGlite** (embedded PostgreSQL stored in `./data/pglite`), so it runs immediately without Docker or PostgreSQL credentials.

```bash
# 1. Seed fresh demo data (idempotent)
npm run db:seed

# 2. Start API (http://localhost:4000) and Web (http://localhost:3000)
npm run dev
```

Open **http://localhost:3000** and click any one-click demo login button.

## Demo Accounts (Tenant: `ahmed-samir` — أ. أحمد سمير • فيزياء ثانوية عامة)

| Role | Name | Phone | Password | URL |
|---|---|---|---|---|
| **Teacher** | أ. أحمد سمير | `01000000001` | `Demo@1234` | `/teacher` |
| **Assistant** | أ. كريم طارق | `01000000002` | `Demo@1234` | `/teacher` |
| **Student** | يوسف محمد (`STU-1001`) | `01011111111` | `Demo@1234` | `/student` |
| **Parent** | م. محمد علي (linked to يوسف) | `01022222222` | `Demo@1234` | `/parent` |
| **Public Page** | Teacher branded storefront | — | — | `/t/ahmed-samir` |

**Sample unused activation codes for live demos:**
- `PHY-2026-A101` .. `PHY-2026-A105` (unlocks Course 2 — الفصل الثاني)
- `PHY-2026-B201` .. `PHY-2026-B203` (unlocks Course 3 — الفصل الثالث)

## Monorepo Architecture

```text
packages/
  shared/   # Shared Zod validation schemas & TypeScript DTOs
  db/       # Drizzle PostgreSQL schema, pg/PGlite client switch, DDL init, Arabic seed
apps/
  api/      # Express REST API (port 4000), JWT auth, role guards, multi-tenant queries, provider interfaces
  web/      # Next.js 15 App Router (port 3000), Tailwind CSS, Arabic RTL (Cairo font)
```

### Clean Provider Interfaces (`apps/api/src/providers.ts`)
- `VideoProvider` (`DemoVideoProvider` → swap to **Bunny Stream** or **VdoCipher** signed HLS + DRM)
- `PaymentProvider` (`MockPaymentProvider` → swap to **Paymob** / **Kashier** webhook flow for Vodafone Cash, Fawry, Meeza/Visa)
- `WhatsAppProvider` (`WaMeWhatsAppProvider` → swap to **Meta WhatsApp Cloud API** automated weekly reports)

## Useful Commands

```bash
npm run db:seed      # Re-seed demo tenant 'ahmed-samir'
npm run typecheck    # TypeScript check across all 4 workspaces
npm run test         # Vitest + Supertest API suite (activation codes, exam grading, tenant isolation)
npm run build        # Full production build (shared + db + api + web)
```

## Production Deployment & Next Steps

1. **Database:** Create a free PostgreSQL database on **Neon** or **Supabase**, set `DATABASE_URL`, and run `npm run db:seed`. No code changes needed.
2. **Backend (`apps/api`):** Deploy to **Railway**, **Render**, or a **Hetzner VPS (Coolify + Docker)** with `JWT_SECRET`, `DATABASE_URL`, and `CORS_ORIGIN`.
3. **Frontend (`apps/web`):** Deploy to **Vercel** pointing `NEXT_PUBLIC_API_URL` at the deployed API URL. Replace `{DEMO_URL}` across `docs/marketing/` and `docs/sales/` with the live URL.
4. **Mobile App (Phase 2):** Add `apps/mobile` using **React Native + Expo** consuming the exact same `/api/*` endpoints from `apps/api`, adding native screen-recording prevention (`FLAG_SECURE` on Android / capture detection on iOS).
