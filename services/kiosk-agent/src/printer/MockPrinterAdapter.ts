import { PrinterAdapter, PrinterStatusResult, PrinterCapabilities, PrintJobCommand } from './PrinterAdapter.js';

export class MockPrinterAdapter implements PrinterAdapter {
  private paperLevel: number = 88;
  private inkLevel: number = 92;
  private currentStatus: 'READY' | 'PRINTING' | 'ERROR' = 'READY';

  public async getStatus(): Promise<PrinterStatusResult> {
    return {
      status: this.currentStatus,
      paperLevelPercent: this.paperLevel,
      inkLevelPercent: this.inkLevel,
      capabilities: this.getCapabilities(),
    };
  }

  public getCapabilities(): PrinterCapabilities {
    return {
      supportsColor: true,
      supportsDuplex: true,
      supportedPaperSizes: ['A4', 'A3', 'LEGAL'],
      maxDpi: 1200,
    };
  }

  public async print(job: PrintJobCommand): Promise<{ success: boolean; pagesPrinted: number; executionTimeMs: number; error?: string }> {
    const startTime = Date.now();
    this.currentStatus = 'PRINTING';

    // Simulate physical page feeding (50ms per page in mock mode)
    const delay = Math.max(200, job.totalPrintedPages * 50);
    await new Promise((r) => setTimeout(r, delay));

    this.paperLevel = Math.max(10, this.paperLevel - Math.ceil(job.totalPrintedPages / 20));
    this.currentStatus = 'READY';

    return {
      success: true,
      pagesPrinted: job.totalPrintedPages,
      executionTimeMs: Date.now() - startTime,
    };
  }

  public async cancel(jobId: string): Promise<boolean> {
    this.currentStatus = 'READY';
    return true;
  }
}
