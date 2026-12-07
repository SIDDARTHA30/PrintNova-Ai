export interface PrintJobDetails {
  jobId: string;
  files: { path: string; copies: number; colorMode: string; duplex: boolean; paperSize: string }[];
}

export interface PrintProvider {
  prepareDocument(filePath: string): Promise<{ pages: number; processedPath: string }>;
  calculatePages(filePath: string): Promise<number>;
  sendToPrinter(jobDetails: PrintJobDetails): Promise<{ success: boolean; queueId: string }>;
  getPrintStatus(queueId: string): Promise<string>;
  cancelPrint(queueId: string): Promise<boolean>;
}

export class DemoPrintProvider implements PrintProvider {
  async prepareDocument(filePath: string): Promise<{ pages: number; processedPath: string }> {
    return {
      pages: 12,
      processedPath: filePath,
    };
  }

  async calculatePages(filePath: string): Promise<number> {
    // Demo engine estimates page count based on file type / size
    return 10;
  }

  async sendToPrinter(jobDetails: PrintJobDetails): Promise<{ success: boolean; queueId: string }> {
    return {
      success: true,
      queueId: `QUEUE_${jobDetails.jobId}_${Date.now()}`,
    };
  }

  async getPrintStatus(queueId: string): Promise<string> {
    return 'COMPLETED';
  }

  async cancelPrint(queueId: string): Promise<boolean> {
    return true;
  }
}
