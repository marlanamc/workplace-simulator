import { LESSON_PATHWAYS, PATHWAY_COPY, PIECE_LABELS, pathwayByKey } from "@/lib/lessons/pathways";
import { CONFIDENCE_TITLE } from "@/lib/lessons/confidence";
import { materialsHref } from "@/lib/lessons/materials-links";
import Link from "next/link";
import { Atkinson_Hyperlegible_Next } from "next/font/google";
import { Anchor, Search, Volume2 } from "lucide-react";
import { LESSONS, type LessonEntry } from "@/lib/lessons/catalog";
import { TASK_ICONS } from "@/lib/icons";
import { QUICK_SEARCHES, searchLessons, libraryHref, cleanSearch } from "@/lib/lessons/library";
import { fill, LESSON_COPY, LIBRARY_COPY, LIBRARY_VIEW_COPY } from "@/lib/lessons/copy";
import { SKILL_LABELS, SKILL_LOOK, SKILL_TAGS, TOPIC_COLORS, isSkillTag, type SkillTag } from "@/lib/lessons/skills";
import type { TaskKey } from "@/lib/desktop-content";
import type { Lang } from "@/lib/task-types";
import { LibraryDoneProvider, ListenButton, TopicProgress } from "./LibraryDone";
import { LibraryLessonList, type LibraryRow } from "./LibraryLessonList";
import { GoalTower, type TowerPiece } from "./GoalTower";

export const metadata = {
  title: "Earlier lessons | Reference library",
  description: "Short practice with real computer tasks, on the same practice computer as the game.",
};

const atkinson = Atkinson_Hyperlegible_Next({ subsets: ["latin"], weight: ["400", "500", "700", "800"] });

const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

const WAVE_LINES =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='120' height='28' viewBox='0 0 120 28'%3E%3Cpath d='M0 14 Q15 4 30 14 T60 14 T90 14 T120 14' fill='none' stroke='%23ffffff' stroke-opacity='.07' stroke-width='2'/%3E%3C/svg%3E\")";
const WAVE_EDGE =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='240' height='44' viewBox='0 0 240 44' preserveAspectRatio='none'%3E%3Cpath d='M0 22 Q30 6 60 22 T120 22 T180 22 T240 22 V44 H0Z' fill='%232f6fb3' fill-opacity='.55'/%3E%3Cpath d='M0 30 Q30 16 60 30 T120 30 T180 30 T240 30 V44 H0Z' fill='%23f7f3ea'/%3E%3C/svg%3E\") repeat-x bottom/240px 30px";

const inSkill = (skill: SkillTag) => LESSONS.filter((l) => l.skills.includes(skill));

/** A goal's puzzle piece takes its color from the lesson's first topic. */
const towerPiece = (taskKey: TaskKey, lang: Lang): TowerPiece => {
  const lesson = LESSONS.find((l) => l.taskKey === taskKey);
  const topic = lesson?.skills[0];
  return {
    taskKey,
    label: PIECE_LABELS[taskKey]?.[lang] ?? lesson?.title[lang] ?? taskKey,
    colors: topic ? SKILL_LOOK[topic].colors : TOPIC_COLORS.navy,
  };
};

/**
 * The public lesson library. Three views from the URL, so it works without
 * JavaScript: topics (`/lessons`), one topic (`?skill=`), and search (`?q=`,
 * optionally inside a topic). Done badges are added on the client.
 */
