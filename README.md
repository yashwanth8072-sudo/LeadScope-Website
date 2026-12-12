# LeadScope — Business Lead Discovery & Enquiry Intelligence Platform

> **Organisation:** BASIXERA TECH  
> **Program:** Online Internship – Project Assignment 02  
> **Project Type:** Full-Stack Web Development

LeadScope is a centralised internal web application built for **BASIXERA TECH** to replace disconnected spreadsheets and ad-hoc search notes with a structured, auditable B2B lead discovery and qualification workflow.

---

## Problem Solved

BASIXERA TECH provides **Website Development**, **UI/UX Design**, **Software Development**, and **AI Solutions**. LeadScope eliminates:
- Duplicated or incomplete prospect records across spreadsheets
- Missing or inconsistent source attribution and suitability rationale
- Difficulty prioritising prospects across research, review, and outreach stages

---

## Ethical & Compliance Guardrails

- **Permitted:** Responsible research using publicly available business information and manual entry or structured imports that retain source attribution (`discoveryOrigin`, `sourceUrl`, `researchDate`) and pass through a mandatory verification review step.
- **Prohibited:** Collecting private personal information, sending unsolicited bulk messages, or bypassing website access restrictions.

---

## Page-by-Page Application Views

| Route | Page | Capabilities |
|---|---|---|
| `/login` | **Sign-In & Registration** | JWT authentication, bordered Sign-In/Register tabs, role demo switcher (`Reviewer / Admin` & `Researcher`) |
| `/dashboard` | **Executive Overview** | Interactive SVG discovery funnel, priority reviews progress widget, and multi-column Kanban pipeline board |
| `/leads` | **Leads Directory** | Multi-criteria search & filtering (industry, location, service tags, 7 statuses, verification state, research dates, archived toggle) + row selection for CSV/PDF export |
| `/leads/new` & `/leads/:id/edit` | **Add / Edit Lead** | Real-time normalized-domain + fuzzy-name duplicate warning (with deliberate override), multi-select service tags, public contact channels, mandatory source attribution, and initial rationale note |
| `/leads/:id` | **Lead Detail & Verification** | 7-stage pipeline control, Reviewer-only Verification Gate, source attribution history, verification-flagged research notes, soft archive/restore, and audit log |
| `/review` | **Verification & Review Queue** | Surfaces unverified leads, imported records, and unresolved flagged notes awaiting Reviewer sign-off |
| `/analytics` | **Analytics & Reports** | Live database-backed Recharts visuals (3D-styled Pipeline Status Distribution & Service Category bar charts, Research Discovery Velocity area chart, Recent Activity feed) + filtered CSV/PDF exports |
| `/settings` | **Team, Permissions & Compliance** | Role permission matrix, workspace team directory, Ethical & Compliance Charter, and source-attributed batch import (`UNVERIFIED` gate enforced) |

---

## Key Architectural Highlights

- **Many-to-Many Service Categorisation:** Leads can require multiple BASIXERA TECH services simultaneously via `ServiceTag` ↔ `LeadServiceTag`.
- **Verification Gate:** All newly created or imported leads default to `UNVERIFIED`. Only `REVIEWER` accounts can verify leads/sources, resolve flagged notes, move leads directly to `REVIEWED`, or soft-archive/restore records.
- **Duplicate Warning vs. Hard Block:** Normalises URLs (`https://`, `http://`, `www.`, paths stripped) and computes token/Levenshtein similarity on business names, warning users of potential duplicates while allowing deliberate overrides for distinct entities.
- **Live Database Persistence:** All workflows, analytics, duplicate checks, and CSV/PDF exports run directly against Prisma-managed database records (no mocked state).

---

## Technology Stack

| Layer | Technology |
|---|---|
| **Frontend** | React 18, TypeScript, Vite, React Router, Tailwind CSS v4 |
| **Data Visualisation & Exports** | Recharts, Custom SVG Funnel & 3D Bar Shapes, jsPDF + jspdf-autotable |
| **Backend** | Node.js, Express, TypeScript, Zod |
| **Database & ORM** | Prisma ORM (`SQLite` for local dev, PostgreSQL-ready schema included) |
| **Authentication** | JWT (`jsonwebtoken`) + `bcryptjs` password hashing + RBAC middleware |

