export function estimateTokens(text: string): number {
  return Math.ceil(text.length / 4);
}

export function countTokens(text: string): number {
  let tokens = 0;
  for (let i = 0; i < text.length; i++) {
    const code = text.charCodeAt(i);
    if (code <= 127) {
      tokens += code <= 32 ? 0.25 : 0.5;
    } else if (code <= 2047) {
      tokens += 1;
    } else {
      tokens += 1.5;
    }
  }
  return Math.ceil(tokens);
}

export function truncateToTokens(text: string, maxTokens: number): string {
  const words = text.split(/\s+/);
  let result: string[] = [];
  let tokenCount = 0;

  for (const word of words) {
    const wordTokens = countTokens(word + ' ');
    if (tokenCount + wordTokens > maxTokens) break;
    result.push(word);
    tokenCount += wordTokens;
  }

  return result.join(' ');
}
