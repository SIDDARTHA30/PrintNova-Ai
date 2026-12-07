import { Router, Response } from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { PrismaClient } from '@prisma/client';
import { AuthenticatedRequest, authenticateToken } from '../middleware/auth.js';
import { LocalStorageProvider } from '../providers/StorageProvider.js';
import { DemoModerationProvider } from '../providers/ModerationProvider.js';
import { DEFAULT_FILE_LIMITS } from '@printnova/shared';

const router = Router();
const prisma = new PrismaClient();
const storage = new LocalStorageProvider('./uploads');
const moderation = new DemoModerationProvider();

const upload = multer({
  limits: { fileSize: DEFAULT_FILE_LIMITS.maxFileSize },
  fileFilter: (req, file, cb) => {
    if (DEFAULT_FILE_LIMITS.allowedMimeTypes.includes(file.mimetype) || file.originalname.match(/\.(pdf|doc|docx|ppt|pptx|xls|xlsx|txt|jpg|jpeg|png|webp)$/i)) {
      cb(null, true);
    } else {
      cb(new Error('Unsupported file format. Please upload PDF, Word, Office docs, Text, or standard Images.'));
    }
  },
});

// Upload Document/Image
router.post('/upload', authenticateToken, upload.single('file'), async (req: AuthenticatedRequest, res: Response) => {
  if (!req.file) {
    return res.status(400).json({ error: 'No file uploaded' });
  }

  const { buffer, originalname, mimetype, size } = req.file;

  // Moderation check
  const safety = await moderation.moderateDocument(buffer, mimetype);
  if (!safety.isSafe) {
    return res.status(400).json({ error: safety.reason });
  }

  // Calculate estimated page count
  let estimatedPages = 1;
  if (mimetype.includes('pdf') || originalname.endsWith('.pdf')) {
    // Basic page heuristic based on size for demo
    estimatedPages = Math.max(1, Math.ceil(size / 80000));
  } else if (mimetype.includes('image')) {
    estimatedPages = 1;
  } else {
    estimatedPages = Math.max(1, Math.ceil(size / 40000));
  }

  // Upload to storage provider
  const { storagePath } = await storage.upload(buffer, originalname, mimetype);

  // Save to DB
  const fileRecord = await prisma.fileItem.create({
    data: {
      userId: req.user!.id,
      originalName: originalname,
      storedName: path.basename(storagePath),
      mimeType: mimetype,
      fileSize: size,
      pageCount: estimatedPages,
      storagePath,
    },
  });

  return res.json({
    message: 'File uploaded and validated successfully',
    file: {
      id: fileRecord.id,
      originalName: fileRecord.originalName,
      fileSize: fileRecord.fileSize,
      pageCount: fileRecord.pageCount,
      mimeType: fileRecord.mimeType,
      createdAt: fileRecord.createdAt,
    },
  });
});

// Download / Preview File (Enforces User Ownership)
router.get('/download/:fileId', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
  const fileId = req.params.fileId;

  const fileItem = await prisma.fileItem.findUnique({ where: { id: fileId } });
  if (!fileItem) {
    return res.status(404).json({ error: 'File not found' });
  }

  // Strict ownership check (Requirement #51 & #52)
  if (fileItem.userId !== req.user!.id && req.user!.role !== 'ADMIN' && req.user!.role !== 'SUPER_ADMIN') {
    return res.status(403).json({ error: 'Forbidden: Access denied to requested file' });
  }

  if (fileItem.isDeleted) {
    return res.status(410).json({ error: 'This file has been securely deleted following print job completion.' });
  }

  if (!fs.existsSync(fileItem.storagePath)) {
    return res.status(404).json({ error: 'File binary unavailable' });
  }

  return res.sendFile(path.resolve(fileItem.storagePath));
});

// User Delete File manually
router.delete('/:fileId', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
  const fileItem = await prisma.fileItem.findUnique({ where: { id: req.params.fileId } });
  if (!fileItem) {
    return res.status(404).json({ error: 'File not found' });
  }

  if (fileItem.userId !== req.user!.id) {
    return res.status(403).json({ error: 'Forbidden' });
  }

  // Securely delete from storage
  await storage.delete(fileItem.storagePath);

  await prisma.fileItem.update({
    where: { id: fileItem.id },
    data: { isDeleted: true, deletedAt: new Date() },
  });

  return res.json({ message: 'File securely deleted from temporary storage' });
});

export default router;
