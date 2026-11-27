# Testing

## Manual testing: the Studio time machine

`/studio` → **Time machine**: one click sets YOUR signed-in account's
progress to the start of any level (or fresh, or everything done), clears
the device-side story flags, and opens the learner desktop. One test
account can stand at any moment in the game — no pile of accounts. Combine
with: **Replay a level** (rewind one level, keeping the rest), an
**incognito window** (simulates a brand-new device: language, bigger text,
story flags reset), and throwaway sign-ups under class code `TEST` when you
truly need two learners at once.

Every Studio preset clears server and device skill-rung state: simulated task
credit is not evidence of mastery. Saved writing and teacher feedback are retained
as review history. A preset is a progress reset, not an account-data deletion.

**Who can open it.** The time machine wipes the account's progress, so `/studio`
turns away learners in real classes and sends them to the desktop. It opens
for teacher accounts, and for class codes listed in `STUDIO_CLASS_CODES`
(comma-separated, case-insensitive, and `CODE-*` matches a prefix). Left unset,
that list is `TEST-E2E,E2E-*`, the e2e suite's own codes. Add a staff code there
in Vercel for demo accounts, and sign up under `TEST-E2E` locally.

## Automated: three layers, cheapest first

Run `npm run check` before any deploy — it's lint + typecheck + all unit
tests in a few seconds.

## 1. Content-integrity tests (the game's safety net)

`src/lib/__tests__/content-integrity.test.ts` — the most important suite in
the repo, and the one to extend every time content grows. This app's bugs
are rarely logic bugs; they're **wiring gaps**: a task added to a track but
missing its desktop button, an English-only string in Spanish mode, a level
pointing at a tab that doesn't exist. Every one of those is invisible in a
code review and fatal for a learner working alone.

The suite asserts, for every reachable task: TASK_INFO (both languages),
TASK_LOCATIONS, HANDOFF_CTA, SHIFT_MOMENT, BOOKMARK_LABEL, firstPersonSkill.
Plus: levels ↔ tracks ↔ acts stay consistent, and **no level exceeds 4
tasks** (the cognitive-load ceiling is now a failing test, not a hope).

The in-task `RIGHT_NOW_STEPS` / `RIGHT_NOW_LABEL` checks find their tasks by
globbing `src/lib/tasks/*/content.ts`, so a task added next month is covered
without editing this suite. (A guard test asserts the glob still matches
enough modules — an empty glob would otherwise pass vacuously.)

**When you add a task or level:** just run `npm test`. The failures list
exactly which wiring is missing.

## 2. Logic tests

- `progression.test.ts` — the game-loop invariant: a simulated learner
  follows the blue button from a fresh account and must visit every task
  exactly once with no dead ends. If "there is always a next job" ever
  breaks, this fails.
- `release-ladder.test.ts` — the help-fading ladder (climb, drop, 21-day decay).
- `task-forgiveness.test.ts` — pins down exactly how forgiving the Files
  rename is, that decoy sets always have exactly one target, and bilingual
  wrong-click hints.
