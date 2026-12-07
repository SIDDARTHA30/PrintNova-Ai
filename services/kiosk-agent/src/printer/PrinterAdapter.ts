export interface PrintJobCommand {
  jobId: string;
  jobCode: string;
  printAuthorizationToken: string;
  idempotencyKey?: string;
  totalPrintedPages: number;
  colorMode: 'BW' | 'COLOUR';
  isDuplex: boolean;
  paperSize: string;
  items: {
    fileName: string;
    pageCount: number;
    copies: number;
    subtotal: number;
  }[];
}

export interface PrinterCapabilities {
  supportsColor: boolean;
  supportsDuplex: boolean;
  supportedPaperSizes: string[];
  maxDpi: number;
}

export interface PrinterStatusResult {
  status: 'READY' | 'WARMING_UP' | 'PRINTING' | 'LOW_PAPER' | 'PAPER_JAM' | 'ERROR' | 'OFFLINE';
  paperLevelPercent: number;
  inkLevelPercent: number;
  capabilities: PrinterCapabilities;
}

export interface PrinterAdapter {
  getStatus(): Promise<PrinterStatusResult>;
  getCapabilities(): PrinterCapabilities;
  print(job: PrintJobCommand): Promise<{ success: boolean; pagesPrinted: number; executionTimeMs: number; error?: string }>;
  cancel(jobId: string): Promise<boolean>;
}
