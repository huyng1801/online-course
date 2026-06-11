# Extended Feature Guide

This document explains the feature set added beyond the base MVP for the topic **Building Online Course Website System Using Blockchain Technology**.

## 1. ZaloPay Payment

Paid courses use the ZaloPay flow.

Flow:

1. Learner opens a paid course detail page.
2. Frontend calls `POST /api/v1/payments/orders` to create a pending payment.
3. Frontend calls `POST /api/v1/payments/:id/zalopay-url`.
4. Backend signs request payload using HMAC SHA256 (`ZALOPAY_KEY1`) and creates the ZaloPay order URL.
5. Browser redirects to ZaloPay checkout.
6. ZaloPay redirects back to `ZALOPAY_REDIRECT_URL`, normally `/payments/zalopay-return` on the frontend.
7. Frontend passes the query string to `GET /api/v1/payments/zalopay/return`.
8. ZaloPay server callback calls `POST /api/v1/payments/zalopay/callback` and backend verifies callback MAC with `ZALOPAY_KEY2`.
9. Backend marks the payment `PAID` or `FAILED`.
10. If paid, backend automatically enrolls the learner in the course.

Environment variables:

```env
ZALOPAY_APP_ID=your-zalopay-app-id
ZALOPAY_KEY1=your-zalopay-key1
ZALOPAY_KEY2=your-zalopay-key2
ZALOPAY_CREATE_ORDER_URL=https://sb-openapi.zalopay.vn/v2/create
ZALOPAY_CALLBACK_URL=http://localhost:4000/api/v1/payments/zalopay/callback
ZALOPAY_REDIRECT_URL=http://localhost:3000/payments/zalopay-return
```

The old mock endpoint `POST /api/v1/payments/:id/pay` remains available for local demos without ZaloPay credentials.

## 2. Certificate PDF + QR Verify

The certificate module now supports downloadable PDF certificates.

Endpoint:

```http
GET /api/v1/certificates/:id/pdf
Authorization: Bearer <accessToken>
```

Rules:

- Learners can download only their own certificates.
- Admin can download any certificate.
- The PDF contains certificate code, course title, learner name, certificate hash, transaction hash and QR code.
- The QR code points to the public verify page: `/certificates/verify/hash/:hash`.

This strengthens the blockchain use case because the certificate can be shared offline while still being verifiable online.

## 3. Review, Rating and Wishlist

Learners can save courses to a wishlist and review courses they are enrolled in.

Review endpoints:

```http
GET /api/v1/courses/:courseId/reviews
PUT /api/v1/courses/:courseId/reviews/me
DELETE /api/v1/courses/:courseId/reviews/me
```

Wishlist endpoints:

```http
GET /api/v1/wishlist/me
POST /api/v1/wishlist
DELETE /api/v1/wishlist/:courseId
```

Rules:

- Reviews require an existing enrollment.
- One learner can have only one review per course.
- Wishlist uses a unique pair of `userId + courseId`.

## 4. Teacher Analytics

Teacher analytics helps instructors evaluate course performance.

Endpoint:

```http
GET /api/v1/teacher/analytics
GET /api/v1/teacher/analytics/courses/:courseId
```

Metrics:

- Course totals by status
- Enrollment counts by status
- Paid order count and revenue
- Issued certificates
- Average rating and review count
- Test submission count and average score

Admins can also access analytics across the system.

## 5. Admin Moderation

Admins can moderate courses with an audit note.

Endpoints:

```http
PATCH /api/v1/admin/courses/:id/moderate
GET /api/v1/admin/course-moderation-logs
```

Moderation stores:

- Course ID
- Admin ID
- Previous status
- New status
- Optional note
- Timestamp

This gives the graduation defense a clear governance story: course publishing is not only a status update; it is an auditable moderation process.
