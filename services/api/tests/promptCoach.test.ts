import { describe, it } from 'node:test';
import assert from 'node:assert';
import { analyzePromptQuality } from '@printnova/shared';

describe('PrintNova AI Prompt Coaching Engine Tests', () => {
  it('Assigns low quality score to single-word prompt and provides suggestion', () => {
    const analysis = analyzePromptQuality('tiger');
    assert.ok(analysis.score < 70);
    assert.strictEqual(analysis.elements.subject, true);
    assert.strictEqual(analysis.elements.style, false);
    assert.ok(analysis.suggestions.length > 0);
  });

  it('Assigns high quality score to detailed prompt with subject, action, environment, and style', () => {
    const analysis = analyzePromptQuality('A golden retriever dog playing in a sunlit green park during sunset, children illustration style, 4k detail');
    assert.ok(analysis.score >= 80);
    assert.strictEqual(analysis.elements.subject, true);
    assert.strictEqual(analysis.elements.action, true);
    assert.strictEqual(analysis.elements.environment, true);
    assert.strictEqual(analysis.elements.style, true);
  });
});
