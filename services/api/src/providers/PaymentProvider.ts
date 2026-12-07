import crypto from 'crypto';

export interface CreatePaymentOptions {
  printJobId: string;
  amount: number;
  paymentMethod?: string;
}

export interface VerifyPaymentOptions {
  transactionId: string;
  paymentSignature: string;
}

export interface PaymentProvider {
  createPayment(options: CreatePaymentOptions): Promise<{ transactionId: string; status: string; paymentUrl?: string }>;
  verifyPayment(options: VerifyPaymentOptions): Promise<{ success: boolean; transactionId: string }>;
  refundPayment(transactionId: string): Promise<{ success: boolean }>;
}

export class DemoPaymentProvider implements PaymentProvider {
  async createPayment(options: CreatePaymentOptions): Promise<{ transactionId: string; status: string; paymentUrl?: string }> {
    const transactionId = `TXN-DEMO-${Date.now()}-${Math.floor(1000 + Math.random() * 9000)}`;

    return {
      transactionId,
      status: 'PENDING',
      paymentUrl: `/print/payment-gateway?tx=${transactionId}&amount=${options.amount}`,
    };
  }

  async verifyPayment(options: VerifyPaymentOptions): Promise<{ success: boolean; transactionId: string }> {
    // In Demo mode, verify transaction signature
    const isValidSignature = options.paymentSignature.startsWith('SIG_DEMO_') || options.paymentSignature === 'DEMO_SUCCESS_SECRET';

    return {
      success: isValidSignature,
      transactionId: options.transactionId,
    };
  }

  async refundPayment(transactionId: string): Promise<{ success: boolean }> {
    return { success: true };
  }
}
