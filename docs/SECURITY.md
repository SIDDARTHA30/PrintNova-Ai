# PrintNova AI — Security & Zero Retention Architecture

## 1. Core Security Controls
- **Kiosk Identity vs Session Code**: `kioskCode` (e.g. `KIOSK-HYD-001`) is a public physical identifier. `sessionCode` (e.g. `KS-055F`) is a dynamic, short-lived 6-character DB-backed secret token.
- **Server Authoritative Pricing & Execution**: All quotes, discounts, and print permissions are verified server-side.
- **Zero-Retention Binary Purging**: Immediately following successful print pickup, the physical source file binary is permanently deleted from storage (`fs.promises.unlink()` / S3 delete). Subsequent download requests return **`HTTP 410 GONE`**.
- **Data Shielding**: Structured JSON logs sanitize all outputs, masking passwords, OTPs, JWTs, PAT tokens, and binaries.

## 2. Dynamic Kiosk Pairing & Verification
1. User pairs via Dynamic QR Scan or 6-char session code (`POST /api/v1/kiosk-sessions/connect-code`).
2. Payment verification generates single-use `printAuthorizationToken` (`PAT_...`) and 4-digit pickup PIN.
3. Kiosk Agent verifies job state with backend (`POST /api/v1/kiosk-agent/verify-print`) before spooling printer hardware.