export default async function LessonsPage({
  searchParams,
}: {
  searchParams: Promise<{ lang?: string | string[]; skill?: string | string[]; q?: string | string[]; teacher?: string | string[]; pathway?: string | string[] }>;
}) {
  const query = await searchParams;
  const lang = first(query.lang) === "es" ? "es" : "en";
  const rawSkill = first(query.skill);
  const skill: SkillTag | null = isSkillTag(rawSkill) ? rawSkill : null;
  const queryText = cleanSearch(first(query.q) ?? "");
  const teacher = first(query.teacher) === "1";
  const pathway = !queryText && !skill ? pathwayByKey(first(query.pathway)) : undefined;
  const view = queryText ? "search" : skill ? "topic" : pathway ? "pathway" : "home";
  // Only offer topics that have a lesson behind them.
  const tags = SKILL_TAGS.filter((t) => inSkill(t).length > 0);

  const here = libraryHref(lang, skill, queryText, teacher, pathway?.key);
  const lessonHref = (key: string, preview = false) => {
    const params = new URLSearchParams();
    if (lang === "es") params.set("lang", lang);
    if (preview) params.set("preview", "1");
    params.set("returnTo", here);
    return `/lessons/${key}?${params}`;
  };
  const row = (l: LessonEntry, withIcon: boolean): LibraryRow => {
    const topic = skill && l.skills.includes(skill) ? skill : l.skills[0];
    const look = topic ? SKILL_LOOK[topic] : null;
    const Icon = TASK_ICONS[l.taskKey];
    return {
      lessonKey: l.taskKey,
      title: l.title[lang],
      summary: l.summary[lang],
      minutes: l.minutes,
      href: lessonHref(l.taskKey),
      materialsHref: teacher ? materialsHref(l.taskKey, lang) : undefined,
      previewHref: teacher ? lessonHref(l.taskKey, true) : undefined,
      sequenceHref: teacher && l.sequence ? `/lessons/confidence?teacher=1&lesson=${l.taskKey}&lang=${lang}` : undefined,
      ...(withIcon && look && topic
        ? {
            icon: <Icon size={30} />,
            solid: look.colors.solid,
            chip: { label: SKILL_LABELS[topic][lang], tint: look.colors.tint, deep: look.colors.deep },
          }
        : {}),
    };
  };

  const results = view === "search" ? searchLessons(skill, queryText) : [];
  const topicLessons = skill ? inSkill(skill) : [];
  const pathwayLessons = pathway?.taskKeys.map(key => LESSONS.find(l => l.taskKey === key)!) ?? [];
  const resultsLine = fill(
    LIBRARY_COPY[skill ? (results.length === 1 ? "oneResultIn" : "resultsIn") : results.length === 1 ? "oneResult" : "results"][lang],
    { n: results.length, q: queryText, topic: skill ? SKILL_LABELS[skill][lang] : "" },
  );
  const spoken =
    pathway
      ? [pathway.title[lang], pathway.summary[lang], PATHWAY_COPY.order[lang], ...pathwayLessons.map(l => l.title[lang])].join(". ")
      : view === "search"
      ? [resultsLine, ...results.map((l) => l.title[lang])].join(". ")
      : view === "topic" && skill
        ? [SKILL_LABELS[skill][lang], ...topicLessons.map((l) => l.title[lang])].join(". ")
        : `${LIBRARY_COPY.ask[lang]} ${PATHWAY_COPY.heading[lang]}: ${LESSON_PATHWAYS.map(p => p.title[lang]).join(", ")}. ${LIBRARY_COPY.chooseTopic[lang]}: ${tags.map((t) => SKILL_LABELS[t][lang]).join(", ")}`;

  const Ask = view === "home" ? "h1" : "p";

  return (
    <LibraryDoneProvider lessonKeys={LESSONS.map((l) => l.taskKey)}>
      <div lang={lang} className={`harbor ${atkinson.className} flex min-h-screen flex-1 flex-col bg-harbor-sail text-harbor-ink antialiased`}>
        <header
          className="relative bg-harbor-navy px-5 pt-3.5 pb-12 text-white"
          style={{ backgroundImage: WAVE_LINES }}
        >
          <div className="mx-auto flex max-w-[1040px] flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between gap-3 text-base">
              <span>{{ en: "Earlier lessons · Reference library", es: "Lecciones anteriores · Biblioteca de referencia" }[lang]}</span>
              <Link href={`/lessons?lang=${lang}`} className="underline underline-offset-4">{{ en: "Open the workplace pilot", es: "Abrir el piloto laboral" }[lang]}</Link>
            </div>
            {teacher && (
              <section data-testid="teacher-view-bar" aria-label={LIBRARY_VIEW_COPY.teacher[lang]} className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-white/30 bg-white/10 px-5 py-4">
                <div className="max-w-2xl">
                  <p className="m-0 text-lg font-extrabold">{LIBRARY_VIEW_COPY.teacher[lang]}</p>
                  <p className="mt-1 text-base leading-relaxed text-white/90">{LIBRARY_VIEW_COPY.explanation[lang]}</p>
                </div>
                <Link data-testid="preview-student-view" href={libraryHref(lang, skill, queryText, false, pathway?.key)} className="inline-flex min-h-12 shrink-0 items-center rounded-full bg-white px-5 py-2 font-bold text-harbor-navy">
                  {LIBRARY_VIEW_COPY.previewStudent[lang]}
                </Link>
              </section>
            )}
            <div className="flex flex-wrap items-center justify-between gap-3">
              {view === "home" ? (
                <div className="flex items-center gap-3">
                  <span className="flex size-12 items-center justify-center rounded-full bg-harbor-signal text-harbor-navy">
                    <Anchor size={26} aria-hidden />
                  </span>
                  <span className="text-[25px] font-extrabold tracking-[-0.01em]">{LESSON_COPY.library[lang]}</span>
                </div>
              ) : (
                <Link
                  href={libraryHref(lang, null, "", teacher)}
                  className="flex min-h-14 items-center gap-2.5 rounded-full bg-white pr-6 pl-[18px] text-[19px] font-extrabold text-harbor-navy hover:bg-[#e4ecf7]"
                >
                  <span className="text-[26px] leading-none" aria-hidden>
                    ←
                  </span>
                  {LIBRARY_COPY.back[lang]}
                </Link>
              )}
              <div className="ml-auto flex shrink-0 flex-wrap gap-2.5">
                <ListenButton lang={lang} text={spoken}>
                  <Volume2 size={22} aria-hidden />
                  {LIBRARY_COPY.listen[lang]}
                </ListenButton>
                <Link
                  href={libraryHref(lang === "es" ? "en" : "es", skill, queryText, teacher, pathway?.key)}
                  lang={lang === "es" ? "en" : "es"}
                  className="flex min-h-13 items-center rounded-full border-2 border-white/50 px-5 text-[17px] font-bold text-white hover:bg-white/12"
                >
                  {LIBRARY_COPY.otherLang[lang]}
                </Link>
              </div>
            </div>
            <div className="flex flex-col gap-3">
              <Ask className="m-0 text-[clamp(24px,3.4vw,34px)] leading-[1.08] font-extrabold tracking-[-0.02em] text-balance">
                {LIBRARY_COPY.ask[lang]}
              </Ask>
              <form
                action="/lessons"
                method="get"
                role="search"
                className="flex items-center gap-2 rounded-[22px] bg-white py-1.5 pr-1.5 pl-5 shadow-[0_5px_0_var(--harbor-deep)]"
              >
                {lang === "es" && <input type="hidden" name="lang" value="es" />}
                {skill && <input type="hidden" name="skill" value={skill} />}
                {teacher && <input type="hidden" name="teacher" value="1" />}
                <Search size={28} className="shrink-0 text-harbor-muted-3" aria-hidden />
                <label htmlFor="lesson-search" className="sr-only">
                  {LIBRARY_COPY.search[lang]}
                </label>
                <input
                  key={queryText}
                  id="lesson-search"
                  name="q"
                  type="search"
                  maxLength={200}
                  defaultValue={queryText}
                  placeholder={LIBRARY_COPY.searchHint[lang]}
                  className="min-h-13 min-w-0 flex-1 border-none bg-transparent text-[20px] text-harbor-ink placeholder:text-harbor-muted-3"
                />
                <button
                  type="submit"
                  className="min-h-13 shrink-0 cursor-pointer rounded-2xl bg-harbor-signal px-7 text-[20px] font-extrabold text-harbor-ink hover:bg-harbor-signal-hover"
                >
                  {LIBRARY_COPY.searchButton[lang]}
                </button>
              </form>
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="text-[17px] text-harbor-header-muted">{LIBRARY_COPY.try[lang]}</span>
                {QUICK_SEARCHES.map((s) => (
                  <Link
                    key={s.en}
                    href={libraryHref(lang, null, s[lang], teacher)}
                    className="flex min-h-11 items-center rounded-full bg-white/14 px-[18px] text-[17px] font-bold text-white hover:bg-white/26"
                  >
                    {s[lang]}
                  </Link>
                ))}
              </div>
            </div>
          </div>
          <div aria-hidden className="absolute right-0 -bottom-px left-0 h-[30px]" style={{ background: WAVE_EDGE }} />
        </header>

        <main className="mx-auto flex w-full max-w-[1080px] flex-1 flex-col gap-9 px-5 pt-4 pb-14">
          {teacher && view === "home" && (
            <section className="border-b border-harbor-muted-3/25 pb-5">
              <Link data-testid="confidence-collection" className="inline-flex min-h-12 items-center text-2xl font-bold underline" href={`/lessons/confidence?lang=${lang}&teacher=1`}>
                {CONFIDENCE_TITLE[lang]} →
              </Link>
              <p className="mt-2 text-lg">{LIBRARY_VIEW_COPY.collectionNote[lang]}</p>
            </section>
          )}
          {view === "home" && (
            <section aria-labelledby="pathways-heading" data-testid="lesson-pathways" className="space-y-4">
              <h2 id="pathways-heading" className="m-0 text-[30px] font-extrabold tracking-[-0.01em]">{PATHWAY_COPY.heading[lang]}</h2>
              <ul className="m-0 grid list-none items-start gap-5 p-0 md:grid-cols-3">
                {LESSON_PATHWAYS.map(p => (
                  <li key={p.key} className="flex">
                    <Link data-testid={`pathway-${p.key}`} href={libraryHref(lang, null, "", teacher, p.key)} className="flex min-w-0 flex-1 flex-col gap-3 rounded-3xl border-2 border-transparent bg-[#e4ecf7] px-4 pt-4 pb-3 text-harbor-ink hover:border-[#1f5fae] focus-visible:outline-2 focus-visible:outline-offset-4">
                      <h3 className="m-0 text-[23px] font-extrabold leading-tight text-balance">{p.title[lang]}</h3>
                      <GoalTower lang={lang} pieces={p.taskKeys.map(key => towerPiece(key, lang))} />
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {pathway && (
            <section data-testid="pathway-lessons" className="space-y-6">
              <header className="space-y-3 border-b-2 border-harbor-sand-strong pb-6">
                <h1 className="m-0 text-[clamp(30px,4.5vw,44px)] font-extrabold leading-tight">{pathway.title[lang]}</h1>
                <p className="text-xl">{pathway.summary[lang]}</p>
                <p className="text-lg">{PATHWAY_COPY.order[lang]}</p>
                <TopicProgress lang={lang} lessonKeys={pathway.taskKeys} solid="#1f5fae" size="hero" />
              </header>
              <LibraryLessonList lang={lang} rows={pathwayLessons.map(l => row(l, false))} numbered />
            </section>
          )}

          {view === "home" && (
            <section aria-labelledby="topics-heading" className="flex flex-col gap-[18px]">
              <h2 id="topics-heading" className="m-0 text-[30px] font-extrabold tracking-[-0.01em]">
                {LIBRARY_COPY.chooseTopic[lang]}
              </h2>
              <ul className="m-0 grid list-none grid-cols-[repeat(auto-fill,minmax(min(100%,240px),1fr))] gap-[18px] p-0">
                {tags.map((t) => {
                  const { colors, icon: Icon } = SKILL_LOOK[t];
                  return (
                    <li key={t} className="flex">
                      <Link
                        href={libraryHref(lang, t, "", teacher)}
                        data-testid={`skill-filter-${t}`}
                        className="flex min-h-[250px] flex-1 flex-col items-start gap-4 rounded-3xl px-[22px] pt-5 pb-[22px] text-harbor-ink no-underline"
                        style={{ background: colors.tint, boxShadow: `0 0 0 2px ${colors.solid}33, 0 5px 0 ${colors.solid}55` }}
                      >
                        <span
                          className="flex size-[68px] items-center justify-center rounded-full text-white shadow-[0_0_0_4px_#fff]"
                          style={{ background: colors.solid }}
                        >
                          <Icon size={34} aria-hidden />
                        </span>
                        <span className="text-[23px] leading-[1.15] font-extrabold tracking-[-0.01em] text-balance">
                          {SKILL_LABELS[t][lang]}
                        </span>
                        <TopicProgress
                          lang={lang}
                          lessonKeys={inSkill(t).map((l) => l.taskKey)}
                          solid={colors.solid}
                          deep={colors.deep}
                          size="tile"
                        />
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </section>
          )}

          {view === "topic" && skill && (
            <div className="flex flex-col gap-6">
              <section
                className="flex flex-wrap items-center gap-6 rounded-[28px] px-[30px] pt-[26px] pb-[30px]"
                style={{ background: SKILL_LOOK[skill].colors.tint, boxShadow: `0 0 0 2px ${SKILL_LOOK[skill].colors.solid}33` }}
              >
                {(() => {
                  const Icon = SKILL_LOOK[skill].icon;
                  return (
                    <span
                      className="flex size-[100px] shrink-0 items-center justify-center rounded-full text-white shadow-[0_0_0_5px_#fff]"
                      style={{ background: SKILL_LOOK[skill].colors.solid }}
                    >
                      <Icon size={50} aria-hidden />
                    </span>
                  );
                })()}
                <div className="flex flex-[1_1_260px] flex-col gap-3">
                  <h1 className="m-0 text-[clamp(30px,4.5vw,44px)] leading-[1.1] font-extrabold tracking-[-0.02em]">
                    {SKILL_LABELS[skill][lang]}
                  </h1>
                  <TopicProgress
                    lang={lang}
                    lessonKeys={topicLessons.map((l) => l.taskKey)}
                    solid={SKILL_LOOK[skill].colors.solid}
                    size="hero"
                  />
                </div>
              </section>
              <LibraryLessonList lang={lang} rows={topicLessons.map((l) => row(l, false))} numbered />
            </div>
          )}

          {view === "search" && (
            <div className="flex flex-col gap-[22px]">
              <h1 aria-live="polite" className="m-0 text-[32px] font-extrabold tracking-[-0.01em]">
                {resultsLine}
              </h1>
              {results.length > 0 ? (
                <LibraryLessonList lang={lang} rows={results.map((l) => row(l, true))} numbered={false} />
              ) : (
                <div className="flex flex-col items-start gap-[18px] rounded-3xl bg-harbor-sand-panel p-7">
                  <p className="m-0 text-[21px] leading-normal">{LIBRARY_COPY.empty[lang]}</p>
                  <Link
                    href={libraryHref(lang, null, "", teacher)}
                    className="flex min-h-15 items-center rounded-full bg-harbor-navy px-[30px] text-[19px] font-extrabold text-white"
                  >
                    {LIBRARY_COPY.seeTopics[lang]}
                  </Link>
                </div>
              )}
            </div>
          )}

          <footer className="flex flex-wrap items-center gap-3.5 border-t-2 border-dashed border-harbor-sand-strong pt-[18px] text-[16px] leading-normal text-harbor-muted-2">
            <Anchor size={22} className="shrink-0 text-[#8a7b5c]" aria-hidden />
            <span className="flex-[1_1_260px]">{LIBRARY_COPY.footer[lang]}</span>
            <Link
              href={libraryHref(lang, skill, queryText, !teacher, pathway?.key)}
              className="flex min-h-11 items-center font-bold text-[#1d4f91] hover:text-harbor-ink"
            >
              {teacher ? LIBRARY_COPY.hideTeacher[lang] : LIBRARY_COPY.forTeachers[lang]}
            </Link>
          </footer>
        </main>
      </div>
    </LibraryDoneProvider>
  );
}
