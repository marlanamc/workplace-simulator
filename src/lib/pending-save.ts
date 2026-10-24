import { isTaskKey, parseSubmission, validCompletion } from './action-validation';
import type { Confidence } from '@/app/actions';
import type { TaskKey } from './desktop-content';
import type { SubmissionContent } from './task-types';

export type PendingSave = {
  taskKey: TaskKey;
  badgeKey?: string;
  submission?: SubmissionContent;
  confidence?: Confidence;
  submissionAttemptId?: string;
};
export const isSubmissionAttemptId = (value: unknown): value is string =>
  typeof value === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);

/** Retry only the still-pending attempt. A completed attempt is never deduplicated by its text. */
export function preparePendingSave(queue: PendingSave[], next: PendingSave): PendingSave {
  if (!next.submission) return next;
  const previous = queue.find(item => item.taskKey === next.taskKey);
  const reuse = previous && isSubmissionAttemptId(previous.submissionAttemptId)
    && JSON.stringify(previous.submission) === JSON.stringify(next.submission);
  return { ...next, submissionAttemptId: reuse ? previous.submissionAttemptId : crypto.randomUUID() };
}

/** Treat device storage as untrusted input; keep only independently valid retries. */
export function parsePendingSaves(value: unknown): PendingSave[] {
  if (!Array.isArray(value) || value.length > 256) return [];
  const valid = new Map<TaskKey, PendingSave>();
  for (const entry of value) {
    if (!entry || typeof entry !== 'object' || !isTaskKey(entry.taskKey) || !validCompletion(entry.taskKey, entry.badgeKey, entry.confidence)) continue;
    const submission = entry.submission === undefined ? undefined : parseSubmission(entry.submission);
    if (submission === null || (entry.submissionAttemptId !== undefined && !isSubmissionAttemptId(entry.submissionAttemptId))) continue;
    valid.set(entry.taskKey, { taskKey: entry.taskKey, ...(entry.badgeKey ? { badgeKey: entry.badgeKey } : {}), ...(submission ? { submission } : {}), ...(entry.confidence ? { confidence: entry.confidence } : {}), ...(entry.submissionAttemptId ? { submissionAttemptId: entry.submissionAttemptId } : {}) });
  }
  return [...valid.values()];
}
