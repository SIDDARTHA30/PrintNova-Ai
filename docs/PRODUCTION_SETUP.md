# PrintNova AI — Production Setup & Hardware Prerequisites

## Linux Kiosk System Requirements
- Ubuntu 22.04 LTS or Debian 12 (x86_64 or ARM64).
- Node.js v20.x or higher.
- CUPS Daemon (`sudo apt-get install cups cups-client`).
- SANE Daemon (`sudo apt-get install sane sane-utils`).

## Service Deployment via Systemd
```bash
sudo cp infra/systemd/printnova-kiosk-agent.service /etc/systemd/system/
sudo systemctl daemon-reload
sudo systemctl enable printnova-kiosk-agent
sudo systemctl start printnova-kiosk-agent
```
