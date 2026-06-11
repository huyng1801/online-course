# API Reference

Base URL: `http://localhost:4000/api/v1`

All responses follow the envelope:

```json
{ "success": true, "message": "...", "data": <T>, "meta": { } }
```

Authentication uses `Authorization: Bearer <accessToken>`. Refresh via
`POST /auth/refresh` with the refresh token in the body.

## Modules

| Module        | Routes                                                                                 |
|---------------|----------------------------------------------------------------------------------------|
| Auth          | `POST /auth/register`, `POST /auth/login`, `POST /auth/refresh`, `POST /auth/logout`, `GET /auth/profile` |
| Users         | `GET /users/me`, `GET /users` (admin), `GET /users/:id`                                |
| Courses       | `GET /courses`, `GET /courses/:id`, `GET /courses/slug/:slug`, `POST /courses`, `PATCH /courses/:id`, `PUT /courses/:id`, `PATCH /courses/:id/status`, `DELETE /courses/:id` |
| Lessons       | `GET /lessons?courseId=`, `POST /lessons`, `PATCH /lessons/:id`, `PUT /lessons/:id`, `PATCH /lessons/:id/video`, `DELETE /lessons/:id` |
| Media         | `POST /media/videos/sign-upload` — returns Cloudinary signed params                    |
| Enrollments   | `POST /enrollments`, `GET /enrollments/me`, `GET /enrollments/my-courses`, `PATCH /enrollments/courses/:courseId/progress` |
| Tests         | `GET /tests?courseId=`, `GET /tests/:id`, `POST /tests`, `POST /tests/:id/submit`, `GET /tests/:id/submissions/me` |
| Payments      | `POST /payments/orders`, `POST /payments/:id/zalopay-url`, `GET /payments/zalopay/return`, `POST /payments/zalopay/callback`, `POST /payments/:id/pay`, `GET /payments/me` |
| Certificates  | `POST /certificates/issue`, `GET /certificates/me`, `GET /certificates/my-certificates`, `GET /certificates/:id/pdf`, `GET /certificates/verify/:hash`, `GET /certificates/verify/hash/:hash`, `GET /certificates/verify/code/:code` |
| Reviews       | `GET /courses/:courseId/reviews`, `PUT /courses/:courseId/reviews/me`, `DELETE /courses/:courseId/reviews/me` |
| Wishlist      | `GET /wishlist/me`, `POST /wishlist`, `DELETE /wishlist/:courseId`                    |
| Analytics     | `GET /teacher/analytics`, `GET /teacher/analytics/courses/:courseId`                  |
| Admin         | `GET /admin/overview`, `PATCH /admin/users/:id/role`, `PATCH /admin/users/:id/activate`, `PATCH /admin/users/:id/deactivate`, `PATCH /admin/courses/:id/moderate`, `GET /admin/course-moderation-logs` |
| Notifications | `GET /notifications/me`, `GET /notifications/me/unread-count`, `PATCH /notifications/:id/read`, `POST /notifications/read-all`, `DELETE /notifications/:id` |

## Feature References

- [Extended feature guide](../features/extended-features.md)
- [ZaloPay integration](../features/zalopay-integration.md)
- [Certificate PDF and QR verification](../features/certificate-pdf-qr.md)
- [Analytics, moderation, reviews and wishlist](../features/analytics-moderation-reviews.md)
- [In-app notifications](../features/notifications.md)

See `backend/src/**/dto/*.ts` for request bodies. The frontend
[`src/lib/api/*.ts`](../../frontend/src/lib/api/) wrappers are the canonical
client-side reference.
