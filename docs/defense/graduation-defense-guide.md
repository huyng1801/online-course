# Graduation Defense Guide

Topic: **Building Online Course Website System Using Blockchain Technology**

## 1. Problem Statement

Traditional online course systems can issue certificates, but certificate authenticity is often hard to verify outside the platform. This project solves that by combining an LMS-style course website with blockchain-based certificate anchoring.

The platform manages full learning data off-chain and writes only certificate hashes to blockchain. This protects personal data while still allowing public verification.

## 2. Main Actors

- Guest: browse courses and verify certificates
- Learner: register, login, enroll or pay, study lessons, submit tests, receive certificates
- Teacher: create courses, lessons, tests, upload lesson videos, monitor analytics
- Admin: manage users, moderate courses, view system overview and audit logs

## 3. Core Architecture

```text
Next.js Frontend
  -> NestJS REST API
    -> MySQL via Prisma
    -> Cloudinary signed upload
    -> ZaloPay payment
    -> Hardhat/EVM Certificate smart contract
```

Important architectural decisions:

- Backend enforces RBAC with JWT guards and role guards.
- Refresh tokens are hashed before storage.
- Video files are stored in Cloudinary, not in MySQL.
- Certificates store only hash on blockchain, not personal data.
- Local runtime uses PM2 for `web` + `api`, with MySQL running as system service.

## 4. Blockchain Explanation

When a learner completes a course, backend creates a certificate payload containing user ID, course ID, certificate code and issued timestamp. The backend hashes this payload with SHA-256 and sends the hash to the `Certificate` smart contract.

Smart contract functions:

```solidity
issueCertificate(bytes32 certificateHash)
verifyCertificate(bytes32 certificateHash)
```

Only the contract owner can issue certificates. Anyone can verify a hash.

Defense talking point:

> Blockchain is used as an immutable proof layer, not as the primary database. This keeps the system practical, cheaper and privacy-safe.

## 5. Payment Explanation

ZaloPay is used for paid courses.

The backend creates a pending payment, signs ZaloPay request payload using HMAC SHA256 and redirects the learner to ZaloPay checkout. After payment, ZaloPay redirects to the frontend return page and also sends a server callback. The backend verifies MAC before marking payment as paid and enrolling the learner.

Defense talking point:

> The platform never trusts frontend payment state. Payment is accepted only after backend signature verification.

## 6. Certificate PDF + QR Explanation

A learner can download a PDF certificate. The PDF includes:

- Certificate code
- Learner name
- Course title
- Certificate hash
- Transaction hash
- QR code to public verification page

Defense talking point:

> The PDF is portable, while the QR code makes the certificate verifiable by any external party.

## 7. Data Model Highlights

Core tables:

- User
- Course
- Lesson
- Enrollment
- Test, Question, Answer, TestSubmission
- Payment
- Certificate
- CourseReview
- WishlistItem
- CourseModerationLog
- RefreshToken

Important constraints:

- Unique email
- Unique enrollment per learner/course
- Unique certificate per learner/course
- Unique review per learner/course
- Unique wishlist item per learner/course
- Unique certificate hash

## 8. Demo Script

Recommended demo order:

1. Show public course list and course detail.
2. Login as seeded learner `learner@onlinecourse.local / Password@123`.
3. Add course to wishlist.
4. Enroll the free demo course or buy the paid course via ZaloPay.
5. Enter learning page and complete lesson/test flow.
6. Issue blockchain certificate.
7. Open My Certificates.
8. Download PDF certificate and show QR.
9. Verify certificate by hash.
10. Login as teacher and show analytics using seeded paid-course evidence.
11. Login as admin and moderate the draft course, then show moderation log.

## 9. Testing Evidence

Run these commands before defense:

```bash
cd backend
npm run prisma:seed:demo
npm test -- --runInBand
npm run test:e2e
npm run build
npx prisma validate

cd ../frontend
npm run typecheck
npm run build
npm run e2e -- --list

cd ../blockchain
npm run compile
npm test
npx hardhat run scripts/deploy.ts --network hardhat
```

Expected evidence:

- Backend unit tests pass
- Backend E2E tests pass
- Frontend production build succeeds
- Playwright browser E2E is ready with seeded learner, teacher and admin accounts
- Smart contract compile/test succeeds
- Deploy script produces a deterministic local contract address

## 10. Limitations and Future Work

Current limitations:

- Production payment settlement requires real ZaloPay merchant credentials and callback hardening.
- PM2 auto-start on Windows needs Task Scheduler/NSSM setup (Linux `pm2 startup` is not available on Windows).
- Monitoring and alerting are not yet production-grade.

Future work:

- Real production deployment
- Email notifications
- Advanced analytics
- Adaptive video streaming
- Certificate visual designer
- Full live browser E2E for ZaloPay return/callback and local blockchain node in CI
