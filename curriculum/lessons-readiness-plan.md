# Lessons readiness plan

**Written:** 2026-11-29, from the lesson assessment done that day: browser walk-through at 1366×768 plus a code review of all 17 lessons.
**Goal:** get a small set of lessons solid enough for an advisor-supported pilot, run it with the [Lessons pilot protocol](lessons-pilot.md), then rebuild the rest one at a time.
**Pace:** one piece per PR, with owner sign-off before the next, the same way the Story acts are done.

## Where things stand

The desktop, Job Card and corrections are good. The lessons behind them mostly aren't ready yet:

- **Seven lessons run the thin "Everyday digital confidence" practice instead of the full task.** These are mail-reply, mail-attach, files, schedule, calendar, spreadsheet and coursework (`BrowserClient.tsx:641`). Calendar has no calendar. Files is a plain table that names the file for you. Their teacher guides and quick checks still describe the full Story versions.
- **The quick check never appears in 9 of 17 lessons.** Where it does appear, the correct answer is listed first in 58 of 61 questions.
- **Grading rejects good answers and accepts weak ones.** For example, "I'm too sick to work today" is rejected, and "ok" passes as a reply.
- **Several briefings give away the answer:** phishing, schedule, calendar, budget sheet.
- **W-4, job application, job posting and résumé use a pretend person.** The director and advisors asked for students to work as themselves, with sample SSN and address available.
- **Advisors see only finish counts.** Nothing a student writes is saved, and the guides don't say what a student should be able to show at the end.

The full findings are in the 2026-11-29 assessment (session notes). Each item below names the evidence it fixes.

## Decisions

Marlana makes these decisions (the director delegated them). All seven were decided on 2026-11-29.

| # | Decision | Recommendation (status) |
|---|---|---|
| D1 | Pilot set | **Five lessons:** Sign in with a text code, Spot a phishing email, Reply to short work emails, Report an absence, W-4. Everything else stays out of the pilot. **Decided.** |
| D2 | The seven thin lessons | **Hide them from the student library now** (keep them in teacher view, marked "in progress"). Rebuild one at a time in Phase 3. For each, choose then whether to bring back the full task or deepen the thin version. **Decided.** Email reply is in the pilot set and stays visible; the other six are hidden. |
| D3 | W-4 "as yourself" | **Two parts.** *Your form:* the student's real name; real or sample address (their choice); the sample SSN always pre-filled and locked; filing status explained in plain words but not graded; then print. *Practice case* (optional, for advisors): the current Robin decision round, to check understanding. Don't give tax advice; point to HR or VITA. **Decided.** |
| D4 | Real Google logos and addresses (accounts.google.com, drive.google.com) | **Keep them.** The real look and addresses match what students will see at work. **Decided.** |
| D5 | Default workplace for new and rebuilt lessons | **Restaurant, kitchen and front-of-house first,** then cleaning, retail and home care. No office-only scenarios for core lessons. **Decided.** |
| D6 | Work authorization question on the job application | **Leave it out of the lesson.** Add a short advisor note on how to handle it one-on-one. **Decided.** |
| D7 | Pilot dates and facilitators | Round A: 1–2 advisors, 4–6 students, one-on-one. Round B: one level-3 class sample. Dates below are proposals. **Decided:** Round A the week of Dec 14, Round B in January. |

## Phase 1: Fix the five pilot lessons

Only the pilot set. Each line is one PR. Size: S = under a day, M = 1–2 days, L = 3+ days.

