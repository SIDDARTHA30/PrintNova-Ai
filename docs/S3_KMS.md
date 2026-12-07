# PrintNova AI — AWS S3 + KMS Envelope Encryption Storage

## Provider Implementation: `S3StorageProvider`
File: `services/api/src/providers/S3StorageProvider.ts`

## Production AWS Configuration
Paste your AWS credentials into `.env`:
```env
STORAGE_PROVIDER=s3
AWS_REGION=ap-south-1
AWS_S3_BUCKET=your_production_private_bucket
AWS_KMS_KEY_ID=your_kms_key_arn_or_id
```

## Envelope Encryption Architecture
1. All documents uploaded to S3 use AWS KMS server-side envelope encryption (`aws:kms`).
2. Objects remain in a private bucket with public access disabled.
3. Access is mediated strictly via 15-minute temporary presigned URLs (`getDownloadUrl()`).
4. Upon job pickup completion, `storage.delete(storagePath)` permanently purges the object key.
