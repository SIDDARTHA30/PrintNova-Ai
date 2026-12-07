export interface SmsParams {
  phone: string;
  otp: string;
  templateId?: string;
}

export interface SmsProvider {
  isConfigured(): boolean;
  sendOtp(params: SmsParams): Promise<{ success: boolean; messageId?: string; error?: string }>;
}

export class Msg91SmsProvider implements SmsProvider {
  private authKey: string;
  private templateId: string;

  constructor() {
    this.authKey = process.env.MSG91_AUTH_KEY || '';
    this.templateId = process.env.MSG91_TEMPLATE_ID || '';
  }

  public isConfigured(): boolean {
    return Boolean(this.authKey && this.templateId);
  }

  public async sendOtp(params: SmsParams) {
    if (!this.isConfigured()) {
      throw new Error('MSG91 credentials missing. Please configure MSG91_AUTH_KEY and MSG91_TEMPLATE_ID in environment.');
    }

    const cleanPhone = params.phone.startsWith('91') ? params.phone : `91${params.phone}`;

    const res = await fetch(`https://control.msg91.com/api/v5/otp?template_id=${this.templateId}&mobile=${cleanPhone}&otp=${params.otp}`, {
      method: 'POST',
      headers: {
        authkey: this.authKey,
        'Content-Type': 'application/json',
      },
    });

    const data = await res.json();
    if (res.ok && data.type === 'success') {
      return { success: true, messageId: data.message };
    }
    return { success: false, error: data.message || 'MSG91 OTP delivery failed' };
  }
}

export class TwilioSmsProvider implements SmsProvider {
  private accountSid: string;
  private authToken: string;
  private fromPhone: string;

  constructor() {
    this.accountSid = process.env.TWILIO_ACCOUNT_SID || '';
    this.authToken = process.env.TWILIO_AUTH_TOKEN || '';
    this.fromPhone = process.env.TWILIO_FROM_PHONE || '';
  }

  public isConfigured(): boolean {
    return Boolean(this.accountSid && this.authToken && this.fromPhone);
  }

  public async sendOtp(params: SmsParams) {
    if (!this.isConfigured()) {
      throw new Error('Twilio credentials missing. Please configure TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, and TWILIO_FROM_PHONE.');
    }

    const formattedPhone = params.phone.startsWith('+') ? params.phone : `+91${params.phone}`;
    const body = `Your PrintNova AI verification code is: ${params.otp}. Valid for 10 minutes. Do not share.`;

    const res = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${this.accountSid}/Messages.json`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        Authorization: `Basic ${Buffer.from(`${this.accountSid}:${this.authToken}`).toString('base64')}`,
      },
      body: new URLSearchParams({
        To: formattedPhone,
        From: this.fromPhone,
        Body: body,
      }),
    });

    const data = await res.json();
    if (res.ok) {
      return { success: true, messageId: data.sid };
    }
    return { success: false, error: data.message || 'Twilio SMS delivery failed' };
  }
}
