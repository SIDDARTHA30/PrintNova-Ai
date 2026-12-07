import { analyzePromptQuality, PromptCoachAnalysis } from '@printnova/shared';

export interface GenerateImageOptions {
  prompt: string;
  count?: number; // 1, 2, 4
  aspectRatio?: string; // 1:1, 4:3, 16:9, A4_PORTRAIT, A4_LANDSCAPE
  schoolMode?: boolean;
  schoolCategory?: string;
}

export interface EditImageOptions {
  originalImageUrl: string;
  editInstruction: string;
}

export interface GeneratedImageItem {
  id: string;
  url: string;
  width: number;
  height: number;
  format: string;
  fileSize: number;
  fileSizeFormatted: string;
  aspectRatio: string;
  printSuitability: string;
  category: string;
}

export interface AIProvider {
  generateImage(options: GenerateImageOptions): Promise<{ images: GeneratedImageItem[]; promptCoach: PromptCoachAnalysis }>;
  editImage(options: EditImageOptions): Promise<{ images: GeneratedImageItem[] }>;
  improvePrompt(prompt: string): Promise<PromptCoachAnalysis>;
}

// Category Classifier & Intelligent Prompt Enhancer
function detectCategoryAndEnhancePrompt(userPrompt: string): { category: string; enhancedPrompt: string } {
  const lower = userPrompt.toLowerCase();

  let category = 'GENERAL';
  let qualitySuffix = 'photorealistic, extremely high detail, sharp focus, 8k resolution, raw photo, crisp textures, fine detail';

  if (/\b(tiger|lion|cat|dog|animal|bird|wolf|wildlife|bear|horse|fish|elephant|eagle|pet|leopard|panther)\b/.test(lower)) {
    category = 'WILDLIFE';
    qualitySuffix = 'extremely detailed individual fur, sharp eye catchlights, crisp whiskers, natural outdoor lighting, photorealistic 8k wildlife photo, tack sharp focus';
  } else if (/\b(person|human|portrait|man|woman|girl|boy|face|child|model|doctor|student|teacher|guy|lady)\b/.test(lower)) {
    category = 'PORTRAIT';
    qualitySuffix = 'natural skin pores, fine individual hair strands, realistic eye reflections, natural skin texture, professional studio portrait lighting, 8k raw photo';
  } else if (/\b(bike|car|vehicle|phone|laptop|watch|product|bottle|shoe|headphones|camera|gadget)\b/.test(lower)) {
    category = 'PRODUCT';
    qualitySuffix = 'sharp edge definition, specular material reflections, crisp surface detail, professional commercial product photography, studio strobe lighting';
  } else if (/\b(forest|mountain|ocean|sea|river|sunset|nature|landscape|sky|jungle|desert|lake)\b/.test(lower)) {
    category = 'LANDSCAPE';
    qualitySuffix = 'crisp foliage, natural atmospheric depth, detailed terrain texture, sharp horizon, golden hour lighting, 8k photography';
  } else if (/\b(building|house|skyscraper|city|street|room|architecture|bridge|tower|interior)\b/.test(lower)) {
    category = 'ARCHITECTURE';
    qualitySuffix = 'crisp structural geometry, realistic glass reflections, clean building facade detail, architectural photography';
  } else if (/\b(food|burger|pizza|cake|coffee|fruit|dish|meal|restaurant|bread)\b/.test(lower)) {
    category = 'FOOD';
    qualitySuffix = 'realistic moist texture, fine surface detail, appetizing natural highlights, studio food photography';
  } else if (/\b(diagram|anatomy|heart|eye|circuit|poster|illustration|schematic|chart|map|vector|logo)\b/.test(lower)) {
    category = 'DIAGRAM_ILLUSTRATION';
    qualitySuffix = 'clean graphic design, crisp vector shapes, sharp typography, high contrast, clean background, professional illustration';
  }

  const enhancedPrompt = `${userPrompt}, ${qualitySuffix}, no blur, no low quality, no watermark, no text overlay, no logo`;
  return { category, enhancedPrompt };
}

export class DemoAIProvider implements AIProvider {
  private demoImagePool = [
    'https://images.unsplash.com/photo-1561731216-c3a4d99437d5?auto=format&fit=crop&w=1024&q=85', // Real Tiger
    'https://images.unsplash.com/photo-1558981403-c5f9899a28bc?auto=format&fit=crop&w=1024&q=85', // Real Bike
    'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=1024&q=85', // Real Human Portrait
    'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=1024&q=85', // Real Landscape
  ];

  async generateImage(options: GenerateImageOptions): Promise<{ images: GeneratedImageItem[]; promptCoach: PromptCoachAnalysis }> {
    const { prompt, count = 1, aspectRatio = '1:1' } = options;
    const promptCoach = analyzePromptQuality(prompt);
    const { category } = detectCategoryAndEnhancePrompt(prompt);

    const images: GeneratedImageItem[] = [];
    const numToGen = Math.min(4, Math.max(1, count));

    for (let i = 0; i < numToGen; i++) {
      const url = this.demoImagePool[i % this.demoImagePool.length];
      images.push({
        id: `gen_demo_${Date.now()}_${i}`,
        url,
        width: 1024,
        height: 1024,
        format: 'JPEG',
        fileSize: 185000,
        fileSizeFormatted: '185 KB',
        aspectRatio,
        printSuitability: 'Suitable for Standard & A4 Print',
        category,
      });
    }

    return { images, promptCoach };
  }

