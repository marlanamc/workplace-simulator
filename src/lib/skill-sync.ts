import type { RungMap, SkillRungState } from './release-ladder';

export function mergeSkillCaches(local: RungMap, server: RungMap): RungMap {
  const result = { ...server };
  for (const [key, state] of Object.entries(local)) {
    if (!server[key] || Date.parse(state.lastPracticedAt) > Date.parse(server[key].lastPracticedAt)
      || (state.lastPracticedAt === server[key].lastPracticedAt && state.lastDecayedAt)) result[key] = state;
  }
  return result;
}

/** One writer per skill; a failed or superseded value stays queued until acknowledged. */
export function createSkillSync(send: (key: string, state: SkillRungState) => Promise<{ ok: boolean }>, changed: (failed: boolean) => void) {
  const pending = new Map<string, SkillRungState>();
  const running = new Map<string, Promise<void>>();
  const failed = new Set<string>();
  function flush(key: string): Promise<void> {
    const active = running.get(key);
    if (active) return active;
    const run = Promise.resolve().then(async () => {
      while (pending.has(key)) {
        const state = pending.get(key)!;
        try {
          if (!(await send(key, state)).ok) throw new Error('Skill save rejected');
          failed.delete(key);
          if (pending.get(key) === state) pending.delete(key);
        } catch {
          failed.add(key);
          break;
        }
      }
      changed(failed.size > 0);
    }).finally(() => { running.delete(key); });
    running.set(key, run);
    return run;
  }
  return {
    enqueue(key: string, state: SkillRungState) { pending.set(key, state); return flush(key); },
    retry() { return Promise.all([...pending.keys()].map(flush)); },
  };
}
