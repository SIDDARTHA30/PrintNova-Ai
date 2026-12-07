# PrintNova AI — Production Deployment Guide

This guide describes how to deploy PrintNova AI in a production cloud environment.

---

## 1. Production Architecture Diagram

```
                 Internet Traffic (HTTPS Port 443)
                                |
                    +-----------v-----------+
                    | Nginx TLS Reverse Proxy|
                    +-----------+-----------+
                                |
          +---------------------+---------------------+
          |                                           |
+---------v---------+                       +---------v---------+
| Web App Static UI |                       | Node.js REST API  |
| (Vite Production) |                       | (Port 5000)       |
+-------------------+                       +---------+---------+
                                                      |
                                            +---------v---------+
                                            | PostgreSQL DB     |
                                            | AWS S3 KMS Storage|
                                            +-------------------+
```

---

## 2. PostgreSQL Configuration

1. Update `.env`:
   ```bash
   NODE_ENV=production
   DATABASE_URL="postgresql://printnova_prod:SecurePass2026@postgres.internal:5432/printnova_prod?schema=public"
   ```
2. Deploy Prisma migrations:
   ```bash
   npx prisma migrate deploy
   ```

---

## 3. Systemd Services Setup

Create `/etc/systemd/system/printnova-api.service`:
```ini
[Unit]
Description=PrintNova AI API Backend Service
After=network.target postgresql.service

[Service]
Type=simple
User=printnova
WorkingDirectory=/opt/printnova/services/api
ExecStart=/usr/bin/node dist/server.js
Restart=always
Environment=NODE_ENV=production

[Install]
WantedBy=multi-user.target
```