- `task-grading.test.ts` — **every pure function that judges typed learner
  input**: the spreadsheet formula ranges, the "did the email explain the
  fix" check, the customer-reply safety check, and the meeting title/agenda
  rules. Each one pins both directions: real answers (in both languages,
  including phrasings the vocabulary wasn't seeded with) must be accepted,
  and the specific mistake the task teaches about must still be caught.
  A false rejection is the worst bug this app can ship — a learner working
  alone can't argue with a wrong "no" — so when in doubt, be lenient and
  say so in the test.
- `auth.test.ts` — the hand-rolled session cookie and PIN hashing: signature
  round-trip, tampered/forged/malformed tokens rejected, PINs salted so two
  learners choosing 1234 don't collide.

## 3. End-to-end (Playwright)

`e2e/first-session.spec.ts` drives a real browser through the real app:
sign-up → welcome choice → walkthrough clicks → level-up celebration →
Mail. Plus: choosing Español on the login page survives sign-in AND reload.

- One-time setup: `npx playwright install chromium`
- Run: `npm run test:e2e` (starts the dev server itself; needs
  `DATABASE_URL` in `.env`)
- Every run signs up a fresh learner under class code `TEST-E2E`, so it
  never touches real progress. Occasionally clear that class code's rows
  from the DB if you care about tidiness.
- On failure it saves a trace: `npx playwright show-trace <path>` replays
  the whole session frame by frame. CI uploads the report *and* the traces
  as the `playwright-report` artifact.
- **CI runs against a production build, not `next dev`.** The workflow builds
  once (`npx next build`) and sets `E2E_PROD=1`, so Playwright starts
  `next start`. Under `next dev` every page compiles on its first request,
  and on a shared runner that stalled navigations past their timeout: a
  different test failed on `waitForURL` each run. CI also retries a failed
  test once (a dropped connection to the hosted test database); a pass on
  retry still shows as *flaky* in the report, so look at those too.
- To reproduce CI locally without stopping your dev server:
  `npx next build && E2E_PROD=1 E2E_PORT=3100 LESSON_SMOKE=1 npx playwright test`.
  `LESSON_SMOKE=1` keeps the `?smoke=1` draft lessons reachable in a
  production build. Never set it on Vercel.

### Wait for the page to be alive before clicking it (`e2e/interactive.ts`)

Every page here is server-rendered, so its buttons are painted — and, to
Playwright's actionability checks, perfectly clickable — a beat before React
attaches their handlers. A click in that window is dropped in silence: the
click "succeeds", nothing happens, and the test fails much later on a screen
that was never coming. That is exactly how `route-resume` and `act-v-picker`
went red on CI while passing on a fast laptop; the trace showed no server
action at all after the click.

So `MarkHydrated` (root layout) sets `data-hydrated` on `<html>` from an
effect — which runs on the commit that attaches the handlers — and tests wait
for it:

- `await waitForInteractive(page)` after every `page.goto` / `page.reload`
  that a click follows. It is instant once the page is live, so use it freely.
- `await clickIntoPage(page, () => button.click())` for a click that loads a
  whole new document — a **Studio jump**, which navigates with
  `window.location.assign` on purpose (see `jump-to-preset.ts`). A plain wait
  would be answered by the page being left behind; this one drops the flag
  first, so only the new page's own hydration can satisfy it.
- Not for clicks that stay in the app (signing in, opening a task): those
  re-render client-side and are interactive as soon as they paint.

### The e2e database (set up once)

The suite needs a database of its own, and CI applies the schema to it before
every run. This is not optional tidiness — it is the fix for a real outage of
the suite. The `role` column was added to `schema.ts` on 2026-09-05 and never
pushed to the e2e database; the first full CI run of the browser suite failed
**all 30 tests** on `column "role" does not exist`, months later, because
`findLearner` selects every column the schema declares. There are no migration
artifacts in this repo, so a database only has what someone last pushed to it.

One-time setup:

1. In Neon, create a database named **`workplace_e2e`** (a new branch is fine,
   but the *database* name is what matters). Do not reuse the production
   database, and do not keep Neon's default `neondb` name — the workflow
   refuses to run unless the name contains `e2e` or `test`, because the step
   that applies the schema can drop columns.
2. Add two repository secrets under **Settings → Secrets and variables →
   Actions**:
   - `E2E_DATABASE_URL` — the connection string for that database.
   - `E2E_SESSION_SECRET` — any random string. Generate one with
     `node -e "console.log(require('crypto').randomBytes(32).toString('base64url'))"`.
3. That is all. `.github/workflows/e2e.yml` runs `drizzle-kit push` against it
   before the tests, so the database can never drift behind the branch again.

The workflow deliberately does **not** read `secrets.DATABASE_URL`. Since it
applies schema changes, a separate secret makes pointing it at production a
deliberate act rather than a typo.

To run the suite locally against that same database:
`DATABASE_URL="<E2E_DATABASE_URL>" SESSION_SECRET=anything npm run test:e2e`,
or put both in `.env.local` (see `.env.example`) and run `npm run db:push`
first.

## What to test when adding a new task (the recipe)

1. Wire the content → `npm test` tells you what's missing (layer 1 is
   automatic).
2. If the task has its own pass/fail logic (a rename rule, a correct-option
   check), put that rule in the task's `content.ts` as a pure function and
   add a block to `task-grading.test.ts`. Write the accept cases first, and
   include at least one good answer phrased in words you did *not* put in the
   rule, plus its Spanish equivalent — that is the case that catches a
   too-narrow allowlist before a learner does.
3. Extend the e2e golden path only when a task joins the main Level 0–1
   flow. Add `data-testid` attributes for anything the test must click
   (see `bookmark-*` in `BrowserClient.tsx`) rather than matching on copy,
   so rewording never breaks tests.

## Rules that keep tests possible

- Shared logic takes `now` as a parameter (see `release-ladder.ts`) — never
  `Date.now()` inside the function.
