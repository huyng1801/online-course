# Analytics, Moderation, Reviews and Wishlist

## Teacher Analytics

Teacher analytics gives instructors insight into course performance.

Endpoint:

```http
GET /api/v1/teacher/analytics
GET /api/v1/teacher/analytics/courses/:courseId
```

Metrics:

- Total courses by status
- Active/completed/cancelled enrollments
- Paid orders and revenue
- Issued certificates
- Average rating
- Test submissions and average score

## Admin Moderation

Endpoint:

```http
PATCH /api/v1/admin/courses/:id/moderate
GET /api/v1/admin/course-moderation-logs
```

Moderation logs preserve an audit trail containing previous status, new status, moderator and note.

## Reviews and Ratings

Endpoint:

```http
GET /api/v1/courses/:courseId/reviews
PUT /api/v1/courses/:courseId/reviews/me
DELETE /api/v1/courses/:courseId/reviews/me
```

Rule: only enrolled learners can review a course.

## Wishlist

Endpoint:

```http
GET /api/v1/wishlist/me
POST /api/v1/wishlist
DELETE /api/v1/wishlist/:courseId
```

Wishlist supports learner purchase intent and makes the course website feel closer to a complete product.
