import { describe, expect, it } from 'vitest';
import { parsePendingSaves } from '../pending-save';
import { parseOpeningDraft, parseRungMap, parseStringRecord } from '../storage-validation';
import { OPENING_IDS } from '../tasks/mail/opening';

describe('untrusted device caches', () => {
  it('rejects non-array queues and independently drops invalid retries', () => {
    for (const bad of [{}, null, "[]", 42]) expect(parsePendingSaves(bad)).toEqual([]);
    const valid = { taskKey: 'enrollment', submission: { lang: 'en', fields: [{ label: 'Statement', value: 'My draft' }] } };
    expect(parsePendingSaves([null, {}, {taskKey:'unknown'}, {...valid, submission:{lang:'en',fields:{}}}, {...valid, submissionAttemptId:'bad'}, valid])).toEqual([valid]);
    expect(parsePendingSaves([valid, {...valid, confidence:'high'}])).toEqual([{...valid, confidence:'high'}]);
    expect(parsePendingSaves([{taskKey:'enrollment', badgeKey:'settings:teacher'}])).toEqual([]);
  });
  it('rejects non-string flags and corrupt skill entries while preserving valid state', () => {
    expect(parseStringRecord({ ready: true })).toEqual({});
    expect(parseStringRecord({ ready: 'yes' })).toEqual({ready:'yes'});
    const valid = { rung:2, cleanRunStreak:1, missStreak:0, lastPracticedAt:'2026-10-24T00:00:00Z' };
    expect(parseRungMap({enrollment: valid, tour: {...valid,rung:99}, bogus:valid})).toEqual({enrollment:valid});
    expect(parseRungMap([])).toEqual({});
  });
  it('validates opening reply drafts', () => {
    const valid = { messageId: OPENING_IDS[0], lang:'en', response:'Hello' };
    expect(parseOpeningDraft(valid)).toEqual(valid);
    for (const bad of [null, {}, {...valid, response:[]}, {...valid, messageId:'unknown'}, {...valid, lang:'xx'}])
      expect(parseOpeningDraft(bad)).toBeNull();
  });
});
