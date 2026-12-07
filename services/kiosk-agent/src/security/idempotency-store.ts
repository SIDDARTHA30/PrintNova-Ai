import fs from 'fs';
import path from 'path';
import { AgentLogger } from '../logging/logger.js';

export interface ExecutedCommandRecord {
  commandKey: string;
  jobId: string;
  status: 'COMPLETED' | 'FAILED';
  executedAt: string;
}

export class IdempotencyStore {
  private filePath: string;
  private records: Map<string, ExecutedCommandRecord> = new Map();

  constructor(dataDir: string = './data') {
    const absoluteDir = path.resolve(dataDir);
    if (!fs.existsSync(absoluteDir)) {
      fs.mkdirSync(absoluteDir, { recursive: true });
    }
    this.filePath = path.join(absoluteDir, 'execution-state.json');
    this.loadFromDisk();
  }

  private loadFromDisk() {
    try {
      if (fs.existsSync(this.filePath)) {
        const raw = fs.readFileSync(this.filePath, 'utf-8');
        const data: ExecutedCommandRecord[] = JSON.parse(raw);
        for (const item of data) {
          this.records.set(item.commandKey, item);
        }
        AgentLogger.info({
          kioskCode: 'AGENT',
          event: 'PERSISTENT_IDEMPOTENCY_STORE_LOADED',
          details: `Loaded ${this.records.size} executed command records from disk state.`,
        });
      }
    } catch (err: any) {
      AgentLogger.error({
        kioskCode: 'AGENT',
        event: 'PERSISTENT_IDEMPOTENCY_STORE_LOAD_ERROR',
        details: err.message,
      });
    }
  }

  private saveToDisk() {
    try {
      const data = Array.from(this.records.values());
      fs.writeFileSync(this.filePath, JSON.stringify(data, null, 2), 'utf-8');
    } catch (err: any) {
      AgentLogger.error({
        kioskCode: 'AGENT',
        event: 'PERSISTENT_IDEMPOTENCY_STORE_SAVE_ERROR',
        details: err.message,
      });
    }
  }

  public hasBeenExecuted(commandKey: string): boolean {
    return this.records.has(commandKey);
  }

  public getRecord(commandKey: string): ExecutedCommandRecord | undefined {
    return this.records.get(commandKey);
  }

  public recordExecution(commandKey: string, jobId: string, status: 'COMPLETED' | 'FAILED') {
    const record: ExecutedCommandRecord = {
      commandKey,
      jobId,
      status,
      executedAt: new Date().toISOString(),
    };
    this.records.set(commandKey, record);
    this.saveToDisk();
  }
}
