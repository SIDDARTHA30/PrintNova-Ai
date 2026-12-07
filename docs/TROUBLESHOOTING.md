# PrintNova AI — Troubleshooting Guide

## 1. Kiosk Connection Issues
- **Error**: `Invalid kiosk session code`
  - **Fix**: Verify that you are entering the active 6-character session code shown on the target kiosk screen (e.g., `KS-055F`) and NOT the permanent kiosk identity code (e.g. `KIOSK-HYD-001`).

## 2. Printer Daemon Unreachable
- **Error**: `CUPS Printer OFFLINE`
  - **Fix**: Check `lpstat -p`. Restart CUPS daemon: `sudo systemctl restart cups`.

## 3. Scanner Permissions Failure
- **Error**: `SANE Device Access Denied`
  - **Fix**: Add the `kiosk` OS user to `lp` and `scanner` groups: `sudo usermod -aG scanner,lp kiosk`.