- Task pass/fail rules live in `src/lib/tasks/*/content.ts` (pure, no
  React), not inside components.
- All learner-facing copy is `Localized` (`{ en, es }`) — the integrity
  suite enforces both halves are present.

## First-release regression coverage

`course-routes.test.ts` exercises each selected route, switching, boundaries, and absence of skipped-task credit. `release-redesign.test.ts` covers English/Spanish objective facts and plausible rejections. `writing-actions.test.ts` checks authenticated learner-only retrieval and failure propagation. Browser tests cover the route chooser across reload, direct office presets, portfolio restoration and copying, and a failed writing save followed by reload and retry.

The Playwright config loads local Next environment files for its database-backed teacher tests. Use the configured test cohort; never point tests at learners' accounts. Generated browser reports are ignored by lint.

Automated tests do not demonstrate learner transfer. Track the remaining observed bilingual opening and route sessions in [curriculum/launch-pilot.md](curriculum/launch-pilot.md).


The remaining-issues batch adds `decision-practice.test.ts` and `decision-practice.spec.ts`: requester authorization choices, multiple supported priorities, required review evidence, restoration of older/newer draft layouts, and identical clipboard/download summaries with denied-clipboard recovery. Browser tests also preserve previously earned review completion when no new evidence field was saved. Actual learner transfer and the full manual core coverage register remain separate, open pilot requirements.

`meeting-recovery.spec.ts` exercises EN/ES transcript access beside notes and follow-up, Help return, labeled field access, keyboard activation of transcript/return controls, in-session draft retention across alternate view order, and wrong-action recovery for the structured action list. It does not establish complete keyboard accessibility or draft restoration across reload.

`route-resume.spec.ts` earns the first office task through the UI, switches through all directions and pause with reloads in EN/ES, and checks the exact persisted completion set for that fresh test learner. It verifies return to the next office task and keyboard-selected requirement states; Studio supplies only the core setup. It does not substitute for completing every route or observing learner understanding.

`absence-writing.test.ts` covers short EN/ES absence replies, smart apostrophes, whitespace, and rejection of messages missing absence/shift context. `absence-writing.spec.ts` checks sickness-only rejection, retained text, Job Card recovery, and successful short replies in both languages. These authored cases do not establish unrestricted language understanding.

`coworker-location.test.ts` covers short EN/ES storage-location replies and unrelated/wrong-location rejections. `coworker-location.spec.ts` checks Job Card correction, retained text, and successful concise replies. Location-term recognition does not establish complete semantic or tone assessment.

## Opening email sequence

`opening-mail.test.ts` covers the three purposes, bilingual bounded response
checks, guidance reduction, and curriculum transitions. `opening-actions.test.ts`
covers session ownership, sequential saving, failure propagation, and old
completion compatibility. `opening-mail.spec.ts` covers EN/ES saving, reload,
recovery, Help, one final completion, Studio reset, and legacy progress.
Use a dedicated test database for the browser suite, including schema setup;
a test learner alone does not isolate schema changes from classroom data.


## Migrations

`npm run build` runs `scripts/migrate.mjs` first, so every deploy applies
`src/lib/db/migrations/*.sql` against that environment's `DATABASE_URL` before
the new code goes live. A failed migration fails the build, which is the point:
shipping code whose tables do not exist took the site down for every signed-in
learner on 2026-09-23, because the migration's own "apply before deploying"
comment was the only thing enforcing it.

Write migrations additive and idempotent — `CREATE TABLE IF NOT EXISTS`,
`ADD COLUMN IF NOT EXISTS`. They re-run on every build, so anything
destructive would be destructive repeatedly. Adding a table to `schema.ts`
means adding a migration for it; `drizzle-kit push` is for local iteration and
cannot be relied on in CI, where it has silently no-opped on an interactive
prompt.

`npm run db:migrate` applies them by hand against whatever `DATABASE_URL`
points at. `/api/health` enumerates `schema.ts` and returns 503 naming any
table or column the database is missing, so a drifted deploy is visible within
the 30 minutes between production-health pings rather than when a learner
hits it.


## Optional pointer practice

`e2e/pointer-practice.spec.ts` covers the bilingual welcome choice, optional
click/scroll practice, keyboard completion, corner controls, reload behavior,
draft preservation, and a Chromebook viewport with the CSS space available at
200% browser zoom. Practice is transient Job Card state; it earns no credit and
uses the existing introduction flag. No database migration is needed.

