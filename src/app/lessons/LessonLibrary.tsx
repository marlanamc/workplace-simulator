import { LESSON_PATHWAYS, PATHWAY_COPY, pathwayByKey } from "@/lib/lessons/pathways";
import { NEW_JOB_TRACK, newJobTrackReady } from "@/lib/lessons/new-job-track";
import { getSessionLearnerId } from "@/lib/auth";
import { getLearnerById } from "@/lib/db/queries";
import { CONFIDENCE_TITLE } from "@/lib/lessons/confidence";
import { materialsHref } from "@/lib/lessons/materials-links";
import Link from "next/link";
import { Atkinson_Hyperlegible_Next } from "next/font/google";
import { Search, Volume2 } from "lucide-react";
import { LESSONS, type LessonEntry } from "@/lib/lessons/catalog";
import { IN_PROGRESS, STUDENT_READY, isStudentReady, trackIsReady } from "@/lib/lessons/readiness";
import { TASK_ICONS } from "@/lib/icons";
import { searchLessons, libraryHref, cleanSearch } from "@/lib/lessons/library";
import { fill, HOME_COPY, LESSON_COPY, LIBRARY_COPY, LIBRARY_VIEW_COPY } from "@/lib/lessons/copy";
import { SKILL_LABELS, SKILL_LOOK, SKILL_TAGS, isSkillTag, type SkillTag } from "@/lib/lessons/skills";
import { LibraryDoneProvider, ListenButton, TopicProgress } from "./LibraryDone";
import { LibraryLessonList, type LibraryRow } from "./LibraryLessonList";
import { TopicScreen } from "./TopicScreen";
import { NewJobTrackCard } from "./NewJobTrackCard";
import { LessonsBrowse, LessonsHome, type HomeLesson } from "./LessonsHome";
import { signOutOfLessons } from "./actions";

export const metadata = {
  title: "Lessons | Real-Life Workplace Simulator",
  description: "Practice real workplace computer tasks one step at a time, on your own or with an advisor.",
};

const atkinson = Atkinson_Hyperlegible_Next({ subsets: ["latin"], weight: ["400", "500", "700", "800"] });

const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

/** The signed-in learner, or null. A failed session lookup shows the page signed out rather than failing it. */
async function signedInLearner() {
  try {
    const id = await getSessionLearnerId();
    return id ? await getLearnerById(id) : null;
  } catch {
    return null;
  }
}


/**
 * The lesson library. Views from the URL, so it works without JavaScript.
 * Students: home (`/lessons`: the one lesson to do next) and browse
 * (`?view=browse`: every lesson by the situation it is for). Teachers' home
 * (`?teacher=1`) plans from tracks and topics. Both reach one track
 * (`?pathway=`), one topic (`?skill=`), and search (`?q=`, optionally inside
 * a topic). Done badges and "next" are added on the client.
 */
