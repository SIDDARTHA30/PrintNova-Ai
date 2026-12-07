import dotenv from 'dotenv';
import path from 'path';

dotenv.config();

export interface AgentConfig {
  kioskCode: string;
  agentId: string;
  agentSecret: string;
  apiUrl: string;
  hardwareMode: 'mock' | 'linux';
  printerAdapter: 'mock' | 'cups';
  scannerAdapter: 'mock' | 'sane';
  cupsHost: string;
  cupsPort: number;
  cupsPrinterName: string;
  saneDevice: string;
  heartbeatIntervalMs: number;
  offlineTimeoutMs: number;
  stateDir: string;
}

export const config: AgentConfig = {
  kioskCode: process.env.KIOSK_CODE || 'KIOSK-HYD-001',
  agentId: process.env.KIOSK_AGENT_ID || 'AGENT-HYD-001',
  agentSecret: process.env.KIOSK_AGENT_SECRET || 'demo_agent_secret_key_2026',
  apiUrl: process.env.PRINTNOVA_API_URL || 'http://localhost:5000',
  hardwareMode: (process.env.HARDWARE_MODE as 'mock' | 'linux') || 'mock',
  printerAdapter: (process.env.PRINTER_ADAPTER as 'mock' | 'cups') || 'mock',
  scannerAdapter: (process.env.SCANNER_ADAPTER as 'mock' | 'sane') || 'mock',
  cupsHost: process.env.CUPS_HOST || 'localhost',
  cupsPort: Number(process.env.CUPS_PORT || 631),
  cupsPrinterName: process.env.CUPS_PRINTER_NAME || 'PrintNova_LaserJet',
  saneDevice: process.env.SANE_DEVICE || 'genesys:libusb:001:002',
  heartbeatIntervalMs: Number(process.env.HEARTBEAT_INTERVAL_MS || 15000),
  offlineTimeoutMs: Number(process.env.OFFLINE_TIMEOUT_MS || 60000),
  stateDir: process.env.AGENT_STATE_DIR || './data',
};
