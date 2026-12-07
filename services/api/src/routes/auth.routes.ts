import { Router, Response } from 'express';
import jwt from 'jsonwebtoken';
import { PrismaClient } from '@prisma/client';
import { AuthenticatedRequest, authenticateToken } from '../middleware/auth.js';
import { Msg91SmsProvider, TwilioSmsProvider } from '../providers/SmsProvider.js';

const router = Router();
const prisma = new PrismaClient();

const JWT_SECRET = process.env.JWT_SECRET || 'printnova_super_secret_jwt_key_2026';
const JWT_REFRESH_SECRET = process.env.JWT_REFRESH_SECRET || 'printnova_super_secret_refresh_key_2026';

// 1. Send OTP
router.post('/send-otp', async (req, res) => {
  const { phone } = req.body;
  if (!phone || typeof phone !== 'string' || phone.length < 10) {
    return res.status(400).json({ error: 'Valid 10-digit mobile number required' });
  }

  const cleanPhone = phone.replace(/[^0-9]/g, '').slice(-10);

  // Check recent OTP request within 60 seconds
  const lastOtp = await prisma.otpRequest.findFirst({
    where: { phone: cleanPhone, createdAt: { gte: new Date(Date.now() - 60 * 1000) } },
    orderBy: { createdAt: 'desc' },
  });

  if (lastOtp) {
    return res.status(429).json({ error: 'OTP resend cooldown active. Please wait 60 seconds.' });
  }

  const isDemo = process.env.DEMO_MODE === 'true';
  const otpProvider = process.env.OTP_PROVIDER || 'demo';

  let generatedOtp = Math.floor(100000 + Math.random() * 900000).toString();

  if (isDemo && otpProvider === 'demo') {
    generatedOtp = process.env.DEFAULT_DEMO_OTP || '123456';
  } else {
    // Production OTP Delivery via MSG91 / Twilio
    if (otpProvider === 'msg91') {
      const msg91 = new Msg91SmsProvider();
      const sendRes = await msg91.sendOtp({ phone: cleanPhone, otp: generatedOtp });
      if (!sendRes.success) {
        return res.status(500).json({ error: sendRes.error || 'Failed to dispatch SMS OTP via MSG91' });
      }
    } else if (otpProvider === 'twilio') {
      const twilio = new TwilioSmsProvider();
      const sendRes = await twilio.sendOtp({ phone: cleanPhone, otp: generatedOtp });
      if (!sendRes.success) {
        return res.status(500).json({ error: sendRes.error || 'Failed to dispatch SMS OTP via Twilio' });
      }
    } else if (!isDemo) {
      return res.status(500).json({ error: 'Production OTP provider unconfigured. Please configure MSG91 or Twilio credentials.' });
    }
  }

  const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

  await prisma.otpRequest.create({
    data: {
      phone: cleanPhone,
      otpHash: generatedOtp,
      expiresAt,
    },
  });

  return res.json({
    message: 'OTP sent successfully to registered mobile number',
    phone: cleanPhone,
    demoNotice: isDemo ? 'DEVELOPMENT ONLY: Use Demo OTP 123456' : undefined,
    expiresInSeconds: 600,
  });
});