| # | Work | Fixes | Size | Done when |
|---|---|---|---|---|
| 1.1 | **W-4 bugs.** Stop moving focus to the signature when Step 3 becomes valid (`OnboardingFormsTask.tsx:181-192`). Stop the page jumping under the mouse after a filing status is chosen. Accept the date the student actually writes (any real date, today included), not only 10/01/2026. Strip a trailing period from the signature. | Typing "none" split across two boxes. Today's date rejected. Status click moved the page. | S | Typing `$0.00` or `none` stays in Step 3. Today's date passes. Tested at 1366×768. |
| 1.2 | **W-4 as yourself (D3).** Sample-info card with sample SSN `000-00-0000` and a sample address. Locked SSN box in Step 1. Student's own name. Ungraded filing status with plain explanations. **Print** with "Practice: not for filing". Robin becomes the optional practice case. | Pretend-person framing. No print, which the director asked for. | L | A student can finish as themselves, never types a real SSN, and can print the form. The track wording ("You got the job") matches. |
| 1.3 | **Email reply grading.** Accept early arrival ("I'll be there at 9:45") and "on the shelf, not on the floor". For "ok", "asdf" and other near-empty replies, give one gentle Job Card reminder (answer, greeting, your name), then accept. Put the cursor in the message box on Reply. Replace "Inspect the result in the app…" with one plain line. Keep answered emails in the inbox. | False rejections. "ok" passing silently. Hard Job Card wording. | M | Every example above has a test in `task-grading.test.ts`, both languages. |
| 1.4 | **Absence grading.** Accept "too sick to work", "miss my shift", "need the day off", "cover my shift" and their Spanish equivalents. Show the full-sentence starter only after a miss. | False rejections. A one-click answer. | S | Tests cover each phrase in EN and ES. |
| 1.5 | **Phishing.** Take the answer out of the intro. Put the fake email in a varied position, not first. Replace "Shift Lead" with a team-member role, and fix the Spanish. Keep "Reportar" (not "Denunciar", which also means a police report). | Answer given away. English left in the Spanish text. | S | A student has to compare sender addresses to find it. |
| 1.6 | **Quick check.** Show it in every pilot lesson, including the thin version and lessons with follow-up rounds. Shuffle choices with a fixed seed. Replace joke wrong answers in the five pilot lessons with real mistakes. Show "Lesson complete" only after the check is answered or skipped. | Check unreachable. 58/61 answers listed first. Finish card shown before the check. | M | The check appears and is answered in all five lessons in the e2e suite. The correct answer's position varies. |
| 1.7 | **Library.** Student view shows only lessons marked ready (D2). The track's **Start** goes to the first step and doesn't skip past unbuilt steps. Fix the time estimates for the five pilot lessons after timing them yourself. | Unready lessons in front of students. Start skipping to step 3. W-4 "10 min" took 3. | S | `/lessons` shows the five pilot lessons. Others appear only with `?teacher=1`. |
| 1.8 | **Advisor guide.** Add three fields to `TeacherGuide`: who it's for, what to know first, and "they've got it when…". Fill them in for the five pilot lessons. Show them in teacher preview. | Guides don't say fit or evidence. | S | Each pilot lesson's preview answers those three questions in both languages. |
| 1.10 | **Follow-ups found during 1.3–1.4.** Absence situation 2's Job Card line packs four actions into one sentence; split it. Decide whether the email greeting tip needs a calmer style than the orange correction box. | Found while fixing 1.3 and 1.4. | S | Each Job Card line in the five pilot lessons asks for one action. |
| 1.9 | **Dry run.** You and one advisor walk the five lessons with the protocol, no students. Fix whatever trips you up. | Protocol untested. | S | The advisor can run a session from the protocol alone. |

**Progress (2026-11-30):** all Phase 1 code is built; only the dry run (1.9) is left.

| Item | PR | Status |
|---|---|---|
| 1.1 W-4 bugs, plus this plan and the pilot protocol | #66 | Merged |
| 1.2 W-4 as your own form, print, Robin practice case; fixes the I-9 appearing after the W-4 | #73 | Merged |
| 1.3 Email reply grading, plus the calmer greeting tip (1.10) | #67 | In review |
| 1.4 Absence grading | #68 | In review |
| 1.5 Phishing giveaways ("Reportar" kept) | #69 | In review |
| 1.6 Quick check in every lesson, shuffled; card waits for it | #71 | In review |
| 1.7 Students see only ready lessons, plus the pilot home: "Start with these lessons" | #70 | In review |
| 1.8 Teacher guide: who it's for, before, "they've got it when" | #72 | In review |
| 1.9 Dry run with one advisor | none | Marlana to schedule |
| 1.10 One action per Job Card line in follow-up rounds | #74 | In review |

**Pilot home (decided 2026-11-29):** until at least three steps of the New Job track have lessons, the library home leads with the five ready lessons in suggested order instead of the track card.

**Known test gap:** 4 tests in `e2e/lesson-followups.spec.ts` (Files and Attach a file follow-ups) fail on `main` as well. Those lessons are hidden from students; fix or remove the tests when Phase 3 rebuilds them. Run lesson e2e against a production build (`E2E_PROD=1 E2E_PORT=3100`); `next dev` with several workers gives false timeouts.

`npm run check` stays green on every PR. Run `npm run test:e2e` for anything that touches the Job Card or lessons.

## Phase 2: Pilot

Follow [lessons-pilot.md](lessons-pilot.md).

- **Round A (one-on-one with advisors):** 4–6 students across both languages, including at least one computer beginner in each. 1–2 lessons per session.
- **Fix round:** anything flagged as urgent in the protocol gets fixed and rechecked with a fresh student before Round B.
- **Round B (level-3 class sample):** one lesson for the whole class, probably Sign in with a text code or Reply to short work emails. Watch 2–3 students closely.
- **Record results** in [`curriculum/lessons-pilot-log.md`](lessons-pilot-log.md): one row per student per lesson, with participant codes only. Update the ready table at the bottom of this plan.

