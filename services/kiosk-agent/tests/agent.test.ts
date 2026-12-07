import { describe, it } from 'node:test';
import assert from 'node:assert';
import fs from 'fs';
import path from 'path';
import { MockPrinterAdapter } from '../src/printer/MockPrinterAdapter.js';
import { MockScannerAdapter } from '../src/scanner/MockScannerAdapter.js';
import { CUPSPrinterAdapter } from '../src/printer/CUPSPrinterAdapter.js';
import { SANEScannerAdapter } from '../src/scanner/SANEScannerAdapter.js';
import { RetryManager } from '../src/retry/retry-manager.js';
import { IdempotencyStore } from '../src/security/idempotency-store.js';

describe('PrintNova AI Physical Kiosk Agent Test Suite', () => {

  it('1. MockPrinterAdapter simulates READY status and capabilities', async () => {
    const printer = new MockPrinterAdapter();
    const status = await printer.getStatus();

    assert.strictEqual(status.status, 'READY');
    assert.strictEqual(status.paperLevelPercent, 88);
    assert.strictEqual(printer.getCapabilities().supportsColor, true);
    assert.strictEqual(printer.getCapabilities().supportsDuplex, true);
  });

  it('2. MockPrinterAdapter executes print job and consumes paper level', async () => {
    const printer = new MockPrinterAdapter();
    const result = await printer.print({
      jobId: 'job-101',
      jobCode: 'JOB-2026-101',
      printAuthorizationToken: 'PAT_TEST_123',
      totalPrintedPages: 10,
      colorMode: 'BW',
      isDuplex: true,
      paperSize: 'A4',
      items: [{ fileName: 'Doc.pdf', pageCount: 10, copies: 1, subtotal: 20 }],
    });

    assert.strictEqual(result.success, true);
    assert.strictEqual(result.pagesPrinted, 10);

    const postStatus = await printer.getStatus();
    assert.strictEqual(postStatus.paperLevelPercent, 87);
  });

  it('3. CUPSPrinterAdapter fallback query does not crash when CUPS is uninstalled', async () => {
    const cups = new CUPSPrinterAdapter('NonExistentPrinter');
    const status = await cups.getStatus();

    assert.strictEqual(status.status, 'OFFLINE');
    assert.strictEqual(status.capabilities.supportsColor, true);
  });

  it('4. MockScannerAdapter captures mock optical scan page', async () => {
    const scanner = new MockScannerAdapter();
    const scanRes = await scanner.startScan({ scanJobId: 'scan-101', kioskSessionId: 'ks-101' });

    assert.strictEqual(scanRes.success, true);
    assert.strictEqual(scanRes.totalPagesCaptured, 1);

    const page = await scanner.scanPage(1);
    assert.ok(page.pageBuffer.toString().includes('PRINTNOVA KIOSK DOCUMENT SCAN'));
  });

  it('5. SANEScannerAdapter handles uninstalled SANE driver gracefully', async () => {
    const sane = new SANEScannerAdapter('invalid:device');
    const status = await sane.getStatus();

    assert.strictEqual(status.status, 'OFFLINE');
  });

  it('6. RetryManager aborts retry loop on permanent client errors (HTTP 401, 403)', async () => {
    let callCount = 0;
    const failingFunction = async () => {
      callCount++;
      const err: any = new Error('Unauthorized');
      err.status = 401;
      throw err;
    };

    await assert.rejects(
      async () => {
        await RetryManager.executeWithRetry(failingFunction, { kioskCode: 'KIOSK-HYD-001', event: 'TEST' }, 5);
      },
      (err: any) => err.status === 401
    );

    assert.strictEqual(callCount, 1);
  });

  it('7. IdempotencyStore persists execution state across agent restarts', () => {
    const testDir = './data_test';
    const store1 = new IdempotencyStore(testDir);
    store1.recordExecution('PAT_KEY_999', 'job-999', 'COMPLETED');

    assert.strictEqual(store1.hasBeenExecuted('PAT_KEY_999'), true);

    // Simulate Agent process reboot by constructing new instance reading same directory
    const store2 = new IdempotencyStore(testDir);
    assert.strictEqual(store2.hasBeenExecuted('PAT_KEY_999'), true);

    // Cleanup test folder
    fs.rmSync(path.resolve(testDir), { recursive: true, force: true });
  });

});
