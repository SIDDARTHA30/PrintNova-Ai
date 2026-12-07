# PrintNova AI — Authentication & RBAC Security Audit Report

This audit inspects the authentication engine in `services/api/src/routes/auth.routes.ts` and `services/api/src/middleware/auth.ts`.

---

## 1. Authentication Mechanisms Audit

| Mechanism | Code Implementation Status | Security Evaluation |
| :--- | :--- | :--- |
| **Mobile OTP Generation** | `POST /api/v1/auth/send-otp` | `IMPLEMENTED` (Uses 60s cooldown rate limiting & 10 min expiration) |
| **OTP Hashing** | Stores `otpHash: "123456"` plain text in `OtpRequest` | **DEMO ONLY** (Must use bcrypt/argon2 in prod) |
| **OTP Attempt Throttling** | Maximum 5 verification attempts per OTP request before lockout | `IMPLEMENTED` |
| **JWT Access Tokens** | 24-hour expiration (`JWT_SECRET`) | `IMPLEMENTED` |
| **Refresh Token Rotation** | `POST /api/v1/auth/refresh` rotates token and validates session state | `IMPLEMENTED` |
| **Multi-Device Sessions** | `UserSession` table tracks active tokens, IP address, and User-Agent | `IMPLEMENTED` |
| **Logout & Logout-All** | Invalidates current or all user session records in DB | `IMPLEMENTED` |
| **RBAC Enforcer** | `requireRole('ADMIN', 'SUPER_ADMIN')` middleware checks JWT & DB claims | `IMPLEMENTED` |
| **User Data Isolation** | Queries filter explicitly by `req.user.id` across files, jobs, payments | `IMPLEMENTED` |

---

## 2. Security Vulnerability Assessment

1. **Demo OTP Hardcoded Value**:
   - In development mode (`DEMO_MODE=true`), OTP `123456` is accepted for rapid testing.
   - **Production Requirement**: In production, `DEMO_MODE` must be disabled and real SMS gateway integration activated.

2. **JWT Fallback Secret**:
   - If `JWT_SECRET` is missing in `.env`, a default string fallback is used.
   - **Fix**: Server startup should throw an error if `JWT_SECRET` is unconfigured when `NODE_ENV === 'production'`.

---

## 3. Verified Security Controls

* **User Isolation Check**: Verified that `GET /api/v1/files/download/:id` rejects requests if `file.userId !== req.user.id` (`403 Forbidden`).
* **Admin Route Check**: Verified that `/api/v1/admin/*` rejects non-admin users (`403 Forbidden`).
* **Brute-Force Defense**: Verified that 5 consecutive failed OTP attempts return `429 Too Many Requests`.
