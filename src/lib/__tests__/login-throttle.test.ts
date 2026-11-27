import { beforeEach, expect, it, vi } from 'vitest';
const m=vi.hoisted(()=>({claim:vi.fn(),find:vi.fn(),verify:vi.fn(),cookie:vi.fn()}));
vi.mock('../db/login-attempts',()=>({claimLoginAttempt:m.claim}));
vi.mock('../db/queries',()=>({findLearner:m.find,createLearner:vi.fn(),setLearnerLang:vi.fn()}));
vi.mock('../auth',()=>({verifyPin:m.verify,hashPin:vi.fn(),setSessionCookie:m.cookie}));
vi.mock('next/navigation',()=>({redirect:vi.fn()}));
vi.mock('next/headers',()=>({cookies:async()=>({get:()=>undefined})}));
import { loginOrSignup } from '@/app/login/actions';
const form=()=>{const f=new FormData();f.set('displayName','Ana');f.set('pin','1234');f.set('classCode','TEST');return f;};
beforeEach(()=>{vi.clearAllMocks();m.claim.mockResolvedValue(true);m.find.mockResolvedValue({id:'teacher',role:'teacher',pinHash:'hash',lang:'en'});m.verify.mockResolvedValue(false);});
it('limits before account lookup or PIN hashing and does not reveal whether an identity exists',async()=>{
  m.claim.mockResolvedValue(false);
  expect(await loginOrSignup({error:null},form())).toEqual({error:'wrongPin'});
  expect(m.find).not.toHaveBeenCalled();expect(m.verify).not.toHaveBeenCalled();expect(m.cookie).not.toHaveBeenCalled();
});
it('fails closed if the shared limiter is unavailable',async()=>{
  m.claim.mockRejectedValue(new Error('offline'));
  expect(await loginOrSignup({error:null},form())).toEqual({error:'wrongPin'});
  expect(m.find).not.toHaveBeenCalled();
});
it('uses the same rejection for wrong credentials, including teacher accounts',async()=>{
  expect(await loginOrSignup({error:null},form())).toEqual({error:'wrongPin'});
  expect(m.cookie).not.toHaveBeenCalled();
});
it('allows the correct PIN after a reservation becomes available again',async()=>{
  m.verify.mockResolvedValue(true);
  await loginOrSignup({error:null},form());
  expect(m.cookie).toHaveBeenCalledWith('teacher');
});
