vi.mock("@/lib/db/login-attempts",()=>({claimLoginAttempt:vi.fn().mockResolvedValue(true)}));
import { afterEach, expect, it, vi } from "vitest";
const m = vi.hoisted(() => ({
  find: vi.fn(),
  create: vi.fn(),
  cookie: vi.fn(),
  // Like Next's redirect, stop the action where it redirects.
  redirect: vi.fn((to: string) => { throw new Error(`REDIRECT ${to}`); }),
  home: undefined as string | undefined,
}));
vi.mock("@/lib/db/queries", () => ({
  findLearner: m.find,
  createLearner: m.create,
  setLearnerLang: vi.fn(),
}));
vi.mock("@/lib/auth", () => ({
  setSessionCookie: m.cookie,
  hashPin: vi.fn(),
  verifyPin: vi.fn().mockResolvedValue(true),
}));
vi.mock("next/navigation", () => ({ redirect: m.redirect }));
vi.mock("next/headers", () => ({ cookies: async () => ({ get: () => (m.home ? { value: m.home } : undefined) }) }));
import { loginOrSignup } from "@/app/login/actions";
const signIn = (f: FormData) => loginOrSignup({ error: null }, f).catch((e: Error) => {
  if (!e.message.startsWith("REDIRECT ")) throw e;
});
const form = () => {
  const f = new FormData();
  f.set("displayName", "Ana");
  f.set("pin", "1234");
  f.set("classCode", "HARBOR-1");
  return f;
};
afterEach(() => {
  m.home = undefined;
  vi.unstubAllEnvs();
  vi.clearAllMocks();
});
it("refuses every sign-in while LOGINS_PAUSED is true, before touching the database", async () => {
  vi.stubEnv("LOGINS_PAUSED", "true");
  expect(await loginOrSignup({ error: null }, form())).toEqual({ error: "paused" });
  expect(m.find).not.toHaveBeenCalled();
  expect(m.create).not.toHaveBeenCalled();
  expect(m.cookie).not.toHaveBeenCalled();
});
it("signs in normally when the flag is not set", async () => {
  m.find.mockResolvedValue(null);
  m.create.mockResolvedValue({ id: "new" });
  await signIn(form());
  expect(m.cookie).toHaveBeenCalledWith("new");
});
it("lands on the given page, the advisor dashboard, the remembered place, or the one-time choice", async () => {
  m.find.mockResolvedValue({ id: "t", role: "teacher", lang: "en", pinHash: "x" });
  await signIn(form());
  expect(m.redirect).toHaveBeenLastCalledWith("/teacher");

  m.find.mockResolvedValue({ id: "s", role: "learner", lang: "es", pinHash: "x" });
  await signIn(form());
  expect(m.redirect).toHaveBeenLastCalledWith("/start");

  m.home = "lessons";
  await signIn(form());
  expect(m.redirect).toHaveBeenLastCalledWith("/lessons?lang=es");

  const withNext = form();
  withNext.set("next", "/lessons?skill=forms");
  await signIn(withNext);
  expect(m.redirect).toHaveBeenLastCalledWith("/lessons?skill=forms");
});
