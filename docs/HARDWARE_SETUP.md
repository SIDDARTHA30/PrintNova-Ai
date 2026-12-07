# PrintNova AI — Physical Linux Hardware Setup & Discovery Guide

## 1. Hardware Detection Commands

### Detect Printers (Linux CUPS)
```bash
# Query active printer daemons
lpstat -p -d

# List all connected USB and network printers
lpinfo -v
```

### Detect Scanners (Linux SANE)
```bash
# Identify connected optical scanners
scanimage -L
```

---

## 2. Standalone Kiosk Agent Hardware Mode Configuration

In `/etc/printnova/kiosk-agent.env` or `services/kiosk-agent/.env`:
```env
KIOSK_CODE=KIOSK-HYD-001
HARDWARE_MODE=linux
PRINTER_ADAPTER=cups
SCANNER_ADAPTER=sane
CUPS_PRINTER_NAME=Your_Detected_Printer_Name
SANE_DEVICE=Your_Detected_Scanner_Device_String
AGENT_STATE_DIR=/var/lib/printnova-kiosk-agent
```
