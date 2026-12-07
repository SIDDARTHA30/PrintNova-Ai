export function validateProductionConfig() {
  const isDemo = process.env.DEMO_MODE === 'true';
  if (!isDemo) {
    const missing: string[] = [];

    if (process.env.AI_PROVIDER === 'gemini' && !process.env.GEMINI_API_KEY) {
      missing.push('GEMINI_API_KEY (for AI_PROVIDER=gemini)');
    }
    if (process.env.PAYMENT_PROVIDER === 'razorpay') {
      if (!process.env.RAZORPAY_KEY_ID) missing.push('RAZORPAY_KEY_ID');
      if (!process.env.RAZORPAY_KEY_SECRET) missing.push('RAZORPAY_KEY_SECRET');
    }
    if (process.env.OTP_PROVIDER === 'msg91') {
      if (!process.env.MSG91_AUTH_KEY) missing.push('MSG91_AUTH_KEY');
      if (!process.env.MSG91_TEMPLATE_ID) missing.push('MSG91_TEMPLATE_ID');
    }
    if (process.env.STORAGE_PROVIDER === 's3') {
      if (!process.env.AWS_S3_BUCKET) missing.push('AWS_S3_BUCKET');
      if (!process.env.AWS_KMS_KEY_ID) missing.push('AWS_KMS_KEY_ID');
    }

    if (missing.length > 0) {
      throw new Error(`CRITICAL PRODUCTION CONFIGURATION FAILURE: DEMO_MODE is false, but required production credentials are missing:\n- ${missing.join('\n- ')}`);
    }
  }
}
