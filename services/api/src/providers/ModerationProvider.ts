export interface ContentSafetyResult {
  isSafe: boolean;
  reason?: string;
  flaggedCategories?: string[];
}

export interface ModerationProvider {
  moderatePrompt(prompt: string): Promise<ContentSafetyResult>;
  moderateImage(imageBuffer: Buffer): Promise<ContentSafetyResult>;
  moderateDocument(fileBuffer: Buffer, mimeType: string): Promise<ContentSafetyResult>;
}

export class DemoModerationProvider implements ModerationProvider {
  private unsafeKeywords = [
    'nude', 'naked', 'sexual', 'porn', 'explicit', 'gore', 'violence', 'blood',
    'weapon', 'bomb', 'suicide', 'abuse', 'child abuse', 'illegal', 'hack',
  ];

  async moderatePrompt(prompt: string): Promise<ContentSafetyResult> {
    const lower = prompt.toLowerCase();
    const flagged = this.unsafeKeywords.filter((word) => lower.includes(word));

    if (flagged.length > 0) {
      return {
        isSafe: false,
        reason: `Prompt contains restricted content terms: ${flagged.join(', ')}`,
        flaggedCategories: ['EXPLICIT_OR_UNSAFE_CONTENT'],
      };
    }

    return { isSafe: true };
  }

  async moderateImage(imageBuffer: Buffer): Promise<ContentSafetyResult> {
    // In demo mode, simulate automated image moderation scanner
    return { isSafe: true };
  }

  async moderateDocument(fileBuffer: Buffer, mimeType: string): Promise<ContentSafetyResult> {
    // In demo mode, simulate file malware & adult safety scanner
    return { isSafe: true };
  }
}
