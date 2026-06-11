# Roadmap status

Per the master plan in [README.md](../../README.md) §12.

| Phase | Scope                                                | Status     |
|-------|------------------------------------------------------|------------|
| 0     | Repo bootstrap (frontend / backend / blockchain)     | Done       |
| 1     | Domain analysis + Prisma schema + seed               | Done       |
| 2     | Auth + RBAC (access / refresh, JwtGuard, RolesGuard) | Done       |
| 3     | Course + Lesson + Enrollment + Cloudinary upload     | Done       |
| 4     | Tests + auto grading                                 | Done       |
| 5     | Payment ZaloPay + mock fallback                      | Done       |
| 6     | Certificate + Blockchain (issue + verify)            | Done       |
| 7     | Admin dashboard                                      | Done       |
| 8     | ZaloPay, PDF certificate, reviews, wishlist, analytics | Done       |
| 8.1   | In-app notifications (payment, moderation, certificate, reviews) | Done       |
| 9     | Hardening + release (CI/CD, monitoring)              | In progress |

## Pending hardening tasks

- CI workflow: build/test pipeline added for backend, frontend and blockchain
- Centralised request/error logging (e.g. pino + sentry)
- Production deployment recipes (Azure / Vercel / Render)
- E2E tests cover backend smoke and business-flow specification; browser E2E can be added later with Playwright
- Cloudinary cleanup job for orphan video assets
