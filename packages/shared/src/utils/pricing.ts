import { PaperSize, PrintColorMode } from '../types/index';

export interface PricingOptions {
  colorMode: PrintColorMode;
  paperSize: PaperSize;
  sourcePages: number;
  copies: number;
  isDuplex: boolean;
  basePricePerPage?: number;
}

export interface PricingCalculationResult {
  sourcePages: number;
  copies: number;
  totalPrintedPages: number;
  sheetsNeeded: number;
  pricePerPage: number;
  subtotal: number;
  duplexDiscount: number;
  bulkDiscount: number;
  finalPrice: number;
}

export function calculatePrintPrice(options: PricingOptions): PricingCalculationResult {
  const { colorMode, paperSize, sourcePages, copies, isDuplex } = options;

  const totalPrintedPages = Math.max(1, sourcePages) * Math.max(1, copies);
  const sheetsNeeded = isDuplex ? Math.ceil(totalPrintedPages / 2) : totalPrintedPages;

  let baseRate = options.basePricePerPage;
  if (!baseRate) {
    if (colorMode === 'COLOUR') {
      if (totalPrintedPages > 100) baseRate = 6.0;
      else if (totalPrintedPages > 50) baseRate = 8.0;
      else baseRate = 10.0;
    } else {
      if (totalPrintedPages > 100) baseRate = 1.2;
      else if (totalPrintedPages > 50) baseRate = 1.5;
      else baseRate = 2.0;
    }
  }

  let sizeMultiplier = 1.0;
  if (paperSize === 'A3') sizeMultiplier = 2.0;
  if (paperSize === 'LEGAL') sizeMultiplier = 1.25;

  const effectiveRate = baseRate * sizeMultiplier;
  const rawTotal = totalPrintedPages * effectiveRate;

  const duplexDiscount = isDuplex ? Math.round(rawTotal * 0.1 * 100) / 100 : 0;
  
  const standardRate = colorMode === 'COLOUR' ? 10.0 : 2.0;
  const standardTotal = totalPrintedPages * standardRate * sizeMultiplier;
  const bulkDiscount = Math.max(0, Math.round((standardTotal - rawTotal) * 100) / 100);

  const finalPrice = Math.max(1, Math.round((rawTotal - duplexDiscount) * 100) / 100);

  return {
    sourcePages,
    copies,
    totalPrintedPages,
    sheetsNeeded,
    pricePerPage: Math.round(effectiveRate * 100) / 100,
    subtotal: Math.round(rawTotal * 100) / 100,
    duplexDiscount,
    bulkDiscount,
    finalPrice,
  };
}
