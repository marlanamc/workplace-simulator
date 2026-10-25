import { expect, it, vi } from 'vitest';
import { PgDialect } from 'drizzle-orm/pg-core';
import { drizzle } from 'drizzle-orm/neon-http';
import * as schema from '../db/schema';
const m = vi.hoisted(()=>({db:vi.fn()}));
vi.mock('../db/client',()=>({getDb:m.db}));
import { upsertSkillRung } from '../db/queries';
it('guards database replacement by practice timestamp and propagates database failure', async () => {
  const db = drizzle.mock({schema});
  const insert = db.insert(schema.skillRungs).values({learnerId:'00000000-0000-4000-8000-000000000001',skillKey:'tour'});
  let config: Parameters<typeof insert.onConflictDoUpdate>[0] | undefined;
  m.db.mockReturnValue({insert:()=>({values:()=>({onConflictDoUpdate:(value:typeof config)=>{
    config=value; return Promise.reject(new Error('database unavailable'));
  }})})});
  await expect(upsertSkillRung('owner','tour',{rung:2,cleanRunStreak:0,missStreak:0,lastPracticedAt:'2026-10-24T10:00:00Z'})).rejects.toThrow('database unavailable');
  const compiled = new PgDialect().sqlToQuery(config!.setWhere!);
  expect(compiled.sql).toContain('"skill_rungs"."last_practiced_at" <');
  expect(compiled.params).toEqual(['2026-10-24T10:00:00.000Z']);
});
