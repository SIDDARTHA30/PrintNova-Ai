# PrintNova AI — Comprehensive Threat Model & Security Mitigations

This document analyzes threat vectors, attack scenarios, and implemented security controls across the PrintNova AI kiosk network.

---

## 1. Threat Scenarios & Mitigations

### Scenario 1: QR Code Replay Attack
* **Threat**: Attacker photos/copies a kiosk QR code and tries to use it remotely to connect to a kiosk session later.
* **Mitigation**:
  - QR codes contain short-lived expiration timestamps (`expiresAt`) and random security nonces (`nonce`).
  - Backend verifies `session.nonce === request.nonce` and `NOW() < session.expiresAt`. Replayed payloads return `HTTP 401 QR_EXPIRED`.

### Scenario 2: Remote Kiosk Hijacking (User B targets User A's Kiosk)
* **Threat**: User B knows `KIOSK-HYD-001` ID and remotely attempts to trigger print jobs while User A is physically at the terminal.
* **Mitigation**:
  - Static Kiosk ID alone cannot authorize printing.
  - Server-side session locking rejects User B's connection attempt with `HTTP 409 KIOSK_BUSY` when User A's session is active.

### Scenario 3: Client Price Tampering
* **Threat**: Malicious user inspects browser DevTools and modifies total price payload to ₹1.00 before checkout.
* **Mitigation**:
  - The backend recalculates the authoritative price using `@printnova/shared` pricing rules (`calculatePrintPrice()`). Client price claims are completely ignored.

### Scenario 4: Pickup PIN Brute-Force
* **Threat**: Attacker guesses 4-digit pickup PINs at kiosk screen.
* **Mitigation**:
  - Maximum 5 failed verification attempts per session before terminal locks out PIN inputs and logs a `SecurityEvent`.

### Scenario 5: User A File Enumeration / Access User B's Document
* **Threat**: User A manipulates URL `/api/v1/files/download/{UUID}` to view User B's uploaded PDF.
* **Mitigation**:
  - Download route verifies `file.userId === req.user.id`. Unauthorized access returns `HTTP 403 Forbidden`.

### Scenario 6: AI Prompt Injection & Sexual Content
* **Threat**: User submits explicit sexual or violent prompts to AI Studio.
* **Mitigation**:
  - Prompts pass through `ModerationProvider` safety filter. Unsafe prompts are blocked before image generation.

### Scenario 7: Network Retry Double-Printing
* **Threat**: Network lag causes user/app to retry print request 3 times, printing 60 pages instead of 20.
* **Mitigation**:
  - `idempotencyKey` tracking ensures duplicate execution requests return previous ACK without re-spooling pages.
