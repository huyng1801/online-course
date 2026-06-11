# Playwright Defense Demo Guide

This guide explains how to run the seeded browser E2E suite used for the graduation defense.

## 1. Preconditions

The Playwright suite expects:

- MySQL running and reachable by `backend/.env`
- Backend dependencies installed
- Frontend dependencies installed
- Chromium installed via Playwright

A local blockchain node is optional for browser E2E. Set `BLOCKCHAIN_ENABLED=false` if you only need the browser flow without on-chain writes.

## 2. Prepare Environment

Backend example variables are in `backend/.env.example`.

Minimum local setup:

```env
DATABASE_URL=mysql://root:change-me-mysql-root@localhost:3307/online_course
CORS_ORIGIN=http://127.0.0.1:3000
FRONTEND_URL=http://127.0.0.1:3000
BLOCKCHAIN_ENABLED=false
```

Frontend should point to the backend:

```env
NEXT_PUBLIC_API_BASE_URL=http://127.0.0.1:4000/api/v1
NEXT_PUBLIC_API_URL=http://127.0.0.1:4000/api/v1
```

## 3. Seed Demo Data

```bash
cd backend
npm run prisma:bootstrap
```

The seed creates these accounts with password `Password@123`:

- `admin@onlinecourse.local`
- `teacher@onlinecourse.local`
- `learner@onlinecourse.local`
- `learner.completed@onlinecourse.local`
- `learner.active@onlinecourse.local`

The seed also creates these demo courses:

- `intro-to-blockchain`
- `smart-contract-security-masterclass`
- `enterprise-blockchain-governance`

## 4. Run Playwright

Install the browser once:

```bash
cd frontend
npm run e2e:install
```

Run the full suite with automatic backend/frontend startup:

```bash
npm run e2e
```

Run headed mode for live defense rehearsal:

```bash
npm run e2e:headed
```

## 5. Optional Flags

- `PLAYWRIGHT_SKIP_WEBSERVER=true`
  Use this when backend and frontend are already running manually.
- `PLAYWRIGHT_REUSE_SERVER=true`
  Reuse existing local servers instead of restarting them.
- `BLOCKCHAIN_ENABLED=false`
  Recommended for browser E2E unless a local chain is already running.

Example:

```bash
cd frontend
set PLAYWRIGHT_SKIP_WEBSERVER=true
set PLAYWRIGHT_REUSE_SERVER=true
npm run e2e
```

## 6. Covered Flows

The suite currently covers:

- Learner login -> wishlist -> enroll free course -> take test -> issue certificate -> download PDF -> verify certificate -> review course
- Teacher login -> analytics dashboard evidence
- Admin login -> moderate draft course -> moderation log evidence

## 7. Validation Status in This Workspace

The following were validated in the current workspace:

- Playwright package installation
- Chromium browser installation
- Full live Playwright run against the MySQL-backed backend/frontend stack
