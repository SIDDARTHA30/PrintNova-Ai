# PrintNova AI — REST API Architecture Specification

Version: **v1** | Base Path: `/api/v1`

---

## Endpoint Map

### 1. Authentication (`/api/v1/auth`)
* `POST /send-otp` — Send OTP to mobile number (Rate-limited, 60s cooldown)
* `POST /verify-otp` — Verify OTP, issue JWT access & refresh tokens
* `POST /refresh` — Rotate access token using valid refresh token
* `GET /me` — Current user profile
* `GET /sessions` — Active user devices & sessions
* `POST /logout` — Invalidate current session
* `POST /logout-all` — Invalidate all sessions across devices

### 2. Kiosk Sessions (`/api/v1/kiosk-sessions`)
* `POST /generate` — Hardware Agent creates dynamic session & QR payload
* `POST /connect-qr` — Mobile App pairs to kiosk via dynamic QR scan
* `POST /connect-code` — Web Browser connects via 6-character code (`KS-88A2`)
* `GET /active/:kioskCode` — Get active session state for kiosk screen
* `POST /:id/heartbeat` — Session heartbeat & expiry extension
* `POST /:id/terminate` — Terminate session & reset kiosk terminal

### 3. File Management (`/api/v1/files`)
* `POST /upload` — Upload temporary document or image
* `GET /download/:fileId` — Download/preview file (Strict ownership enforced)
* `DELETE /:fileId` — User manually purges file

### 4. Kiosk Hardware Scanner (`/api/v1/scans`)
* `POST /start` — Initialize hardware document scan
* `POST /:scanJobId/page` — Hardware agent streams scanned page buffer
* `GET /:scanJobId/pages` — User session previews scanned pages
* `POST /:scanJobId/compile` — Compile scanned pages into PDF document

### 5. Print Engine (`/api/v1/print`)
* `POST /quote` — Calculate authoritative print quote
* `POST /jobs` — Create print job bound to active session & kiosk
* `POST /confirm-at-kiosk` — Authenticate pickup PIN and execute physical printing

### 6. AI Print Studio (`/api/v1/ai`)
* `POST /generate` — Generate printable images with prompt coaching
* `POST /edit` — Natural language image editing
* `POST /coach` — Get prompt quality score (0-100) & English suggestions

### 7. Payments (`/api/v1/payments`)
* `POST /create` — Initialize payment transaction
* `POST /verify` — Validate server signature & authorize job

### 8. Admin & Analytics (`/api/v1/admin` & `/api/v1/analytics`)
* `GET /admin/overview` — Admin KPI metrics
* `GET /admin/audit-logs` — Security audit logs
* `POST /admin/offers` — Create promotional coupon
* `GET /analytics` — Daily/weekly performance statistics
