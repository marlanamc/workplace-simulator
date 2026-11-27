import { redirect } from "next/navigation";
import { Atkinson_Hyperlegible_Next } from "next/font/google";
import { getSessionLearnerId } from "@/lib/auth";
import { getLearnerById } from "@/lib/db/queries";
import { asLang } from "@/lib/learner-lang";
import type { Localized } from "@/lib/task-types";

export const metadata = { title: "Choose | Real-Life Workplace Simulator" };

const atkinson = Atkinson_Hyperlegible_Next({ subsets: ["latin"], weight: ["400", "700", "800"] });

const COPY = {
  brand: { en: "Real-Life Workplace Simulator", es: "Simulador laboral de la vida real" },
  hello: { en: "Hi, {name}. What do you want to do today?", es: "Hola, {name}. ¿Qué quieres hacer hoy?" },
  lessons: { en: "Lessons", es: "Lecciones" },
  lessonsLine: {
    en: "Practice one real task at a time, like a W-4 or a work email.",
    es: "Practica una tarea real a la vez, como un W-4 o un correo del trabajo.",
  },
  story: { en: "Workplace Story", es: "Historia laboral" },
  storyLine: {
    en: "Start a job and work your way up, day by day.",
    es: "Empieza un trabajo y avanza, día a día.",
  },
  remember: {
    en: "We will remember your choice on this computer. You can switch any time.",
    es: "Vamos a recordar tu elección en esta computadora. Puedes cambiar cuando quieras.",
  },
} satisfies Record<string, Localized>;

/** The one-time choice after signing in from the main screen. */
export default async function StartPage() {
  const learnerId = await getSessionLearnerId();
  if (!learnerId) redirect("/login");
  const learner = await getLearnerById(learnerId);
  if (!learner) redirect("/login");
  if (learner.role === "teacher") redirect("/teacher");
  const lang = asLang(learner.lang) ?? "en";

  const choice = (to: "lessons" | "story", title: Localized, line: Localized, primary: boolean) => (
    <form action="/start/choose" method="post" className="flex">
      <input type="hidden" name="to" value={to} />
      <input type="hidden" name="lang" value={lang} />
      <button
        type="submit"
        data-testid={`start-${to}`}
        className={`flex min-h-[180px] flex-1 cursor-pointer flex-col items-start gap-2.5 rounded-2xl p-7 text-left ${
          primary ? "bg-white text-harbor-ink hover:bg-[#fbf8f1]" : "border border-white/30 bg-transparent text-white hover:bg-white/8"
        }`}
      >
        <span className="text-[28px] leading-tight font-extrabold">{title[lang]}</span>
        <span className={`text-lg leading-normal ${primary ? "text-harbor-muted" : "text-harbor-header-muted"}`}>{line[lang]}</span>
        <span className={`mt-auto text-[17px] font-bold ${primary ? "text-harbor-navy" : "text-white"}`} aria-hidden>
          →
        </span>
      </button>
    </form>
  );

  return (
    <main lang={lang} className={`harbor ${atkinson.className} flex min-h-screen flex-1 flex-col bg-harbor-navy px-5 py-10 text-white antialiased`}>
      <div className="mx-auto flex w-full max-w-[880px] flex-col gap-8">
        <p className="m-0 text-sm tracking-[0.03em] text-harbor-header-muted">{COPY.brand[lang]}</p>
        <h1 className="m-0 text-[clamp(28px,4.4vw,42px)] leading-[1.15] font-extrabold text-balance">
          {COPY.hello[lang].replace("{name}", learner.displayName)}
        </h1>
        <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,300px),1fr))] gap-4">
          {choice("lessons", COPY.lessons, COPY.lessonsLine, true)}
          {choice("story", COPY.story, COPY.storyLine, false)}
        </div>
        <p className="m-0 text-base text-harbor-header-muted">{COPY.remember[lang]}</p>
      </div>
    </main>
  );
}
