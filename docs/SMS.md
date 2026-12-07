# PrintNova AI — MSG91 & Twilio SMS OTP Delivery

## Provider Implementation: `SmsProvider`
File: `services/api/src/providers/SmsProvider.ts`

## Production MSG91 Setup
Paste your MSG91 credentials into `.env`:
```env
OTP_PROVIDER=msg91
MSG91_AUTH_KEY=your_msg91_auth_key_here
MSG91_TEMPLATE_ID=your_msg91_template_id_here
```

## Production Twilio Setup
Paste your Twilio credentials into `.env`:
```env
OTP_PROVIDER=twilio
TWILIO_ACCOUNT_SID=your_twilio_account_sid_here
TWILIO_AUTH_TOKEN=your_twilio_auth_token_here
TWILIO_FROM_PHONE=+1234567890
```

## Development Mock OTP
For local development without SMS API keys, set:
```env
OTP_PROVIDER=mock
```
(Mock OTP `123456` is enabled **only** in development mode).
