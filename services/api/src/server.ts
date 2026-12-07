import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import path from 'path';
import fs from 'fs';
import swaggerUi from 'swagger-ui-express';
import { validateProductionConfig } from './utils/config-validator.js';

import authRoutes from './routes/auth.routes.js';
import filesRoutes from './routes/files.routes.js';
import printRoutes from './routes/print.routes.js';
import kiosksRoutes from './routes/kiosks.routes.js';
import kioskSessionsRoutes from './routes/kiosk-sessions.routes.js';
import kioskAgentRoutes from './routes/kiosk-agent.routes.js';
import scannerRoutes from './routes/scanner.routes.js';
import paymentsRoutes from './routes/payments.routes.js';
import aiRoutes from './routes/ai.routes.js';
import historyRoutes from './routes/history.routes.js';
import offersRoutes from './routes/offers.routes.js';
import adminRoutes from './routes/admin.routes.js';
import analyticsRoutes from './routes/analytics.routes.js';

// Deterministic Environment Loading from services/api/.env ONLY
const apiEnvPath = fs.existsSync(path.resolve(process.cwd(), '.env')) && process.cwd().endsWith('services/api')
  ? path.resolve(process.cwd(), '.env')
  : path.resolve(process.cwd(), 'services/api/.env');

dotenv.config({ path: apiEnvPath });

try {
  validateProductionConfig();
} catch (err: any) {
  console.error(err.message);
  if (process.env.NODE_ENV === 'production') {
    process.exit(1);
  }
}

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors({ origin: true, credentials: true }));
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

app.get('/', (req, res) => {
  res.json({
    service: 'PrintNova AI API',
    version: '1.0.0',
    status: 'ONLINE',
    docs: '/api-docs',
    health: '/health',
  });
});

app.get('/health', (req, res) => {
  res.json({ status: 'UP', service: 'PrintNova AI API', timestamp: new Date() });
});

app.get('/ready', (req, res) => {
  res.json({ status: 'READY', demoMode: process.env.DEMO_MODE === 'true' });
});

const openApiDoc = {
  openapi: '3.0.0',
  info: {
    title: 'PrintNova AI Kiosk Platform REST API',
    version: '1.0.0',
    description: 'Production-ready REST APIs powering self-service printing, AI Studio generation, Dynamic Kiosk Sessions, Hardware Document Scanning, Kiosk Hardware Agent, and Admin analytics.',
  },
  servers: [{ url: '/api/v1' }],
  paths: {
    '/auth/send-otp': { post: { summary: 'Send OTP to mobile number' } },
    '/auth/verify-otp': { post: { summary: 'Verify OTP and return JWT token' } },
    '/kiosk-sessions/generate': { post: { summary: 'Generate short-lived dynamic kiosk session and QR payload' } },
    '/kiosk-sessions/connect-qr': { post: { summary: 'Pair Mobile App to physical kiosk via dynamic QR scan' } },
    '/kiosk-sessions/connect-code': { post: { summary: 'Connect Web Browser to kiosk via 6-character session code' } },
    '/kiosk-agent/register': { post: { summary: 'Register physical kiosk hardware agent' } },
    '/kiosk-agent/heartbeat': { post: { summary: 'Post hardware agent status heartbeat' } },
    '/files/upload': { post: { summary: 'Upload temporary document or image' } },
    '/scans/start': { post: { summary: 'Initialize hardware document scan' } },
    '/print/jobs': { post: { summary: 'Create new print job bound to active kiosk session' } },
    '/print/confirm-at-kiosk': { post: { summary: 'Authenticate pickup PIN at physical kiosk' } },
    '/ai/generate': { post: { summary: 'Generate printable images with prompt coaching' } },
  },
};

app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(openApiDoc));

app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/files', filesRoutes);
app.use('/api/v1/print', printRoutes);
app.use('/api/v1/kiosks', kiosksRoutes);
app.use('/api/v1/kiosk-sessions', kioskSessionsRoutes);
app.use('/api/v1/kiosk-agent', kioskAgentRoutes);
app.use('/api/v1/scans', scannerRoutes);
app.use('/api/v1/payments', paymentsRoutes);
app.use('/api/v1/ai', aiRoutes);
app.use('/api/v1/history', historyRoutes);
app.use('/api/v1/offers', offersRoutes);
app.use('/api/v1/admin', adminRoutes);
app.use('/api/v1/analytics', analyticsRoutes);

app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
  console.error('Unhandled API Error:', err);
  res.status(err.status || 500).json({
    error: err.message || 'Internal Server Error',
  });
});

if (process.env.NODE_ENV !== 'test') {
  app.listen(PORT, () => {
    console.log(`🚀 PrintNova AI Backend Service running on port ${PORT}`);
    console.log(`📖 API Documentation available at http://localhost:${PORT}/api-docs`);
  });
}

export default app;
