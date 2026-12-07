# PrintNova AI — Environment Configuration Matrix

| Variable Name | Required Mode | Description |
| :--- | :--- | :--- |
| `DATABASE_URL` | All | Database connection string (SQLite dev / PostgreSQL prod). |
| `JWT_SECRET` | All | Secret key used to sign access tokens. |
| `PAYMENT_PROVIDER` | All | `'mock'` or `'razorpay'`. |
| `RAZORPAY_KEY_ID` | Production | Razorpay API Key ID. |
| `RAZORPAY_KEY_SECRET` | Production | Razorpay API Key Secret. |
| `OTP_PROVIDER` | All | `'mock'`, `'msg91'`, or `'twilio'`. |
| `MSG91_AUTH_KEY` | Production | MSG91 SMS Auth Key. |
| `STORAGE_PROVIDER` | All | `'local'` or `'s3'`. |
| `AWS_S3_BUCKET` | Production | AWS S3 Bucket Name. |
| `AWS_KMS_KEY_ID` | Production | AWS KMS Key ID for Envelope Encryption. |
| `HARDWARE_MODE` | Agent | `'mock'` or `'linux'`. |
| `PRINTER_ADAPTER` | Agent | `'mock'` or `'cups'`. |
| `SCANNER_ADAPTER` | Agent | `'mock'` or `'sane'`. |
