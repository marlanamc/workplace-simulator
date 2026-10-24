import { isTaskKey, parseSkillState } from './action-validation';
import type { RungMap } from './release-ladder';
import { draftRecord, draftText } from './task-draft';
import { OPENING_IDS, type OpeningReply } from './tasks/mail/opening';

export function parseStringRecord(value: unknown): Record<string, string> {
  return draftRecord(draftText)(value) ? value as Record<string, string> : {};
}
export function parseRungMap(value: unknown): RungMap {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return {};
  const result: RungMap = {};
  for (const [key, entry] of Object.entries(value)) {
    const state = parseSkillState(entry);
    if (isTaskKey(key) && state) result[key] = state;
  }
  return result;
}
export function parseOpeningDraft(value: unknown): OpeningReply | null {
  if (!value || typeof value !== 'object') return null;
  const entry = value as Record<string, unknown>;
  if (!OPENING_IDS.includes(entry.messageId as OpeningReply['messageId']) || (entry.lang !== 'en' && entry.lang !== 'es') || typeof entry.response !== 'string' || entry.response.length > 10_000) return null;
  return { messageId: entry.messageId as OpeningReply['messageId'], lang: entry.lang, response: entry.response };
}
