# PrintNova AI — Mobile Application Integration Architecture

This document outlines the mobile application architecture for future Flutter (iOS & Android) native mobile apps connecting to the existing **PrintNova AI REST APIs**.

---

## 1. Unified Mobile Backend Model

The mobile application relies on the exact same versioned `/api/v1` REST backend service as the web platform. No separate mobile backend is required.

```
       +---------------------------------------------+
       |   PrintNova AI Mobile App (Flutter / Dart)  |
       +----------------------+----------------------+
                              |
                     HTTPS JSON REST APIs
                              |
       +----------------------v----------------------+
       |       PrintNova AI Cloud REST Server        |
       |             /api/v1/auth                    |
       |             /api/v1/files                   |
       |             /api/v1/print                   |
       |             /api/v1/ai                      |
       |             /api/v1/kiosks                  |
       +---------------------------------------------+
```

---

## 2. Native Mobile Integration Features

1. **OTP Mobile Login**:
   - Consumes `/api/v1/auth/send-otp` and `/api/v1/auth/verify-otp`.
   - Stores JWT access token securely in iOS Keychain / Android Keystore using `flutter_secure_storage`.

2. **Native Camera QR Scanner**:
   - Uses mobile camera via `mobile_scanner` Flutter package.
   - Scanning a kiosk QR code (`https://printnova.ai/kiosk/KIOSK-HYD-001`) automatically invokes `/api/v1/kiosks/qr/KIOSK-HYD-001` and pairs the phone session directly to that physical terminal.

3. **Document File Picker**:
   - Integrates `file_picker` for PDF, Word, PowerPoint, and Excel upload streams directly to `/api/v1/files/upload`.

4. **Mobile Payment Gateway**:
   - Integrates UPI Deep Linking (Intent flow for GPay, PhonePe, Paytm, BHIM) verifying signature with `/api/v1/payments/verify`.

5. **Push Notifications**:
   - Firebase Cloud Messaging (FCM) integration delivering real-time status updates ("Your job is ready for pickup at Cyber Towers Kiosk").
