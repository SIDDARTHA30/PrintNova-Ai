# PrintNova AI — Implementation Status & Architecture Matrix

This document provides a technical breakdown of implemented platform modules, operational status, data lifecycles, and future deployment guidelines.

---

## 1. Feature Completion & Status Matrix

| Module / Feature | Technical Implementation | Operational Status | Storage & Provider Details |
| :--- | :--- | :--- | :--- |
| **User OTP Authentication** | Mobile OTP, rate limiting, attempt throttling, JWT access/refresh rotation, multi-device sessions | **INTEGRATED** | Prisma DB (`User`, `UserSession`, `OtpRequest`, `Device`). Default Dev OTP: `123456`. |
| **Role-Based Access Control (RBAC)** | Strict server-side authorization enforcement (`USER`, `ADMIN`, `SUPER_ADMIN`) | **INTEGRATED** | Auth middleware verifying token claims & DB session state. |
| **Zero-Retention Document Lifecycle** | Temporary storage upload, validation, print execution, automatic post-print binary purge | **INTEGRATED** | `StorageProvider` (`LocalStorageProvider`, extensible to S3). Files purged post-print; metadata kept for history. |
| **Print Pricing Engine** | Dynamic database/config pricing (B&W ₹2, Colour ₹10, Duplex 10% discount, bulk quantity tiers) | **INTEGRATED** | `@printnova/shared` pricing engine + database `pricing_rules`. |
| **Print Job Engine & Session Lock** | Single & multi-file batch job creation, pickup PIN generation, kiosk session locking state machine | **INTEGRATED** | Prisma DB (`PrintJob`, `PrintJobItem`, `PrintBatch`, `PrintSession`). |
| **AI Print Studio & Prompt Learning** | Multi-image grid generation (1,2,4,6), natural language editing, School Mode, prompt coaching score (0-100) | **INTEGRATED** | `AIProvider` (`DemoAIProvider`, extensible to OpenAI/Stability), prompt coaching algorithm. |
| **Content Moderation & Safety** | Safety checks blocking adult, explicit, and graphic violence content across prompts and uploads | **INTEGRATED** | `ModerationProvider` (`DemoModerationProvider`, extensible to Perspective/Sightengine). |
| **Payment Verification Abstraction** | UPI / Card payment transaction initialization, server-side signature validation preventing client forgery | **INTEGRATED** | `PaymentProvider` (`DemoPaymentProvider`). |
| **Kiosk Engine & QR Pairing** | Kiosk registry, branch mapping, heartbeat telemetry, QR code validation, status updates | **INTEGRATED** | Prisma DB (`Branch`, `Kiosk`, `KioskSession`). |
| **Interactive Kiosk Simulator** | Visual terminal emulator allowing test users to simulate hardware status pings, QR scan, PIN entry, queue execution | **INTEGRATED** | Admin panel simulator interface + `/api/v1/kiosks/simulator/update-state`. |
| **Admin Analytics & Audit Logs** | Daily, weekly, monthly KPIs, revenue charts, B&W vs Colour split, kiosk performance, audit log recorder | **INTEGRATED** | `/api/v1/admin` & `/api/v1/analytics` REST APIs + `AuditLog` table. |
| **Promotions & Offers** | Promotional voucher creation, eligibility checks, discount calculations (`WELCOME20`, `STUDENT10`) | **INTEGRATED** | Prisma DB (`Offer`, `OfferRedemption`). |

---

## 2. Distinction of Provider Environments

* **DEMO / MOCK IMPLEMENTATIONS**:
  - `DemoAIProvider`: Generates high-quality styled visual SVG/Canvas datasets and curated royalty-free images.
  - `DemoPaymentProvider`: Simulates Indian UPI/Card authorization with server-side HMAC validation (`DEMO_SUCCESS_SECRET`).
  - `DemoKioskProvider` & Kiosk Simulator: Emulates physical kiosk hardware, paper tray sensors, and printing mechanisms.
  - `DemoModerationProvider`: Scans prompts and documents against explicit safety rules.

* **PRODUCTION PLUG-AND-PLAY ARCHITECTURE**:
  - To activate live production providers, configure environment variables in `.env`:
    - `STORAGE_PROVIDER=s3` (+ AWS keys)
    - `AI_PROVIDER=openai` (+ OpenAI / Stability API keys)
    - `PAYMENT_PROVIDER=razorpay` (+ Razorpay key & secret)
    - `OTP_PROVIDER=msg91` (+ MSG91 SMS API key)
    - `DATABASE_URL=postgresql://user:password@localhost:5432/printnova`

---

## 3. Production Checklist for Future Deployment

1. Set `DEMO_MODE=false` in `.env`.
2. Provision production PostgreSQL database and run `npm run prisma:push`.
3. Configure SSL/TLS HTTPS certificate on Nginx reverse proxy.
4. Replace demo OTP with SMS gateway provider (Twilio or MSG91).
5. Deploy kiosk agent software on physical Linux mini-PCs.
