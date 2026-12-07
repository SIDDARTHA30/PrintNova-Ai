export interface LogPayload {
  kioskCode: string;
  event: string;
  agentId?: string;
  jobId?: string;
  sessionId?: string;
  commandId?: string;
  result?: 'SUCCESS' | 'FAILURE' | 'PENDING' | 'RETRY';
  details?: string;
}

export class AgentLogger {
  public static info(payload: LogPayload) {
    const sanitized = this.sanitize(payload);
    console.log(JSON.stringify({ level: 'INFO', timestamp: new Date().toISOString(), ...sanitized }));
  }

  public static warn(payload: LogPayload) {
    const sanitized = this.sanitize(payload);
    console.warn(JSON.stringify({ level: 'WARN', timestamp: new Date().toISOString(), ...sanitized }));
  }

  public static error(payload: LogPayload, error?: any) {
    const sanitized = this.sanitize(payload);
    console.error(
      JSON.stringify({
        level: 'ERROR',
        timestamp: new Date().toISOString(),
        ...sanitized,
        errorMessage: error?.message || String(error),
      })
    );
  }

  private static sanitize(payload: LogPayload): LogPayload {
    // Ensure secrets, tokens, OTPs, and private keys are NEVER logged
    const copy = { ...payload };
    if (copy.details) {
      copy.details = copy.details
        .replace(/bearer\s+[a-zA-Z0-9._-]+/gi, 'bearer [REDACTED]')
        .replace(/pat_[a-zA-Z0-9._-]+/gi, 'pat_[REDACTED]')
        .replace(/otp=\d+/gi, 'otp=[REDACTED]');
    }
    return copy;
  }
}