export default async function LessonsPage({
  searchParams,
}: {
  searchParams: Promise<{ lang?: string | string[]; skill?: string | string[]; q?: string | string[]; teacher?: string | string[]; pathway?: string | string[]; view?: string | string[] }>;
}) {
  const query = await searchParams;
  const lang = first(query.lang) === "es" ? "es" : "en";
  const rawSkill = first(query.skill);
  const skill: SkillTag | null = isSkillTag(rawSkill) ? rawSkill : null;
  const queryText = cleanSearch(first(query.q) ?? "");
  const teacher = first(query.teacher) === "1";
  // Students see only lessons that are ready; teachers see every lesson.
  const shown = teacher ? LESSONS : LESSONS.filter((l) => isStudentReady(l.taskKey));
  const inSkill = (t: SkillTag) => shown.filter((l) => l.skills.includes(t));
  const readyIn = (keys: readonly string[]) => keys.filter((k) => shown.some((l) => l.taskKey === k));
  const tracks = LESSON_PATHWAYS.filter((p) => teacher || trackIsReady(p.taskKeys));
  const requested = !queryText && !skill ? pathwayByKey(first(query.pathway)) : undefined;
  const pathway = requested && tracks.includes(requested) ? requested : undefined;
  // Until the New Job track is mostly built, the home leads with the ready
  // lessons, in the suggested order, instead of a card of "Coming soon".
  const showTrack = newJobTrackReady();
  const startWith = STUDENT_READY.map((key) => LESSONS.find((l) => l.taskKey === key)!);
  const view = queryText ? "search" : skill ? "topic" : pathway ? "pathway" : !teacher && first(query.view) === "browse" ? "browse" : "home";
  // Students get the simple pages: one next lesson, or every lesson by situation.
  const simple = !teacher && (view === "home" || view === "browse");
  // Only offer topics that have a lesson behind them.
  const tags = SKILL_TAGS.filter((t) => inSkill(t).length > 0);

  const here = libraryHref(lang, skill, queryText, teacher, pathway?.key, view === "browse");
  const homeHref = libraryHref(lang, null, "", teacher);
  const browseHref = libraryHref(lang, null, "", false, undefined, true);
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
      note: teacher && !isStudentReady(l.taskKey) ? IN_PROGRESS[lang] : undefined,
      ...(withIcon && look && topic
        ? {
            icon: <Icon size={30} />,
            solid: look.colors.solid,
            chip: { label: SKILL_LABELS[topic][lang], tint: look.colors.tint, deep: look.colors.deep },
          }
        : {}),
    };
  };

  const homeLessons: HomeLesson[] = startWith.map((l) => ({
    lessonKey: l.taskKey,
    title: l.title[lang],
    summary: l.summary[lang],
    situation: l.situation?.[lang] ?? l.title[lang],
    minutes: l.minutes,
    href: lessonHref(l.taskKey),
    skill: l.skills[0],
  }));
  const results = view === "search" ? searchLessons(skill, queryText, shown) : [];
  const topicLessons = skill ? inSkill(skill) : [];
  const pathwayLessons = pathway ? readyIn(pathway.taskKeys).map(key => shown.find(l => l.taskKey === key)!) : [];
  const resultsLine = fill(
    LIBRARY_COPY[skill ? (results.length === 1 ? "oneResultIn" : "resultsIn") : results.length === 1 ? "oneResult" : "results"][lang],
    { n: results.length, q: queryText, topic: skill ? SKILL_LABELS[skill][lang] : "" },
  );
  const spoken =
    simple
      ? view === "browse"
        ? [HOME_COPY.browseTitle[lang], ...homeLessons.map((l) => `${l.situation} ${l.title}`)].join(". ")
        : [HOME_COPY.yourLessons[lang], ...homeLessons.map((l) => l.title)].join(". ")
      : pathway
      ? [pathway.title[lang], pathway.summary[lang], PATHWAY_COPY.order[lang], ...pathwayLessons.map(l => l.title[lang])].join(". ")
      : view === "search"
      ? [resultsLine, ...results.map((l) => l.title[lang])].join(". ")
      : view === "topic" && skill
        ? [SKILL_LABELS[skill][lang], ...topicLessons.map((l) => l.title[lang])].join(". ")
        : `${LIBRARY_COPY.ask[lang]} ${showTrack ? `${NEW_JOB_TRACK.title[lang]}. ${NEW_JOB_TRACK.summary[lang]}` : `${LIBRARY_COPY.startWith[lang]}: ${startWith.map((l) => l.title[lang]).join(", ")}.`} ${tracks.length ? `${LIBRARY_COPY.moreTracks[lang]}: ${tracks.map(p => p.title[lang]).join(", ")}. ` : ""}${LIBRARY_COPY.chooseTopic[lang]}: ${tags.map((t) => SKILL_LABELS[t][lang]).join(", ")}`;

  const Ask = view === "home" ? "h1" : "p";
  const trackCard = showTrack ? (
    <NewJobTrackCard
      eyebrow={NEW_JOB_TRACK.eyebrow[lang]}
      title={NEW_JOB_TRACK.title[lang]}
      summary={NEW_JOB_TRACK.summary[lang]}
      soon={NEW_JOB_TRACK.soon[lang]}
      doneLabel={NEW_JOB_TRACK.done[lang]}
      start={NEW_JOB_TRACK.start[lang]}
      continueLabel={NEW_JOB_TRACK.continue[lang]}
      again={NEW_JOB_TRACK.again[lang]}
      steps={NEW_JOB_TRACK.steps.map((step) => ({
        label: step.label[lang],
        lessonKey: step.taskKey,
        href: step.taskKey ? lessonHref(step.taskKey) : undefined,
      }))}
    />
  ) : null;
  const learner = await signedInLearner();
  const signInHref = `/login?next=${encodeURIComponent(here)}`;

  return (
    <LibraryDoneProvider lessonKeys={shown.map((l) => l.taskKey)}>
      <div lang={lang} className={`harbor ${atkinson.className} flex min-h-screen flex-1 flex-col bg-harbor-sail text-harbor-ink antialiased`}>
        <header className={`bg-harbor-navy px-5 pt-5 text-white ${simple ? "pb-5" : view === "home" ? "pb-32" : "pb-14"}`}>
          <div className="mx-auto flex max-w-[1080px] flex-col gap-7">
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
                  <span className="flex flex-col leading-tight">
                    <span className="text-[21px] font-extrabold">{LESSON_COPY.library[lang]}</span>
                    <span className="text-sm tracking-[0.03em] text-harbor-header-muted">{LIBRARY_COPY.brand[lang]}</span>
                  </span>
                </div>
              ) : (
                <Link
                  href={homeHref}
                  className="flex min-h-12 items-center gap-2.5 rounded-full bg-white pr-6 pl-[18px] text-[18px] font-extrabold text-harbor-navy hover:bg-[#e4ecf7]"
                >
                  <span className="text-[24px] leading-none" aria-hidden>
                    ←
                  </span>
                  {/* Students' home has no topics, so their way back is just Home. */}
                  {teacher ? LIBRARY_COPY.back[lang] : HOME_COPY.home[lang]}
                </Link>
              )}
              <div className="ml-auto flex min-w-0 flex-wrap items-center justify-end gap-2.5">
                {simple && view === "home" && (
                  <Link
                    data-testid="header-all-lessons"
                    href={browseHref}
                    className="flex min-h-12 items-center rounded-full border border-white/40 px-5 text-[16px] font-bold text-white hover:bg-white/12"
                  >
                    {HOME_COPY.allLessons[lang]}
                  </Link>
                )}
                {learner ? (
                  <form action={signOutOfLessons.bind(null, lang)} className="flex min-w-0 flex-wrap items-center gap-3" data-testid="lessons-account">
                    <span className="text-[16px] text-harbor-header-muted">{fill(LIBRARY_COPY.signedInAs[lang], { name: learner.displayName })}</span>
                    <button
                      type="submit"
                      className="flex min-h-12 cursor-pointer items-center rounded-full border border-white/40 bg-transparent px-5 text-[16px] font-bold text-white hover:bg-white/12"
                    >
                      {LIBRARY_COPY.signOut[lang]}
                    </button>
                  </form>
                ) : (
                  <Link
                    href={signInHref}
                    data-testid="lessons-sign-in"
                    className="flex min-h-12 items-center rounded-full bg-white px-5 text-[16px] font-bold text-harbor-navy hover:bg-[#e4ecf7]"
                  >
                    {LIBRARY_COPY.signIn[lang]}
                  </Link>
                )}
                <ListenButton lang={lang} text={spoken}>
                  <Volume2 size={20} aria-hidden />
                  {LIBRARY_COPY.listen[lang]}
                </ListenButton>
                <Link
                  href={libraryHref(lang === "es" ? "en" : "es", skill, queryText, teacher, pathway?.key, view === "browse")}
                  lang={lang === "es" ? "en" : "es"}
                  className="flex min-h-12 items-center rounded-full border border-white/40 px-5 text-[16px] font-bold text-white hover:bg-white/12"
                >
                  {LIBRARY_COPY.otherLang[lang]}
                </Link>
              </div>
            </div>
            {!simple && <div className="flex max-w-[780px] flex-col gap-[18px]">
              <Ask className="m-0 text-[clamp(30px,4.4vw,46px)] leading-[1.1] font-extrabold tracking-[-0.01em] text-balance">
                {LIBRARY_COPY.ask[lang]}
              </Ask>
              <form
                action="/lessons"
                method="get"
                role="search"
                className="flex items-center gap-2.5 rounded-xl bg-white py-1.5 pr-1.5 pl-[18px]"
              >
                {lang === "es" && <input type="hidden" name="lang" value="es" />}
                {skill && <input type="hidden" name="skill" value={skill} />}
                {teacher && <input type="hidden" name="teacher" value="1" />}
                <Search size={22} className="shrink-0 text-harbor-muted-3" aria-hidden />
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
                  className="min-h-12 min-w-0 flex-1 border-none bg-transparent text-[19px] text-harbor-ink placeholder:text-harbor-muted-3"
                />
                <button
                  type="submit"
                  className="min-h-12 shrink-0 cursor-pointer rounded-lg bg-harbor-navy px-6 text-[17px] font-bold text-white hover:bg-harbor-deep"
                >
                  {LIBRARY_COPY.searchButton[lang]}
                </button>
              </form>
            </div>}
          </div>
        </header>

        <main className={`mx-auto flex w-full max-w-[1120px] flex-1 flex-col gap-12 px-5 pb-14 ${simple ? "pt-12" : view === "home" ? "-mt-24" : "pt-6"}`}>
          {simple && view === "home" && <LessonsHome lang={lang} lessons={homeLessons} browseHref={browseHref} lead={trackCard ?? undefined} />}
          {simple && view === "browse" && <LessonsBrowse lang={lang} lessons={homeLessons} />}

          {teacher && view === "home" && !showTrack && (
            <section aria-labelledby="start-with-heading" data-testid="start-with" className="flex flex-col gap-4 rounded-2xl bg-white p-7 shadow-[0_18px_40px_-24px_rgba(0,0,0,0.4)] sm:p-9">
              <div>
                <h2 id="start-with-heading" className="m-0 text-[clamp(27px,3.4vw,34px)] leading-tight font-extrabold">{LIBRARY_COPY.startWith[lang]}</h2>
                <p className="mt-2 mb-0 text-lg text-harbor-muted">{LIBRARY_COPY.startWithNote[lang]}</p>
              </div>
              <LibraryLessonList lang={lang} rows={startWith.map((l) => row(l, false))} numbered />
            </section>
          )}
          {teacher && view === "home" && trackCard}

          {teacher && view === "home" && (
            <section className="border-b border-harbor-muted-3/25 pb-5">
              <Link data-testid="confidence-collection" className="inline-flex min-h-12 items-center text-2xl font-bold underline" href={`/lessons/confidence?lang=${lang}&teacher=1`}>
                {CONFIDENCE_TITLE[lang]} →
              </Link>
              <p className="mt-2 text-lg">{LIBRARY_VIEW_COPY.collectionNote[lang]}</p>
            </section>
          )}
          {teacher && view === "home" && tracks.length > 0 && (
            <section aria-labelledby="pathways-heading" data-testid="lesson-pathways" className="flex flex-col gap-[18px]">
              <h2 id="pathways-heading" className="m-0 text-[26px] font-extrabold">{LIBRARY_COPY.moreTracks[lang]}</h2>
              <ul className="m-0 grid list-none grid-cols-[repeat(auto-fill,minmax(min(100%,300px),1fr))] gap-4 p-0">
                {tracks.map(p => (
                  <li key={p.key} className="flex">
                    <Link
                      data-testid={`pathway-${p.key}`}
                      href={libraryHref(lang, null, "", teacher, p.key)}
                      className="flex min-w-0 flex-1 flex-col gap-2 rounded-[14px] border border-harbor-sand bg-white p-6 text-harbor-ink hover:border-harbor-sand-strong hover:shadow-[0_4px_12px_-6px_rgba(0,0,0,0.18)]"
                    >
                      <h3 className="m-0 text-[21px] leading-tight font-extrabold text-balance">{p.title[lang]}</h3>
                      <p className="m-0 text-base leading-normal text-harbor-muted">{p.summary[lang]}</p>
                      <span className="mt-auto pt-2">
                        <TopicProgress lang={lang} lessonKeys={p.taskKeys} solid="#1d6b3f" size="row" />
                      </span>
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
                <TopicProgress lang={lang} lessonKeys={pathwayLessons.map(l => l.taskKey)} solid="#1f5fae" size="hero" />
              </header>
              <LibraryLessonList lang={lang} rows={pathwayLessons.map(l => row(l, false))} numbered />
            </section>
          )}

          {teacher && view === "home" && (
            <section aria-labelledby="topics-heading" className="flex flex-col gap-[18px]">
              <h2 id="topics-heading" className="m-0 text-[26px] font-extrabold">
                {LIBRARY_COPY.chooseTopic[lang]}
              </h2>
              <ul className="m-0 grid list-none grid-cols-[repeat(auto-fill,minmax(min(100%,300px),1fr))] gap-3.5 p-0">
                {tags.map((t) => {
                  return (
                    <li key={t} className="flex">
                      <Link
                        href={libraryHref(lang, t, "", teacher)}
                        data-testid={`skill-filter-${t}`}
                        className="flex min-w-0 flex-1 items-center gap-4 rounded-xl border border-harbor-sand bg-white p-4 text-harbor-ink no-underline hover:border-harbor-sand-strong hover:shadow-[0_4px_12px_-6px_rgba(0,0,0,0.18)]"
                      >
                        <TopicScreen skill={t} />
                        <span className="flex min-w-0 flex-col gap-0.5">
                          <span className="text-[18px] leading-tight font-bold text-balance">{SKILL_LABELS[t][lang]}</span>
                          <TopicProgress lang={lang} lessonKeys={inSkill(t).map((l) => l.taskKey)} solid="#1d6b3f" size="row" />
                        </span>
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
                    href={teacher ? homeHref : browseHref}
                    className="flex min-h-15 items-center rounded-full bg-harbor-navy px-[30px] text-[19px] font-extrabold text-white"
                  >
                    {teacher ? LIBRARY_COPY.seeTopics[lang] : HOME_COPY.allLessons[lang]}
                  </Link>
                </div>
              )}
            </div>
          )}

          <footer className="flex flex-wrap items-center gap-3.5 border-t border-harbor-sand pt-5 text-[16px] leading-normal text-harbor-muted-2">
            <span className="flex-[1_1_260px]">{LIBRARY_COPY.footer[lang]}</span>
            {learner && learner.role !== "teacher" && (
              <form action="/start/choose" method="post">
                <input type="hidden" name="to" value="story" />
                <input type="hidden" name="lang" value={lang} />
                <button type="submit" className="flex min-h-11 cursor-pointer items-center bg-transparent p-0 font-bold text-[#1d4f91] hover:text-harbor-ink">
                  {LIBRARY_COPY.toStory[lang]}
                </button>
              </form>
            )}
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
