# PrintNova AI — File Security & Zero-Retention Audit Report

This audit traces the complete lifecycle of an uploaded document in PrintNova AI from upload to permanent deletion.

---

## 1. Complete Document Lifecycle Trace

```
1. UPLOAD
   └─ User uploads PDF/DOCX/Image via POST /api/v1/files/upload
   └─ Multer receives file buffer in memory
   └─ DemoModerationProvider checks file MIME type & malware signature

2. STORAGE
   └─ LocalStorageProvider writes raw binary to ./uploads/{timestamp}_{random}_{filename}
   └─ FileItem DB record created with storagePath and isDeleted = false

3. PRINT CREATION & PAYMENT
   └─ User creates PrintJob linked to FileItem
   └─ Pickup PIN generated

4. PICKUP & KIOSK CONFIRMATION
   └─ User enters PIN at kiosk terminal (POST /api/v1/print/confirm-at-kiosk)
   └─ Kiosk status locked to PRINTING

5. DELETION
   └─ Upon job completion, storage.delete(storagePath) executes fs.promises.unlink()
   └─ FileItem record updated to isDeleted = true, deletedAt = NOW()
   └─ Subsequent GET /api/v1/files/download/:id returns HTTP 410 Gone
```

---

## 2. Granular Audit Questions & Findings

| Question | Current Code Reality | Classification / Verdict |
| :--- | :--- | :--- |
| **Where is the binary stored?** | Local disk at `./uploads/{unique_name}` | `LOCAL DISK STORAGE` |
| **Is the binary encrypted at rest?** | No. Written directly using `fs.promises.writeFile(targetPath, fileBuffer)`. | **UNSAFE FOR PROD** (Needs AES-256 at rest) |
| **Where are encryption keys stored?** | Not currently implemented in demo storage provider. | **NOT IMPLEMENTED** |
| **Are temporary files deleted post-print?** | Yes. `confirm-at-kiosk` calls `storage.delete()` and sets `isDeleted = true`. | `IMPLEMENTED` |
| **Can deleted files be downloaded?** | No. Route `/download/:id` returns `HTTP 410 Gone` if `isDeleted === true`. | `SECURE` |
| **Do database metadata records remain?** | Yes. `FileItem` record remains with `isDeleted = true` for transaction audit. | `INTENTIONAL METADATA` |
| **What happens to abandoned/expired jobs?** | `services/worker/src/index.ts` runs every 5 minutes and purges binaries for jobs > 60 mins old. | `IMPLEMENTED WORKER` |
| **Are generated AI images stored/purged?** | Demo AI images use Unsplash CDN URLs; local AI binaries are not generated. | **DEMO ONLY** |

---

## 3. Required Production Enhancements

1. **At-Rest Encryption**: Implement AES-256-GCM envelope encryption before writing file buffers to storage.
2. **Cryptographic Shredding**: Use OS-level `shred` or overwrite disk blocks with random noise before unlinking temporary files.
3. **Cloud Storage**: Switch `STORAGE_PROVIDER` from `local` to `s3` with automatic S3 Object Lifecycle Expiration policies.
