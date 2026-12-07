import { Router, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { AuthenticatedRequest, authenticateToken, requireRole } from '../middleware/auth.js';

const router = Router();
const prisma = new PrismaClient();

// Enforce ADMIN or SUPER_ADMIN authorization for all admin endpoints
router.use(authenticateToken as any, requireRole('ADMIN', 'SUPER_ADMIN') as any);

// Overview KPIs
router.get('/overview', async (req: AuthenticatedRequest, res: Response) => {
  const totalUsers = await prisma.user.count();
  const totalPrintJobs = await prisma.printJob.count();
  const totalKiosks = await prisma.kiosk.count();
  const activeKiosks = await prisma.kiosk.count({ where: { status: 'AVAILABLE' } });
  
  const revenueAggregate = await prisma.printJob.aggregate({
    _sum: { finalAmount: true, totalPrintedPages: true },
    where: { status: 'COMPLETED' },
  });

  const aiCount = await prisma.aiGeneration.count();

  // B&W vs Colour page split
  const bwItemSum = await prisma.printJobItem.aggregate({
    _sum: { pageCount: true },
    where: { colorMode: 'BW' },
  });

  const colourItemSum = await prisma.printJobItem.aggregate({
    _sum: { pageCount: true },
    where: { colorMode: 'COLOUR' },
  });

  return res.json({
    kpis: {
      totalUsers,
      totalPrintJobs,
      totalRevenue: revenueAggregate._sum.finalAmount || 0,
      totalPrintedPages: revenueAggregate._sum.totalPrintedPages || 0,
      bwPages: bwItemSum._sum.pageCount || 0,
      colourPages: colourItemSum._sum.pageCount || 0,
      aiGenerationsCount: aiCount,
      activeKiosks,
      totalKiosks,
    },
  });
});

// Users List Management
router.get('/users', async (req: AuthenticatedRequest, res: Response) => {
  const users = await prisma.user.findMany({
    orderBy: { createdAt: 'desc' },
    select: { id: true, phone: true, name: true, email: true, role: true, isBlocked: true, createdAt: true },
  });

  return res.json({ users });
});

// Branches & Kiosks Management
router.get('/branches', async (req: AuthenticatedRequest, res: Response) => {
  const branches = await prisma.branch.findMany({
    include: { kiosks: true },
  });

  return res.json({ branches });
});

// Create Offer (Admin)
router.post('/offers', async (req: AuthenticatedRequest, res: Response) => {
  const { code, name, description, discountType, discountValue, minAmount, maxDiscount, daysValid = 30 } = req.body;

  const offer = await prisma.offer.create({
    data: {
      code: code.toUpperCase(),
      name,
      description,
      discountType: discountType || 'PERCENTAGE',
      discountValue: Number(discountValue),
      minAmount: Number(minAmount || 0),
      maxDiscount: maxDiscount ? Number(maxDiscount) : null,
      startDate: new Date(),
      endDate: new Date(Date.now() + daysValid * 24 * 3600 * 1000),
      isActive: true,
    },
  });

  // Log Audit Event (Requirement #32)
  await prisma.auditLog.create({
    data: {
      actorId: req.user!.id,
      actorRole: req.user!.role,
      action: 'CREATE_OFFER',
      resource: 'offers',
      resourceId: offer.id,
      metadata: JSON.stringify({ code: offer.code }),
    },
  });

  return res.json({ message: 'Offer created successfully', offer });
});

// Audit Logs View
router.get('/audit-logs', async (req: AuthenticatedRequest, res: Response) => {
  const logs = await prisma.auditLog.findMany({
    take: 50,
    orderBy: { createdAt: 'desc' },
    include: { actor: { select: { name: true, phone: true, role: true } } },
  });

  return res.json({ auditLogs: logs });
});

export default router;
