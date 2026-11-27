# Workplace Simulator

A practice sandbox where adult learners rehearse everyday workplace technology — reading a
supervisor's email, checking a schedule, reading a pay stub, looking something up in the
handbook — in a safe, simulated environment with no real accounts or data.

Built as a Next.js app with a light, Chromebook-flavored interface: flat surfaces, a single
accent color, generous spacing, and a persistent shelf/launcher — like the real work
Chromebook a learner would actually use, since most workplace tools live inside one browser
rather than as separate desktop apps.

## First-release implementation (September 2026)

Acts I–II are the shared core. The Job Card then offers **Stay and lead** (III–IV), **Healthcare/front desk** (V Path B), **Office/admin** (VI–VII), **College preparation** (V Path A), or **Stop here for now**. Direction is saved to the signed-in learner and can be changed at the desktop without erasing progress. Skipped tasks receive no credit. Every route ending, and **Stop here for now**, says on the Job Card what the learner finished and offers **See my summary**; another direction stays one "Change direction" link away.

The runtime contains **37 levels and 51 active tasks**; older folder numbers are editorial labels. `LEVELS` in `src/lib/tracks-content.ts` is authoritative. There are no new levels in this release. Studio can start after Act II or at a later level and seeds only that route’s prerequisites. Studio progress is simulated test setup, not learner assessment.

Saved writing is retrieved for the authenticated learner. Portfolio reflections restore after reload; the copied summary uses the selected language and describes simulated practice. Application examples carry into résumé and interview drafts for editing. Suggested work history is limited to completed simulated roles. Submission failures keep a retryable payload on the learner’s device and report through the Job Card; success is shown only after persistence succeeds. Teacher review remains optional.

Revised practice includes choosing an enrollment document, finding a syllabus deadline, identifying an appointment conflict, accepting the stated offer/start date, transferring fictional reference details into simplified forms, finding the receipted expense total and answering a coworker question, recording a changed meeting assignment, and reporting the correct sheet total and calendar commitment. Multi-person scheduling retains its comparison calendar. Video-call learners can recover by muting again.

Completion demonstrates the bounded decision and tool actions in the scenario. It does not certify employment readiness, independent transfer, legal-form competence, or writing quality. Human learner testing remains required; see [launch pilot protocol](curriculum/launch-pilot.md).

The remaining-issues implementation adds a verified chart-recipient choice, supported priority/reason choices, and a profile-evidence selection for performance reviews. Decisions are saved alongside writing; older submissions and earned completions remain valid. Review drafts can be reopened for revision. Portfolio copy and UTF-8 text download share one formatter, with clipboard failure recovery in the Job Card. See [the remaining-issues plan](curriculum/remaining-issues-plan.md) for the still-open learner checks.

## The one rule

**The Job Card is the only thing that tells a learner what to do.** Everything else — the
desktop, the browser, every task app — stays quiet and realistic. Before this rule the
product had six competing instruction surfaces; for an adult with low digital literacy that
was six voices to sort through. If you are adding a feature and it wants to tell the learner
what to do next, it reports to the Job Card instead of drawing its own banner.

