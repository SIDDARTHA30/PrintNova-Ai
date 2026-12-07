# PrintNova AI — Razorpay Payment Gateway Integration

## Provider Implementation: `RazorpayPaymentProvider`
File: `services/api/src/providers/RazorpayPaymentProvider.ts`

## Production Configuration Setup
Paste your credentials into `.env`:
```env
PAYMENT_PROVIDER=razorpay
RAZORPAY_KEY_ID=your_razorpay_key_id_here
RAZORPAY_KEY_SECRET=your_razorpay_key_secret_here
RAZORPAY_WEBHOOK_SECRET=your_razorpay_webhook_secret_here
```

## Security Model
- All payment order creation and webhook signature validation occurs server-side.
- Provider secrets are **never** passed to client frontend code.
- Verified payments transition job status `PENDING_PAYMENT` -> `PAID` / `PRINT_AUTHORIZED`. Payment alone **never** triggers printer spooling.
