import { TASK_KEYS, type TaskKey } from './desktop-content';
import { TASK_BADGES } from './task-badges';
import type { SubmissionContent } from './task-types';
import type { SkillRungState } from './release-ladder';

export const isTaskKey = (value: unknown): value is TaskKey => typeof value === 'string' && (TASK_KEYS as readonly string[]).includes(value);
export const isConfidence = (value: unknown) => value === undefined || value === 'low' || value === 'mid' || value === 'high';
export function validCompletion(task: unknown, badge: unknown, confidence: unknown) {
  return isTaskKey(task) && isConfidence(confidence) && (badge === undefined || (typeof badge === 'string' && !!TASK_BADGES[task]?.includes(badge)));
}
export function parseSubmission(value: unknown): SubmissionContent | null {
  if (!value || typeof value !== 'object') return null;
  const v = value as Record<string, unknown>;
  if (v.lang !== 'en' && v.lang !== 'es') return null;
  if (!Array.isArray(v.fields) || v.fields.length > 64) return null;
  const fields: SubmissionContent['fields'] = [];
  let size = 0;
  for (const field of v.fields) {
    if (!field || typeof field !== 'object' || typeof field.label !== 'string' || typeof field.value !== 'string') return null;
    if (field.label.length > 500 || field.value.length > 20_000) return null;
    size += field.label.length + field.value.length;
    if (size > 200_000) return null;
    fields.push({ label: field.label, value: field.value });
  }
  return { lang: v.lang, fields };
}
export function latestValidWriting(rows: { taskKey: string; content: unknown }[]) {
  const latest: Record<string, SubmissionContent> = {};
  for (const row of rows) {
    const content = parseSubmission(row.content);
    if (isTaskKey(row.taskKey) && content && !latest[row.taskKey]) latest[row.taskKey] = content;
  }
  return latest;
}
export function parseSkillState(value: unknown): SkillRungState | null {
  if (!value || typeof value !== 'object') return null;
  const v = value as Record<string, unknown>;
  if (!Number.isInteger(v.rung) || Number(v.rung) < 1 || Number(v.rung) > 4) return null;
  for (const key of ['cleanRunStreak', 'missStreak']) {
    if (!Number.isInteger(v[key]) || Number(v[key]) < 0 || Number(v[key]) > 10_000) return null;
  }
  if (typeof v.lastPracticedAt !== 'string' || !Number.isFinite(Date.parse(v.lastPracticedAt))) return null;
  if (v.lastDecayedAt !== undefined && (typeof v.lastDecayedAt !== 'string' || !Number.isFinite(Date.parse(v.lastDecayedAt)))) return null;
  return { rung: v.rung as SkillRungState['rung'], cleanRunStreak: Number(v.cleanRunStreak), missStreak: Number(v.missStreak), lastPracticedAt: v.lastPracticedAt, ...(v.lastDecayedAt ? { lastDecayedAt: v.lastDecayedAt as string } : {}) };
}
