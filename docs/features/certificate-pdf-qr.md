# Certificate PDF and QR Verification

## Purpose

The certificate PDF turns the platform certificate into a portable document. The QR code links back to the public verification page, so employers or third parties can verify authenticity.

## Endpoint

```http
GET /api/v1/certificates/:id/pdf
Authorization: Bearer <accessToken>
```

## Authorization

- Learner: own certificates only
- Admin: all certificates

## PDF Content

- Project title
- Certificate title
- Learner full name
- Course title
- Certificate code
- Issued timestamp
- Blockchain hash
- Transaction hash
- QR verify link

## Verify Flow

```text
PDF QR -> /certificates/verify/hash/:hash -> backend verify API -> database + blockchain status
```
