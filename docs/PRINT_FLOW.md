# PrintNova AI — Print Authorization & Execution Flow

This document details the print authorization lifecycle, physical pickup authentication, idempotency, and duplicate-print prevention mechanisms.

---

## 1. Physical Print Authorization Rules

1. **Payment ≠ Physical Printing**:
   - Completing payment sets `printJob.status = 'PAID'`.
   - Payment alone **never** triggers physical printer hardware spooling.

2. **Authorization Requirements**:
   - Printing requires physical presence at the kiosk verified via **Dynamic Kiosk Session** + **One-Time Print Authorization Token** / **Pickup PIN**.
   - Server validates:
     `printJob.userId === session.userId` AND `printJob.kioskId === session.kioskId` AND `printJob.kioskSessionId === session.id` AND `printJob.status === 'PRINT_AUTHORIZED'`.

---

## 2. Duplicate Print Protection & Idempotency

Network retries or repeated button clicks must **never** result in double-printing or double-billing.

* Every print execution request passes an `idempotencyKey` / `securityNonce`.
* If duplicate requests with the same idempotency key arrive within 60 seconds, the backend returns the existing execution ACK without queuing additional hardware print commands.
* Physical print commands send unique `executionId` payloads to the CUPS spooler daemon.

---

## 3. Post-Print Verification & Deletion

```
1. Spooler ACK -> JOB_COMPLETED
2. Database update -> printJob.status = 'COMPLETED', completedAt = NOW()
3. Binary purge -> storage.delete(file.storagePath)
4. Audit log -> Record completed job metadata
```
