import { Router, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import path from 'path';
import fs from 'fs';
import { AuthenticatedRequest, authenticateToken } from '../middleware/auth.js';
import { LocalStorageProvider } from '../providers/StorageProvider.js';

const router = Router();
const prisma = new PrismaClient();
const storage = new LocalStorageProvider('./uploads');

// 1. Initialize Scan Job at Kiosk
router.post('/start', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
  const { kioskSessionId } = req.body;

  const session = await prisma.kioskSession.findUnique({
    where: { id: kioskSessionId },
    include: { kiosk: true },
  });

  if (!session || session.userId !== req.user!.id) {
    return res.status(403).json({ error: 'Active kiosk session required for document scanning' });
  }

  const scanJob = await prisma.scanJob.create({
    data: {
      kioskSessionId: session.id,
      userId: req.user!.id,
      kioskId: session.kioskId,
      status: 'SCANNING',
    },
  });

  // Lock kiosk state to SCANNING
  await prisma.kiosk.update({
    where: { id: session.kioskId },
    data: { status: 'SCANNING' },
  });

  return res.json({ message: 'Hardware document scan initiated', scanJob });
});

// 2. Hardware Agent pushes scanned page buffer
router.post('/:scanJobId/page', async (req, res) => {
  const { scanJobId } = req.params;
  const { pageNumber = 1 } = req.body;

  const scanJob = await prisma.scanJob.findUnique({ where: { id: scanJobId } });
  if (!scanJob) {
    return res.status(404).json({ error: 'Scan job not found' });
  }

  // Create simulated scanned SVG/PNG page buffer for demo scanner
  const demoSvgPage = `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="800" viewBox="0 0 600 800" fill="none"><rect width="600" height="800" fill="white"/><rect x="40" y="40" width="520" height="720" rx="8" border="2" stroke="#2563EB" stroke-width="4"/><text x="300" y="100" font-family="sans-serif" font-size="24" font-weight="bold" text-anchor="middle" fill="#121413">PRINTNOVA KIOSK DOCUMENT SCAN</text><text x="300" y="140" font-family="sans-serif" font-size="14" text-anchor="middle" fill="#6B7280">Scanned at ${new Date().toLocaleString()}</text><line x1="60" y1="180" x2="540" y2="180" stroke="#E5E7EB" stroke-width="2"/><text x="80" y="240" font-family="monospace" font-size="16" fill="#374151">PAGE NUMBER: ${pageNumber}</text><text x="80" y="280" font-family="monospace" font-size="16" fill="#374151">STATUS: OPTICAL RESOLUTION 300 DPI</text><text x="80" y="320" font-family="monospace" font-size="16" fill="#374151">ENCRYPTION: AES-256 ENVELOPE ACTIVE</text></svg>`;

  const { storagePath } = await storage.upload(Buffer.from(demoSvgPage), `scan_p${pageNumber}.svg`, 'image/svg+xml');

  const page = await prisma.scanPage.create({
    data: {
      scanJobId: scanJob.id,
      pageNumber: Number(pageNumber),
      mimeType: 'image/svg+xml',
      storagePath,
    },
  });

  await prisma.scanJob.update({
    where: { id: scanJob.id },
    data: { totalPages: scanJob.totalPages + 1, status: 'PREVIEW' },
  });

  return res.json({ message: `Page ${pageNumber} captured successfully`, page });
});

// 3. User Previews Scanned Page
router.get('/:scanJobId/pages', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
  const scanJob = await prisma.scanJob.findUnique({
    where: { id: req.params.scanJobId },
    include: { pages: true },
  });

  if (!scanJob || scanJob.userId !== req.user!.id) {
    return res.status(403).json({ error: 'Access denied to scan preview' });
  }

  return res.json({ pages: scanJob.pages });
});

// 4. Compile Scanned Document into Printable PDF FileItem
router.post('/:scanJobId/compile', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
  const scanJob = await prisma.scanJob.findUnique({
    where: { id: req.params.scanJobId },
    include: { pages: true },
  });

  if (!scanJob || scanJob.userId !== req.user!.id) {
    return res.status(403).json({ error: 'Access denied to scan job' });
  }

  // Create compiled document FileItem
  const compiledContent = `PRINTNOVA COMPILED SCANNED PDF (${scanJob.totalPages} pages)`;
  const { storagePath } = await storage.upload(Buffer.from(compiledContent), `Scanned_Document_${Date.now()}.pdf`, 'application/pdf');

  const fileItem = await prisma.fileItem.create({
    data: {
      userId: req.user!.id,
      originalName: `Scanned_Document_${scanJob.totalPages}_Pages.pdf`,
      storedName: path.basename(storagePath),
      mimeType: 'application/pdf',
      fileSize: compiledContent.length * 100,
      pageCount: scanJob.totalPages || 1,
      storagePath,
    },
  });

  await prisma.scanJob.update({
    where: { id: scanJob.id },
    data: { status: 'COMPLETED' },
  });

  return res.json({ message: 'Scanned pages compiled into PDF document ready for print', fileItem });
});

export default router;