---

## Project Structure

```text
leadscope/
├── client/
│   ├── public/textures/          # Paper canvas texture asset
│   └── src/
│       ├── components/           # AppShell, BrandLogo, PipelineFunnel, PurpleBlueWaveBackdrop
│       ├── context/              # AuthContext (JWT session state)
│       ├── lib/                  # Typed API client + jsPDF report exporter
│       ├── pages/                # 8 page-by-page application views
│       └── types/                # Shared TypeScript models & status metadata
├── server/
│   ├── prisma/
│   │   ├── schema.prisma             # Local SQLite Prisma schema
│   │   ├── schema.postgresql.prisma  # Production PostgreSQL Prisma schema
│   │   └── seed.ts                   # Sample B2B dataset (12 leads, 4 users, 4 service tags)
│   ├── src/
│   │   ├── lib/                  # Prisma singleton, domain normaliser & fuzzy similarity
│   │   ├── middleware/           # requireAuth & requireReviewer RBAC guards
│   │   └── routes/               # auth.ts, leads.ts, analytics.ts
│   └── .env.example              # Environment variable template
├── .gitignore
├── package.json
└── README.md
```

---

## Local Setup

### 1. Prerequisites
- Node.js 20+ and npm 9+

### 2. Configure Environment
```bash
cp server/.env.example server/.env
```
Update `JWT_SECRET` in `server/.env` before deploying.

### 3. Install Dependencies
```bash
npm --prefix server install
npm --prefix client install
```

### 4. Push Schema & Seed Sample Data
```bash
npm run prisma:push
npm run seed
```

### 5. Start Development Servers
Run in two terminals:
```bash
# Terminal 1 — Express API (http://localhost:4001)
npm run dev:server

# Terminal 2 — React Vite Client (http://localhost:5174)
npm run dev:client
```

Open **http://localhost:5174** in your browser.

---

## Demo Accounts

| Name | Email | Password | Role Scope |
|---|---|---|---|
| **Diane Cruz** | `diane.cruz@basixera.tech` | `reviewer123` | `REVIEWER` — Verify leads/sources, resolve flags, archive, manage roles |
| **Miriam Slater** | `miriam.slater@basixera.tech` | `reviewer123` | `REVIEWER` — Verify leads/sources, resolve flags, archive |
| **Harris Whitaker** | `harris.whitaker@basixera.tech` | `researcher123` | `RESEARCHER` — Add/update leads, attach sources, flag notes |
| **Sandra Perry** | `sandra.perry@basixera.tech` | `researcher123` | `RESEARCHER` — Add/update leads, attach sources, flag notes |

---

## API Overview

- **Auth:** `POST /api/auth/login`, `POST /api/auth/register`, `GET /api/auth/me`, `GET /api/auth/users`, `PATCH /api/auth/users/:id/role`
- **Leads & Workflows:** `GET /api/leads`, `GET /api/leads/meta`, `GET /api/leads/duplicates`, `GET /api/leads/:id`, `POST /api/leads`, `PUT /api/leads/:id`, `PATCH /api/leads/:id/status`, `PATCH /api/leads/:id/verify`, `PATCH /api/leads/:id/archive`, `POST /api/leads/:id/sources`, `PATCH /api/leads/:id/sources/:sourceId/verify`, `POST /api/leads/:id/notes`, `PATCH /api/leads/:id/notes/:noteId/resolve`, `POST /api/leads/import`
- **Analytics & Export:** `GET /api/analytics/overview`, `GET /api/analytics/export/csv`

---

## Production Deployment (Render + Vercel with PostgreSQL)

1. Replace `server/prisma/schema.prisma` with `server/prisma/schema.postgresql.prisma` (`provider = "postgresql"`).
2. Set `DATABASE_URL`, `JWT_SECRET`, `PORT`, and `CLIENT_ORIGIN` in your backend host (e.g., Render).
3. Run `npx prisma migrate deploy && npm run build && npm run seed` on the server.
4. Deploy `client/` (e.g., Vercel) with build command `npm run build` and output directory `dist`, routing `/api/*` to your backend URL.
