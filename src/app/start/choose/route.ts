import { NextResponse } from "next/server";
import { HOME_COOKIE, HOME_COOKIE_MAX_AGE, homePath, isHomeChoice } from "@/lib/home-choice";

/** Remembers Lessons or Workplace Story for the next sign-in, then goes there. A plain form post, so it works without JavaScript. */
export async function POST(request: Request) {
  if (request.headers.get("origin") !== new URL(request.url).origin) return new Response(null, { status: 403 });
  const form = await request.formData();
  const to = form.get("to");
  if (!isHomeChoice(to)) return new Response(null, { status: 400 });
  const lang = form.get("lang") === "es" ? "es" : "en";
  const response = NextResponse.redirect(new URL(homePath(to, lang), request.url), 303);
  response.cookies.set(HOME_COOKIE, to, {
    path: "/",
    maxAge: HOME_COOKIE_MAX_AGE,
    sameSite: "lax",
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
  });
  return response;
}
