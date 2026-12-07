# PrintNova AI — Kiosk Document Scanner Architecture

This document describes the hardware document scanner workflow connecting physical optical scanners to user sessions.

---

## 1. Physical Hardware & Agent Architecture

```
+------------------------+
| Physical A4 Scanner    |
| (SANE / TWAIN Protocol)|
+-----------+------------+
            |
    Local USB Cable
            |
+-----------v------------+
| Kiosk Hardware Agent   |
| (Linux Python Daemon)  |
+-----------+------------+
            |
   HTTPS POST Multipart
            |
+-----------v------------+       WebSocket / REST        +------------------------+
| PrintNova Cloud API    | ─────────────────────────────> | Mobile / Web User UI   |
| (/api/v1/scans)        |                                | (Page Preview & Edit)  |
+------------------------+                                +------------------------+
```

---

## 2. Scanner User Flow

1. User connects phone or browser to active `KioskSession`.
2. User clicks **Scan Document at Physical Kiosk**.
3. Kiosk agent receives scan command from Cloud API (`POST /api/v1/scans/start`).
4. Physical scanner feeds document, captures page at 300 DPI, and streams buffer (`POST /api/v1/scans/:id/page`).
5. User previews scanned page in active session UI (Rotate, Crop, Reorder).
6. User clicks **Compile into PDF** (`POST /api/v1/scans/:id/compile`).
7. System converts pages into a temporary PDF `FileItem` ready for print configuration.

---

## 3. Scan Security & Zero Retention

Scanned documents follow strict zero-retention rules:
* Page images are encrypted upon capture.
* Scanned files belong **exclusively** to `session.userId`.
* Following print pickup, temporary scan binaries are permanently purged (`storage.delete()`).
