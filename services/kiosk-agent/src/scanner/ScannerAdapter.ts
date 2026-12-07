export interface ScannerCapabilities {
  supportsColor: boolean;
  supportsAdf: boolean;
  supportedResolutionsDpi: number[];
  maxScanAreaMm: { width: number; height: number };
}

export interface ScannerStatusResult {
  status: 'READY' | 'BUSY' | 'ERROR' | 'OFFLINE';
  capabilities: ScannerCapabilities;
}

export interface ScanJobParams {
  scanJobId: string;
  kioskSessionId: string;
  dpi?: number;
  colorMode?: 'BW' | 'COLOUR';
}

export interface ScannerAdapter {
  getStatus(): Promise<ScannerStatusResult>;
  getCapabilities(): ScannerCapabilities;
  startScan(params: ScanJobParams): Promise<{ success: boolean; totalPagesCaptured: number; error?: string }>;
  scanPage(pageNumber: number): Promise<{ pageBuffer: Buffer; mimeType: string }>;
  stopScan(): Promise<boolean>;
}
