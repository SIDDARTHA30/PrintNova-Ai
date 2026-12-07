import { AgentLogger } from '../logging/logger.js';

export class RetryManager {
  private static readonly BACKOFF_DELAYS_MS = [1000, 2000, 4000, 8000, 16000, 30000];

  public static async executeWithRetry<T>(
    fn: () => Promise<T>,
    context: { kioskCode: string; event: string },
    maxAttempts: number = 5
  ): Promise<T> {
    let attempt = 0;

    while (attempt < maxAttempts) {
      try {
        return await fn();
      } catch (err: any) {
        attempt++;
        const status = err?.status || err?.statusCode;

        // DO NOT RETRY PERMANENT CLIENT/AUTH ERRORS (HTTP 400, 401, 403, 404, 410)
        if (status && [400, 401, 403, 404, 410].includes(status)) {
          AgentLogger.error(
            {
              kioskCode: context.kioskCode,
              event: context.event,
              result: 'FAILURE',
              details: `Permanent error HTTP ${status}. Aborting retry loop.`,
            },
            err
          );
          throw err;
        }

        if (attempt >= maxAttempts) {
          AgentLogger.error(
            {
              kioskCode: context.kioskCode,
              event: context.event,
              result: 'FAILURE',
              details: `Exhausted all ${maxAttempts} retry attempts.`,
            },
            err
          );
          throw err;
        }

        const delayMs = this.BACKOFF_DELAYS_MS[Math.min(attempt - 1, this.BACKOFF_DELAYS_MS.length - 1)];
        AgentLogger.warn({
          kioskCode: context.kioskCode,
          event: context.event,
          result: 'RETRY',
          details: `Attempt ${attempt}/${maxAttempts} failed. Backing off for ${delayMs}ms...`,
        });

        await new Promise((r) => setTimeout(r, delayMs));
      }
    }

    throw new Error('Retry execution unexpectedly terminated');
  }
}
