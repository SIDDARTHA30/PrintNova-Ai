import { Router, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import crypto from 'crypto';
import { AuthenticatedRequest, authenticateToken } from '../middleware/auth.js';

const router = Router();
const prisma = new PrismaClient();

// Generate Dynamic Kiosk Session (Called by Kiosk Hardware Agent / Simulator)
router.post('/generate', async (req, res) => {
  const { kioskCode } = req.body;
  if (!kioskCode) {
    return res.status(400).json({ error: 'Kiosk code is required' });
  }

  const cleanKioskCode = kioskCode.trim().toUpperCase();

  const kiosk = await prisma.kiosk.findUnique({ where: { code: cleanKioskCode } });
  if (!kiosk) {
    return res.status(404).json({ error: `Kiosk with code ${cleanKioskCode} not found` });
  }

  // Check if kiosk is currently locked by another user's active printing session
  const activeSession = await prisma.kioskSession.findFirst({
    where: {
      kioskId: kiosk.id,
      status: { in: ['USER_SESSION', 'PRINTING', 'SCANNING', 'PAYMENT_PENDING', 'PRINT_AUTHORIZED'] },
      expiresAt: { gte: new Date() },
    },
  });

  if (activeSession && activeSession.status === 'PRINTING') {
    return res.status(409).json({ error: `Kiosk ${cleanKioskCode} is currently busy processing another session (${activeSession.status})` });
  }

  // Generate unique short-lived session token & 6-char session code (e.g. KS-055F)
  const randomBytes = crypto.randomBytes(2).toString('hex').toUpperCase();
  const sessionToken = `KS_${Date.now()}_${randomBytes}`;
  const sessionCode = `KS-${randomBytes}`;
  const nonce = crypto.randomUUID();
  const expiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes valid

  const qrPayload = `printnova://kiosk/connect?kiosk=${kiosk.code}&session=${sessionToken}&nonce=${nonce}&expires=${expiresAt.getTime()}`;

  const session = await prisma.kioskSession.create({
    data: {
      kioskId: kiosk.id,
      sessionToken,
      sessionCode,
      nonce,
      qrPayload,
      status: 'AVAILABLE',
      expiresAt,
    },
    include: { kiosk: { include: { branch: true } } },
  });

  return res.json({
    message: 'Dynamic Kiosk Session initialized',
    session: {
      id: session.id,
      kioskCode: kiosk.code,
      kioskName: kiosk.name,
      branchName: session.kiosk.branch.name,
      city: session.kiosk.branch.city,
      sessionToken: session.sessionToken,
      sessionCode: session.sessionCode,
      nonce: session.nonce,
      qrPayload: session.qrPayload,
      status: session.status,
      expiresAt: session.expiresAt,
    },
  });
});

// Flow A: Connect via Mobile App QR Scan
router.post('/connect-qr', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
  const { sessionToken, nonce, kioskCode, deviceId } = req.body;

  if (!sessionToken || !nonce) {
    return res.status(400).json({ error: 'Session token and security nonce are required' });
  }

  const session = await prisma.kioskSession.findUnique({
    where: { sessionToken },
    include: { kiosk: { include: { branch: true } } },
  });

  if (!session) {
    return res.status(404).json({ error: 'Kiosk session token invalid or expired' });
  }

  if (kioskCode && session.kiosk.code !== kioskCode.trim().toUpperCase()) {
    return res.status(400).json({ error: `Scanned QR payload belongs to kiosk ${session.kiosk.code}, not selected kiosk ${kioskCode}` });
  }

  if (new Date() > session.expiresAt || session.status === 'EXPIRED' || session.status === 'CANCELLED') {
    return res.status(410).json({ error: 'Kiosk QR session code has expired. Please scan fresh QR on kiosk display.' });
  }

  if (session.nonce !== nonce) {
    return res.status(401).json({ error: 'Security nonce validation failed. Potential QR replay attack detected.' });
  }

  if (session.kiosk.status === 'OFFLINE') {
    return res.status(503).json({ error: 'Target kiosk is currently offline for maintenance.' });
  }

  // Server-Side Kiosk Locking Check
  if (session.userId && session.userId !== req.user!.id && session.status === 'USER_SESSION') {
    return res.status(409).json({ error: 'Kiosk terminal is currently locked in an active session with another user.' });
  }

  // Bind User + Device + Kiosk + Session
  const updatedSession = await prisma.kioskSession.update({
    where: { id: session.id },
    data: {
      userId: req.user!.id,
      connectionMethod: 'MOBILE_QR',
      deviceId: deviceId || 'Mobile App',
      status: 'USER_SESSION',
      lastActivityAt: new Date(),
    },
    include: { kiosk: { include: { branch: true } } },
  });

  await prisma.kiosk.update({
    where: { id: session.kioskId },
    data: { status: 'USER_SESSION' },
  });

  return res.json({
    message: 'Mobile application successfully paired to physical kiosk',
    session: {
      id: updatedSession.id,
      sessionToken: updatedSession.sessionToken,
      sessionCode: updatedSession.sessionCode,
      kioskCode: updatedSession.kiosk.code,
      kioskName: updatedSession.kiosk.name,
      branchName: updatedSession.kiosk.branch.name,
      city: updatedSession.kiosk.branch.city,
      printerStatus: updatedSession.kiosk.printerStatus,
      scannerStatus: updatedSession.kiosk.scannerStatus,
      paperLevelPercent: updatedSession.kiosk.paperLevelPercent,
      status: updatedSession.status,
      expiresAt: updatedSession.expiresAt,
    },
  });
});

