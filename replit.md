# Workspace

## Overview

pnpm workspace monorepo using TypeScript. Each package manages its own dependencies.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **API framework**: Express 5
- **Frontend**: React + Vite
- **Database**: MongoDB via Mongoose for CivicConnect (requires `MONGODB_URI` secret)
- **Legacy database package**: PostgreSQL + Drizzle ORM scaffold remains in `lib/db`
- **Validation**: Zod (`zod/v4`), generated request/response schemas
- **API codegen**: Orval (from OpenAPI spec)
- **Build**: esbuild (CJS bundle)

## Key Commands

- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only, for PostgreSQL/Drizzle scaffold)
- `pnpm --filter @workspace/api-server run dev` — run API server locally
- `pnpm --filter @workspace/civicconnect run dev` — run CivicConnect frontend locally

## CivicConnect

CivicConnect is a beginner-friendly full stack complaint mapping and resolution system.

- **Frontend artifact**: `artifacts/civicconnect`
- **Backend API**: `artifacts/api-server`
- **API contract**: `lib/api-spec/openapi.yaml`
- **Generated React client**: `lib/api-client-react`
- **Generated server validation schemas**: `lib/api-zod`

### First-version features

- Landing page
- User signup and login
- Create complaint form with manual latitude and longitude coordinate inputs
- View my complaints
- Map View with Leaflet markers for complaints that have coordinates
- Admin view of all complaints
- Admin update complaint status
- Simple complaint status summary
- Automatic complaint priority: descriptions containing words like urgent, danger, or accident are marked High; other complaints default to Medium
- Duplicate complaint detection: before saving, the form checks for existing complaints with the same category and a similar title or location; users can still submit after confirming

### Backend structure

- `artifacts/api-server/src/routes/auth.ts` — signup, login, logout, current user
- `artifacts/api-server/src/routes/complaints.ts` — complaint creation, duplicate checking, user list, map list, admin list, status update, summary, and priority assignment
- `artifacts/api-server/src/models/User.ts` — Mongoose user model
- `artifacts/api-server/src/models/Complaint.ts` — Mongoose complaint model with status, priority, and optional coordinates
- `artifacts/api-server/src/lib/mongodb.ts` — MongoDB connection helper
- `artifacts/api-server/src/lib/password.ts` — beginner-friendly password hashing helper using Node crypto
- `artifacts/api-server/src/middlewares/auth.ts` — login and admin route protection

### Required configuration

- `SESSION_SECRET` is already configured.
- `MONGODB_URI` is required for signup, login, and complaint persistence.
