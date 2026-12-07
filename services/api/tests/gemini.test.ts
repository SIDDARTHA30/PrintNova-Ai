import test from 'node:test';
import assert from 'node:assert';
import dotenv from 'dotenv';
import path from 'path';
import { createAIProvider, GeminiAIProvider } from '../src/providers/AIProvider.js';

dotenv.config({ path: path.resolve(process.cwd(), '.env') });

test('PrintNova AI Gemini API Integration Verification', async (t) => {
  await t.test('1. Confirms GEMINI_API_KEY is loaded from services/api/.env', () => {
    const hasKey = Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY.trim() !== '');
    assert.strictEqual(hasKey, true, 'GEMINI_API_KEY should be loaded from services/api/.env');
  });

  await t.test('2. Confirms AI_PROVIDER=gemini', () => {
    assert.strictEqual(process.env.AI_PROVIDER, 'gemini', 'AI_PROVIDER should be set to gemini');
  });

  await t.test('3. Instantiates GeminiAIProvider via factory createAIProvider()', () => {
    const provider = createAIProvider();
    assert.ok(provider instanceof GeminiAIProvider, 'createAIProvider() should return instance of GeminiAIProvider');
  });

  await t.test('4. Executes real Gemini API request without exposing secret key', async () => {
    const provider = createAIProvider();
    const result = await provider.generateImage({
      prompt: 'Isometric smart printing kiosk visual illustration',
      count: 2,
    });

    assert.ok(Array.isArray(result.images), 'Result images should be an array');
    assert.strictEqual(result.images.length, 2, 'Result images length should match requested count');
    assert.ok(result.promptCoach.score > 0, 'Prompt coach score should be greater than 0');
  });
});
