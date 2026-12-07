# PrintNova AI — Kiosk Session & Connection Architecture

This document describes the **Dynamic Kiosk Session Architecture** that securely connects mobile applications, web browsers, and physical kiosk terminals.

---

## 1. Static Kiosk ID vs. Dynamic Kiosk Session

A static Kiosk ID (e.g. `KIOSK-HYD-001`) identifies physical location and hardware specifications. It **cannot** authorize a print job.

Every physical interaction creates a short-lived **Kiosk Session**:
* **Session Token**: `KS_1723381200000_8F92A1` (UUID / Cryptographic hex)
* **Session Code**: `KS-88A2` (6-character single-use code for manual entry)
* **Security Nonce**: Random UUID challenge to prevent QR replay
* **Expiration**: 10 minutes (Auto-terminates upon inactivity)

---

## 2. Three Unified User Workflows

```
                           +------------------------+
                           |  Physical Kiosk Screen |
                           |  Displays Dynamic QR & |
                           |  Session Code (KS-88A2)|
                           +-----------+------------+
                                       |
          +----------------------------+----------------------------+
          |                                                         |
+---------v----------+                                   +----------v---------+
| Flow A: Mobile App |                                   | Flow B: Web Browser|
|  Scans Dynamic QR  |                                   | Enters Code KS-88A2|
+---------+----------+                                   +----------+---------+
          |                                                         |
          +----------------------------+----------------------------+
                                       |
                            POST /api/v1/kiosk-sessions/connect
                                       |
                        +--------------v---------------+
                        | Bind User + Device + Kiosk   |
                        | Set Status = USER_SESSION    |
                        +------------------------------+
```

### Flow A: Mobile Application → Kiosk
1. User approaches kiosk; camera scans dynamic QR (`printnova://kiosk/connect?kiosk=KIOSK-HYD-001&session=KS_8F92A1...`).
2. App sends payload to `POST /api/v1/kiosk-sessions/connect-qr`.
3. Backend validates: kiosk online, session active & unexpired, nonce valid, kiosk not locked by another user.
4. Binds `User + Mobile Device + Kiosk + KioskSession`. Mobile UI shows `CONNECTED TO KIOSK-HYD-001`.

### Flow B: Web Browser → Kiosk
1. User searches "Find Kiosk" (`KIOSK-HYD-001`).
2. Browser displays: Option 1: "Scan Kiosk QR", Option 2: "Enter Kiosk Session Code (`KS-88A2`)".
3. User enters `KS-88A2` -> Browser sends `POST /api/v1/kiosk-sessions/connect-code`.
4. Backend binds browser session to kiosk.

### Flow C: Physical Kiosk User
1. Direct options on touchscreen display: `[SCAN TO CONNECT PHONE]`, `[ENTER CODE]`, `[SCAN DOCUMENT]`, `[PRINT WITHOUT PHONE]`.

---

## 3. Kiosk Session State Machine

```
 AVAILABLE ──> CONNECTING ──> USER_SESSION ──> CONFIGURING ──> PAYMENT_PENDING
                                                                     │
 COMPLETED <── CLEANUP <── PRINTING <── PRINT_AUTHORIZED <───────────┘
     │
     └──> (On Timeout / Failure) ──> EXPIRED / ERROR ──> RESET TO AVAILABLE
```

---

## 4. Server-Side Kiosk Locking (`409 KIOSK_BUSY`)

Only ONE user session can control a physical kiosk terminal at a time:
```ts
if (session.userId && session.userId !== req.user.id && session.status === 'USER_SESSION') {
  return res.status(409).json({ error: 'Kiosk terminal is currently locked in an active session with another user.' });
}
```
If User A is active at Kiosk 1, remote attempts by User B to target Kiosk 1 are rejected with `HTTP 409 Conflict`.