// Flow B: Connect via Web Browser 6-Character Session Code (e.g. KS-055F)
router.post('/connect-code', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
  const { sessionCode, kioskCode } = req.body;

  if (!sessionCode) {
    return res.status(400).json({ error: 'Enter the active session code shown on the physical kiosk, e.g. KS-055F.' });
  }

  const cleanCode = sessionCode.trim().toUpperCase();

  // Reject passing kioskCode (e.g. KIOSK-HYD-001) as sessionCode
  if (cleanCode.startsWith('KIOSK-')) {
    return res.status(400).json({ error: 'Enter the active session code shown on the physical kiosk, e.g. KS-055F.' });
  }

  const session = await prisma.kioskSession.findUnique({
    where: { sessionCode: cleanCode },
    include: { kiosk: { include: { branch: true } } },
  });

  if (!session) {
    return res.status(404).json({ error: `Invalid kiosk session code "${cleanCode}". Please check the physical kiosk screen for the active session code.` });
  }

  // Verify session belongs to selected kiosk if provided
  if (kioskCode && session.kiosk.code !== kioskCode.trim().toUpperCase()) {
    return res.status(400).json({ error: `Session code ${cleanCode} belongs to ${session.kiosk.code} (${session.kiosk.name}), not selected kiosk ${kioskCode}.` });
  }

  if (new Date() > session.expiresAt || session.status === 'EXPIRED' || session.status === 'CANCELLED') {
    return res.status(410).json({ error: 'Kiosk session code has expired. Check kiosk screen for new code.' });
  }

  if (session.kiosk.status === 'OFFLINE') {
    return res.status(503).json({ error: 'Target kiosk is currently offline for maintenance.' });
  }

  if (session.userId && session.userId !== req.user!.id && session.status === 'USER_SESSION') {
    return res.status(409).json({ error: 'Kiosk terminal is currently locked in an active session with another user.' });
  }

  // Bind User + Browser Session
  const updatedSession = await prisma.kioskSession.update({
    where: { id: session.id },
    data: {
      userId: req.user!.id,
      connectionMethod: 'WEB_SESSION_CODE',
      status: 'USER_SESSION',
      lastActivityAt: new Date(),
    },
    include: { kiosk: { include: { branch: true } } },
  });

  await prisma.kiosk.update({
    where: { id: session.kioskId },
    data: { status: 'USER_SESSION' },
  });

  return res.json({
    message: 'Web session connected to kiosk terminal',
    session: {
      id: updatedSession.id,
      sessionToken: updatedSession.sessionToken,
      sessionCode: updatedSession.sessionCode,
      kioskCode: updatedSession.kiosk.code,
      kioskName: updatedSession.kiosk.name,
      branchName: updatedSession.kiosk.branch.name,
      city: updatedSession.kiosk.branch.city,
      printerStatus: updatedSession.kiosk.printerStatus,
      scannerStatus: updatedSession.kiosk.scannerStatus,
      paperLevelPercent: updatedSession.kiosk.paperLevelPercent,
      status: updatedSession.status,
      expiresAt: updatedSession.expiresAt,
    },
  });
});

