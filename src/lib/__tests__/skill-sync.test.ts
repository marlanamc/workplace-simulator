import { expect, it, vi } from 'vitest';
import { createSkillSync, mergeSkillCaches } from '../skill-sync';
const older = { rung: 2 as const, cleanRunStreak: 0, missStreak: 0, lastPracticedAt: '2026-10-24T10:00:00Z' };
const newer = { ...older, rung: 3 as const, lastPracticedAt: '2026-10-24T11:00:00Z' };
it('keeps newer local work after reload and preserves an equal-date decay checkpoint', () => {
  expect(mergeSkillCaches({tour:newer}, {tour:older})).toEqual({tour:newer});
  expect(mergeSkillCaches({tour:older}, {tour:newer})).toEqual({tour:newer});
  const decayed = {...older, lastDecayedAt:'2026-11-24T10:00:00Z'};
  expect(mergeSkillCaches({tour:decayed}, {tour:older})).toEqual({tour:decayed});
});
it('serializes writes and sends the latest queued state after a delayed acknowledgement', async () => {
  let release!: (value:{ok:boolean})=>void;
  const send = vi.fn().mockImplementationOnce(()=>new Promise(resolve=>{release=resolve;})).mockResolvedValue({ok:true});
  const sync = createSkillSync(send, vi.fn());
  const first = sync.enqueue('tour', older);
  await Promise.resolve();
  const next = sync.enqueue('tour', newer);
  expect(send).toHaveBeenCalledTimes(1);
  release({ok:true});
  await Promise.all([first,next]);
  expect(send.mock.calls.map(call=>call[1])).toEqual([older,newer]);
});
it('catches transport rejection and retries the newest value', async () => {
  const send = vi.fn().mockRejectedValueOnce(new Error('offline')).mockResolvedValue({ok:true});
  const changed = vi.fn(); const sync = createSkillSync(send,changed);
  await sync.enqueue('tour',older);
  expect(changed).toHaveBeenLastCalledWith(true);
  await sync.enqueue('tour',newer);
  expect(changed).toHaveBeenLastCalledWith(false);
  await sync.retry();
  expect(send).toHaveBeenCalledTimes(2);
});
