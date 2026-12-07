import { describe, it } from 'node:test';
import assert from 'node:assert';
import { createAIProvider, GeminiAIProvider } from '../src/providers/AIProvider.js';
import { RazorpayPaymentProvider } from '../src/providers/RazorpayPaymentProvider.js';
import { Msg91SmsProvider } from '../src/providers/SmsProvider.js';
import { S3StorageProvider } from '../src/providers/S3StorageProvider.js';
import { validateProductionConfig } from '../src/utils/config-validator.js';

describe('PrintNova AI Provider & Production Configuration Test Suite', () => {

  it('1. DEMO_MODE=true allows demo providers without production credentials', () => {
    process.env.DEMO_MODE = 'true';
    const provider = createAIProvider();
    assert.ok(provider);
  });

  it('2. DEMO_MODE=false throws configuration failure if required credentials are missing', () => {
    process.env.DEMO_MODE = 'false';
    process.env.AI_PROVIDER = 'gemini';
    process.env.GEMINI_API_KEY = '';

    assert.throws(
      () => {
        validateProductionConfig();
      },
      (err: any) => err.message.includes('GEMINI_API_KEY')
    );

    // Reset to DEMO_MODE=true for remaining tests
    process.env.DEMO_MODE = 'true';
  });

  it('3. GeminiAIProvider throws error when initialized without GEMINI_API_KEY in production mode', () => {
    process.env.DEMO_MODE = 'false';
    process.env.GEMINI_API_KEY = '';

    assert.throws(
      () => {
        new GeminiAIProvider();
      },
      (err: any) => err.message.includes('GEMINI_API_KEY is required')
    );

    process.env.DEMO_MODE = 'true';
  });

  it('4. RazorpayPaymentProvider detects unconfigured credentials', () => {
    delete process.env.RAZORPAY_KEY_ID;
    delete process.env.RAZORPAY_KEY_SECRET;

    const razorpay = new RazorpayPaymentProvider();
    assert.strictEqual(razorpay.isConfigured(), false);
  });

  it('5. Msg91SmsProvider detects unconfigured credentials', () => {
    delete process.env.MSG91_AUTH_KEY;
    delete process.env.MSG91_TEMPLATE_ID;

    const msg91 = new Msg91SmsProvider();
    assert.strictEqual(msg91.isConfigured(), false);
  });

  it('6. S3StorageProvider detects unconfigured bucket & KMS credentials', () => {
    delete process.env.AWS_S3_BUCKET;
    delete process.env.AWS_KMS_KEY_ID;

    const s3 = new S3StorageProvider();
    assert.strictEqual(s3.isConfigured(), false);
  });

});
