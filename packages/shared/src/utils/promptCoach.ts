import { PromptCoachAnalysis } from '../types/index';

export function analyzePromptQuality(rawPrompt: string): PromptCoachAnalysis {
  const prompt = rawPrompt.trim();
  if (!prompt) {
    return {
      score: 10,
      elements: {
        subject: false,
        action: false,
        environment: false,
        style: false,
        details: false,
      },
      improvedPrompt: 'Create a vibrant golden retriever dog running across a sunlit park, digital illustration style, 4k detail.',
      explanation: 'Please enter a description for your image.',
      suggestions: ['Add a main subject (e.g. golden retriever, tiger, astronaut)', 'Specify an action or pose', 'Describe the background setting'],
    };
  }

  const lower = prompt.toLowerCase();

  const hasSubject = /\b(tiger|dog|cat|lion|car|robot|person|man|woman|student|tree|house|building|planet|earth|sun|flower|bird|dragon|boy|girl|hero|teacher|map|cell|atom|heart|volcano|mountain|ocean)\b/i.test(lower) || prompt.split(' ').length >= 2;
  const hasAction = /\b(running|walking|flying|jumping|sleeping|sitting|playing|eating|dancing|studying|exploring|orbiting|reacting|flowing|glowing|shining|swimming)\b/i.test(lower);
  const hasEnvironment = /\b(jungle|forest|park|space|mars|mountain|ocean|city|classroom|laboratory|galaxy|room|beach|sky|sunset|underwater|river|field|universe)\b/i.test(lower);
  const hasStyle = /\b(cartoon|illustration|photorealistic|3d|vector|oil painting|sketch|watercolor|poster|diagram|schema|anime|cinematic|detailed|minimalist|flat art)\b/i.test(lower);
  const hasDetails = /\b(4k|8k|hd|vibrant|sunlit|golden hour|dramatic lighting|labeled|educational|high resolution|macro|intricate|colorful|sharp focus)\b/i.test(lower);

  let score = 20;
  if (hasSubject) score += 25;
  if (hasAction) score += 15;
  if (hasEnvironment) score += 15;
  if (hasStyle) score += 15;
  if (hasDetails) score += 10;

  const wordCount = prompt.split(/\s+/).length;
  if (wordCount > 5) score = Math.min(100, score + 10);

  const suggestions: string[] = [];
  if (!hasAction) suggestions.push('Describe what the subject is doing (e.g., "walking through", "orbiting around").');
  if (!hasEnvironment) suggestions.push('Specify the background or environment (e.g., "in a lush green rainforest", "in deep space").');
  if (!hasStyle) suggestions.push('Add an artistic style (e.g., "children illustration style", "3D render", "clean poster diagram").');
  if (!hasDetails) suggestions.push('Include lighting or visual quality details (e.g., "warm sunset light", "high contrast").');

  let improvedPrompt = prompt;
  if (!hasStyle) improvedPrompt += ', high quality educational vector illustration style';
  if (!hasEnvironment && !lower.includes('in') && !lower.includes('on')) improvedPrompt += ' set in a realistic vibrant environment';
  if (!hasDetails) improvedPrompt += ', 4k resolution, crisp detail';

  return {
    score: Math.min(100, Math.max(15, score)),
    elements: {
      subject: hasSubject,
      action: hasAction,
      environment: hasEnvironment,
      style: hasStyle,
      details: hasDetails,
    },
    improvedPrompt,
    explanation: score >= 80 ? 'Great prompt! It provides clear context for the AI.' : 'Your prompt is clear, but adding details like artistic style or setting will produce much better print quality.',
    suggestions: suggestions.length > 0 ? suggestions : ['Your prompt has high clarity! Feel free to generate now.'],
  };
}
