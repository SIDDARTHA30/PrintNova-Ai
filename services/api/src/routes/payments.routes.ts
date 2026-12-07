import { Router, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { AuthenticatedRequest, authenticateToken } from '../middleware/auth.js';
import { RazorpayPaymentProvider } from '../providers/RazorpayPaymentProvider.js';

const router = Router();
const prisma = new PrismaClient();

// Create Payment Order
router.post('/create', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
  const { printJobId, paymentMethod = 'UPI_GPAY' } = req.body;

  const printJob = await prisma.printJob.findFirst({
    where: { id: printJobId, userId: req.user!.id },
  });

  if (!printJob) {
    return res.status(404).json({ error: 'Print job not found' });
  }

  const isDemo = process.env.DEMO_MODE === 'true';
  const paymentProvider = process.env.PAYMENT_PROVIDER || 'demo';

  let razorpayOrderId: string | null = null;
  let transactionId = `TXN-${Date.now()}-${Math.floor(1000 + Math.random() * 9000)}`;

  if (!isDemo && paymentProvider === 'razorpay') {
    const razorpay = new RazorpayPaymentProvider();
    const razorpayOrder = await razorpay.createOrder({
      amount: printJob.finalAmount,
      receipt: printJob.id,
    });
    razorpayOrderId = razorpayOrder.id;
    transactionId = razorpayOrder.id;
  }

  const payment = await prisma.payment.create({
    data: {
      printJobId: printJob.id,
      providerId: isDemo ? 'demo_payment_provider' : 'razorpay',
      transactionId,
      amount: printJob.finalAmount,
      paymentMethod,
      status: 'PENDING',
    },
  });

  return res.json({
    message: 'Payment order created',
    payment: {
      id: payment.id,
      transactionId: payment.transactionId,
      razorpayOrderId,
      amount: payment.amount,
      paymentMethod: payment.paymentMethod,
      status: payment.status,
    },
  });
});

// Verify Payment Signature (Server-side validation)
router.post('/verify', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
  const { transactionId, razorpayOrderId, razorpayPaymentId, signature } = req.body;

  const payment = await prisma.payment.findUnique({
    where: { transactionId: transactionId || razorpayOrderId },
    include: { printJob: true },
  });

  if (!payment) {
    return res.status(404).json({ error: 'Transaction record not found' });
  }

  const isDemo = process.env.DEMO_MODE === 'true';
  const paymentProvider = process.env.PAYMENT_PROVIDER || 'demo';

  let isValidSignature = false;

  if (isDemo) {
    isValidSignature = signature === 'DEMO_SUCCESS_SECRET' || signature.startsWith('SIG_DEMO_');
  } else if (paymentProvider === 'razorpay') {
    const razorpay = new RazorpayPaymentProvider();
    isValidSignature = razorpay.verifyPaymentSignature(razorpayOrderId || transactionId, razorpayPaymentId, signature);
  }

  if (!isValidSignature) {
    await prisma.payment.update({
      where: { id: payment.id },
      data: { status: 'FAILED' },
    });
    return res.status(400).json({ error: 'Payment verification failed: Invalid transaction signature' });
  }

  // Mark Payment SUCCESS
  await prisma.payment.update({
    where: { id: payment.id },
    data: { status: 'SUCCESS', paymentSignature: signature },
  });

  // Mark Print Job PAID
  await prisma.printJob.update({
    where: { id: payment.printJobId },
    data: { status: 'PAID' },
  });

  return res.json({
    message: 'Payment verified successfully! Print job is ready for pickup.',
    transactionId: payment.transactionId,
    jobCode: payment.printJob.jobCode,
    pickupPin: payment.printJob.pickupPin,
    status: 'PAID',
  });
});

export default router;
