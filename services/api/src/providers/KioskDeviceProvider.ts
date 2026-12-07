export interface KioskDeviceProvider {
  registerDevice(kioskCode: string): Promise<{ success: boolean; secretKey: string }>;
  heartbeat(kioskCode: string, paperLevel: number, inkLevel: number, status: string): Promise<boolean>;
  sendPrintJob(kioskCode: string, printJobId: string, pickupPin: string): Promise<{ success: boolean }>;
  getPrinterStatus(kioskCode: string): Promise<{ paperLevel: number; inkLevel: number; status: string }>;
  cancelJob(kioskCode: string, printJobId: string): Promise<boolean>;
}

export class DemoKioskProvider implements KioskDeviceProvider {
  async registerDevice(kioskCode: string): Promise<{ success: boolean; secretKey: string }> {
    return {
      success: true,
      secretKey: `SECRET_${kioskCode}_${Date.now()}`,
    };
  }

  async heartbeat(kioskCode: string, paperLevel: number, inkLevel: number, status: string): Promise<boolean> {
    return true;
  }

  async sendPrintJob(kioskCode: string, printJobId: string, pickupPin: string): Promise<{ success: boolean }> {
    return { success: true };
  }

  async getPrinterStatus(kioskCode: string): Promise<{ paperLevel: number; inkLevel: number; status: string }> {
    return {
      paperLevel: 85,
      inkLevel: 90,
      status: 'READY',
    };
  }

  async cancelJob(kioskCode: string, printJobId: string): Promise<boolean> {
    return true;
  }
}
