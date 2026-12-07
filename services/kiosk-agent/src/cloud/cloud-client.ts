import { AgentLogger } from '../logging/logger.js';
import { RetryManager } from '../retry/retry-manager.js';

export class CloudClient {
  private apiUrl: string;
  private kioskCode: string;
  private agentId: string;
  private agentSecret: string;
  private token: string | null = null;

  constructor(apiUrl: string, kioskCode: string, agentId: string, agentSecret: string) {
    this.apiUrl = apiUrl;
    this.kioskCode = kioskCode;
    this.agentId = agentId;
    this.agentSecret = agentSecret;
  }

  public async registerAgent(): Promise<boolean> {
    try {
      const res = await fetch(`${this.apiUrl}/api/v1/kiosk-agent/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          kioskCode: this.kioskCode,
          agentId: this.agentId,
          agentSecret: this.agentSecret,
        }),
      });
      return res.ok;
    } catch {
      return false;
    }
  }

  public async authenticate(): Promise<string> {
    return await RetryManager.executeWithRetry(
      async () => {
        const res = await fetch(`${this.apiUrl}/api/v1/kiosk-agent/authenticate`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            agentId: this.agentId,
            agentSecret: this.agentSecret,
          }),
        });

        if (!res.ok) {
          const errData = await res.json();
          const err: any = new Error(errData.error || 'Authentication failed');
          err.status = res.status;
          throw err;
        }

        const data = await res.json();
        this.token = data.token;
        return data.token;
      },
      { kioskCode: this.kioskCode, event: 'AGENT_AUTHENTICATION' }
    );
  }

  public async sendHeartbeat(printerStatus: string, scannerStatus: string, paperLevelPercent: number): Promise<boolean> {
    try {
      const res = await fetch(`${this.apiUrl}/api/v1/kiosk-agent/heartbeat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          agentId: this.agentId,
          kioskCode: this.kioskCode,
          printerStatus,
          scannerStatus,
          paperLevelPercent,
        }),
      });
      return res.ok;
    } catch {
      return false;
    }
  }

  public async sendTelemetry(metrics: {
    connectivityStatus: string;
    operationalStatus: string;
    printerStatus: string;
    scannerStatus: string;
    paperLevelPercent: number;
    inkLevelPercent: number;
    cpuUsagePercent: number;
  }): Promise<boolean> {
    try {
      const res = await fetch(`${this.apiUrl}/api/v1/kiosk-agent/telemetry`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          agentId: this.agentId,
          kioskCode: this.kioskCode,
          ...metrics,
        }),
      });
      return res.ok;
    } catch {
      return false;
    }
  }

  public async verifyPrintAuthorization(params: {
    jobId: string;
    printAuthorizationToken: string;
    idempotencyKey?: string;
  }): Promise<{ authorized: boolean; totalPrintedPages?: number; items?: any[]; error?: string }> {
    try {
      const res = await fetch(`${this.apiUrl}/api/v1/kiosk-agent/verify-print`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          agentId: this.agentId,
          kioskCode: this.kioskCode,
          ...params,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        return { authorized: false, error: data.error || 'Print verification rejected' };
      }
      return data;
    } catch (err: any) {
      return { authorized: false, error: `Cloud connection error: ${err.message}` };
    }
  }
}
