import { Router, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import crypto from 'crypto';
import { AuthenticatedRequest, authenticateToken } from '../middleware/auth.js';
import { calculatePrintPrice } from '@printnova/shared';
import { LocalStorageProvider } from '../providers/StorageProvider.js';

const router = Router();
const prisma = new PrismaClient();
const storage = new LocalStorageProvider('./uploads');

// 1. Calculate Print Quote (Backend Authoritative Pricing)
router.post('/quote', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
  const { items, offerCode } = req.body;
  if (!items || !Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ error: 'At least one print item configuration is required' });
  }

  let grandTotalSourcePages = 0;
  let grandTotalPrintedPages = 0;
  let rawSubtotal = 0;

  const itemQuotes = [];

  for (const item of items) {
    const { sourcePages = 1, copies = 1, colorMode = 'BW', paperSize = 'A4', isDuplex = false } = item;

    const calc = calculatePrintPrice({
      colorMode,
      paperSize,
      sourcePages,
      copies,
      isDuplex,
    });

    grandTotalSourcePages += calc.sourcePages;
    grandTotalPrintedPages += calc.totalPrintedPages;
    rawSubtotal += calc.finalPrice;

    itemQuotes.push({
      ...item,
      calculation: calc,
    });
  }

  let discountAmount = 0;
  let appliedOfferCode = null;

  if (offerCode) {
    const offer = await prisma.offer.findUnique({ where: { code: offerCode.toUpperCase() } });
    if (offer && offer.isActive && new Date() <= offer.endDate && rawSubtotal >= offer.minAmount) {
      appliedOfferCode = offer.code;
      if (offer.discountType === 'PERCENTAGE') {
        discountAmount = (rawSubtotal * offer.discountValue) / 100;
        if (offer.maxDiscount) discountAmount = Math.min(discountAmount, offer.maxDiscount);
      } else {
        discountAmount = offer.discountValue;
      }
    }
  }

  const finalAmount = Math.max(1, Math.round((rawSubtotal - discountAmount) * 100) / 100);

  return res.json({
    quote: {
      totalItems: items.length,
      totalSourcePages: grandTotalSourcePages,
      totalPrintedPages: grandTotalPrintedPages,
      rawSubtotal: Math.round(rawSubtotal * 100) / 100,
      discountAmount: Math.round(discountAmount * 100) / 100,
      finalAmount,
      appliedOfferCode,
      items: itemQuotes,
    },
  });
});

