import { PrinterAdapter, PrintJobCommand } from '../printer/PrinterAdapter.js';
import { ScannerAdapter, ScanJobParams } from '../scanner/ScannerAdapter.js';
import { CloudClient } from '../cloud/cloud-client.js';
import { AgentLogger } from '../logging/logger.js';
import { IdempotencyStore } from '../security/idempotency-store.js';
import { config } from '../config.js';

export class CommandExecutor {
  private printer: PrinterAdapter;
  private scanner: ScannerAdapter;
  private cloud: CloudClient;
  private idempotencyStore: IdempotencyStore;

  constructor(printer: PrinterAdapter, scanner: ScannerAdapter, cloud: CloudClient) {
    this.printer = printer;
    this.scanner = scanner;
    this.cloud = cloud;
    this.idempotencyStore = new IdempotencyStore(config.stateDir);
  }

  public async executePrint(job: PrintJobCommand): Promise<{ success: boolean; pagesPrinted: number; error?: string }> {
    const key = job.idempotencyKey || job.printAuthorizationToken || job.jobId;

    // PERSISTENT DISK-BACKED IDEMPOTENCY REPLAY PROTECTION (Survives Linux reboot)
    if (this.idempotencyStore.hasBeenExecuted(key)) {
      const existing = this.idempotencyStore.getRecord(key);
      AgentLogger.info({
        kioskCode: 'AGENT',
        jobId: job.jobId,
        event: 'DUPLICATE_PRINT_COMMAND_PREVENTED',
        result: 'SUCCESS',
        details: `Command key ${key} previously executed at ${existing?.executedAt}. Returning ACK without physical re-spooling.`,
      });
      return { success: true, pagesPrinted: job.totalPrintedPages };
    }

    // Step 1: Query backend verification authority
    const verifyRes = await this.cloud.verifyPrintAuthorization({
      jobId: job.jobId,
      printAuthorizationToken: job.printAuthorizationToken,
      idempotencyKey: job.idempotencyKey,
    });

    if (!verifyRes.authorized) {
      AgentLogger.error({
        kioskCode: 'AGENT',
        jobId: job.jobId,
        event: 'PRINT_AUTHORIZATION_FAILED',
        result: 'FAILURE',
        details: verifyRes.error,
      });
      return { success: false, pagesPrinted: 0, error: verifyRes.error };
    }

    // Step 2: Spool to physical / mock printer adapter
    AgentLogger.info({
      kioskCode: 'AGENT',
      jobId: job.jobId,
      event: 'PHYSICAL_PRINT_SPOOLING_STARTED',
      result: 'PENDING',
    });

    const printResult = await this.printer.print(job);

    if (printResult.success) {
      // Record execution into persistent disk state
      this.idempotencyStore.recordExecution(key, job.jobId, 'COMPLETED');
      AgentLogger.info({
        kioskCode: 'AGENT',
        jobId: job.jobId,
        event: 'PHYSICAL_PRINT_COMPLETED_PERSISTED',
        result: 'SUCCESS',
      });
    } else {
      AgentLogger.error({
        kioskCode: 'AGENT',
        jobId: job.jobId,
        event: 'PHYSICAL_PRINT_HARDWARE_ERROR',
        result: 'FAILURE',
        details: printResult.error,
      });
    }

    return printResult;
  }

  public async executeScan(params: ScanJobParams): Promise<{ success: boolean; totalPagesCaptured: number; error?: string }> {
    return await this.scanner.startScan(params);
  }
}
