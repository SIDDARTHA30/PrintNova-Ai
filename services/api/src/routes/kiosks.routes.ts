import { Router, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { AuthenticatedRequest, authenticateToken, requireRole } from '../middleware/auth.js';

const router = Router();
const prisma = new PrismaClient();

// List all active kiosks & branches
router.get('/', async (req, res) => {
  const { city } = req.query;

  const whereClause: any = {};
  if (city) {
    whereClause.branch = { city: { equals: String(city), mode: 'insensitive' } };
  }

  const kiosks = await prisma.kiosk.findMany({
    where: whereClause,
    include: { branch: true },
    orderBy: { code: 'asc' },
  });

  return res.json({ kiosks });
});

// Resolve Kiosk by Code / QR Scan (Requirement #15)
router.get('/qr/:kioskCode', async (req, res) => {
  const kioskCode = req.params.kioskCode.toUpperCase();

  const kiosk = await prisma.kiosk.findUnique({
    where: { code: kioskCode },
    include: { branch: true },
  });

  if (!kiosk) {
    return res.status(404).json({ error: `Kiosk with code ${kioskCode} not found` });
  }

  return res.json({
    kiosk: {
      id: kiosk.id,
      code: kiosk.code,
      name: kiosk.name,
      branchName: kiosk.branch.name,
      city: kiosk.branch.city,
      status: kiosk.status,
      printerStatus: kiosk.printerStatus,
      paperLevelPercent: kiosk.paperLevelPercent,
    },
  });
});

// Kiosk Simulator State Update (Admin / Simulator Tool)
router.post('/simulator/update-state', authenticateToken, requireRole('ADMIN', 'SUPER_ADMIN'), async (req: AuthenticatedRequest, res: Response) => {
  const { kioskId, status, printerStatus, paperLevelPercent, inkLevelPercent } = req.body;

  const kiosk = await prisma.kiosk.update({
    where: { id: kioskId },
    data: {
      ...(status && { status }),
      ...(printerStatus && { printerStatus }),
      ...(paperLevelPercent !== undefined && { paperLevelPercent: Number(paperLevelPercent) }),
      ...(inkLevelPercent !== undefined && { inkLevelPercent: Number(inkLevelPercent) }),
      lastHeartbeat: new Date(),
    },
    include: { branch: true },
  });

  return res.json({ message: 'Kiosk simulator state updated successfully', kiosk });
});

// Kiosk Hardware Heartbeat
router.post('/heartbeat', async (req, res) => {
  const { kioskCode, paperLevel, inkLevel, printerStatus } = req.body;

  const kiosk = await prisma.kiosk.findUnique({ where: { code: kioskCode } });
  if (!kiosk) {
    return res.status(404).json({ error: 'Kiosk hardware unknown' });
  }

  await prisma.kiosk.update({
    where: { id: kiosk.id },
    data: {
      paperLevelPercent: paperLevel ?? kiosk.paperLevelPercent,
      inkLevelPercent: inkLevel ?? kiosk.inkLevelPercent,
      printerStatus: printerStatus || kiosk.printerStatus,
      lastHeartbeat: new Date(),
    },
  });

  return res.json({ status: 'ACK', serverTime: new Date() });
});

export default router;
