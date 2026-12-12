# LeadScope — Business Lead Discovery & Enquiry Intelligence Platform

**Organisation:** BASIXERA TECH  
**Program:** Online Internship – Project Assignment 02

LeadScope is a centralized internal full-stack web application for B2B prospect research, source attribution, service categorisation, duplicate detection, verification gating, pipeline stage tracking, analytics, and CSV/PDF reporting.

---

## Architecture & Page-by-Page Views

- **`/login`** — JWT authentication & registration with role scopes (`Reviewer / Admin` and `Researcher / Contributor`) plus Ethical & Compliance guardrails.
- **`/dashboard`** — Executive overview featuring the interactive Pipeline Funnel, Priority Reviews widget, and multi-column Kanban pipeline board.
- **`/leads`** — Full Leads Directory with multi-criteria filtering (industry, location, service tags, pipeline status, verification state, research date range, archived toggle) and bulk CSV/PDF export.
- **`/leads/new` & `/leads/:id/edit`** — Structured lead creation/editing with real-time normalized-domain + fuzzy-name duplicate warnings (with deliberate override), multi-tag service assignment, and mandatory source attribution.
- **`/leads/:id`** — Lead Detail profile with Reviewer-only Verification Gate, source attribution history, research rationale notes with verification flags, and audit trail.
- **`/review`** — Dedicated Review & Verification Queue for unverified leads, imported records, and flagged notes.
- **`/analytics`** — Live database-backed Recharts analytics (7-stage distribution, service category demand, research discovery timeline, recent activity feed) and CSV/PDF report exports.
- **`/settings`** — Team roles, Ethical & Compliance Charter, and source-attributed batch import (enforces `UNVERIFIED` gate on import).

---

## Local Setup

```bash
# 1. Install dependencies
npm --prefix server install
npm --prefix client install

# 2. Push Prisma schema & seed sample B2B leads
npm --prefix server run prisma:push
npm --prefix server run seed

# 3. Run backend (port 4001) and frontend (port 5174)
npm run dev:server
npm run dev:client
```

### Demo Accounts
- **Reviewer / Admin:** `diane.cruz@basixera.tech` / `reviewer123`
- **Researcher / Contributor:** `harris.whitaker@basixera.tech` / `researcher123`

---

## PostgreSQL / Production Deployment (Vercel + Render)

For PostgreSQL deployment, swap `server/prisma/schema.prisma` with `server/prisma/schema.postgresql.prisma` and set `DATABASE_URL` to your managed PostgreSQL connection string before running `npx prisma migrate deploy`.
