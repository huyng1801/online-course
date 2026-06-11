# Architecture Overview

```
┌────────────┐     HTTPS / REST      ┌────────────────┐     Prisma      ┌────────────┐
│  Next.js   │  ───────────────────▶ │   NestJS API   │ ───────────────▶│   MySQL    │
│  frontend  │ ◀────── JSON ──────── │  /api/v1/*     │                 └────────────┘
└────────────┘                       └────────┬───────┘
        │                                     │
        │ direct signed upload                │ ethers.js (write hash)
        ▼                                     ▼
┌────────────┐                        ┌────────────────┐
│ Cloudinary │                        │  Hardhat /     │
│ (videos)   │                        │  EVM network   │
└────────────┘                        └────────────────┘
```

External integrations:

- Cloudinary for signed browser video upload.
- ZaloPay for paid-course checkout.
- PDFKit + QRCode for downloadable certificates.

## Runtime Services

| Service | Runtime | Port | Notes |
|---------|---------|------|-------|
| `web`   | Next.js (`npm run start`) | 3000 | App Router production server |
| `api`   | NestJS (`node dist/main.js`) | 4000 | Prisma + business APIs |
| `mysql` | MySQL Server 8.x | 3307 | Local database |
| `chain` | Hardhat node (optional) | 8545 | Only needed when `BLOCKCHAIN_ENABLED=true` |

Cloudinary is an external SaaS — there is no container for it. The backend signs
upload requests; the browser uploads videos directly to Cloudinary.

## Auth & RBAC

- Access JWT (15m) signed with `JWT_ACCESS_SECRET`.
- Refresh JWT (7d) signed with `JWT_REFRESH_SECRET`, sha256-hashed before being
  persisted in `RefreshToken`. Rotated on every successful refresh.
- `JwtAuthGuard` + `RolesGuard` enforce role checks on the backend; the
  frontend `AuthGuard` is for UX only.

## Blockchain flow

1. Backend assembles certificate payload (`userId`, `courseId`, `code`,
   `issuedAt`) and computes `keccak256` hash.
2. `BlockchainService.issueCertificate(hash)` calls the `Certificate` contract
  when `BLOCKCHAIN_ENABLED=true`. A local Hardhat chain or external RPC can be
  configured in `BLOCKCHAIN_RPC_URL`.
3. The resulting `txHash` is persisted alongside the certificate. Verification
   reads both DB and on-chain state for a complete answer.

## Extended feature flows

- Paid enrollment uses ZaloPay: pending payment -> create order URL -> callback/return verification -> paid status -> enrollment.
- Certificate PDF includes a QR code to the public verify route, preserving offline portability and online authenticity checks.
- Teacher analytics aggregates course status, enrollment status, revenue, certificates, ratings and test submissions.
- Admin course moderation records status changes and review notes in `CourseModerationLog` for auditability.
- Reviews require enrollment; wishlist is scoped per learner and course.

See [Extended feature guide](../features/extended-features.md) and [E2E Flow and Verification Plan](../testing/e2e-flow.md) for demo-level detail.

## Source layout

See [README.md](../../README.md) section **3. Kiến trúc đề xuất** for the full
folder strategy. The actual implementation follows that layout exactly.