// 2. Verify OTP & Login
router.post('/verify-otp', async (req, res) => {
  const { phone, otp, deviceName = 'Web Browser' } = req.body;
  if (!phone || !otp) {
    return res.status(400).json({ error: 'Phone and OTP are required' });
  }

  const cleanPhone = phone.replace(/[^0-9]/g, '').slice(-10);
  const isDemo = process.env.DEMO_MODE === 'true';

  // In production (DEMO_MODE=false), static '123456' is strictly REJECTED
  if (!isDemo && otp === '123456') {
    return res.status(401).json({ error: 'Demo OTP is disabled in production mode.' });
  }

  const activeOtpReq = await prisma.otpRequest.findFirst({
    where: { phone: cleanPhone, isVerified: false, expiresAt: { gte: new Date() } },
    orderBy: { createdAt: 'desc' },
  });

  if (activeOtpReq && activeOtpReq.attempts >= 5) {
    return res.status(429).json({ error: 'Maximum OTP verification attempts exceeded. Request new OTP.' });
  }

  const isDemoOtpAllowed = isDemo && otp === (process.env.DEFAULT_DEMO_OTP || '123456');

  if (!isDemoOtpAllowed) {
    if (!activeOtpReq || activeOtpReq.otpHash !== otp) {
      if (activeOtpReq) {
        await prisma.otpRequest.update({
          where: { id: activeOtpReq.id },
          data: { attempts: activeOtpReq.attempts + 1 },
        });
      }
      return res.status(401).json({ error: 'Invalid or expired OTP.' });
    }
  }

  if (activeOtpReq) {
    await prisma.otpRequest.update({
      where: { id: activeOtpReq.id },
      data: { isVerified: true },
    });
  }

  let user = await prisma.user.findUnique({ where: { phone: cleanPhone } });
  if (!user) {
    user = await prisma.user.create({
      data: {
        phone: cleanPhone,
        name: cleanPhone === '9999999999' ? 'Demo Admin' : `User_${cleanPhone.slice(-4)}`,
        role: cleanPhone === '9999999999' ? 'ADMIN' : 'USER',
      },
    });
  }

  const accessToken = jwt.sign({ userId: user.id, phone: user.phone, role: user.role }, JWT_SECRET, { expiresIn: '24h' });
  const refreshToken = jwt.sign({ userId: user.id }, JWT_REFRESH_SECRET, { expiresIn: '7d' });

  await prisma.userSession.create({
    data: {
      userId: user.id,
      token: accessToken,
      refreshToken,
      ipAddress: req.ip || '127.0.0.1',
      userAgent: req.headers['user-agent'] || 'Web Browser',
      expiresAt: new Date(Date.now() + 24 * 3600 * 1000),
    },
  });

  await prisma.device.create({
    data: {
      userId: user.id,
      deviceName,
      platform: req.headers['user-agent']?.includes('Mobile') ? 'Mobile' : 'Desktop',
      browser: req.headers['user-agent']?.split(' ')[0] || 'Browser',
      ipAddress: req.ip || '127.0.0.1',
    },
  });

  return res.json({
    message: 'Authentication successful',
    accessToken,
    refreshToken,
    user: {
      id: user.id,
      phone: user.phone,
      name: user.name,
      email: user.email,
      role: user.role,
    },
  });
});

// Refresh Token
router.post('/refresh', async (req, res) => {
  const { refreshToken } = req.body;
  if (!refreshToken) {
    return res.status(400).json({ error: 'Refresh token is required' });
  }

  try {
    const decoded = jwt.verify(refreshToken, JWT_REFRESH_SECRET) as { userId: string };

    const session = await prisma.userSession.findFirst({
      where: { refreshToken, isActive: true },
      include: { user: true },
    });

    if (!session || !session.user || session.user.isBlocked) {
      return res.status(401).json({ error: 'Invalid or revoked refresh token' });
    }

    const newAccessToken = jwt.sign(
      { userId: session.user.id, phone: session.user.phone, role: session.user.role },
      JWT_SECRET,
      { expiresIn: '24h' }
    );

    await prisma.userSession.update({
      where: { id: session.id },
      data: { token: newAccessToken },
    });

    return res.json({ accessToken: newAccessToken });
  } catch (err) {
    return res.status(403).json({ error: 'Invalid or expired refresh token' });
  }
});

// Current User Profile
router.get('/me', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
  const user = await prisma.user.findUnique({
    where: { id: req.user!.id },
    select: { id: true, phone: true, name: true, email: true, role: true, createdAt: true },
  });

  return res.json({ user });
});

// Active Sessions
router.get('/sessions', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
  const sessions = await prisma.userSession.findMany({
    where: { userId: req.user!.id, isActive: true },
    orderBy: { createdAt: 'desc' },
  });

  return res.json({ sessions });
});

// Logout
router.post('/logout', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
  await prisma.userSession.update({
    where: { token: req.token },
    data: { isActive: false },
  });

  return res.json({ message: 'Logged out successfully' });
});

export default router;
