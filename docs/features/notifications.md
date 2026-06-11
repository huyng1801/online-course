# Notifications

In-app notifications for high-signal domain events. Notifications are an
auxiliary side-effect of the primary action: failures while creating a
notification are logged and never block the business flow.

## Triggers

| Event | Recipient | Type |
|-------|-----------|------|
| Payment marked PAID (ZaloPay return/callback or sandbox simulate) | Buyer (learner) | `PAYMENT_SUCCEEDED` |
| Admin moves course to PUBLISHED | Course teacher | `COURSE_APPROVED` |
| Admin moves course to ARCHIVED (from non-archived) | Course teacher | `COURSE_REJECTED` |
| Certificate transitions to ISSUED (after on-chain anchor succeeds) | Learner | `CERTIFICATE_ISSUED` |
| Learner submits or updates a course review | Course teacher (skipped if teacher reviews own course) | `REVIEW_RECEIVED` |

The `data` JSON payload includes contextual identifiers so the UI can derive
deep links (course slug, payment reference, certificate code, rating, etc.).

## Data model

```
model Notification {
  id, userId, type (NotificationType),
  title, body, data (Json?),
  readAt (DateTime?), createdAt
}

enum NotificationType {
  PAYMENT_SUCCEEDED
  COURSE_APPROVED
  COURSE_REJECTED
  CERTIFICATE_ISSUED
  REVIEW_RECEIVED
}
```

Indexes on `(userId)`, `(userId, readAt)` and `(createdAt)` keep the unread
counter and listing fast.

## API

All endpoints require `Authorization: Bearer <accessToken>`.

- `GET /api/v1/notifications/me?unreadOnly=true&take=20&skip=0`
  - Returns `{ data: Notification[], meta: { total, unread, take, skip } }`.
- `GET /api/v1/notifications/me/unread-count`
  - Returns `{ data: { unread } }` (used by the bell poller).
- `PATCH /api/v1/notifications/:id/read`
  - Marks a single notification as read (only the owner).
- `POST /api/v1/notifications/read-all`
  - Marks every unread notification as read for the current user.
- `DELETE /api/v1/notifications/:id`
  - Deletes a notification owned by the caller.

## Frontend surface

- `NotificationBell` (in `frontend/src/components/layout/notification-bell.tsx`)
  is mounted in the navbar for authenticated users. It polls
  `/notifications/me/unread-count` every 30 seconds and shows a red badge.
  Opening it loads the latest 10 entries, supports per-item mark-as-read and a
  bulk "mark all" action. Clicking an item routes to a derived deep link
  (course learn page, teacher courses, my certificates, etc.).
- `frontend/src/app/notifications/page.tsx` is a full inbox with filtering by
  unread state, mark-all and per-item delete.

## Wiring

Each domain service depends on `NotificationsService`:

- `PaymentsService.handleZaloPayReturn`, `handleZaloPayCallback` and `simulatePay` call
  `notifyPaymentSucceeded` after marking PAID.
- `AdminService.moderateCourse` notifies the teacher whenever the status
  changes to PUBLISHED or to ARCHIVED.
- `CertificatesService.issue` notifies the learner once the certificate
  status becomes `ISSUED`.
- `ReviewsService.upsert` notifies the teacher of the affected course
  (skipping the case where teacher == reviewer).

`NotificationsModule` is exported and re-imported by each consuming module.

## Failure semantics

`NotificationsService.create` swallows all errors and returns `null` so
notifications can never break a payment, moderation, certificate issuance or
review. The Logger emits an error for observability.

## Future work

- Push notifications via WebSocket / SSE.
- Email digest for unread items older than N hours.
- Per-user notification preferences (mute by type).