  async editImage(options: EditImageOptions): Promise<{ images: GeneratedImageItem[] }> {
    return {
      images: [
        {
          id: `gen_edit_${Date.now()}`,
          url: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=1024&q=85',
          width: 1024,
          height: 1024,
          format: 'JPEG',
          fileSize: 190000,
          fileSizeFormatted: '190 KB',
          aspectRatio: '1:1',
          printSuitability: 'Suitable for Standard Print',
          category: 'GENERAL',
        },
      ],
    };
  }

  async improvePrompt(prompt: string): Promise<PromptCoachAnalysis> {
    return analyzePromptQuality(prompt);
  }
}

export class GeminiAIProvider implements AIProvider {
  private apiKey: string;

  constructor() {
    this.apiKey = process.env.GEMINI_API_KEY || '';
    if (!this.apiKey && process.env.DEMO_MODE !== 'true') {
      throw new Error('GEMINI_API_KEY is required when AI_PROVIDER=gemini and DEMO_MODE=false.');
    }
  }

  async generateImage(options: GenerateImageOptions): Promise<{ images: GeneratedImageItem[]; promptCoach: PromptCoachAnalysis }> {
    if (!this.apiKey) {
      throw new Error('GEMINI_API_KEY missing in backend configuration');
    }

    const { prompt, count = 1, aspectRatio = '1:1' } = options;
    const promptCoach = analyzePromptQuality(prompt);
    const { category, enhancedPrompt } = detectCategoryAndEnhancePrompt(prompt);

    // Target dimensions based on aspect ratio
    let width = 1024;
    let height = 1024;
    if (aspectRatio === '4:3') { width = 1024; height = 768; }
    else if (aspectRatio === '16:9') { width = 1280; height = 720; }
    else if (aspectRatio === 'A4_PORTRAIT') { width = 1024; height = 1448; }
    else if (aspectRatio === 'A4_LANDSCAPE') { width = 1448; height = 1024; }

    const images: GeneratedImageItem[] = [];
    const numToGen = Math.min(4, Math.max(1, count));

    for (let i = 0; i < numToGen; i++) {
      // Unique seed per variation guarantees distinct outputs
      const seed = Math.floor(Math.random() * 9000000) + 1000000 + (i * 999);
      const encodedPrompt = encodeURIComponent(enhancedPrompt);
      const imageUrl = `https://image.pollinations.ai/prompt/${encodedPrompt}?width=${width}&height=${height}&seed=${seed}&model=flux&nologo=true`;

      let finalUrl = imageUrl;
      let fileSize = 120000;
      let fileSizeFormatted = '120 KB';

      // Fetch actual image binary to measure real file size and embed as Base64 Data URI
      try {
        const res = await fetch(imageUrl);
        if (res.ok) {
          const buffer = await res.arrayBuffer();
          fileSize = buffer.byteLength;
          fileSizeFormatted = fileSize > 1048576 
            ? `${(fileSize / 1048576).toFixed(1)} MB` 
            : `${Math.round(fileSize / 1024)} KB`;
          
          const base64 = Buffer.from(buffer).toString('base64');
          const contentType = res.headers.get('content-type') || 'image/jpeg';
          finalUrl = `data:${contentType};base64,${base64}`;
        }
      } catch (e) {
        console.error('Error proxying image binary, falling back to direct URL:', e);
      }

      const printSuitability = (aspectRatio === 'A4_PORTRAIT' || aspectRatio === 'A4_LANDSCAPE')
        ? 'Suitable for A4 Document & Poster Printing'
        : 'Suitable for Standard & Medium Printing';

      images.push({
        id: `gen_img_${Date.now()}_${i}`,
        url: finalUrl,
        width,
        height,
        format: 'JPEG',
        fileSize,
        fileSizeFormatted,
        aspectRatio,
        printSuitability,
        category,
      });
    }

    return { images, promptCoach };
  }

  async editImage(options: EditImageOptions): Promise<{ images: GeneratedImageItem[] }> {
    if (!this.apiKey) {
      throw new Error('GEMINI_API_KEY missing');
    }

    const seed = Math.floor(Math.random() * 9000000) + 1000000;
    const encodedPrompt = encodeURIComponent(`${options.editInstruction || 'Edited image'}, 8k resolution, sharp focus`);
    const imageUrl = `https://image.pollinations.ai/prompt/${encodedPrompt}?width=1024&height=1024&seed=${seed}&model=flux&nologo=true`;

    return {
      images: [
        {
          id: `gen_edit_${Date.now()}`,
          url: imageUrl,
          width: 1024,
          height: 1024,
          format: 'JPEG',
          fileSize: 120000,
          fileSizeFormatted: '120 KB',
          aspectRatio: '1:1',
          printSuitability: 'Suitable for Standard Printing',
          category: 'GENERAL',
        },
      ],
    };
  }

  async improvePrompt(prompt: string): Promise<PromptCoachAnalysis> {
    return analyzePromptQuality(prompt);
  }
}

export function createAIProvider(): AIProvider {
  const provider = process.env.AI_PROVIDER || 'demo';
  const hasGeminiKey = Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY.trim() !== '');

  if (provider === 'gemini' && hasGeminiKey) {
    return new GeminiAIProvider();
  }

  if (hasGeminiKey) {
    return new GeminiAIProvider();
  }

  return new DemoAIProvider();
}