## Phase 3: Rebuild the rest, one at a time

The order follows the featured "Starting a New Job" track, then the most widely useful skills. Each item gets its own small plan before work starts.

| # | Lesson | What would make it worth a student's time |
|---|---|---|
| 3.1 | Track step 1: Read the welcome email | A real first-day email (address, start time, what to bring, who to ask for), then one reply that has to use those details. Build it from the email reply lesson. |
| 3.2 | Track step 2: New-hire information | A new-hire form completed as yourself: name, address (real or sample), phone, emergency contact. **Not the I-9.** It asks about citizenship and work status, so it needs a decision from Marlana before it becomes a lesson. |
| 3.3 | Track step 4: Direct deposit | The existing direct-deposit task, with a sample bank, routing and account number always provided. Never a real one. |
| 3.4 | Track step 5: Print your forms | Print the completed practice forms together, marked "Practice: not for filing". |
| 3.5 | Résumé | Written as yourself: your own jobs (any country, gaps OK), duties in your words, and print. Sam stays beside it as a worked example. Only offer skills the student picks for themselves. |
| 3.6 | Job application | Done as yourself. An entry-level restaurant or retail job. A day-and-shift availability grid. Settle the "Either" contradiction between the task and the check. Advisor note on work authorization (D6). |
| 3.7 | Job posting | An entry-level kitchen or housekeeping posting with Required vs Preferred, shift, and physical demands. Two requirements a student might honestly not meet. Accept "responsable y puntual". |
| 3.8 | Schedule | A full week, with the appointment only on the phone. The student finds the clash, then picks between two swap options, one of which also clashes. No exact date and time typing. |
| 3.9 | Calendar | A real week grid with two possible workdays, and the meeting fits only one. Choose the time by clicking. Remove the free times printed on the page. |
| 3.10 | Files | A messy file list (draft, copy, last week, this week) where you open files to tell them apart. The typed recipient and Viewer choice in Share already work; keep them. |
| 3.11 | Attach a file | File names that don't give the answer away, so you have to open the file to see the date. Turn the follow-up rounds back on. Rewrite the guide and checks to match. |
| 3.12 | Spreadsheet | No green cells while typing; check on Send. One crossed-out slip entry (28→38). Reject "The total is not $241.50". |
| 3.13 | Appointment scheduling | Two open times, and one conflicts with the patient's note. Offer the time before booking it. Accept run-on sentences. Use usted with patients. Rename one of the two Elenas. |
| 3.14 | Due date and submit | Widen the customer-reply grader ("I apologize, we'll do better"). Show the syllabus it mentions. |
| 3.15 | Formula check and Budget sheet | Label both **Advanced (supervisor skills)**. Formula: allow normal cursor editing, and update the guide. Budget: remove the Status column so students have to compare. Drop IF syntax. |
| 3.16 | Advisor evidence | Save what the student wrote and their check answers (signed-in students only). Show them on `/teacher` next to the finish count, plus a printable "What I did" page the student can hand to an advisor. |

After each rebuild, run the lesson through the pilot protocol with at least one student in each language before marking it ready.

## Not doing now

- No new lessons outside the track until Round A is done.
- No Story mode changes as part of this plan.
- No home or unsupervised use for any lesson. That needs the separate gate in the protocol.

## Proposed timeline

These are targets to adjust, not deadlines.

| When | What |
|---|---|
| Week of Nov 30 | Decisions D1–D3 and D7. Phase 1: 1.1, 1.3, 1.4, 1.5. |
| Week of Dec 7 | Phase 1: 1.2, 1.6, 1.7, 1.8. Dry run (1.9) at the end of the week. |
| Week of Dec 14 | Round A pilot, then the fix round. |
| January (after break) | Round B level-3 class sample. Start Phase 3 with 3.1. |

## Ready table

Update this after each pilot round. "Ready" means ready for advisor-supported use, as defined in the protocol.

| Lesson | Phase 1 fixes | Round A EN | Round A ES | Round B | Ready? |
|---|---|---|---|---|---|
| Sign in with a text code | Built (see PRs) | Pending | Pending | Pending | No |
| Spot a phishing email | Built (see PRs) | Pending | Pending | Pending | No |
| Reply to short work emails | Built (see PRs) | Pending | Pending | Pending | No |
| Report an absence | Built (see PRs) | Pending | Pending | Pending | No |
| W-4 | Built (see PRs) | Pending | Pending | Pending | No |
