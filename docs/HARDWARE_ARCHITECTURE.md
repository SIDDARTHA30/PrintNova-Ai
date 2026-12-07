# PrintNova AI — Kiosk Physical Hardware Architecture

This document describes how physical self-service print kiosk hardware connects to the **PrintNova AI Cloud Platform**.

---

## 1. System Overview

```
                      +-----------------------------+
                      |   PrintNova AI Cloud API    |
                      |  (Node.js / PostgreSQL DB)  |
                      +--------------+--------------+
                                     |
                         HTTPS REST / WebSockets
                                     |
                      +--------------v--------------+
                      |   Kiosk Agent Controller    |
                      |   (Linux Ubuntu Mini-PC)    |
                      +-------+--------------+------+
                              |              |
          +-------------------+              +--------------------+
          |                                                       |
+---------v---------+                                   +---------v---------+
|  CUPS Print Daemon|                                   | SANE Scan Daemon  |
|  (Thermal/Laser)  |                                   |  (A4 Flatbed)     |
+-------------------+                                   +-------------------+
```

---

## 2. Kiosk Agent Hardware Requirements

* **Processor**: x86-64 Dual-Core 2.0GHz or ARM64 (Raspberry Pi 4 / Rock 5B / Industrial IPC)
* **RAM**: 4GB LPDDR4
* **Storage**: 64GB NVMe SSD (Encrypted LUKS partition for transient spool files)
* **OS**: Ubuntu Linux 22.04 LTS (Minimal headless Server image)
* **Peripherals**:
  * Thermal/Laser Heavy-Duty Duplex Printer (USB / IP CUPS driver)
  * A4 Flatbed Optical Scanner (SANE scanner protocol)
  * 2D Barcode & QR Code Optical Reader (USB HID)
  * Touchscreen Kiosk Display (1920x1080 Full HD)
  * Thermal Receipt Printer & Paper Tray Status Sensors

---

## 3. Communication & Security Protocol

1. **Mutual Authentication**:
   - Each kiosk terminal is pre-provisioned with a hardware UUID (`code: KIOSK-HYD-001`) and an RSA-4888 private key / JWT secret stored in Linux TPM 2.0.

2. **Heartbeat Loop (30 Seconds)**:
   - The kiosk agent pings `/api/v1/kiosks/heartbeat` with telemetry:
     - `paperLevelPercent` (from optical tray sensors)
     - `inkLevelPercent` (from printer SNMP query)
     - `printerStatus` (`READY`, `PAPER_JAM`, `LOW_PAPER`, `ERROR`)

3. **Job Execution Lifecycle**:
   - User inputs 4-digit pickup PIN or scans QR code at kiosk interface.
   - Kiosk requests job authorization payload from Cloud API.
   - Cloud API validates `PAID` status and issues temporary, one-time decryption token for spooling.
   - CUPS prints payload.
   - Hardware sends `COMPLETED` ACK; local spool file is shredded using `shred -u` algorithm.
