import { beforeEach, describe, expect, it, vi } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { parseSubmission, parseSkillState, latestValidWriting, validCompletion } from '../action-validation';
const m = vi.hoisted(() => ({ session: vi.fn(), write: vi.fn() }));
vi.mock('@/lib/auth', () => ({ getSessionLearnerId: m.session }));
vi.mock('@/lib/db/queries', () => ({ recordSubmission: m.write, recordCompletion: m.write, awardBadge: m.write, upsertSkillRung: m.write }));
import { recordWritingSubmission, completeTask, awardCertificate, syncSkillRun } from '@/app/actions';
const content = { lang: 'en' as const, fields: [{ label: 'Statement', value: 'My writing' }] };
const id = '00000000-0000-4000-8000-000000000001';
beforeEach(() => { vi.clearAllMocks(); m.session.mockResolvedValue('owner'); });
describe('runtime action input validation', () => {
  it.each([null, {}, { lang: 'en', fields: {} }, { ...content, fields: [null] }, { ...content, fields: [{ label: 'x', value: 3 }] }, { ...content, fields: [{ label: 'x', value: 'x'.repeat(20_001) }] }])('rejects malformed writing %j before persistence', async value => {
    expect(parseSubmission(value)).toBeNull();
    expect(await recordWritingSubmission('owner', 'enrollment', value as never, id)).toEqual({ ok: false });
    expect(m.write).not.toHaveBeenCalled();
  });
  it('rejects unknown tasks, settings masquerading as awards and invalid confidence/tracks', async () => {
    expect(await recordWritingSubmission('owner', '__proto__', content, id)).toEqual({ ok: false });
    expect(await completeTask('owner', 'not-a-task')).toEqual({ ok: false });
    expect(await completeTask('owner', 'enrollment', 'course-route:office')).toEqual({ ok: false });
    expect(await completeTask('owner', 'enrollment', 'how_it_works')).toEqual({ ok: false });
    expect(await completeTask('owner', 'enrollment', undefined, 'bogus' as never)).toEqual({ ok: false });
    expect(await awardCertificate('owner', 'not-a-track')).toEqual({ ok: false });
    expect(m.write).not.toHaveBeenCalled();
  });
  it('rejects invalid skill keys, numbers and dates', async () => {
    const good = { rung: 2, cleanRunStreak: 1, missStreak: 0, lastPracticedAt: '2026-10-24T10:00:00.000Z' };
    for (const state of [null, { ...good, rung: 5 }, { ...good, rung: 1.5 }, { ...good, cleanRunStreak: -1 }, { ...good, missStreak: Infinity }, { ...good, lastPracticedAt: 'not-a-date' }]) {
      expect(parseSkillState(state)).toBeNull();
      expect(await syncSkillRun('owner', 'enrollment', state as never)).toEqual({ ok: false });
    }
    expect(await syncSkillRun('owner', 'unknown', good)).toEqual({ ok: false });
    expect(m.write).not.toHaveBeenCalled();
    expect(await syncSkillRun('owner', 'enrollment', good)).toEqual({ ok: true });
  });
  it('restores the latest valid legacy row and skips unknown tasks', () => {
    expect(latestValidWriting([{ taskKey: 'enrollment', content: { lang: 'en', fields: {} } }, { taskKey: 'enrollment', content }, { taskKey: '__proto__', content }])).toEqual({ enrollment: content });
  });
  it('allows the task badges currently wired by task handlers', () => {
    const files = readdirSync('src', { recursive: true, encoding: 'utf8' }).filter(file => file.endsWith('.tsx'));
    for (const file of files) {
      const source = readFileSync(join('src', file), 'utf8');
      for (const match of source.matchAll(/markComplete\(\s*["']([^"']+)["'],\s*["']([^"']+)["']/g)) expect(validCompletion(match[1], match[2], undefined), `${file}: ${match[1]}`).toBe(true);
    }
  });
});