See [`src/lib/job-card-context.tsx`](src/lib/job-card-context.tsx) — its header comment is the
contract. Tasks *report* (the step they're on, a wrong click, the finish); the card decides
what the learner reads.

## Getting started

```bash
npm install
vercel env pull --yes   # pulls DATABASE_URL, SESSION_SECRET, etc. into .env.local
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). To change the DB schema, edit
`src/lib/db/schema.ts` then run `npx dotenv -e .env.local -- npx drizzle-kit push`.

Run `npm run check` (lint + typecheck + unit tests, a few seconds) before any deploy.
See [TESTING.md](TESTING.md) for the full testing story, including the `/studio` time machine.

## How the screen is put together

Everything runs as **windows managed client-side on one page**, like a real desktop —
not separate route navigations — so an app can be minimized and restored with its state
intact, and the shelf can show a "running" indicator for open apps.

- `/login` — sign in with a first name, a 4-digit PIN, and a class code. No email or
  password; first-time use creates the profile.
- `/` — the only real screen after login. The server component (`page.tsx`) checks the
  session and loads real progress; `DesktopClient.tsx` renders the desktop and hosts the
  providers. `/browser`, `/pdf-reader`, and `/mail` are redirect shims to `/` for old links.
- `/studio` — instructor/dev tools, including the time machine. Teachers and listed class codes only (see TESTING.md).
- `/summary` — the learner's summary, opened from the Job Card's **See my summary** at every
  route ending and at Stop here. It lists what they can now do as first-person skills
  ("I can read a pay stub.") grouped under plain headings, with their name, class code,
  the date, and the line "Simulated workplace practice, not employment history." It can be
  copied, downloaded as a .txt, or printed. Signed-in learners only; it shows only their own
  work. Built by `src/lib/portfolio-summary.ts`, the same builder as the Office route's Recap.
- `/certificate` and `/certificate/[learnerId]` — the printable certificate is retired; both
  redirect to `/summary` on purpose (the id is ignored).

### Apps

- **Browser** (`src/app/browser/BrowserClient.tsx`) — the main workspace, with a real tab
  strip, address bar, and bookmarks bar. Most tasks are tabs here: WorkMail
  (`src/app/mail/MailClient.tsx`), Employee Portal, Handbook, Calendar, Files, Sheets, and
  the rest. Each task's UI is its own `*Task.tsx` in `src/app/browser/`.
- **PDF Reader** (`src/app/pdf-reader/PdfReaderClient.tsx`) — a real second app, since PDFs
  open natively rather than as a tab.
- `src/components/Shelf.tsx` — the persistent bottom shelf: app pins with a running dot, a
  launcher with search, and the account tray (sign-out, language, brightness). Clicking a
  pin opens / minimizes / restores, like a real taskbar.

## Where things live

| Path | What it holds |
| --- | --- |
| `src/lib/tracks-content.ts` | `LEVELS`, `TRACKS`, `ACTS`, `TASK_INFO` — the spine of the game. |
| `src/lib/desktop-content.ts` | `APP_DEFS` and `TASK_KEYS` (the task union used for progress). |
| `src/lib/tasks/<task>/content.ts` | One file per task: its copy, lessons, pickable items, and pass/fail rules. Pure, no React. |
| `src/lib/job-card-context.tsx` | The single instruction voice's state source. |
| `src/lib/progress-context.tsx` | `useProgress()` — completions, points, language, celebrations. |
| `src/lib/window-manager.tsx` | Which apps are open / minimized / active. |
| `src/lib/db/` | Neon Postgres via Drizzle: `schema.ts`, `client.ts`, `queries.ts`. |
| `src/lib/auth.ts` | Signed session cookie (HMAC) and `scrypt` PIN hashing. No auth library. |
| `src/components/task/` | Task-agnostic UI reused everywhere: `JobCard`, `HelpDrawer`, `PickerModal`, `ShowMeHighlight`. |
| `curriculum/` | Curriculum guidance for 37 runtime levels across 7 acts; older folder numbers are editorial. |

## Content and progress

Learners move through **levels**, grouped into **acts**, each level a small group of tasks
that unlock according to the shared core and selected route. All 37 runtime levels and
51 active tasks are wired in `tracks-content.ts` (Acts I–VII, including both Act V paths). See
[`curriculum/00-scope-and-sequence.md`](curriculum/00-scope-and-sequence.md) for the roadmap.

- `progress-context.tsx` holds `completedTaskKeys` client-side and seeds from the server —
  because windows never navigate away from `/`, server-fetched progress would otherwise go
  stale for the whole session. Call `markComplete(taskKey, badgeKey?)` rather than the
  `completeTask` server action directly, so the desktop, shelf, and Job Card all update.
- A level with `levelUp` copy fires the full-screen `LevelUpCelebration`; otherwise a
  completed track falls through to the smaller `TrackCelebration`. Only one modal per
  completion, level-up wins.

## Design notes

- **No task is a dead end.** Wrong actions (wrong email, Forward instead of Reply, wrong
  file) never fail a learner — they produce a short correction through the Job Card and let
  them keep trying. `task-forgiveness.test.ts` pins this down.
- **All learner-facing copy is `Localized` (`{ en, es }`).** The content-integrity suite
  fails the build if one half is missing — an English string in Spanish mode is invisible in
  review and fatal for a learner working alone.
- **No level exceeds 4 tasks.** The cognitive-load ceiling is a failing test, not a hope.
- Accounts are intentionally low-friction for a shared classroom device: first name +
  self-chosen 4-digit PIN + class code. No email, no password rules.
- Shared logic takes `now` as a parameter (see `release-ladder.ts`) rather than calling
  `Date.now()` internally, so it stays testable.

## Opening email practice

Level 1 is one scored `mail-reply` task containing three independently saved
replies: a welcome, a start-time confirmation, and a coworker's cup-location
question. Level 2 runs `schedule` then `mail-attach`. Existing task completions
remain valid; replaying Level 1 clears its saved replies. See
[curriculum/opening-email-practice.md](curriculum/opening-email-practice.md).

Before deploying this revision, apply the additive SQL in
`src/lib/db/migrations/20260923-opening-replies.sql` to the target database.
The desktop deliberately fails to load rather than treating a failed opening
progress read as a fresh account. This migration does not rewrite old progress.

## Lesson mode (every task as a classroom lesson)

`/lessons` is the Real-Life Workplace Simulator's public library of game tasks a teacher or advisor can run in class
(home at `/lessons`, one topic at `?skill=`, search at `?q=`, Spanish with `?lang=es`,
teacher preview links with `?teacher=1`). `/lessons/<taskKey>` runs one task
on the same computer as the game: `<Desktop>` (`src/components/desktop/Desktop.tsx`), the
Browser, and the Job Card, with no account needed. The hand-built `/practice` activities
retired into this; their old URLs redirect (`next.config.ts`).

- **One set of tasks, two ways in.** Story mode's `ProgressProvider` and Lesson mode's
  `LessonProgressProvider` (`src/app/lessons/`) supply the same `ProgressValue`. The lesson
  one keeps everything in memory, seeded by `seedForLesson()` so the lesson's task is the next
  job, and pins `currentTrack` to that task's track. A finish never writes game credit.
- **`useLesson()`** (`src/lib/lesson-context.tsx`) is null outside a lesson. The Job Card
  reads it for "Lesson · <title>", the support choice (Guided talks like Act I, On my own
  like Act III), and the finish buttons (Practice again, Back to lessons). The Browser keeps
  to the lesson's tabs (a task's own deep links still work). The Shelf drops sign-out and
  My tasks.
- **Lesson workspace:** one compact Job Card panel holds instructions and reference
  facts. Copyable facts stay visible in its scroll area; context-only info can be
  reopened with **Info card**. **Why this matters** expands inside the same card.
  Opened lesson emails use the available reading area, with **Back to inbox**
  preserving the draft. The W-4 uses the lesson reference facts instead of repeating
  them above the form; Story retains its own reference strip.
- **Practice again** resets the provider to the seed and bumps `progressEpoch`, which
  remounts the Browser, so every task restarts on its first step.
- **Making a lesson:** add a `lesson` block (`LessonMeta`: title, summary, skill tags from
  `src/lib/lessons/skills.ts`, minutes, teacher guide) to the task in `tasks/registry.ts`.
  `content-integrity.test.ts` checks it and names the launch set that must have one.
- **Teacher preview** (`?preview=1`) adds a teacher-only bar above the computer with the guide
  and a copy-link button; the copied link keeps `mode` and `lang`. It saves nothing.
- **Saving.** Guests keep a finish count in this browser. "Sign in to save" on the finish
  card carries it into the account (`?transfer=1`). Account attempts live in
  `practice_attempts` (`activity_id` = task key) through `/api/lessons`: support used, times
  finished, and when. Never the task's inner state. `/teacher` lists them under Lessons.
- **No server actions on the lesson path.** Tasks go through `useProgress()`;
  `lessons.test.ts` fails if a task imports `@/app/actions`.

Run `npm run check`, then `npx playwright test e2e/lessons.spec.ts e2e/lessons-smoke.spec.ts`.
The smoke sweep opens every reachable task as a lesson through the dev-only `?smoke=1` draft.

### Workplace materials for lessons

Teacher mode (`/lessons?teacher=1`) and lesson preview guides now link to seven
bilingual practice packs: work email, attachments, calendars, file handoffs,
spreadsheet entry, formula checks, and appointment scheduling. Each includes two
fictional source documents, a printable learner task with space to write,
discussion prompts, evidence notes, and a changed situation. **Print learner
handout** omits teacher notes. These are teacher-led extensions after the
computer lesson; they do not change simulator answers or award credit. See
[curriculum/lesson-materials.md](curriculum/lesson-materials.md).

### Everyday digital confidence pilot collection

`/lessons/confidence?teacher=1` groups eight existing skills for adult ESOL and beginner computer learners. Teacher mode (`?teacher=1`) adds a short classroom sequence, optional Google practice, printable learner sheets, and a separate observation form. Each task has directly linkable classroom, changed-facts (`?scenario=try`), and home (`?scenario=home`) practice. The Job Card keeps all simulator guidance and offers optional pointer practice. The three scenarios now use consistent lesson app controls; original Story grading remains separate.

Students act in the app before requesting teaching feedback from the Job Card, and recover through follow-up emails, sharing changes, and unsubmission. The workspace reuses shared picker, phone, sheet, and email-result components. Completion records remain practice counts, not mastery. Home readiness requires learner observation; see [the collection pilot guide](curriculum/everyday-digital-confidence.md).

The library home shows the featured **Starting a New Job** track (`src/lib/lessons/new-job-track.ts`; steps without a lesson show "Coming soon"), then the other tracks, then topics, with search in the header and one Start/Do again link per lesson. `/lessons/reference` redirects to `/lessons`, keeping its query. `/lessons?teacher=1` adds a clearly labeled teacher view, a **Preview student view** link that keeps language/search/topic/pathway, and per-lesson teaching-sequence links. The confidence collection appears only in teacher view; its old unqualified collection URL returns to the student library. Individual printable learner handouts and direct scenario links remain shareable. These are presentation modes, not an authentication boundary.

Tracks in `src/lib/lessons/pathways.ts` group existing lessons for online classwork, workplace communication, and getting hired. `/lessons?pathway=classwork` opens a suggested order with no locked steps. Language changes and lesson return links keep the selected pathway; progress reuses existing practice completion records.

## Guided workplace MVP (November 2026)

Two parked pilots are reachable only by direct link and are not on the library home:
`/lessons/onboarding` (a welcome email, profile name, native download/file selection, and
attaching a supplied practice document) and `/lessons/pilot` (the supply order with optional
keyboard familiarization). The supply order is meant to become part of a Restaurant & Kitchen
track, and the keyboard practice part of a Typing & Writing track. See [pilot scope and evidence limits](curriculum/workplace-pilot.md).
