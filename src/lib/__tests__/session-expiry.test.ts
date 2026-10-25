import { beforeEach, afterEach, expect, it, vi } from 'vitest';
import { createHmac } from 'node:crypto';
const m=vi.hoisted(()=>({ token:undefined as string|undefined, create:vi.fn(), active:vi.fn(), revoke:vi.fn(), clear:vi.fn(), set:vi.fn() }));
vi.mock('next/headers',()=>({cookies:async()=>({get:()=>m.token?{value:m.token}:undefined,set:m.set,delete:m.clear})}));
vi.mock('../db/session-store',()=>({createSession:m.create,sessionIsActive:m.active,revokeSession:m.revoke}));
import { clearSessionCookie, decodeSession, encodeSession, getSessionLearnerId, setSessionCookie, SESSION_MAX_AGE_SECONDS } from '../auth';
const now=Date.parse('2026-10-24T12:00:00Z');
beforeEach(()=>{vi.clearAllMocks();vi.useFakeTimers();vi.setSystemTime(now);vi.stubEnv('SESSION_SECRET','session-test-secret');m.token=undefined;m.active.mockResolvedValue(true);m.create.mockResolvedValue(undefined);m.revoke.mockResolvedValue(undefined);});
afterEach(()=>{vi.useRealTimers();vi.unstubAllEnvs();});
it('rejects a captured token at its server expiry even if the cookie remains',async()=>{
  m.token=encodeSession('owner',now);
  expect(decodeSession(m.token,now+SESSION_MAX_AGE_SECONDS*1000-1)).toBe('owner');
  vi.setSystemTime(now+SESSION_MAX_AGE_SECONDS*1000);
  expect(await getSessionLearnerId()).toBeNull();
  expect(m.active).not.toHaveBeenCalled();
});
it('rejects future-issued, legacy and altered expiry claims',()=>{
  expect(decodeSession(encodeSession('owner',now+1000),now)).toBeNull();
  const legacy='owner.'+createHmac('sha256','session-test-secret').update('owner').digest('base64url');
  expect(decodeSession(legacy,now)).toBeNull();
  const token=encodeSession('owner',now);
  const [payload,sig]=token.split('.');
  const claims=JSON.parse(Buffer.from(payload,'base64url').toString());
  claims.exp+=3600;
  expect(decodeSession(Buffer.from(JSON.stringify(claims)).toString('base64url')+'.'+sig,now)).toBeNull();
});
it('creates a durable session before issuing its cookie',async()=>{
  await setSessionCookie('owner');
  expect(m.create).toHaveBeenCalledWith(expect.any(String),'owner',new Date(now+SESSION_MAX_AGE_SECONDS*1000),new Date(now));
  expect(m.create.mock.invocationCallOrder[0]).toBeLessThan(m.set.mock.invocationCallOrder[0]);
  expect(m.set).toHaveBeenCalledWith('ws_session',expect.any(String),expect.objectContaining({httpOnly:true,sameSite:'lax',maxAge:SESSION_MAX_AGE_SECONDS}));
});
it('revokes a captured cookie on logout and rejects its replay',async()=>{
  m.token=encodeSession('owner',now);
  expect(await getSessionLearnerId()).toBe('owner');
  m.revoke.mockImplementation(async()=>{m.active.mockResolvedValue(false);});
  await clearSessionCookie();
  expect(m.revoke).toHaveBeenCalledTimes(1);
  expect(m.revoke.mock.invocationCallOrder[0]).toBeLessThan(m.clear.mock.invocationCallOrder[0]);
  // Keep the captured cookie in the mocked request: deletion alone cannot make this pass.
  expect(await getSessionLearnerId()).toBeNull();
});
it('does not authenticate or claim logout success if the session database fails',async()=>{
  m.token=encodeSession('owner',now);
  m.active.mockRejectedValue(new Error('offline'));
  await expect(getSessionLearnerId()).rejects.toThrow('offline');
  m.revoke.mockRejectedValue(new Error('offline'));
  await expect(clearSessionCookie()).rejects.toThrow('offline');
  expect(m.clear).not.toHaveBeenCalled();
});

it('rejects signed claims with an invalid or extended lifetime',()=>{
  const valid = JSON.parse(Buffer.from(encodeSession('owner',now).split('.')[0],'base64url').toString());
  const signClaims=(claims:unknown)=>{
    const payload=Buffer.from(JSON.stringify(claims)).toString('base64url');
    return payload+'.'+createHmac('sha256','session-test-secret').update(payload).digest('base64url');
  };
  for(const patch of [{v:1},{iat:'today'},{exp:valid.exp+1},{exp:valid.iat},{jti:'invalid'},{sub:''}])
    expect(decodeSession(signClaims({...valid,...patch}),now)).toBeNull();
});
it('does not issue a cookie when session registration fails',async()=>{
  m.create.mockRejectedValue(new Error('offline'));
  await expect(setSessionCookie('owner')).rejects.toThrow('offline');
  expect(m.set).not.toHaveBeenCalled();
});
