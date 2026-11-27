import LoginForm from "./LoginForm";
import { loginsPaused } from "@/lib/login-gate";
import { safeReturn } from "@/lib/lessons/return";

/** Empty when no destination was given, so sign-in can offer Lessons or Workplace Story. */
function safeNext(value: string | string[] | undefined) {
  const raw = Array.isArray(value) ? value[0] : value;
  return raw ? safeReturn(raw) : "";
}

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string | string[] }>;
}) {
  const next = safeNext((await searchParams).next);
  return <LoginForm next={next} paused={loginsPaused()} />;
}
