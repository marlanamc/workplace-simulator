import { beforeEach, expect, it, vi } from 'vitest';
const m = vi.hoisted(() => ({ session: vi.fn(), write: vi.fn(), clear: vi.fn() }));
vi.mock('@/lib/auth', () => ({ getSessionLearnerId: m.session, clearSessionCookie: m.clear }));
vi.mock('@/lib/db/queries', () => ({ recordSubmission: m.write }));
vi.mock('next/navigation', () => ({ redirect: () => { throw new Error('redirect'); } }));
import * as actions from '@/app/actions';
beforeEach(() => { vi.clearAllMocks(); m.session.mockResolvedValue('B'); });
it('rejects every stale Story/Studio/teacher mutation before any database access', async () => {
  const calls = [
    () => actions.completeTask('A', 'tour'),
    () => actions.recordWritingSubmission('A', 'enrollment', { lang: 'en', fields: [] }, '00000000-0000-4000-8000-000000000001'),
    () => actions.syncSkillRun('A', 'tour', { rung: 2, cleanRunStreak: 0, missStreak: 0, lastPracticedAt: '2026-10-24T10:00:00Z' }),
    () => actions.awardCertificate('A', 'welcome'),
    () => actions.saveMyLang('A', 'es'),
    () => actions.recordOpeningReply('A', { messageId: 'welcome', response: 'Hi!', lang: 'en' }),
    () => actions.markMyFeedbackSeen('A', 'submission'),
    () => actions.setProgressPreset('A', 'level1'),
    () => actions.restartLevelProgress('A', 'level1'),
    () => actions.persistBridgePath('A', 'a'),
    () => actions.persistCourseRoute('A', 'office'),
    () => actions.saveSubmissionNote('A', 'submission', 'A note'),
  ];
  for (const call of calls) expect(await call()).toEqual({ ok: false });
  await expect(actions.getMyWriting('A')).rejects.toThrow();
  await expect(actions.logout('A')).rejects.toThrow('redirect');
  expect(m.clear).not.toHaveBeenCalled();
  expect(m.write).not.toHaveBeenCalled();
});
it('only writes when the expected identity matches the authenticated cookie', async () => {
  const content = { lang: 'en' as const, fields: [] }, id = '00000000-0000-4000-8000-000000000001';
  expect(await actions.recordWritingSubmission(undefined as never, 'enrollment', content, id)).toEqual({ ok: false });
  m.session.mockResolvedValue('A');
  expect(await actions.recordWritingSubmission('A', 'enrollment', content, id)).toEqual({ ok: true });
  expect(m.write).toHaveBeenCalledExactlyOnceWith('A', 'enrollment', content, id);
});
