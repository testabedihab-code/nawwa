export interface PromptAnalysis {
  complexity: 'simple' | 'medium' | 'complex';
  estimatedTokens: number;
  isCodeQuestion: boolean;
  isMathQuestion: boolean;
  isCreativeWriting: boolean;
  requiresReasoning: boolean;
  wordCount: number;
  suggestedTier: 'tier1' | 'tier2' | 'tier3';
}

export function analyzePrompt(question: string): PromptAnalysis {
  const wordCount = question.split(/\s+/).filter(Boolean).length;
  const estimatedTokens = Math.ceil(question.length / 4);

  const codeKeywords = /(code|function|class|def |var |const |import |export |api|endpoint|bug|error|debug|syntax|typescript|javascript|python|react|node)/i;
  const reasoningKeywords = /(why|how|explain|compare|contrast|analyze|evaluate|difference|relationship|cause|effect|implication)/i;
  const mathKeywords = /(calculate|solve|equation|formula|derivative|integral|matrix|algorithm|complexity|O\(|big o)/i;
  const creativeKeywords = /(write|story|poem|create|imagine|generate|design|compose)/i;

  const isCodeQuestion = codeKeywords.test(question);
  const isReasoning = reasoningKeywords.test(question);
  const isMathQuestion = mathKeywords.test(question);
  const isCreativeWriting = creativeKeywords.test(question) && !isCodeQuestion && !isMathQuestion;

  const requiresReasoning = isReasoning || isMathQuestion || wordCount > 30;
  const isLong = wordCount > 50;
  const isTechnical = isCodeQuestion || isMathQuestion;
  const isSimpleQuery = wordCount < 10 && !isReasoning && !isTechnical;

  let complexity: 'simple' | 'medium' | 'complex';
  let suggestedTier: 'tier1' | 'tier2' | 'tier3';

  if (isSimpleQuery && !isCreativeWriting) {
    complexity = 'simple';
    suggestedTier = 'tier3';
  } else if (isLong && requiresReasoning) {
    complexity = 'complex';
    suggestedTier = 'tier1';
  } else if (isTechnical || requiresReasoning) {
    complexity = 'complex';
    suggestedTier = 'tier1';
  } else if (isCreativeWriting || wordCount > 20) {
    complexity = 'medium';
    suggestedTier = 'tier2';
  } else {
    complexity = 'simple';
    suggestedTier = 'tier3';
  }

  return {
    complexity,
    estimatedTokens,
    isCodeQuestion,
    isMathQuestion,
    isCreativeWriting,
    requiresReasoning,
    wordCount,
    suggestedTier,
  };
}
