vi.mock("@/lib/db/login-attempts",()=>({claimLoginAttempt:vi.fn().mockResolvedValue(true)}));
import { expect, it, vi } from 'vitest';
const m = vi.hoisted(()=>({ find:vi.fn(), create:vi.fn(), verify:vi.fn(), cookie:vi.fn() }));
vi.mock('../db/queries',()=>({findLearner:m.find,createLearner:m.create,setLearnerLang:vi.fn()}));
vi.mock('../auth',()=>({verifyPin:m.verify,hashPin:vi.fn().mockResolvedValue('new-hash'),setSessionCookie:m.cookie}));
vi.mock('next/navigation',()=>({redirect:()=>{throw new Error('redirect');}}));
import {loginOrSignup} from '@/app/login/actions';
it('never signs a losing concurrent signup into an account with a different PIN', async()=>{
  m.find.mockResolvedValue(null);
  m.create.mockResolvedValue({id:'winner',pinHash:'winner-hash'});
  m.verify.mockResolvedValue(false);
  const form = new FormData();
  form.set('displayName','Ana');form.set('classCode','TEST');form.set('pin','1234');
  expect(await loginOrSignup({error:null},form)).toEqual({error:'wrongPin'});
  expect(m.verify).toHaveBeenCalledWith('1234','winner-hash');
  expect(m.cookie).not.toHaveBeenCalled();
});
