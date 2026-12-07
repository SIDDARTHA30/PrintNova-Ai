import { Router, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { AuthenticatedRequest, authenticateToken } from '../middleware/auth.js';

const router = Router();
const prisma = new PrismaClient();

// List Active Offers for User Dashboard
router.get('/', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
  const offers = await prisma.offer.findMany({
    where: { isActive: true, endDate: { gte: new Date() } },
    orderBy: { createdAt: 'desc' },
  });

  return res.json({ offers });
});

// Apply & Validate Coupon Code
router.post('/validate', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
  const { code, amount } = req.body;

  if (!code) {
    return res.status(400).json({ error: 'Promo code required' });
  }

  const offer = await prisma.offer.findUnique({
    where: { code: code.toUpperCase() },
  });

  if (!offer || !offer.isActive || new Date() > offer.endDate) {
    return res.status(404).json({ error: 'Invalid or expired offer code' });
  }

  if (amount && amount < offer.minAmount) {
    return res.status(400).json({ error: `Offer requires minimum order amount of ₹${offer.minAmount}` });
  }

  let discountAmount = 0;
  if (offer.discountType === 'PERCENTAGE') {
    discountAmount = ((amount || 100) * offer.discountValue) / 100;
    if (offer.maxDiscount) discountAmount = Math.min(discountAmount, offer.maxDiscount);
  } else {
    discountAmount = offer.discountValue;
  }

  return res.json({
    valid: true,
    offer: {
      code: offer.code,
      name: offer.name,
      discountType: offer.discountType,
      discountValue: offer.discountValue,
      discountAmount: Math.round(discountAmount * 100) / 100,
    },
  });
});

export default router;
