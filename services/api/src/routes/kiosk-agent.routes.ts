import { Router, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import crypto from 'crypto';

const router = Router();
const prisma = new PrismaClient();

// 1. Agent Registration
router.post('/register', async (req, res) => {
  const { kioskCode, agentId, agentSecret } = req.body;

  if (!kioskCode || !agentId || !agentSecret) {
    return res.status(400).json({ error: 'kioskCode, agentId, and agentSecret are required' });
  }

  const kiosk = await prisma.kiosk.findUnique({ where: { code: kioskCode.toUpperCase() } });
  if (!kiosk) {
    return res.status(404).json({ error: `Kiosk ${kioskCode} not found` });
  }

  const secretHash = crypto.createHash('sha256').update(agentSecret).digest('hex');

  const agent = await prisma.kioskAgent.upsert({
    where: { agentId },
    update: {
      kioskId: kiosk.id,
      secretHash,
      status: 'ONLINE',
      lastHeartbeatAt: new Date(),
    },
    create: {
      agentId,
      kioskId: kiosk.id,
      secretHash,
      status: 'ONLINE',
    },
  });

  return res.json({ message: 'Kiosk agent registered successfully', agentId: agent.agentId, kioskCode: kiosk.code });
});

// 2. Agent Authentication
router.post('/authenticate', async (req, res) => {
  const { agentId, agentSecret } = req.body;

  if (!agentId || !agentSecret) {
    return res.status(400).json({ error: 'agentId and agentSecret are required' });
  }

  const agent = await prisma.kioskAgent.findUnique({ where: { agentId }, include: { kiosk: true } });
  if (!agent) {
    return res.status(401).json({ error: 'Agent ID invalid' });
  }

  const secretHash = crypto.createHash('sha256').update(agentSecret).digest('hex');
  if (agent.secretHash !== secretHash) {
    return res.status(401).json({ error: 'Invalid agent credentials' });
  }

  // Issue agent session token
  const token = `AGENT_JWT_${agent.agentId}_${Date.now()}`;

  await prisma.kioskAgent.update({
    where: { id: agent.id },
    data: { lastHeartbeatAt: new Date(), status: 'ONLINE' },
  });

  return res.json({ token, kioskCode: agent.kiosk.code, agentId: agent.agentId });
});

// 3. Agent Heartbeat
router.post('/heartbeat', async (req, res) => {
  const { agentId, kioskCode, printerStatus = 'READY', scannerStatus = 'READY', paperLevelPercent = 100 } = req.body;

  if (!agentId || !kioskCode) {
    return res.status(400).json({ error: 'agentId and kioskCode are required' });
  }

  const agent = await prisma.kioskAgent.findUnique({ where: { agentId }, include: { kiosk: true } });
  if (!agent) {
    return res.status(404).json({ error: 'Agent not registered' });
  }

  await prisma.kioskAgent.update({
    where: { id: agent.id },
    data: { lastHeartbeatAt: new Date(), status: 'ONLINE' },
  });

  await prisma.kiosk.update({
    where: { id: agent.kioskId },
    data: {
      lastHeartbeat: new Date(),
      printerStatus,
      scannerStatus,
      paperLevelPercent: Number(paperLevelPercent),
      status: agent.kiosk.status === 'OFFLINE' ? 'AVAILABLE' : agent.kiosk.status,
    },
  });

  return res.json({ status: 'ACKNOWLEDGED', timestamp: new Date() });
});

// 4. Ingest Telemetry
router.post('/telemetry', async (req, res) => {
  const { agentId, kioskCode, connectivityStatus = 'ONLINE', operationalStatus = 'AVAILABLE', printerStatus = 'READY', scannerStatus = 'READY', paperLevelPercent = 100, inkLevelPercent = 100, cpuUsagePercent = 5.0 } = req.body;

  const agent = await prisma.kioskAgent.findUnique({ where: { agentId }, include: { kiosk: true } });
  if (!agent) {
    return res.status(404).json({ error: 'Agent not found' });
  }

  const telemetry = await prisma.kioskTelemetry.create({
    data: {
      kioskId: agent.kioskId,
      agentId: agent.id,
      connectivityStatus,
      operationalStatus,
      printerStatus,
      scannerStatus,
      paperLevelPercent: Number(paperLevelPercent),
      inkLevelPercent: Number(inkLevelPercent),
      cpuUsagePercent: Number(cpuUsagePercent),
    },
  });

  return res.json({ message: 'Telemetry ingested', telemetryId: telemetry.id });
});

// 5. Server-Authoritative Agent Print Verification
router.post('/verify-print', async (req, res) => {
  const { agentId, kioskCode, printAuthorizationToken, jobId, idempotencyKey } = req.body;

  if (!agentId || !kioskCode || !jobId) {
    return res.status(400).json({ error: 'agentId, kioskCode, and jobId required' });
  }

  const printJob = await prisma.printJob.findUnique({
    where: { id: jobId },
    include: { kiosk: true, user: true, items: { include: { file: true } } },
  });

  if (!printJob) {
    return res.status(404).json({ error: 'Print job not found' });
  }

  if (printJob.kiosk.code !== kioskCode.trim().toUpperCase()) {
    return res.status(400).json({ error: `Job belongs to ${printJob.kiosk.code}, not ${kioskCode}` });
  }

  if (printJob.status !== 'PAID' && printJob.status !== 'PRINT_AUTHORIZED') {
    return res.status(400).json({ error: `Job in state ${printJob.status} cannot be printed` });
  }

  if (printAuthorizationToken && printJob.printAuthorizationToken !== printAuthorizationToken) {
    return res.status(401).json({ error: 'Invalid print authorization token' });
  }

  return res.json({
    authorized: true,
    jobId: printJob.id,
    jobCode: printJob.jobCode,
    totalPrintedPages: printJob.totalPrintedPages,
    items: printJob.items,
  });
});

export default router;
