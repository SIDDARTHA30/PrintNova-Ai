import { config } from './config.js';
import { AgentLogger } from './logging/logger.js';
import { CloudClient } from './cloud/cloud-client.js';
import { PrinterAdapter } from './printer/PrinterAdapter.js';
import { MockPrinterAdapter } from './printer/MockPrinterAdapter.js';
import { CUPSPrinterAdapter } from './printer/CUPSPrinterAdapter.js';
import { ScannerAdapter } from './scanner/ScannerAdapter.js';
import { MockScannerAdapter } from './scanner/MockScannerAdapter.js';
import { SANEScannerAdapter } from './scanner/SANEScannerAdapter.js';
import { CommandExecutor } from './execution/command-executor.js';

async function bootstrap() {
  AgentLogger.info({
    kioskCode: config.kioskCode,
    event: 'AGENT_STARTUP',
    details: `Mode: ${config.hardwareMode} | Printer: ${config.printerAdapter} | Scanner: ${config.scannerAdapter}`,
  });

  // Initialize hardware adapters
  const printer: PrinterAdapter =
    config.printerAdapter === 'cups' ? new CUPSPrinterAdapter(config.cupsPrinterName) : new MockPrinterAdapter();

  const scanner: ScannerAdapter =
    config.scannerAdapter === 'sane' ? new SANEScannerAdapter(config.saneDevice) : new MockScannerAdapter();

  // Initialize Cloud Client
  const cloud = new CloudClient(config.apiUrl, config.kioskCode, config.agentId, config.agentSecret);

  // Register & Authenticate Agent
  await cloud.registerAgent();
  try {
    await cloud.authenticate();
    AgentLogger.info({ kioskCode: config.kioskCode, event: 'AGENT_AUTHENTICATED', result: 'SUCCESS' });
  } catch (err: any) {
    AgentLogger.error({ kioskCode: config.kioskCode, event: 'AGENT_AUTHENTICATION_FAILED' }, err);
  }

  const executor = new CommandExecutor(printer, scanner, cloud);

  // Start 15-second heartbeat loop
  setInterval(async () => {
    try {
      const printerStatus = await printer.getStatus();
      const scannerStatus = await scanner.getStatus();

      await cloud.sendHeartbeat(printerStatus.status, scannerStatus.status, printerStatus.paperLevelPercent);

      await cloud.sendTelemetry({
        connectivityStatus: 'ONLINE',
        operationalStatus: printerStatus.status,
        printerStatus: printerStatus.status,
        scannerStatus: scannerStatus.status,
        paperLevelPercent: printerStatus.paperLevelPercent,
        inkLevelPercent: printerStatus.inkLevelPercent,
        cpuUsagePercent: 8.5,
      });
    } catch (e: any) {
      AgentLogger.warn({ kioskCode: config.kioskCode, event: 'HEARTBEAT_FAILED', details: e.message });
    }
  }, config.heartbeatIntervalMs);

  AgentLogger.info({
    kioskCode: config.kioskCode,
    event: 'AGENT_READY',
    details: `Heartbeat daemon running every ${config.heartbeatIntervalMs}ms`,
  });
}

bootstrap().catch((err) => {
  console.error('Fatal agent startup crash:', err);
  process.exit(1);
});
