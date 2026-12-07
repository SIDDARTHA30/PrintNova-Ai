import { describe, it } from 'node:test';
import assert from 'node:assert';
import { calculatePrintPrice } from '@printnova/shared';

describe('PrintNova AI Pricing Engine Tests', () => {
  it('Calculates standard B&W print job price correctly', () => {
    const result = calculatePrintPrice({
      colorMode: 'BW',
      paperSize: 'A4',
      sourcePages: 20,
      copies: 1,
      isDuplex: false,
    });

    assert.strictEqual(result.totalPrintedPages, 20);
    assert.strictEqual(result.pricePerPage, 2.0);
    assert.strictEqual(result.finalPrice, 40.0);
  });

  it('Applies 10% duplex eco discount correctly', () => {
    const result = calculatePrintPrice({
      colorMode: 'BW',
      paperSize: 'A4',
      sourcePages: 10,
      copies: 1,
      isDuplex: true,
    });

    assert.strictEqual(result.totalPrintedPages, 10);
    assert.strictEqual(result.sheetsNeeded, 5);
    assert.strictEqual(result.duplexDiscount, 2.0);
    assert.strictEqual(result.finalPrice, 18.0);
  });

  it('Applies high-volume bulk tier discounts for 100+ pages', () => {
    const result = calculatePrintPrice({
      colorMode: 'BW',
      paperSize: 'A4',
      sourcePages: 120,
      copies: 1,
      isDuplex: false,
    });

    assert.strictEqual(result.totalPrintedPages, 120);
    assert.strictEqual(result.pricePerPage, 1.2);
    assert.strictEqual(result.finalPrice, 144.0);
  });
});