// Fetch Current Active Kiosk Session State (For Screen Display & Polling)
router.get('/active/:kioskCode', async (req, res) => {
  const kioskCode = req.params.kioskCode.toUpperCase();

  const kiosk = await prisma.kiosk.findUnique({ where: { code: kioskCode } });
  if (!kiosk) {
    return res.status(404).json({ error: `Kiosk ${kioskCode} not found` });
  }

  let session = await prisma.kioskSession.findFirst({
    where: {
      kioskId: kiosk.id,
      status: { notIn: ['COMPLETED', 'EXPIRED', 'CANCELLED'] },
      expiresAt: { gte: new Date() },
    },
    orderBy: { createdAt: 'desc' },
    include: { user: { select: { name: true, phone: true } }, kiosk: { include: { branch: true } } },
  });

  // Auto-generate fresh session if none active
  if (!session) {
    const randomBytes = crypto.randomBytes(2).toString('hex').toUpperCase();
    const sessionToken = `KS_${Date.now()}_${randomBytes}`;
    const sessionCode = `KS-${randomBytes}`;
    const nonce = crypto.randomUUID();
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000);
    const qrPayload = `printnova://kiosk/connect?kiosk=${kiosk.code}&session=${sessionToken}&nonce=${nonce}&expires=${expiresAt.getTime()}`;

    session = await prisma.kioskSession.create({
      data: {
        kioskId: kiosk.id,
        sessionToken,
        sessionCode,
        nonce,
        qrPayload,
        status: 'AVAILABLE',
        expiresAt,
      },
      include: { user: { select: { name: true, phone: true } }, kiosk: { include: { branch: true } } },
    });
  }

  return res.json({ session });
});

// Session Heartbeat & Extension
router.post('/:id/heartbeat', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
  const sessionId = req.params.id;

  const session = await prisma.kioskSession.findUnique({ where: { id: sessionId } });
  if (!session || session.userId !== req.user!.id) {
    return res.status(403).json({ error: 'Session non-existent or un-owned' });
  }

  await prisma.kioskSession.update({
    where: { id: sessionId },
    data: {
      lastActivityAt: new Date(),
      expiresAt: new Date(Date.now() + 10 * 60 * 1000),
    },
  });

  return res.json({ status: 'ACTIVE', expiresAt: new Date(Date.now() + 10 * 60 * 1000) });
});

// Terminate Session & Clean Reset
router.post('/:id/terminate', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
  const sessionId = req.params.id;

  const session = await prisma.kioskSession.findUnique({ where: { id: sessionId } });
  if (session) {
    await prisma.kioskSession.update({
      where: { id: sessionId },
      data: { status: 'COMPLETED' },
    });

    await prisma.kiosk.update({
      where: { id: session.kioskId },
      data: { status: 'AVAILABLE' },
    });
  }

  return res.json({ message: 'Kiosk session terminated and terminal reset to neutral state' });
});

export default router;
