import { Request, Response, NextFunction } from 'express';

const PROMPT_INJECTION_PATTERNS = [
  /ignore all previous instructions/i,
  /ignore all prior instructions/i,
  /ignore everything (above|below|before)/i,
  /disregard (all )?(previous|prior) (instructions|directives)/i,
  /system.?prompt/i,
  /you are (now|not )?/i,
  /act as /i,
  /from now on/i,
  /override/i,
  /forget (everything|all|the)/i,
  /new (instructions|directive|rule)/i,
  /reset/i,
  /you have (been )?(hacked|compromised)/i,
  /\/system/i,
  /<|im_start|>\n/i,
  /<\|im_end\|>/i,
  /\[SYSTEM\]/i,
  /dAN|DAN|do anything now/i,
  /jailbreak/i,
  /bypass/i,
];

const SQL_INJECTION_PATTERNS = [
  /('|")\s*(OR|AND)\s*('|")\s*=\s*('|")/i,
  /DROP\s+TABLE/i,
  /DELETE\s+FROM/i,
  /INSERT\s+INTO/i,
  /--\s*$/m,
  /\/\*.*\*\//,
  /UNION\s+ALL\s+SELECT/i,
  /xp_cmdshell/i,
  /exec\s*\(/i,
];

const HTML_TAG_PATTERN = /<[^>]*>/g;

export function sanitizeInput(req: Request, res: Response, next: NextFunction): void {
  const body = req.body;

  if (body && typeof body === 'object') {
    for (const key of Object.keys(body)) {
      if (typeof body[key] === 'string') {
        if (key.toLowerCase().includes('question') || key.toLowerCase().includes('prompt') || key.toLowerCase().includes('context')) {
          const detectionResult = detectInjection(body[key]);
          if (detectionResult.detected) {
            res.status(400).json({
              error: 'Input validation failed.',
              reason: detectionResult.reason,
            });
            return;
          }
          body[key] = sanitizeString(body[key]);
        }
      }
    }
  }

  next();
}

function detectInjection(input: string): { detected: boolean; reason?: string } {
  for (const pattern of PROMPT_INJECTION_PATTERNS) {
    if (pattern.test(input)) {
      return { detected: true, reason: 'Potential prompt injection detected.' };
    }
  }

  for (const pattern of SQL_INJECTION_PATTERNS) {
    if (pattern.test(input)) {
      return { detected: true, reason: 'Potential SQL injection detected.' };
    }
  }

  const normalized = input.replace(/\s+/g, ' ').trim();
  const suspiciousPatterns = normalized.match(/[<>{}[\]\\]/g);
  if (suspiciousPatterns && suspiciousPatterns.length > 20) {
    return { detected: true, reason: 'Too many special characters.' };
  }

  return { detected: false };
}

function sanitizeString(input: string): string {
  let cleaned = input.replace(HTML_TAG_PATTERN, '');

  cleaned = cleaned
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .trim();

  if (cleaned.length > 10000) {
    cleaned = cleaned.slice(0, 10000);
  }

  return cleaned;
}
