import { ScannerAdapter, ScannerStatusResult, ScannerCapabilities, ScanJobParams } from './ScannerAdapter.js';

export class MockScannerAdapter implements ScannerAdapter {
  private currentStatus: 'READY' | 'BUSY' | 'ERROR' = 'READY';

  public async getStatus(): Promise<ScannerStatusResult> {
    return {
      status: this.currentStatus,
      capabilities: this.getCapabilities(),
    };
  }

  public getCapabilities(): ScannerCapabilities {
    return {
      supportsColor: true,
      supportsAdf: true,
      supportedResolutionsDpi: [150, 300, 600],
      maxScanAreaMm: { width: 210, height: 297 },
    };
  }

  public async startScan(params: ScanJobParams): Promise<{ success: boolean; totalPagesCaptured: number; error?: string }> {
    this.currentStatus = 'BUSY';
    await new Promise((r) => setTimeout(r, 300));
    this.currentStatus = 'READY';
    return { success: true, totalPagesCaptured: 1 };
  }

  public async scanPage(pageNumber: number): Promise<{ pageBuffer: Buffer; mimeType: string }> {
    const demoSvgPage = `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="800" viewBox="0 0 600 800" fill="none"><rect width="600" height="800" fill="white"/><rect x="40" y="40" width="520" height="720" rx="8" border="2" stroke="#2563EB" stroke-width="4"/><text x="300" y="100" font-family="sans-serif" font-size="24" font-weight="bold" text-anchor="middle" fill="#121413">PRINTNOVA KIOSK DOCUMENT SCAN</text><text x="300" y="140" font-family="sans-serif" font-size="14" text-anchor="middle" fill="#6B7280">Scanned at ${new Date().toLocaleString()}</text><line x1="60" y1="180" x2="540" y2="180" stroke="#E5E7EB" stroke-width="2"/><text x="80" y="240" font-family="monospace" font-size="16" fill="#374151">PAGE NUMBER: ${pageNumber}</text><text x="80" y="280" font-family="monospace" font-size="16" fill="#374151">STATUS: OPTICAL RESOLUTION 300 DPI</text><text x="80" y="320" font-family="monospace" font-size="16" fill="#374151">ENCRYPTION: AES-256 ENVELOPE ACTIVE</text></svg>`;
    return {
      pageBuffer: Buffer.from(demoSvgPage),
      mimeType: 'image/svg+xml',
    };
  }

  public async stopScan(): Promise<boolean> {
    this.currentStatus = 'READY';
    return true;
  }
}
