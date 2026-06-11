# ZaloPay Integration

## Endpoints

```http
POST /api/v1/payments/orders
POST /api/v1/payments/:id/zalopay-url
GET /api/v1/payments/zalopay/return
POST /api/v1/payments/zalopay/callback
POST /api/v1/payments/:id/pay
```

`POST /payments/:id/pay` is retained as a local mock fallback for local/demo flows.

## Required Variables

```env
ZALOPAY_APP_ID=your-zalopay-app-id
ZALOPAY_KEY1=your-zalopay-key1
ZALOPAY_KEY2=your-zalopay-key2
ZALOPAY_CREATE_ORDER_URL=https://sb-openapi.zalopay.vn/v2/create
ZALOPAY_CALLBACK_URL=http://localhost:4000/api/v1/payments/zalopay/callback
ZALOPAY_REDIRECT_URL=http://localhost:3000/payments/zalopay-return
ZALOPAY_TEST_MODE=true
```

For production, set:

- `ZALOPAY_CREATE_ORDER_URL=https://openapi.zalopay.vn/v2/create`
- `ZALOPAY_TEST_MODE=false`

## Security Notes

- `ZALOPAY_KEY1` and `ZALOPAY_KEY2` are backend-only.
- Frontend never marks a payment as paid.
- Backend verifies callback MAC before updating payment status.
- Backend enrolls the learner only after a verified paid response.