Before release, pilot with a small group of learners on actual Chromebooks:
observe whether they begin without teacher intervention, discover practice,
reach Ready using their preferred input, and recover from a misplaced click.
Try the browser's real 200% zoom and Bigger text setting. Record assistance
needed and any confusing language; do not score speed or infer mastery from
practice completion. Automated viewport checks do not replace this pilot.

## Lesson mode

- `src/lib/__tests__/lessons.test.ts`: every reachable task seeds as the next job and has a
  tab to open on, and nothing on the lesson path imports a server action.
- `src/lib/__tests__/lessons-api.test.ts`: `/api/lessons`, attempt parsing and merging, and
  `safeReturn` (the only places sign-in may send someone next).
- `content-integrity.test.ts` → "lessons": every `lesson` block is complete and bilingual, and
  the launch set all have one.
- `e2e/lessons.spec.ts`: guided and independent runs, Practice again, Spanish, 404s, the
  library filter, teacher preview, the copied link, changing support mid-task, phone width,
  a guest finish carried into an account on sign-in, the teacher's Lessons table, and the old
  `/practice` redirects.
- `e2e/lessons-smoke.spec.ts`: all 51 reachable tasks open as lessons with no console errors.
  A new task is covered automatically.

## Lesson library discovery

`lesson-library.test.ts` covers any-word, accent-insensitive search in both languages,
synonyms, quick searches, combined skill filters, topic looks, and validated library
return URLs. `lesson-library.spec.ts` covers topic tiles, search with and without
JavaScript, empty results, language changes, teacher links (`?teacher=1` only), repeat
practice, done badges after a finish, returning to filtered results, and
phone/Chromebook widths for every view.
The lesson suite also checks that sign-in preserves library context and shared student
links omit it. Run these with `e2e/lessons.spec.ts` and `e2e/lessons-smoke.spec.ts`.

## Beginner ESOL audit regressions

`e2e/lesson-audit-regressions.spec.ts` checks English and Spanish at 683×384
(200% Chromebook equivalent), 911×512 (150%), and phone width. The Job Card
and app must occupy separate areas; Show me must reveal the password field;
the selected text message and code field must remain readable together on
narrow screens. Calendar tests cover both support modes, a first attempt
without suggested times, wrong-day recovery, the sent-message recap, and
clearing drafts/help state on Practice again. Preview mode prevents saving
these regression attempts to an account.

The lesson Start button stays disabled until its own client component is
interactive. Library tests also wait for document hydration before acting.
Viewport simulation does not replace actual browser zoom, screen-reader,
read-aloud, or learner testing on Chromebooks.

## Compact lesson workspace

`e2e/lesson-workspace.spec.ts` checks English and Spanish reference details inside
one Job Card panel, optional explanation disclosure, a full-width email reader,
return to the inbox without losing a draft, and one W-4 reference source. Layout
checks cover desktop, zoom-equivalent Chromebook, and phone viewports and save
screenshots. These checks do not replace real browser zoom or learner testing.

## Everyday digital confidence collection

`confidence.test.ts` checks launch wiring, bilingual teaching metadata, validated scenario links, sign-in return preservation, and bounded decision rules (including old codes/deadlines, wrong versions, permissions, swapped sheet rows, and incomplete meeting openings).

`e2e/confidence.spec.ts` runs the 16 new examples in both languages: wrong-attempt recovery, native shared picker/grid/phone interactions, review, result checking, completion, and restart. It also checks the collection, print exclusion of teacher notes, observation sheet, scenario switching, shared links, and invalid scenarios. These use teacher preview and do not create database accounts.

Run `npm run check`, then `npx playwright test e2e/confidence.spec.ts` and the existing lesson/materials/workspace regression suites. The full login/teacher suite still requires a dedicated test database, as above. Actual Chromebook zoom, read-aloud usability, printed-page review, and learner observations remain separate requirements; see `curriculum/everyday-digital-confidence.md`.

## Independent attempts in lessons

`practice-email.test.ts` checks complete fictional email matching (case and outer whitespace are forgiven) and rejects another scenario's address. `lesson-independence.spec.ts` checks EN/ES blank email entry in all three account-code scenarios, retained passwords on rejection, delayed message-choice feedback, and classroom restart. `confidence.spec.ts` checks fresh-scenario restart and explicit spreadsheet cell selection. Run these with the guest-only lesson suite (`--grep-invert saving`) and lesson audit regressions; account-saving tests still require the dedicated database.

