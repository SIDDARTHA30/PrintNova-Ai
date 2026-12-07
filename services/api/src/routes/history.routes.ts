import { Router, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { AuthenticatedRequest, authenticateToken } from '../middleware/auth.js';

const router = Router();
const prisma = new PrismaClient();

// User Print History (Enforces User Isolation Requirement #52)
router.get('/prints', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
  const jobs = await prisma.printJob.findMany({
    where: { userId: req.user!.id },
    include: {
      kiosk: { select: { code: true, name: true } },
      items: { select: { id: true, fileName: true, pageCount: true, copies: true, colorMode: true, isDuplex: true, paperSize: true, subtotal: true } },
      payments: { select: { transactionId: true, amount: true, status: true, paymentMethod: true } },
    },
    orderBy: { createdAt: 'desc' },
  });

  return res.json({ printHistory: jobs });
});

// User AI Generations History
router.get('/ai', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
  const generations = await prisma.aiGeneration.findMany({
    where: { userId: req.user!.id },
    include: { images: true },
    orderBy: { createdAt: 'desc' },
  });

  return res.json({ aiHistory: generations });
});

// User Payments History
router.get('/payments', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
  const payments = await prisma.payment.findMany({
    where: { printJob: { userId: req.user!.id } },
    include: { printJob: { select: { jobCode: true, amount: true, finalAmount: true } } },
    orderBy: { createdAt: 'desc' },
  });

  return res.json({ payments });
});

export default router;
