# E2E Flow and Verification Plan

The main business flow for the system is:

```text
Register/Login
  -> Teacher creates course and lessons
  -> Learner pays with ZaloPay or enrolls free course
  -> Learner studies lessons
  -> Learner submits test
  -> Backend auto-grades submission
  -> Course progress reaches 100%
  -> Backend issues certificate
  -> Certificate hash is anchored on blockchain
  -> Learner downloads PDF with QR
  -> Anyone verifies certificate by hash or code
```

## Automated Tests

Backend tests include:

- Unit test for auth registration and hashed refresh-token persistence
- Unit test for test auto-grading and progress completion
- Unit test for certificate verification with on-chain existence
- Smoke E2E test for HTTP application boot
- Business-flow E2E specification covering register -> course -> lesson -> enrollment -> test -> certificate -> verify
- Playwright browser E2E covering learner full flow, teacher analytics and admin moderation

Commands:

```bash
cd backend
npm test -- --runInBand
npm run test:e2e
npm run build
npx prisma validate
```

Frontend validation:

```bash
cd frontend
npm run typecheck
npm run build
npm run e2e -- --list
```

## Demo Seed + Playwright Defense Suite

The demo seed creates deterministic accounts and courses for the graduation defense.

Backend seed command:

```bash
cd backend
npm run prisma:seed:demo
```

Frontend Playwright commands:

```bash
cd frontend
npm run e2e:install
npm run e2e
```

Seeded accounts:

- `admin@onlinecourse.local` / `Password@123`
- `teacher@onlinecourse.local` / `Password@123`
- `learner@onlinecourse.local` / `Password@123`
- `learner.completed@onlinecourse.local` / `Password@123`
- `learner.active@onlinecourse.local` / `Password@123`

Seeded courses:

- `intro-to-blockchain` for the learner full flow
- `smart-contract-security-masterclass` for analytics, paid-course and certificate evidence
- `enterprise-blockchain-governance` as the admin moderation draft course

Useful Playwright environment toggles:

- `PLAYWRIGHT_SKIP_WEBSERVER=true` to validate only the spec/config against already running apps
- `PLAYWRIGHT_REUSE_SERVER=true` to reuse manually started backend/frontend processes
- `BLOCKCHAIN_ENABLED=false` for browser E2E when a local chain is not available

Blockchain validation:

```bash
cd blockchain
npm run compile
npm test
npx hardhat run scripts/deploy.ts --network hardhat
```

## Manual ZaloPay Test

1. Set `ZALOPAY_APP_ID`, `ZALOPAY_KEY1`, `ZALOPAY_KEY2` from the ZaloPay Merchant portal.
2. Set `ZALOPAY_REDIRECT_URL=http://localhost:3000/payments/zalopay-return` and `ZALOPAY_CALLBACK_URL=http://localhost:4000/api/v1/payments/zalopay/callback`.
3. Start backend and frontend.
4. Login as learner.
5. Open a paid course and click buy.
6. Complete ZaloPay payment.
7. Confirm the frontend payment result page shows success.
8. Confirm the learner is enrolled in `/my-courses`.

## Manual Blockchain Certificate Test

1. Start a local Hardhat node (optional if `BLOCKCHAIN_ENABLED=false`).
2. Deploy `Certificate.sol` and copy the contract address to `CERTIFICATE_CONTRACT_ADDRESS`.
3. Set `BLOCKCHAIN_ENABLED=true`.
4. Complete a course and issue certificate.
5. Confirm certificate has `txHash`.
6. Open verify page by hash.
7. Confirm `onChain.exists=true`.
8. Download certificate PDF and scan QR code.

## Current Caveat

Local runtime is non-Docker: MySQL service + backend/frontend Node processes.

The Playwright suite is executed against the local MySQL-backed backend/frontend stack after bootstrapping schema with Prisma and seeding demo data.
