# First-release learner pilot and launch gate

Status: **not yet observed with learners**. Software verification is not a substitute for these sessions. Reserve the final week for observation and fixes; freeze new features at its start. No new levels before launch.

This page covers Story mode. Lessons (`/lessons`) have their own [Lessons pilot protocol](lessons-pilot.md) and [readiness plan](lessons-readiness-plan.md).

Start with the [round 1 facilitator guide](pilot-round-1.md): four initial participant slots, a bilingual opening script, observation labels, and fresh examples. All observation boxes below remain pending until sessions happen.

## Week 1: opening experience

Recruit beginners and confident computer users, with English and Spanish coverage. Observe short independent sessions through Acts I–II. Split the sequence across participants rather than asking everyone to finish the course. For every task, record a valid answer, a plausible wrong answer, Help use, keyboard access, leaving, returning, and whether a facilitator intervened. Preserve useful beginner repetition; remove an acknowledgment only when it adds no new decision.

Use the [task-by-language coverage register](pilot-coverage.csv) for separate technical and learner evidence. Existing suite coverage does not automatically close a manual observation cell. Record a dated test/session reference for every status change; an unchecked task is still pending. The grouped checklist below is a summary:

- [ ] tour
- [ ] mail-reply / mail-attach
- [ ] schedule
- [ ] timeclock / paystub / shift-review
- [ ] mail-etiquette / call-out-sick
- [ ] incident / handbook / account-recovery
- [ ] calendar / files / mail-send-link
- [ ] spreadsheet / make-a-copy / status-report
- [ ] triage / route selection / pause / reload

For each row retain separate EN and ES notes. Do not silently count an English-only observation as bilingual coverage.

## Week 3: directions and transfer

Use Studio’s “After Act II” preset to test choices and route switching. Use later-level presets for late tasks. Studio deliberately creates test progress: those awards are not evidence that the participant demonstrated the preceding skills.

- [ ] Stay and lead (III–IV), including its ending and a route change.
- [ ] Healthcare (V B), including source access without college or management tasks.
- [ ] Office (VI–VII), including hiring carry-forward, forms, calendar, call recovery, slides, changed meeting assignment, report, and portfolio.
- [ ] College (V A), including document selection and deadline lookup.
- [ ] Stop for now; reload; resume another route without lost or invented credit.
- [ ] Save failure; retry after reload; restored writing and accurate shared summary.
- [ ] Day 10 upload (Wave 4) on a small Chromebook (911×512): the Job Card covers the top of the picker preview, where the week is printed. Record whether the learner shrinks or moves the card on their own (the Welcome tour teaches this on Day 0), asks for help, or picks by file name alone. If most get stuck, add a one-time Job Card reminder the first time the card covers a picker.

After selected activities, provide a new fictional example with different facts and ask the learner to explain their choice. Do not coach until recording the unaided attempt. Observe whether they compare references or click until something passes, and whether a starter helps expression or replaces thinking.

## Observation record

| Participant code | Language | Computer familiarity | Task | Intervention needed | Choice and explanation | Starter use | Repetitive/confusing/useful/easy | Blocker and recheck |
|---|---|---|---|---|---|---|---|---|
| Pending | | | | | | | | |

Avoid storing participant names or real workplace/patient details in notes. Treat findings as qualitative evidence. Do not report a dropout percentage from a small pilot.

## Release acceptance

- [ ] Every route finishes without a dead end or mandatory teacher intervention.
- [ ] Switching and reload preserve actual credit; skipped tasks get none.
- [ ] Wrong actions recover through the Job Card in both languages.
- [ ] Reflections, carry-forward examples, and copied summaries persist and stay accurate.
- [ ] Every recurring pilot blocker is fixed and rechecked with a fresh attempt.
- [ ] `npm run check` and the full `npm run test:e2e` pass on the release candidate.
- [ ] README, scope and sequence, and the review’s current-status note match the release.

If time is tight, defer decorative polish and extra variants. Protect route correctness, saved work, core usability, and this observation week.


See the [remaining-issues plan](remaining-issues-plan.md) for proposed fixes and the evidence needed to close each concern.

## Review-specific checks still open

These correspond to P1–P12 in the [current full review](../scratchpad/full-curriculum-review.md#remaining-concerns-decisions-and-explicit-follow-up). Check each only after recording observations, a disposition, and any required recheck. Automated completion does not close these items.

- [ ] P1 — Welcome reading, Help return, and moving/shrinking/recovering the Job Card in EN/ES.
- [ ] P2 — Payday vocabulary/numeracy load and whether the short recall wrap-up helps.
- [ ] P3 — A fresh scheduling example after each kind of comparison; especially adjacent meeting/triage tasks.
- [ ] P4 — New code/file/source examples; evidence of comparing rather than memorizing or clicking for a highlight.
- [ ] P5 — Exact valid rejected and irrelevant accepted writing; record language and starter use.
- [ ] P6 — Learner explains authorized nurse versus unauthorized coworker access; now using the verified-recipient decision; test transfer to a fresh requester example.
- [ ] P7 — Learner explains the urgency tradeoff after selecting a supported issue/reason pairing; change the facts in the fresh example.
- [ ] P8 — Review writing uses the selected profile evidence; note fairness, specificity, comfort, and draft revision.
- [ ] P9 — Learner consults the huddle/transcript, captures the changed assignment, and understands the workflow.
- [ ] P10 — Every route’s ending, pause/reload, and switching back to partial progress are understandable.
- [ ] P11 — Portfolio finish recognition, copying/pasting, and using the text download when clipboard permission is denied.
- [ ] P12 — The full core task register has separate EN/ES wrong-action, Help, keyboard, and leave/return observations.
