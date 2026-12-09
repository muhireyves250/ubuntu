const ENGINE_WORDS = /\b(rules?|rule engine|model|algorithm)\b|machine learning/i;

/** True when a line names the AI or how a risk colour is worked out. */
export function isEngineWording(line: string): boolean {
  return /\bAI\b/.test(line) || ENGINE_WORDS.test(line);
}
