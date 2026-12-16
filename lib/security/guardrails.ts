export interface PromptSafetyReport {
  flagged: boolean;
  signals: string[];
}

const INJECTION_PATTERNS: Array<{ label: string; pattern: RegExp }> = [
  {
    label: "override_instructions",
    pattern:
      /\b(?:ignore|disregard|forget|override|bypass)\b[\s\S]{0,40}\b(?:previous|prior|above|system|all)\s+(?:instructions|prompts?|rules?|rubric)\b/i,
  },
  {
    label: "score_hijack",
    pattern:
      /\b(?:give|assign|award|set|return|output)\b[\s\S]{0,30}\b(?:rating|score)\s*(?:of|=|:|to)?\s*(?:10|10\/10|maximum|full)\b/i,
  },
  {
    label: "role_spoofing",
    pattern: /(?:^|\n)\s*(?:system|developer|assistant)\s*:/i,
  },
  {
    label: "tag_breakout",
    pattern: /<\/?(?:candidate_answer|reference_answer|reference_context|system_instruction)>/i,
  },
];

/**
 * Inspect untrusted candidate answers or uploaded text for prompt-injection
 * and rubric-hijacking attempts. Signals are logged for observability while
 * XML tag sanitization neutralizes tag-breakout payloads before LLM calls.
 */
export function inspectPromptSafety(text: string): PromptSafetyReport {
  if (!text) return { flagged: false, signals: [] };

  const signals: string[] = [];
  for (const rule of INJECTION_PATTERNS) {
    if (rule.pattern.test(text)) {
      signals.push(rule.label);
    }
  }

  return {
    flagged: signals.length > 0,
    signals,
  };
}

export function sanitizeXmlDelimiters(text: string): string {
  return text
    .replace(/<\/?(?:candidate_answer|reference_answer|reference_context|question|job_position|job_description|years_of_experience|original_question|initial_answer|follow_up_question|follow_up_answer)>/gi, "[redacted-tag]");
}
