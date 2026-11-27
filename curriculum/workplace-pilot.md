> **Parked (Nov 27, 2026).** `/lessons` is the lesson library again, led by the
> Starting a New Job track. The two pilots below stay reachable at `/lessons/pilot`
> and `/lessons/onboarding` but are not linked from the home page. `/lessons/reference`
> redirects to `/lessons`.

# Guided workplace pilot

The new student entry at `/lessons` is an account-free workplace simulation.
`/lessons/pilot` is a direct link to the same pilot. English and Spanish are supported.

## Objective

Students practice as themselves, at their own pace, with an advisor if desired.
The first pilot is a restaurant supply order: calculate three replenishment quantities,
compose an email, review it, and print or download the work and a practice record.
Optional keyboard familiarization covers Shift, Caps Lock, spaces, correcting a typo,
and Enter/Return. It has no timer, points, fictional persona, or unlocks.

## Reference material

The previous library is preserved at `/lessons/reference`; all existing task URLs,
searches, topic/pathway links, teacher views, curriculum files and Story mode remain.
`ReferenceLibrary.tsx` retains the old library implementation. These are source material,
not the curriculum model for new lessons. No task or account data was deleted.

## Instruction and evidence

The pilot enters through the shared Desktop component, with a practice workspace that
reuses its wallpaper and the existing SheetsFrame. Browser tabs and the shelf switch
between Sheets and WorkMail. Window close/minimize keeps work in memory. The grid has
cell selection, typing, Enter/Tab/arrow navigation, and a formula bar; it supports the
stock-subtraction formulas (=C2-B2 through =C4-B4) and a displayed SUM total. This is a
bounded simulation, not a full spreadsheet engine. Mail has Compose, Inbox, Drafts,
recipient entry, Send, and a simulated Sent folder. The pilot uses the same Job Card
context with an in-memory provider and its own static rail renderer. It does not need Story progress, authentication or server actions.
Only the Job Card gives task instructions and corrections. Inventory grading is pure
and checks target minus stock. Keyboard checks assess the resulting text, not use of
specific physical keys; pasted text also passes. Email requires a nonblank subject and
body, the practice supplier address, and a learner review checkbox before simulated sending. It is not automatically graded for content,
grammar or job readiness. Support is self-reported; opening help is recorded separately.

## Privacy and classroom use

Only an optional first name is requested. All work stays in React memory and clears
on refresh, restart or navigation; the entry page states this and active work has a
browser unload warning. Print or download before leaving. Nothing is sent or uploaded.
The printed/downloaded record includes actual work, support and evidence limits.
No durable teacher reporting or real employment forms are part of this MVP.

Try a 20–30 minute session with a small group from level three classes. Observe where
students need help, whether the keyboard instructions match their computers, whether
they understand boxes versus individual supplies, and whether their printed work is
useful. Do not equate completion with independent proficiency. Review the email with
an advisor. Use the pilot observations to choose the next scenario and pacing changes.

## Beginner onboarding simulation

`/lessons` is now a small simulation chooser, with **You got the job** first and the
supply-order pilot second. `/lessons/onboarding` starts the beginner activity; the supply
order remains at `/lessons/pilot`. Keyboard familiarization remains available there.

The beginner activity opens with an inbox and a welcome email containing a portal link.
The student opens a second browser tab, saves a first name or nickname, downloads a
supplied TXT document, locates it through the native file picker, attaches it to the
portal, reviews the checklist and submits within the simulation. Only the Job Card
instructs; the portal has realistic navigation, form and attachment controls. Opening
another section, making an invalid submission or choosing the wrong file never ends the
attempt. Names accept Unicode and are not compared against an invented persona.

The downloaded document contains no identity or employment evidence. Upload reads a
small local TXT file in the browser and accepts only the exact supplied practice content
(with line-ending/outer-whitespace tolerance). No file bytes are posted or stored. Only
the validated filename remains in memory. Download-start is not treated as proof that
the learner saved a file; completion requires selecting and attaching the sample.
The result records completed actions and support, not mastery, and can be printed or
saved as text. A refresh or explicit restart clears the session.
