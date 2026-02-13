/**
 * Derive an action name from a partial state update.
 *
 * Inspects the keys of the partial object and produces a descriptive name:
 * - `"set:count"` — single key
 * - `"set:count,name"` — multiple keys (sorted for stability)
 * - `"setState"` — fallback when partial is empty or has no own keys
 *
 * @param partial - The partial state object.
 * @returns A string action name.
 */
export function deriveActionName(partial: Record<string, unknown>): string {
  const keys = Object.keys(partial);
  if (keys.length === 0) return 'setState';
  keys.sort();
  return `set:${keys.join(',')}`;
}
