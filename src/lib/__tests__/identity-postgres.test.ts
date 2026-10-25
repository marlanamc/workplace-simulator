import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { spawn } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { drizzle } from 'drizzle-orm/neon-http';
import { activeSessionQuery } from '../db/session-store';
import * as schema from '../db/schema';
import { sql } from 'drizzle-orm';
import { PgDialect } from 'drizzle-orm/pg-core';
import { loginAttemptKey, loginAttemptStatement } from '../db/login-attempts';
const port = process.env.SAVE_TEST_PG_PORT;
const namespace = 'identity_test_' + crypto.randomUUID().replaceAll('-', '');
function query(statement: string): Promise<string> {
  return new Promise((resolve,reject)=>{
    const child=spawn('psql',['-X','-qAt','-v','ON_ERROR_STOP=1','-h','127.0.0.1','-p',port!,'-d','workplace_save_test']);
    let out='',err=''; child.stdout.on('data',x=>out+=x);child.stderr.on('data',x=>err+=x);
    child.on('error',reject);child.on('close',code=>code?reject(new Error(err)):resolve(out.trim()));
    child.stdin.end('SET search_path TO "'+namespace+'";\n'+statement);
  });
}
const migration=readFileSync('src/lib/db/migrations/20261024-identity-uniqueness.sql','utf8');
describe.skipIf(!port)('identity uniqueness in isolated PostgreSQL',()=>{
  beforeAll(async()=>{
    await query('CREATE SCHEMA "'+namespace+'";');
    await query(`CREATE TABLE learners(id uuid PRIMARY KEY DEFAULT gen_random_uuid(), display_name text, class_code text, pin_hash text);
      CREATE TABLE badges(id uuid PRIMARY KEY DEFAULT gen_random_uuid(), learner_id uuid, badge_key text);
      INSERT INTO learners(display_name,class_code,pin_hash) VALUES ('Ana','TEST','one'),(' ana ',' test ','two');`);
  });
  it('atomically limits concurrent attempts and recovers after the cooldown', async()=>{
    await query(readFileSync('src/lib/db/migrations/20261024-login-attempts.sql','utf8'));
    await query(readFileSync('src/lib/db/migrations/20261024-login-attempts.sql','utf8'));
    process.env.SESSION_SECRET ??= 'local-test-secret';
    const key = loginAttemptKey(' Ana ', 'test');
    expect(key).toBe(loginAttemptKey('ana',' TEST '));
    expect(key).not.toContain('ana');
    const reserve = (at:string) => {
      const compiled = new PgDialect().sqlToQuery(loginAttemptStatement(key, sql`${at}::timestamptz`));
      return query(compiled.sql.replace(/\$(\d+)/g,(_,n)=>"'"+String(compiled.params[+n-1]).replaceAll("'","''")+"'"));
    };
    const responses = await Promise.all(Array.from({length:12},()=>reserve('2026-10-24T10:00:00Z')));
    expect(responses.filter(Boolean)).toHaveLength(5);
    expect(await reserve('2026-10-24T10:14:59Z')).toBe('');
    expect(await reserve('2026-10-24T10:15:00Z')).toBe('1');
    expect(await query('SELECT count(*) FROM login_attempts')).toBe('1');
  });
  it('requires an unexpired owner-matched session and rejects a revoked ID',async()=>{
    const migration=readFileSync('src/lib/db/migrations/20261024-sessions.sql','utf8');
    await query(migration); await query(migration);
    const owner=await query("SELECT id FROM learners WHERE display_name='Ana'");
    const sid='00000000-0000-4000-8000-000000000025';
    await query(`INSERT INTO sessions VALUES ('${sid}','${owner}','2026-10-24T11:00:00Z')`);
    const active=(id:string,at:string)=>{
      const compiled=activeSessionQuery(drizzle.mock({schema}),sid,id,new Date(at)).toSQL();
      return query(compiled.sql.replace(/\$(\d+)/g,(_,n)=>"'"+String(compiled.params[+n-1]).replaceAll("'","''")+"'"));
    };
    expect(await active(owner,'2026-10-24T10:59:59Z')).toBe(sid);
    expect(await active('00000000-0000-4000-8000-000000000099','2026-10-24T10:59:59Z')).toBe('');
    expect(await active(owner,'2026-10-24T11:00:00Z')).toBe('');
    await query(`DELETE FROM sessions WHERE id='${sid}'`);
    expect(await active(owner,'2026-10-24T10:59:59Z')).toBe('');
  });
  afterAll(async()=>{await query('DROP SCHEMA "'+namespace+'" CASCADE;');});
  it('stops on legacy duplicate identities without discarding either account',async()=>{
    await expect(query(migration)).rejects.toThrow('learners_login_identity_uq');
    expect(await query('SELECT count(*) FROM learners')).toBe('2');
    await query("UPDATE learners SET display_name='Ana recovery' WHERE pin_hash='two'");
    await query(migration); await query(migration);
  });
  it('allows only one concurrent normalized identity and one badge award',async()=>{
    await Promise.all(Array.from({length:8},(_,i)=>query(`INSERT INTO learners(display_name,class_code,pin_hash)
      VALUES ('${i%2?' LEE ':'lee'}','TEST','hash') ON CONFLICT DO NOTHING;`)));
    expect(await query("SELECT count(*) FROM learners WHERE lower(trim(display_name))='lee'")).toBe('1');
    await Promise.all(Array.from({length:8},()=>query(`INSERT INTO badges(learner_id,badge_key)
      SELECT id,'track:opening' FROM learners WHERE display_name='Ana' ON CONFLICT DO NOTHING;`)));
    expect(await query('SELECT count(*) FROM badges')).toBe('1');
  });
});
