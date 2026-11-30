/**
 * The lesson the home page offers next: the first one in the suggested order
 * that is not done. Before the done list is known (first paint, or no
 * JavaScript) that is the first lesson. Null once every lesson is done.
 */
export function nextLesson<T extends { lessonKey: string }>(order: readonly T[], done: ReadonlySet<string> | null): T | null {
  if (!done) return order[0] ?? null;
  return order.find((l) => !done.has(l.lessonKey)) ?? null;
}

/**
 * Up to `n` other lessons for the home page's "Something else?" list, not-done
 * ones first, so the list points somewhere new before it points back.
 */
export function otherLessons<T extends { lessonKey: string }>(order: readonly T[], next: T | null, done: ReadonlySet<string> | null, n = 3): T[] {
  const rest = order.filter((l) => l !== next);
  const isDone = (l: T) => !!done?.has(l.lessonKey);
  return [...rest.filter((l) => !isDone(l)), ...rest.filter(isDone)].slice(0, n);
}