See [the scaffolding review](curriculum/lesson-independence-review.md) for the scope, retained supports, and limits of the 16 published lessons.

## Lesson realism regression checks

`confidence-realism.test.ts` checks post-action snapshots, sharing scope and extra recipients, meeting duration, submission without invented deadline inputs, and sheet-row accuracy separately from the email total. `e2e/confidence.spec.ts` exercises all 24 scenarios in English and Spanish, wrong-action recovery, pending proposal status, immutable sent results, direct cell entry, and restart. The lesson workspace and calendar regression tests now use these app controls instead of the retired Review/Confirm worksheet. Legacy follow-ups remain available only for lessons outside this collection.

Run the guest-only lesson, independence, library, materials, workspace, and confidence suites with `--grep-invert saving`. The full authenticated login/teacher suite still needs the dedicated test database; local guest checks do not replace it or the Chromebook/learner pilot.

## Show me feedback

The lesson smoke sweep opens all 51 tasks in English and Spanish and exercises
any available Show me button, including pointer-click Hide and Escape dismissal.
`confidence.spec.ts` checks visible highlights through the shared lesson scenarios,
mail navigation, spreadsheet entry/email/results, and hidden schedule panes. The
absence follow-up checks cover the source-material highlight. Small-screen checks
remain in the confidence and lesson audit suites.

`job-card-wiring.test.ts` discovers Show me reporters across `src`, including shared
lesson components, and checks literal target IDs and step arrays. Dynamically
constructed IDs and later Story states still need browser coverage; the lesson
startup sweep is not a complete traversal of every Story branch.

## Save concurrency against local PostgreSQL

`save-events-postgres.test.ts` is opt-in. Create a throwaway local PostgreSQL
cluster and a database named `workplace_save_test`, then run
`SAVE_TEST_PG_PORT=<local-port> npx vitest run src/lib/__tests__/save-events-postgres.test.ts`.
It never reads `DATABASE_URL`; it uses `psql` against localhost and that fixed test
database. It checks additive migrations twice, concurrent lesson increments,
receipt replay, out-of-order saves, history bounds, and writing retries versus
intentional revisions (including preservation of teacher notes). The normal unit suite
skips these integration cases when the port is absent.

`e2e/lesson-save-retry.spec.ts` mocks the lesson API, so its session-failure,
delayed-lookup, lost-acknowledgement and two-tab tests need no learner database.

## Enrollment draft persistence

The enrollment statement uses the shared Story draft contract: save immediately
on this device under the learner and task, restore after reload, and clear on
explicit restart, level replay or Studio reset. Deadline/document choices and
open panels remain transient. Lesson writing remains in memory and never reads
or overwrites Story drafts.

Run `npx playwright test --config playwright.component.config.ts` for the English
and Spanish enrollment persistence checks. The browser renders the real task,
draft hook and storage with a mocked account/lesson context; it requires neither
an app server nor a database. This does not replace authenticated end-to-end tests.

`SAVE_TEST_PG_PORT=<local-port> npx vitest run src/lib/__tests__/progress-reset.test.ts`
uses the same isolated `workplace_save_test` database. It runs the real Drizzle
reset statements in a PostgreSQL transaction and injects a failure after each
mutation to check rollback. It also verifies learner/level isolation, reset skill
rungs and retained teacher feedback. Production uses Neon’s transactional
`db.batch`; the local adapter tests SQL behavior without calling the Neon service.

## Guided workplace pilot

`workplace-pilot.test.ts` checks replenishment quantities, bounded subtraction formulas,
keyboard text outcomes in both languages, and the email draft threshold. `/lessons` and
`/lessons/pilot` open the new pilot; older catalog tests start at `/lessons/reference`.

Run `npm run check` and the guest lesson, library, pathways and workspace browser suites
with `--grep-invert saving`. Verify the pilot in EN/ES: keyboard corrections; cell
selection, Enter, Tab, formula bar; incorrect quantities; mail recipient and blank draft
checks; tab/folder switching without draft loss; review, simulated Sent, window restore,
download and print. Check narrow screens and refresh/restart privacy. The record states
that text outcomes and checked quantities do not establish independent proficiency.

`onboarding-pilot.test.ts` verifies Unicode names, the actual downloadable EN/ES files,
content-based file validation, size/type rejection, and localized instructions. For the
onboarding UI, check blank-name recovery, a premature submit, a renamed valid sample,
a misleading filename with wrong content, canceling file selection, attachment removal,
review, printing, and restarting in Spanish. Native file-picker layout varies by OS.
