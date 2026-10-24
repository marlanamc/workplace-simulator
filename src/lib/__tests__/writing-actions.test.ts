import { beforeEach, describe, expect, it, vi } from 'vitest';
const mocks = vi.hoisted(() => ({ session: vi.fn(), submissions: vi.fn(), save: vi.fn(), setting: vi.fn() }));
vi.mock('@/lib/auth', () => ({ getSessionLearnerId: mocks.session }));
vi.mock('@/lib/db/queries', () => ({ getLearnerSubmissions: mocks.submissions, recordSubmission: mocks.save, replaceSettingBadge: mocks.setting }));
vi.mock('next/navigation', () => ({redirect: vi.fn()}));
import { getMyWriting, recordWritingSubmission, persistCourseRoute } from '@/app/actions';

beforeEach(() => { vi.clearAllMocks(); mocks.session.mockResolvedValue('signed-in-learner'); });
describe('session-owned saved work', () => {
 it('loads only the signed-in learner and returns the newest submission per task', async () => {
  const newest = {lang:'en',fields:[{label:'Example',value:'New example'}]};
  mocks.submissions.mockResolvedValue([{taskKey:'job-posting',content:newest},{taskKey:'job-posting',content:{fields:[]}}]);
  expect(await getMyWriting('signed-in-learner')).toEqual({'job-posting':newest});
  expect(mocks.submissions).toHaveBeenCalledWith('signed-in-learner');
 });
 it('does not query another learner or silently return empty work when signed out', async () => {
  mocks.session.mockResolvedValue(null);
  await expect(getMyWriting('signed-in-learner')).rejects.toThrow();
  expect(mocks.submissions).not.toHaveBeenCalled();
 });
 it('propagates persistence failures rather than reporting a successful save', async () => {
  mocks.save.mockRejectedValue(new Error('Offline'));
  await expect(recordWritingSubmission('signed-in-learner', 'portfolio-reflection',{lang:'en',fields:[]}, '00000000-0000-4000-8000-000000000001')).rejects.toThrow('Offline');
 });
 it('forwards a stable attempt ID only under the authenticated learner', async () => {
  const content = { lang: 'en' as const, fields: [] };
  const id = '00000000-0000-4000-8000-000000000002';
  mocks.save.mockResolvedValue(undefined);
  expect(await recordWritingSubmission('signed-in-learner', 'portfolio-reflection', content, id)).toEqual({ ok: true });
  expect(mocks.save).toHaveBeenCalledWith('signed-in-learner', 'portfolio-reflection', content, id);
  expect(await recordWritingSubmission('signed-in-learner', 'portfolio-reflection', content, 'invalid')).toEqual({ ok: false });
  mocks.session.mockResolvedValue(null);
  expect(await recordWritingSubmission('signed-in-learner', 'portfolio-reflection', content, id)).toEqual({ ok: false });
  expect(mocks.save).toHaveBeenCalledTimes(1);
 });
 it('stores a route atomically in the session-owned record and rejects invalid values', async () => {
  expect(await persistCourseRoute('signed-in-learner', 'office')).toEqual({ok:true});
  expect(mocks.setting.mock.calls[0][0]).toBe('signed-in-learner');
  expect(mocks.setting.mock.calls[0][2]).toBe('course-route:office');
  // Runtime input is untrusted even though TypeScript callers use the union.
  expect(await persistCourseRoute('signed-in-learner', 'bogus' as 'office')).toEqual({ok:false});
  expect(mocks.setting).toHaveBeenCalledTimes(1);
 });
});