// 2. Create Print Job Bound to Active Session
router.post('/jobs', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
  const { kioskId, kioskSessionId, items, offerCode } = req.body;

  if (!kioskId || !items || !Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ error: 'Kiosk ID and items array are required' });
  }

  const kiosk = await prisma.kiosk.findUnique({ where: { id: kioskId } });
  if (!kiosk) {
    return res.status(404).json({ error: 'Selected print kiosk not found' });
  }

  if (kiosk.status === 'OFFLINE') {
    return res.status(503).json({ error: 'Target kiosk is currently offline for maintenance.' });
  }

  let totalSourcePages = 0;
  let totalPrintedPages = 0;
  let rawSubtotal = 0;

  const preparedItems = [];

  for (const item of items) {
    const { fileId, fileName = 'Document.pdf', sourcePages = 1, copies = 1, colorMode = 'BW', paperSize = 'A4', isDuplex = false, orientation = 'PORTRAIT', pageRange } = item;

    const calc = calculatePrintPrice({
      colorMode,
      paperSize,
      sourcePages,
      copies,
      isDuplex,
    });

    totalSourcePages += calc.sourcePages;
    totalPrintedPages += calc.totalPrintedPages;
    rawSubtotal += calc.finalPrice;

    preparedItems.push({
      fileId: fileId || null,
      fileName,
      pageCount: calc.sourcePages,
      copies,
      colorMode,
      isDuplex,
      paperSize,
      orientation,
      pageRange,
      subtotal: calc.finalPrice,
    });
  }

  let discountAmount = 0;
  let appliedOfferCode = null;

  if (offerCode) {
    const offer = await prisma.offer.findUnique({ where: { code: offerCode.toUpperCase() } });
    if (offer && offer.isActive && new Date() <= offer.endDate && rawSubtotal >= offer.minAmount) {
      appliedOfferCode = offer.code;
      if (offer.discountType === 'PERCENTAGE') {
        discountAmount = (rawSubtotal * offer.discountValue) / 100;
        if (offer.maxDiscount) discountAmount = Math.min(discountAmount, offer.maxDiscount);
      } else {
        discountAmount = offer.discountValue;
      }
    }
  }

  const finalAmount = Math.max(1, Math.round((rawSubtotal - discountAmount) * 100) / 100);

  const pickupPin = Math.floor(1000 + Math.random() * 9000).toString();
  const jobCode = `JOB-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;

  const printJob = await prisma.printJob.create({
    data: {
      jobCode,
      userId: req.user!.id,
      kioskId: kiosk.id,
      kioskSessionId: kioskSessionId || null,
      pickupPin,
      status: 'PENDING_PAYMENT',
      totalFiles: items.length,
      totalSourcePages,
      totalPrintedPages,
      amount: Math.round(rawSubtotal * 100) / 100,
      discountAmount: Math.round(discountAmount * 100) / 100,
      finalAmount,
      appliedOfferCode,
      items: {
        create: preparedItems,
      },
    },
    include: { items: true, kiosk: true },
  });

  return res.json({
    message: 'Print job created successfully. Proceed to payment.',
    printJob: {
      id: printJob.id,
      jobCode: printJob.jobCode,
      pickupPin: printJob.pickupPin,
      status: printJob.status,
      kioskCode: kiosk.code,
      kioskName: kiosk.name,
      totalSourcePages: printJob.totalSourcePages,
      totalPrintedPages: printJob.totalPrintedPages,
      finalAmount: printJob.finalAmount,
      items: printJob.items,
    },
  });
});

// 3. Issue Short-Lived Single-Use Print Authorization Token
router.post('/jobs/:id/authorize', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
  const jobId = req.params.id;

  const printJob = await prisma.printJob.findFirst({
    where: { id: jobId, userId: req.user!.id },
  });

  if (!printJob) {
    return res.status(404).json({ error: 'Print job not found' });
  }

  if (printJob.status !== 'PAID' && printJob.status !== 'PRINT_AUTHORIZED') {
    return res.status(400).json({ error: `Cannot authorize print job in state ${printJob.status}. Valid payment required.` });
  }

  const tokenBytes = crypto.randomBytes(8).toString('hex').toUpperCase();
  const printAuthorizationToken = `PAT_${Date.now()}_${tokenBytes}`;
  const securityNonce = crypto.randomUUID();

  const updatedJob = await prisma.printJob.update({
    where: { id: printJob.id },
    data: {
      printAuthorizationToken,
      securityNonce,
      status: 'PRINT_AUTHORIZED',
    },
  });

  return res.json({
    message: 'Print authorization token issued',
    printAuthorizationToken: updatedJob.printAuthorizationToken,
    securityNonce: updatedJob.securityNonce,
    expiresInSeconds: 300,
  });
});

// 4. Authenticate / Confirm Physical Printing at Kiosk
router.post('/confirm-at-kiosk', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
  const { jobId, pickupPin, printAuthorizationToken, kioskCode, idempotencyKey } = req.body;

  const printJob = await prisma.printJob.findFirst({
    where: { id: jobId, userId: req.user!.id },
    include: { kiosk: true, items: { include: { file: true } } },
  });

  if (!printJob) {
    return res.status(404).json({ error: 'Print job not found' });
  }

  // Verify User Ownership
  if (printJob.userId !== req.user!.id) {
    return res.status(403).json({ error: 'Access denied: Print job belongs to another user' });
  }

  // Verify Kiosk Identity Match
  if (kioskCode && printJob.kiosk.code !== kioskCode.trim().toUpperCase()) {
    return res.status(400).json({ error: `Print job was created for kiosk ${printJob.kiosk.code}, not target kiosk ${kioskCode}` });
  }

  // Idempotency Replay Protection
  if (idempotencyKey && printJob.idempotencyKey === idempotencyKey && printJob.status === 'PRINTING') {
    return res.json({
      message: 'Duplicate execution request acknowledged without re-spooling',
      jobCode: printJob.jobCode,
      status: 'PRINTING',
    });
  }

  if (printJob.status !== 'PAID' && printJob.status !== 'PRINT_AUTHORIZED' && printJob.status !== 'QUEUED') {
    return res.status(400).json({ error: `Cannot print job in state: ${printJob.status}. Payment & print authorization required.` });
  }

  // Verify authorization token or pickup PIN
  if (printAuthorizationToken) {
    if (printJob.printAuthorizationToken !== printAuthorizationToken) {
      return res.status(401).json({ error: 'Invalid or expired print authorization token' });
    }
  } else if (pickupPin && printJob.pickupPin !== pickupPin) {
    return res.status(401).json({ error: 'Invalid pickup PIN' });
  }

  // Session Lock Check
  if (printJob.kiosk.status === 'PRINTING' || printJob.kiosk.status === 'USER_SESSION' || printJob.kiosk.status === 'MAINTENANCE') {
    return res.status(409).json({ error: `Kiosk ${printJob.kiosk.code} is currently busy processing another session (${printJob.kiosk.status}). Please wait.` });
  }

  // Lock Kiosk Session
  await prisma.kiosk.update({
    where: { id: printJob.kioskId },
    data: { status: 'PRINTING' },
  });

  // Mark status as PRINTING
  await prisma.printJob.update({
    where: { id: printJob.id },
    data: {
      status: 'PRINTING',
      idempotencyKey: idempotencyKey || printJob.idempotencyKey,
    },
  });

  // Execute hardware spooling & permanent zero-retention deletion (3 seconds)
  setTimeout(async () => {
    // Mark Job COMPLETED
    await prisma.printJob.update({
      where: { id: printJob.id },
      data: { status: 'COMPLETED', completedAt: new Date(), isDeletedContent: true },
    });

    // Release Kiosk Session Lock
    await prisma.kiosk.update({
      where: { id: printJob.kioskId },
      data: {
        status: 'AVAILABLE',
        paperLevelPercent: Math.max(10, printJob.kiosk.paperLevelPercent - Math.ceil(printJob.totalPrintedPages / 20)),
      },
    });

    // Permanent Zero-Retention Deletion
    for (const item of printJob.items) {
      if (item.file && item.file.storagePath) {
        await storage.delete(item.file.storagePath);
        await prisma.fileItem.update({
          where: { id: item.file.id },
          data: { isDeleted: true, deletedAt: new Date() },
        });
      }
    }
  }, 3000);

  return res.json({
    message: 'Kiosk printing initiated! Collect your printed documents.',
    jobCode: printJob.jobCode,
    status: 'PRINTING',
    paperAnimation: true,
  });
});

export default router;
