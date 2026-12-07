# PrintNova AI — Master Production Architecture

```
                    PRINTNOVA CLOUD (services/api)
                         │
              HTTPS REST / WebSocket
                         │
              KIOSK AGENT (services/kiosk-agent)
                         │
             ┌───────────┴───────────┐
             │                       │
       PRINTER ADAPTER          SCANNER ADAPTER
             │                       │
        ┌────┴────┐             ┌────┴────┐
        │         │             │         │
       MOCK      CUPS          MOCK      SANE
        │         │             │         │
      TEST      LINUX          TEST      LINUX
```

---

## Architecture Components

1. **PrintNova Cloud API (`services/api`)**: Authoritative engine for pricing, payment verification, session management, and single-use `printAuthorizationToken` issuance.
2. **Kiosk Agent Daemon (`services/kiosk-agent`)**: Standalone hardware controller running on Linux kiosk hardware. Communicates via REST/WebSocket, heartbeats every 15s, and dispatches jobs to CUPS/SANE adapters.
3. **Web Print Hub (`apps/web`)**: Client UI for session pairing, document upload, print configuration, payment execution, and hardware scanner triggers.
