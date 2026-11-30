/**
 * The order a quick-check question shows its choices in. Written with the
 * correct answer first (58 of 61 were), the checks could be passed by always
 * picking the top choice. This shuffles them by a seed taken from the
 * question itself: the same order on every render and every visit (no
 * Math.random in render), but different from question to question.
 */
export function choiceOrder(count: number, seedText: string): number[] {
  let seed = 2166136261;
  for (let i = 0; i < seedText.length; i++) seed = Math.imul(seed ^ seedText.charCodeAt(i), 16777619) >>> 0;
  const next = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 2 ** 32;
  };
  const order = Array.from({ length: count }, (_, i) => i);
  for (let i = count - 1; i > 0; i--) {
    const j = Math.floor(next() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  return order;
}
