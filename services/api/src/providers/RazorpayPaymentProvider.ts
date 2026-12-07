import crypto from 'crypto';

export interface PaymentOrderParams {
  amount: number; // in INR
  currency?: string; // DEFAULT: INR
  receipt: string; // PrintJob ID
}

export class RazorpayPaymentProvider {
  private keyId: string;
  private keySecret: string;
  private webhookSecret: string;

  constructor() {
    this.keyId = process.env.RAZORPAY_KEY_ID || '';
    this.keySecret = process.env.RAZORPAY_KEY_SECRET || '';
    this.webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET || '';
  }

  public isConfigured(): boolean {
    return Boolean(this.keyId && this.keySecret);
  }

  public async createOrder(params: PaymentOrderParams) {
    if (!this.isConfigured()) {
      throw new Error('Razorpay credentials missing. Please set RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in environment.');
    }

    const amountInPaise = Math.round(params.amount * 100);

    // Mock API call structure for Razorpay Order creation API
    const response = await fetch('https://api.razorpay.com/v1/orders', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Basic ${Buffer.from(`${this.keyId}:${this.keySecret}`).toString('base64')}`,
      },
      body: JSON.stringify({
        amount: amountInPaise,
        currency: params.currency || 'INR',
        receipt: params.receipt,
        payment_capture: 1,
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Razorpay Order creation failed: ${errorText}`);
    }

    return await response.json();
  }

  public verifyPaymentSignature(orderId: string, paymentId: string, signature: string): boolean {
    if (!this.keySecret) {
      throw new Error('Razorpay Key Secret unconfigured');
    }

    const expectedSignature = crypto
      .createHmac('sha256', this.keySecret)
      .update(`${orderId}|${paymentId}`)
      .digest('hex');

    return expectedSignature === signature;
  }

  public verifyWebhookSignature(body: string, signature: string): boolean {
    if (!this.webhookSecret) {
      throw new Error('Razorpay Webhook Secret unconfigured');
    }

    const expectedSignature = crypto
      .createHmac('sha256', this.webhookSecret)
      .update(body)
      .digest('hex');

    return expectedSignature === signature;
  }
}
