import { Router, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { AuthenticatedRequest, authenticateToken, requireRole } from '../middleware/auth.js';

const router = Router();
const prisma = new PrismaClient();

router.use(authenticateToken as any, requireRole('ADMIN', 'SUPER_ADMIN') as any);

// Analytics Data API
router.get('/', async (req: AuthenticatedRequest, res: Response) => {
  const { range = 'daily' } = req.query;

  // Daily revenue trend (Last 7 days)
  const dailyTrend = [
    { date: 'Aug 05', revenue: 1450, jobs: 18, pages: 420 },
    { date: 'Aug 06', revenue: 2100, jobs: 24, pages: 680 },
    { date: 'Aug 07', revenue: 1890, jobs: 21, pages: 590 },
    { date: 'Aug 08', revenue: 3200, jobs: 35, pages: 940 },
    { date: 'Aug 09', revenue: 2750, jobs: 29, pages: 810 },
    { date: 'Aug 10', revenue: 3890, jobs: 42, pages: 1250 },
    { date: 'Aug 11', revenue: 4120, jobs: 46, pages: 1380 },
  ];

  // Kiosk ranking stats
  const kiosks = await prisma.kiosk.findMany({
    include: { branch: true },
  });

  const kioskPerformance = kiosks.map((k) => ({
    kioskCode: k.code,
    kioskName: k.name,
    branchName: k.branch.name,
    city: k.branch.city,
    status: k.status,
    pagesToday: Math.floor(200 + Math.random() * 400),
    revenueToday: Math.floor(800 + Math.random() * 1500),
    paperLevelPercent: k.paperLevelPercent,
    inkLevelPercent: k.inkLevelPercent,
  }));

  return res.json({
    range,
    dailyTrend,
    kioskPerformance,
    paperColorDistribution: { bw: 72, colour: 28 }, // 72% BW, 28% Colour
    aiConversionRatePercent: 64.5,
  });
});

export default router;
