# Workspace

## Overview

pnpm workspace monorepo using TypeScript. AgriRecords — a mobile farming record management app built with React Native (Expo) + Express backend + PostgreSQL.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **API framework**: Express 5
- **Database**: PostgreSQL + Drizzle ORM
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **Auth**: bcryptjs + jsonwebtoken (JWT, 30-day tokens)
- **Mobile**: Expo (React Native) with expo-router
- **API codegen**: Orval (from OpenAPI spec)
- **Build**: esbuild (CJS bundle)

## Artifacts

### `agrirecords` — Mobile App (Expo)
- **Preview path**: `/`
- **Screens**: Login, Register, Dashboard, Records (Planting/Fertilizer/Pesticide/Harvest), AI Assistant, Reports
- **State**: AuthContext (JWT auth stored in AsyncStorage), React Query for server state
- **Colors**: Agricultural green theme (`constants/colors.ts`)
- **API base**: `https://${EXPO_PUBLIC_DOMAIN}/api`

### `api-server` — Express API
- **Preview path**: `/api`
- **Auth routes**: `POST /api/auth/register`, `POST /api/auth/login`
- **Farmer routes** (JWT protected): stats, recent, reports, planting CRUD, fertilizer CRUD, pesticide CRUD, harvest CRUD, AI query
- **AI**: Rule-based agricultural assistant (stored in `ai_queries` table)

## Database Schema

Tables (PostgreSQL, 3NF):
- `users` — farmer accounts with bcrypt passwords and RBAC (farmer/admin)
- `planting_records` — crop planting records
- `fertilizer_records` — fertilizer applications
- `pesticide_records` — pesticide applications
- `harvest_records` — harvest records with quality ratings
- `ai_queries` — AI assistant query history

## Key Commands

- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- `pnpm --filter @workspace/api-server run dev` — run API server locally
- `pnpm --filter @workspace/agrirecords run dev` — run Expo dev server

See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details.
