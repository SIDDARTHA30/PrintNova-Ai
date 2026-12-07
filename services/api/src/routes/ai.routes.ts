import { Router, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { AuthenticatedRequest, authenticateToken } from '../middleware/auth.js';
import { createAIProvider } from '../providers/AIProvider.js';
import { DemoModerationProvider } from '../providers/ModerationProvider.js';

const router = Router();
const prisma = new PrismaClient();
const moderationProvider = new DemoModerationProvider();

// Generate Real Images with AI Prompt Coach & Moderation
router.post('/generate', async (req: AuthenticatedRequest, res: Response) => {
  const { prompt, count = 1, aspectRatio = '1:1', schoolMode = false, schoolCategory } = req.body;

  if (!prompt || typeof prompt !== 'string' || !prompt.trim()) {
    return res.status(400).json({ success: false, error: 'Prompt description is required' });
  }

  // Safety Moderation Check
  const safety = await moderationProvider.moderatePrompt(prompt);
  if (!safety.isSafe) {
    return res.status(400).json({ success: false, error: safety.reason });
  }

  try {
    const aiProvider = createAIProvider();
    const result = await aiProvider.generateImage({
      prompt: prompt.trim(),
      count: Number(count) || 1,
      aspectRatio,
      schoolMode,
      schoolCategory,
    });

    // Find or use default user ID if unauthenticated
    let userId = req.user?.id;
    if (!userId) {
      const defaultUser = await prisma.user.findFirst();
      userId = defaultUser?.id;
    }

    if (userId) {
      try {
        await prisma.aiGeneration.create({
          data: {
            userId,
            prompt,
            improvedPrompt: result.promptCoach.improvedPrompt,
            qualityScore: result.promptCoach.score,
            schoolCategory,
            schoolMode,
            aspectRatio,
            requestedCount: result.images.length,
            status: 'GENERATED',
            images: {
              create: result.images.map((imgItem, idx) => ({
                imageUrl: imgItem.url,
                isSelected: idx === 0,
              })),
            },
          },
        });
      } catch (e) {
        console.error('Error saving AI generation record to DB:', e);
      }
    }

    // Clean Production API Response Contract
    return res.json({
      success: true,
      images: result.images,
      promptCoach: result.promptCoach,
      metadata: {
        prompt,
        count: result.images.length,
        aspectRatio,
      },
    });
  } catch (err: any) {
    console.error('AI Generation API error:', err);
    return res.status(500).json({
      success: false,
      error: 'Unable to generate the visual. Please try again later.',
    });
  }
});

// Edit Image Route
router.post('/edit', async (req: AuthenticatedRequest, res: Response) => {
  const { editInstruction } = req.body;

  if (!editInstruction) {
    return res.status(400).json({ success: false, error: 'Edit instruction is required' });
  }

  try {
    const aiProvider = createAIProvider();
    const result = await aiProvider.editImage({
      originalImageUrl: '',
      editInstruction,
    });

    return res.json({
      success: true,
      images: result.images,
    });
  } catch (err: any) {
    console.error('AI Edit API error:', err);
    return res.status(500).json({
      success: false,
      error: 'Unable to edit visual. Please try again.',
    });
  }
});

// Prompt Coach Analysis Route
router.post('/coach', async (req: AuthenticatedRequest, res: Response) => {
  const { prompt } = req.body;
  const aiProvider = createAIProvider();
  const coach = await aiProvider.improvePrompt(prompt || '');
  return res.json({ success: true, promptCoach: coach });
});

export default router;
