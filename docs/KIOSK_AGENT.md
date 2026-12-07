# PrintNova AI — Kiosk Hardware Agent Guide

The **Kiosk Agent** (`services/kiosk-agent`) is a standalone Node.js service running directly on self-service kiosk terminals.

## Responsibilities
- 15-second heartbeat reporting to backend API (`POST /api/v1/kiosk-agent/heartbeat`).
- Hardware telemetry reporting (CPU, paper level, ink level, printer & scanner operational states).
- Pre-print cloud verification before physical hardware spooling (`POST /api/v1/kiosk-agent/verify-print`).
- Interface-agnostic printer spooling via **Linux CUPS** (`CUPSPrinterAdapter`) or **Mock Printer** (`MockPrinterAdapter`).
- Interface-agnostic optical scanning via **Linux SANE** (`SANEScannerAdapter`) or **Mock Scanner** (`MockScannerAdapter`).

## Running the Agent
- **Mock Mode**: `HARDWARE_MODE=mock npm run dev:kiosk-agent`
- **Linux Hardware Mode**: `HARDWARE_MODE=linux PRINTER_ADAPTER=cups SCANNER_ADAPTER=sane npm run dev:kiosk-agent`
