"use client";

import { parseOpeningDraft } from "@/lib/storage-validation";
import { hiringMailsFor, hiringMailForTask, hiringMailForKey } from "@/lib/hiring-mail";
import ScheduleLink from "@/components/task/ScheduleLink";
import { includesScheduleUrl } from "@/lib/schedule-link";

import { useEffect, useRef, useState } from "react";
import { useProgress } from "@/lib/progress-context";
import {
  MAIL_COPY,
  MAIL_JOB_CARD_STEPS,
  bodyForTask,
  STARTERS,
  LESSONS,
  COMPOSE_LESSONS,
  FILES,
  OPENING_CLUTTER,
  emailsForTask,
  DARNELL_APRON_STAMP,
  SUBJECT_BY_TASK,
  CONFIRM_COPY,
  DONE_COPY,
  isComposeOnly,
  COMPOSE_RECIPIENT,
  CASUAL_DRAFT,
  REPLY_ALL_THREAD,
  REPLY_ALL_RECIPIENTS,
  casualDraftUntouched,
  stillSoundsCasual,
  replyAllVerdict,
  REPLY_ALL_CORRECTIONS,
  saysAttached,
  sendsLinkNotFile,
  mailEtiquetteAnswersDarnell,
  APRON_LOCATION_FACT,
  sickCallVerdict,
  SICK_CALL_CORRECTIONS,
  attachSendProblem,
  attachStarters,
  ATTACH_CORRECTIONS,
  type PlayableMailTask,
} from "@/lib/tasks/mail/content";
import { formatInboxTime, hasArrived, NIGHT_BEFORE, storyTodayForTrack } from "@/lib/story-calendar";
import { LEVELS, levelForTrack, nextTaskInTrack } from "@/lib/tracks-content";
import { activeMailTaskFor } from "@/lib/mail-active-task";
import { useSkillGuidance } from "@/lib/use-skill-guidance";
import { TASK_ICONS } from "@/lib/icons";
import HelpDrawer from "@/components/task/HelpDrawer";
import NudgeToast from "@/components/task/NudgeToast";
import PickerModal from "@/components/task/PickerModal";
import { PdfSheet } from "@/components/task/PdfSheet";
import { DOWNLOAD_PREVIEWS, type FilePreview } from "@/lib/pdf-content";
import RightNowBar from "@/components/task/RightNowBar";
import ShowMeHighlight from "@/components/task/ShowMeHighlight";
import SettingsPopover from "@/components/task/SettingsPopover";
import TaskDoneCard from "@/components/task/TaskDoneCard";
import TaskDoneActions from "@/components/task/TaskDoneActions";
import { Paperclip, Star, Inbox, Send, FileText } from "lucide-react";
import NeedAStart from "@/components/task/NeedAStart";
import MailSignature from "@/components/task/MailSignature";
import { signatureFor } from "@/lib/mail-greeting";
import { letterBody, sortInboxByTime, storyBodyFor, storyMailAfter, storyMailsUpTo, type InboxRow } from "@/lib/story-beats";
import { READ_PAUSE_TASK_KEYS } from "@/lib/tasks/registry";
import { readPauseStage } from "@/lib/read-pause";
import type { Localized, SubmissionContent } from "@/lib/task-types";
import { taskNeedsTeacherReview } from "@/lib/curriculum-catalog";
import { useWindowManager } from "@/lib/window-manager";
import { SHOW_ME_LOOK, SHOW_ME_POINTER } from "@/lib/use-show-me";
import BridgeOutCard from "@/components/task/BridgeOutCard";
import { bridgeOutCopyFor } from "@/lib/bridge-out-content";
import { CAST } from "@/lib/cast";
import {
  STARTERS as TIMECLOCK_STARTERS,
  LESSONS as TIMECLOCK_LESSONS,
  TIMECLOCK_COPY,
  RIGHT_NOW_STEPS as TIMECLOCK_STEPS,
  RIGHT_NOW_LABEL as TIMECLOCK_RIGHT_NOW_LABEL,
  clockNoteVerdict,
  CLOCK_NOTE_CORRECTIONS,
} from "@/lib/tasks/timeclock/content";
import { TIMECLOCK_MAIL_FLAG } from "@/lib/story-beats";

import { useLesson } from "@/lib/lesson-context";
import { useNarrowDocked } from "@/lib/use-docked";
import { mailDraftFor, mailDraftKey, readMailDraft, type MailDraft } from "@/lib/mail-draft";
import { FIRST_REPLY_GUIDANCE, FIRST_REPLY_EXAMPLE, OPENING_CORRECTIONS, OPENING_MESSAGES, nextOpeningIndex, openingLines, openingReplyVerdict, openingInstruction, type OpeningReply } from '@/lib/tasks/mail/opening';
import { useJobCardOptional } from '@/lib/job-card-context';
import { storage } from '@/lib/storage';
import {
  SCHEDULE_MAIL,
  UPLOAD_COPY,
  RIGHT_NOW_STEPS as UPLOAD_STEPS,
  GOAL as UPLOAD_GOAL,
  NEXT_SCHEDULE_NAME,
  NEXT_SCHEDULE_SIZE,
  SCHEDULE_DOWNLOADED_FLAG,
} from '@/lib/tasks/upload-schedule/content';

const RIGHT_NOW_LABEL: Localized<string> = { en: "Right now", es: "Ahora mismo" };

type View = "empty" | "read" | "confirm" | "compose" | "done" | "story" | "opening-sent";
type MailTask = PlayableMailTask;
/**
 * "Click <the words actually on the button>." Built from the same copy the
 * button renders, in both languages, so the card can never name a control
 * that isn't there.
 */
const clickLine = (label: Localized<string>): Localized<string> => ({
  en: `Click ${label.en}.`,
  es: `Haz clic en ${label.es}.`,
});
const BUTTON_LABEL = {
  reply: { en: MAIL_COPY.en.reply, es: MAIL_COPY.es.reply },
} as const;

/** Steps per job, for the card's progress bars. */
const STEP_COUNT: Record<MailTask, number> = {
  "mail-reply": 3,
  "mail-attach": 4,
  "mail-send-link": 2,
  "mail-etiquette": 3,
  "call-out-sick": 2,
  "reply-all": 3,
};

const ATTACH_TARGET = FILES.find((f) => f.isTarget)!;
const ATTACH_TARGET_SIZE = (() => {
  const p = DOWNLOAD_PREVIEWS[ATTACH_TARGET.key];
  return p?.kind === "pdf" ? p.doc.size : "";
})();

/** A file's first page in the attach picker, big enough to read its title and dates. */
function FilePreviewPane({ preview, name }: { preview?: FilePreview; name?: string }) {
  if (!preview) return null;
  if (preview.kind === "photo") {
    return (
      <figure className="m-0 flex w-full flex-col self-center overflow-hidden rounded bg-white">
        <div
          aria-hidden
          className="h-[240px] w-full"
          style={{ background: "linear-gradient(160deg, #9bb7c9 0%, #c9b79b 55%, #8a7a62 100%)" }}
        />
        <figcaption className="px-3 py-2 text-[13px] text-[#3c4043]">{preview.caption}</figcaption>
      </figure>
    );
  }
  return <PdfSheet doc={preview.doc} scale={0.6} stamp={preview.stamp} employeeName={name} />;
}

/** A sent message as the finish screen shows it back. */
function SentMessage({ to, subject, body, lang, attachment }: { to: string; subject: string; body: string; lang: "en" | "es"; attachment?: string }) {
  return (
    <div className="rounded-2xl border border-[#e0e3e8] bg-white px-4 py-3 text-[13px]">
      <div className="text-[#5f6368]">
        {lang === "en" ? "To" : "Para"}: <span className="text-[#1f1f1f]">{to}</span>
      </div>
      <div className="font-medium text-[#1f1f1f]">{subject}</div>
      <p className="m-0 mt-2 whitespace-pre-line text-[14px] leading-relaxed text-[#1f1f1f]">{body}</p>
      {attachment && (
        <div className="mt-2 inline-flex items-center gap-2 rounded-lg border-2 border-[#1e8e3e] bg-[#e6f4ea] px-3 py-1.5">
          <Paperclip size={14} strokeWidth={2} />
          <span className="text-[13px] font-medium">{attachment}</span>
        </div>
      )}
    </div>
  );
}

function isStoryMail(m: { key: string }): m is InboxRow {
  return "story" in m && Boolean((m as InboxRow).story) && Array.isArray((m as InboxRow).body?.en);
}

export default function MailClient({ welcomeWalkthroughActive = false }: { welcomeWalkthroughActive?: boolean }) {
  const { learnerId, openingReplies, saveOpeningReply, restartLevel, markComplete, completedTaskKeys, currentTrack, courseRoute, displayName, lang, storyFlags, setStoryFlag, bigText, setBigText } = useProgress();
  const currentLevelKey = levelForTrack(currentTrack.key).key;
  const { browserTabToken, browserTab, openApp } = useWindowManager();
  const timeclockMailActive =
    !completedTaskKeys.includes("timeclock") && storyFlags[TIMECLOCK_MAIL_FLAG] === "true";
  const nextKey = nextTaskInTrack(currentTrack, completedTaskKeys);
  const tc = TIMECLOCK_COPY[lang];
  // Fixed for this mount, not recomputed every render: markComplete() updates
  // completedTaskKeys immediately, and Mail's window stays mounted (hidden,
  // not unmounted) across desktop navigation, so a reactive lookup here would
  // yank the done screen out from under whichever job just finished. The
  // learner moves to the next mail task by explicitly reopening
  // Mail (the "Next job" button on the done screen, same as any other task) -
  // that's the `browserTabToken` bump below, mirroring PortalPage's own
  // `portalSectionToken` re-open pattern.
  const [activeMailTask, setActiveMailTask] = useState<MailTask>(() => activeMailTaskFor(completedTaskKeys, courseRoute, currentLevelKey));
  // Mail stays browsable while another job (shift notes, etc.) owns the day —
  // only coach on the card when this window *is* that job.
  const ownsJobCard = timeclockMailActive || (nextKey !== null && nextKey === activeMailTask);
  const opening = activeMailTask === 'mail-reply';
  const draftKey = `ws-opening-draft:${learnerId}`;
  const [openingIndex, setOpeningIndex] = useState(() => Math.min(nextOpeningIndex(openingReplies), 2));
  const openingMessage = OPENING_MESSAGES[openingIndex];
  const [explicitOpeningHelp, setExplicitOpeningHelp] = useState(false);
  // A Guided lesson spells out every click, so the opening's fading scaffold stays up.
  const lessonRun = useLesson();
  const hiring = lessonRun ? undefined : hiringMailForTask(nextKey);
  // The reply the Job Card's "Read reply" is waiting on, if any. Mail opens
  // on it, so "Read the reply" never lands on an empty reading pane.
  const pausedTask = lessonRun ? undefined : READ_PAUSE_TASK_KEYS.find((k) => readPauseStage(storyFlags, k) === "reading");
  const pausedReply = pausedTask ? storyMailAfter(pausedTask) : undefined;
  // Day 10's upload job starts here: Renata's email carries the file to download.
  // It is the job's own source, so a lesson shows it too.
  const uploadMailActive = nextKey === "upload-schedule";
  const showScheduleMail = uploadMailActive || (!lessonRun && completedTaskKeys.includes("upload-schedule"));
  const scheduleDownloaded = storyFlags[SCHEDULE_DOWNLOADED_FLAG] === "true";
  const setScheduleDownloaded = () => setStoryFlag(SCHEDULE_DOWNLOADED_FLAG, "true");
  const uc = UPLOAD_COPY[lang];
  const [openingSaving, setOpeningSaving] = useState(false);
  const openingInFlight = useRef(false);
  const [openingSaveError, setOpeningSaveError] = useState(false);
  // Where this job had got to before a reload or a trip to another bookmark
  // (Wave 5 F-7, F-23). Read once, when Mail opens.
  const readSavedDraft = (task: MailTask | "timeclock"): MailDraft | null =>
    lessonRun || (task === "mail-reply" && !timeclockMailActive) || completedTaskKeys.includes(task)
      ? null
      : readMailDraft(storage.getString(mailDraftKey(learnerId, task)));
  const [restored] = useState(() => readSavedDraft(timeclockMailActive ? "timeclock" : activeMailTask));
  const [step, setStep] = useState(timeclockMailActive ? 0 : restored?.step ?? 0);
  // Opened on a mail job that is already finished (Mail on Day 6 still holds
  // Day 5's sick call), Mail opens at its inbox, as a real one would. The
  // done screen is only for the moment the job is finished (Wave 5 F-22).
  const [view, setView] = useState<View>(
    pausedReply ? "story" : !timeclockMailActive && restored ? restored.view : completedTaskKeys.includes(activeMailTask) ? "empty" : opening && nextOpeningIndex(openingReplies) === 3 ? "opening-sent" : isComposeOnly(activeMailTask) ? "compose" : "empty",
  );
  const [body, setBody] = useState(() => {
    if (restored) return restored.body;
    const saved = openingReplies.find(r => r.messageId === openingMessage.id);
    if (opening && saved) return saved.response;
    const draft = parseOpeningDraft(storage.getJSON<unknown>(draftKey, null));
    return opening && draft?.messageId === openingMessage.id ? draft.response : '';
  });
  const [attached, setAttached] = useState(!timeclockMailActive && (restored?.attached ?? false));
  const [confirmPick, setConfirmPick] = useState<string | null>(timeclockMailActive ? null : restored?.confirmPick ?? null);
  const [help, setHelp] = useState(false);
  const [picker, setPicker] = useState(false);
  // The file selected in the picker's preview, before it is attached.
  const [pickerPick, setPickerPick] = useState<string | null>(null);
  const [bridgeOutEligible, setBridgeOutEligible] = useState(false);
  const [openStory, setOpenStory] = useState<InboxRow | null>(pausedReply ?? null);
  const [readStoryKeys, setReadStoryKeys] = useState<string[]>(pausedReply ? [pausedReply.key] : []);
  const [replyAudience, setReplyAudience] = useState<"dana" | "all" | null>(timeclockMailActive ? null : restored?.replyAudience ?? null);
  // The text of the last send that was refused. While the box still holds
  // exactly that, the card keeps asking for the fix instead of saying "Click
  // Send" over a correction that disagrees; and a refused send is what lets
  // "On my own" offer the sentence starters.
  // Day 3's clock note keeps its refusal too (Phase 3 N-7), as every other
  // mail job does since N-5.
  const [rejectedBody, setRejectedBody] = useState<string | null>(restored?.rejectedBody ?? null);
  const [sendMissed, setSendMissed] = useState(false);
  // The card's line changes with the refusal (off "Click Send"), and a
  // correction belongs to the line it was raised on. So it is raised on the
  // moment later, once the card is showing the new line; raised now, it would
  // attach to "Click Send" and vanish with it.
  const refuseSend = (message: { title: string; body: string }) => {
    setRejectedBody(body);
    setSendMissed(true);
    setTimeout(() => recordWrong(message), 60);
  };
  const readyToSend = Boolean(body.trim()) && body !== rejectedBody;
  const jobCard = useJobCardOptional();
  // Where keyboard focus goes after the step the learner just took. Set in the
  // click handler; the effect below moves focus once the new view is in the DOM.
  const mailRoot = useRef<HTMLDivElement>(null);
  // A restored draft opens where the learner left off: the reply box they
  // were typing in, or the button that comes next, scrolled into view.
  // A message that opens ready to write (Day 3's note to Maria, Day 5's
  // sick call) starts with the cursor in it (Wave 5 F-14).
  const pendingFocus = useRef<string | null>(
    restored?.view === "compose" || view === "compose" || timeclockMailActive
      ? "compose-body"
      : restored?.view === "read" ? "reply-button" : restored?.view === "confirm" ? "confirm-question" : null,
  );
  const focusNext = (id: string) => {
    pendingFocus.current = id;
  };
  // Mail already open when the next job starts in it ("Write to Maria" right
  // after Day 4's reply), or coming back to a message from another app: the
  // cursor goes back in the box. Only a fresh Mail did this before
  // (Phase 3 F-14). Runs before the effect below, which moves the focus.
  useEffect(() => {
    if (view === "compose") pendingFocus.current = "compose-body";
  }, [browserTabToken, view]);
  useEffect(() => {
    const id = pendingFocus.current;
    if (!id) return;
    const el = mailRoot.current?.querySelector<HTMLElement>(`[data-focus="${id}"], [data-showme="${id}"]`);
    if (!el) return;
    pendingFocus.current = null;
    // A new section (the question, the reply box) opens below the email,
    // often below the fold of the reading pane. Bring it into view too.
    el.scrollIntoView({ block: "center" });
    el.focus({ preventScroll: true });
  });
  const skillKey = timeclockMailActive ? "timeclock" : activeMailTask;
  const { nudge, dismiss, recordWrong, recordClean, recordMissed, rung, wrongCount, showMeTargetId, setShowMeTarget } =
    useSkillGuidance(skillKey);

  const [lastTabToken, setLastTabToken] = useState(browserTabToken);
  if (browserTabToken !== lastTabToken) {
    setLastTabToken(browserTabToken);
    if (timeclockMailActive) {
      // Back from checking the Time Clock: the note they started is still here.
      const draft = readSavedDraft("timeclock");
      setBody(draft?.body ?? "");
      setRejectedBody(draft?.rejectedBody ?? null);
      setShowMeTarget(null);
    } else if (!(opening && !completedTaskKeys.includes("mail-reply"))) {
      const next = activeMailTaskFor(completedTaskKeys, courseRoute, currentLevelKey);
      const draft = readSavedDraft(next);
      setActiveMailTask(next);
      setView(draft ? draft.view : completedTaskKeys.includes(next) ? "empty" : next === 'mail-reply' && nextOpeningIndex(openingReplies) === 3 ? 'opening-sent' : isComposeOnly(next) ? "compose" : "empty");
      setStep(draft?.step ?? 0);
      if (draft) setBody(draft.body);
      else if (next !== activeMailTask) setBody('');
      setAttached(draft?.attached ?? false);
      setConfirmPick(draft?.confirmPick ?? null);
      setBridgeOutEligible(false);
      setReplyAudience(draft?.replyAudience ?? null);
      // Back from another app with the refused words still in the box: the
      // card keeps asking for the fix (Phase 3 N-5).
      setRejectedBody(draft?.rejectedBody ?? null);
      setSendMissed(false);
    }
    // Already open when "Read reply" was pressed: switch to that reply.
    if (pausedReply) {
      setOpenStory(pausedReply);
      setReadStoryKeys((keys) => (keys.includes(pausedReply.key) ? keys : [...keys, pausedReply.key]));
      setView("story");
    }
  }

  const c = MAIL_COPY[lang];
  const cc = CONFIRM_COPY[lang];
  const subjectMeta = opening ? { subject: openingMessage.subject[lang], reSubject: `Re: ${openingMessage.subject[lang]}`, preview: openingMessage.body[lang] } : SUBJECT_BY_TASK[activeMailTask][lang];
  // Writing from scratch: no email to find, no Reply button to press.
  // Mail opens straight into the compose window.
  const composeOnly = isComposeOnly(activeMailTask);
  const T = (en: string, es: string) => (lang === "en" ? en : es);
  const mailDone = completedTaskKeys.includes(activeMailTask);
  // Day One's replies happen the evening before the first shift ("Your first
  // day is tomorrow"), so that evening is today: they stamp 6:02 PM, not
  // Yesterday.
  // The track, not only the level: the College door of Act V has its own dates.
  // Only while that job is really running: on Day 2, before the schedule is
  // done, Mail still holds the finished Night Before job, and dating the
  // inbox from it made Wednesday's inbox read Monday evening (Wave 5 F-12).
  const storyTodayDay = opening && !completedTaskKeys.includes("mail-reply") ? NIGHT_BEFORE : storyTodayForTrack(currentTrack.key);
  const stamp = (row: { time: string; sentOn?: number }) =>
    row.sentOn != null
      ? formatInboxTime({ sentOn: row.sentOn, clock: row.time, today: storyTodayDay, lang })
      : row.time;
  // While a Day One job is running (first time OR a replay), the inbox shows
  // the story as it stood at that moment — no future Maria mails flooding in.
  const rawInbox = sortInboxByTime(
    [
      // Story mail answers what the learner did earlier in the game. A lesson
      // has no earlier, so those rows would only be unexplained decoys.
      ...(lessonRun ? [] : hiringMailsFor(nextKey, completedTaskKeys)),
      ...(showScheduleMail ? [SCHEDULE_MAIL] : []),
      ...(lessonRun ? [] : storyMailsUpTo(mailDone ? null : activeMailTask, completedTaskKeys, storyFlags)),
      ...(opening ? OPENING_MESSAGES.slice(0, openingIndex + 1).map((message, index) => ({
        key: `opening-${message.id}`, from: message.sender.name, initials: message.sender.initials, color: message.sender.color,
        // Sent the evening before Day One, so the inbox stamps them Yesterday.
        time: message.time, sentOn: NIGHT_BEFORE, subject: message.subject, preview: message.body,
        isTarget: index === openingIndex, unread: index === openingIndex, wrongHint: undefined,
        ...(index < openingIndex ? { story: true, body: { en: openingLines(message, "en"), es: openingLines(message, "es") } } : {}),
      })) : emailsForTask(activeMailTask)),
      ...(opening ? OPENING_CLUTTER : []),
      // Nothing arrives before its story day. The job's own email always shows.
    ].filter((row) => ("isTarget" in row && row.isTarget) || hasArrived(row, storyTodayDay)),
    storyTodayDay,
  );
  // During the Welcome walkthrough the tour is doing the talking, so keep the
  // bold unread row from pulling focus. Otherwise finding it is the job.
  const inbox = welcomeWalkthroughActive ? rawInbox.filter((m) => !m.isTarget) : rawInbox;
  const unreadCount = inbox.filter((m) => {
    if ("story" in m && m.story) {
      return Boolean(m.unread) && !readStoryKeys.includes(m.key) && !(view === "story" && openStory?.key === m.key);
    }
    if (m.isTarget) {
      return Boolean(m.unread) && !mailDone && view !== "read" && view !== "confirm" && view !== "compose" && view !== "done" && view !== "opening-sent";
    }
    return Boolean(m.unread);
  }).length;

  const advance = (n: number) => setStep((s) => (s < n ? n : s));

  // The attach job's help follows the screen that is showing, so it never
  // talks about a Reply button on the page that has only Continue.
  const lessonIdx =
    activeMailTask === "mail-attach"
      ? view === "empty" || view === "story"
        ? 0
        : view === "read"
          ? 2
          : view === "confirm"
            ? 1
            : attached
            ? 4
            : 3
      : Math.min(step, 4);
  const lesson = opening ? { t: openingMessage.subject[lang], s: [
    T(`Open ${openingMessage.sender.name}'s email.`, `Abre el correo de ${openingMessage.sender.name}.`),
    T('Click Reply.', 'Haz clic en Responder.'), openingIndex === 0 ? FIRST_REPLY_GUIDANCE[lang] : openingMessage.objective[lang], ...(openingIndex === 0 ? [] : [T('Click Send.', 'Haz clic en Enviar.')]),
  ], tip: openingIndex === 0 ? FIRST_REPLY_EXAMPLE[lang] : openingMessage.starter[lang] } : COMPOSE_LESSONS[activeMailTask]?.[lang] ?? LESSONS[lang][lessonIdx];

  const openMail = () => {
    setView("read");
    advance(1);
    focusNext("reply-button");
  };
  const wrongMail = (hint?: { en: string; es: string }) =>
    recordWrong({
      title: T("Not that one.", "Ese no es."),
      body:
        opening ? T(`Look for ${openingMessage.subject.en}.`, `Busca ${openingMessage.subject.es}.`) : hint?.[lang] ??
        (activeMailTask === "mail-etiquette"
          ? T(
              "That one isn't from Darnell. Look for Extra aprons.",
              "Ese no es de Darnell. Busca Delantales de más.",
            )
          : T(
              "That one isn't from your manager. Look for the email from Maria Delgado.",
              "Ese no es de tu gerente. Busca el correo de Maria Delgado.",
            )),
    });

  const startReply = () => {
    if (activeMailTask === "mail-attach") {
      setView("confirm");
      advance(2);
      focusNext("confirm-question");
      return;
    }
    if (activeMailTask === "reply-all") {
      setReplyAudience("dana");
      setBody(CASUAL_DRAFT[lang]);
    }
    setView("compose");
    advance(2);
    focusNext("compose-body");
  };
  const wrongReplyAll = () =>
    recordWrong({
      title: T("Not Reply all.", "No es Responder a todos."),
      body: T(
        "Dana asked you, not the whole thread. Click Reply.",
        "Dana te preguntó a ti, no a todo el hilo. Haz clic en Responder.",
      ),
    });
  const wrongForward = () =>
    recordWrong({
      title: T("Not that one. That is Forward.", "Ese no es. Es Reenviar."),
      body: T("That is Forward. It sends her email to someone else. Click Reply.", "Eso es Reenviar. Manda su correo a otra persona. Haz clic en Responder."),
    });

  const wrongCompose = () =>
    recordWrong({
      title: T("Not that one. That is Compose.", "Ese no es. Es Redactar."),
      body:
        opening ? T(`Open ${openingMessage.sender.name}'s message and click Reply.`, `Abre el mensaje de ${openingMessage.sender.name} y haz clic en Responder.`) : activeMailTask === "mail-etiquette"
          ? T(
              "That is Compose. It starts a new email. Open Darnell's and click Reply.",
              "Eso es Redactar. Empieza un correo nuevo. Abre el de Darnell y haz clic en Responder.",
            )
          : T(
              "That is Compose. It starts a new email. Open Maria's and click Reply.",
              "Eso es Redactar. Empieza un correo nuevo. Abre el de Maria y haz clic en Responder.",
            ),
    });

  const finish = (badgeKey: string) => {
    const cleanRun = wrongCount === 0;
    // Rung 3 -> 4 always happens on the very next clean run (release-ladder's
    // rule is exactly one), so "currently at rung 3" IS "this completion is
    // the transition" - captured now, before recordClean() moves the rung.
    const justReachedRungFour = rung === 3;
    setView("done");
    setStep(5);
    setBridgeOutEligible(justReachedRungFour);
    if (cleanRun) {
      recordClean();
    } else {
      recordMissed();
    }
    // The later mail tasks (send-a-link, reply-all) are the ones where the
    // learner writes the whole message and the app can only check so much —
    // save the text for the teacher to read.
    const submission: SubmissionContent | undefined = taskNeedsTeacherReview(activeMailTask)
      ? { lang, fields: [{ label: subjectMeta.reSubject, value: body }] }
      : undefined;
    markComplete(activeMailTask, badgeKey, submission);
  };

  // The right answer opens the reply straight away: the question stood
  // between Reply and the reply box, so answering it is the way through.
  const pickConfirm = (option: { label: string; correct: boolean; hint?: string }) => {
    setConfirmPick(option.label);
    if (!option.correct) {
      recordWrong({ title: T("Not quite.", "No es así."), body: option.hint ?? cc.wrongReply });
      return;
    }
    setView("compose");
    advance(3);
    focusNext("attach-button");
  };

  const sendOpening = async () => {
    if (openingInFlight.current) return;
    const verdict = openingReplyVerdict(openingMessage.id, body);
    if (verdict !== 'ok') {
      refuseSend({ title: T('One short reply.', 'Una respuesta corta.'), body: OPENING_CORRECTIONS[verdict][lang] });
      return;
    }
    openingInFlight.current = true;
    dismiss();
    setHelp(false);
    setOpeningSaving(true);
    setOpeningSaveError(false);
    const reply: OpeningReply = { messageId: openingMessage.id, response: body, lang };
    storage.setJSON(draftKey, reply);
    try {
      if (!(await saveOpeningReply(reply))) throw new Error('Reply not saved');
      storage.remove(draftKey);
      dismiss();
      setShowMeTarget(null);
      setRejectedBody(null);
      setView('opening-sent');
      if (openingIndex === 2) {
        const completed = await markComplete('mail-reply', 'answer_own_words');
        if (completed) { setView('done'); setStep(5); }
      }
    } catch {
      setOpeningSaveError(true);
    } finally {
      openingInFlight.current = false;
      setOpeningSaving(false);
    }
  };
  const continueOpening = async () => {
    if (openingIndex === 2) {
      if (await markComplete('mail-reply', 'answer_own_words')) { setView('done'); setStep(5); }
      return;
    }
    setOpeningIndex(openingIndex + 1);
    setBody(''); setStep(0); setView('empty'); setOpenStory(null);
    setExplicitOpeningHelp(false); setHelp(false); setShowMeTarget(null); dismiss();
    setOpeningSaveError(false); setRejectedBody(null); setSendMissed(false);
    focusNext('maria-row');
  };

  const trySend = () => {
    if (opening) { void sendOpening(); return; }
    if (activeMailTask === "mail-attach") {
      // Checked in the order the card asks: the file first, then the line.
      const problem = attachSendProblem(body, attached);
      if (problem) {
        return refuseSend({ title: T("Not yet.", "Todavía no."), body: ATTACH_CORRECTIONS[problem][lang] });
      }
    }
    if (!body.trim())
      return recordWrong({
        title: T("Almost.", "Casi."),
        body: T("Write one short line first.", "Primero escribe una línea corta."),
      });
    if (activeMailTask === "reply-all") {
      if (replyAudience !== "dana") {
        return recordWrong({
          title: T("Not the whole thread.", "No todo el hilo."),
          body: T("Dana asked you. Reply to Dana, not everyone.", "Dana te preguntó a ti. Respóndele a Dana, no a todos."),
        });
      }
      if (casualDraftUntouched(body, lang) || stillSoundsCasual(body)) {
        return recordWrong({
          title: T("Edit the draft first.", "Edita el borrador primero."),
          body: T(
            "That draft is too casual for HQ. Keep the same yes, but say it in a more formal tone.",
            "Ese borrador es demasiado informal para HQ. Di el mismo sí, pero en un tono más formal.",
          ),
        });
      }
      const verdict = replyAllVerdict(body);
      if (verdict !== "ok" && verdict !== "empty" && verdict !== "casual") {
        return recordWrong({
          title: T("Answer Dana's ask.", "Responde lo que Dana pregunta."),
          body: REPLY_ALL_CORRECTIONS[verdict][lang],
        });
      }
      finish("choose_reply_not_reply_all");
      return;
    }
    if (activeMailTask === "mail-etiquette" && !mailEtiquetteAnswersDarnell(body)) {
      return refuseSend({
        title: T("Say where they are.", "Di dónde están."),
        body: T(
          "Darnell asked where the extra aprons are. Tell him: the storage room.",
          "Darnell preguntó dónde están los delantales de más. Dile: en el almacén.",
        ),
      });
    }
    if (activeMailTask === "call-out-sick") {
      const verdict = sickCallVerdict(body);
      if (verdict !== "ok" && verdict !== "empty") {
        return refuseSend({
          title: verdict === "no-day" ? T("Say which day.", "Di qué día.") : T("Say you can't come in.", "Di que no puedes venir."),
          body: SICK_CALL_CORRECTIONS[verdict][lang],
        });
      }
    }
    if (activeMailTask === "mail-send-link") {
      if (saysAttached(body)) {
        return recordWrong({
          title: T("Send the link, not a copy.", "Envía el enlace, no una copia."),
          body: T(
            "You shared the file already. Point Jordan at that link. An attached copy goes stale when you edit the schedule.",
            "Ya compartiste el archivo. Dirige a Jordan a ese enlace. Una copia adjunta queda vieja cuando edites el horario.",
          ),
        });
      }
      if (!sendsLinkNotFile(body) || !includesScheduleUrl(body)) {
        return recordWrong({
          title: T("Say where the file is.", "Di dónde está el archivo."),
          body: T(
            "Copy the shared schedule link and paste it into a short message to Jordan.",
            "Copia el enlace del horario compartido y pégalo en un mensaje breve para Jordan.",
          ),
        });
      }
      finish("send_a_link_not_a_file");
      return;
    }
    finish(activeMailTask === "mail-attach" ? "reply_with_attachment" : "answer_own_words");
  };

  const trySendTimeclock = () => {
    const verdict = clockNoteVerdict(body);
    if (verdict !== "ok") {
      return refuseSend({
        title: T("Almost.", "Casi."),
        body: CLOCK_NOTE_CORRECTIONS[verdict][lang],
      });
    }
    if (wrongCount === 0) recordClean();
    else recordMissed();
    markComplete("timeclock", "flag_hours_mismatch");
    storage.remove(mailDraftKey(learnerId, "timeclock"));
    setStoryFlag(TIMECLOCK_MAIL_FLAG, "false");
    setBody("");
    openApp("browser", { tab: "portal", section: "timeclock" });
  };

  const discardTimeclockMail = () => {
    storage.remove(mailDraftKey(learnerId, "timeclock"));
    setBody("");
    setStoryFlag(TIMECLOCK_MAIL_FLAG, "false");
    openApp("browser", { tab: "portal", section: "timeclock" });
  };

  const restart = () => {
    if (opening) { void restartLevel(LEVELS.find(l => l.key === 'level1')!); return; }
    setStep(0);
    setView("empty");
    setBody("");
    setAttached(false);
    setConfirmPick(null);
    setHelp(false);
    setPicker(false);
    setPickerPick(null);
    setOpenStory(null);
    setBridgeOutEligible(false);
    setReplyAudience(null);
    setRejectedBody(null);
    setSendMissed(false);
  };

  const notThisFolder = () =>
    recordWrong({
      title: T("Not there.", "No está ahí."),
      body: T("Today's mail is in Inbox.", "El correo de hoy está en Recibidos."),
    });

  // One pane at a time (the list, or one message with a way back) when the
  // window is narrow: in a lesson, or beside the docked Job Card on a small
  // screen. Three columns need about 800px; a docked window at 150% text has
  // 567, but at 1366 it has about 1000, so Mail keeps its normal layout there.
  const narrowDocked = useNarrowDocked();
  const singlePane = Boolean(lessonRun) || narrowDocked;
  // The clock-in message (Day 3) is written in the right pane whatever the
  // view is, so it counts as an open message too.
  const lessonReading = singlePane && (view !== "empty" || timeclockMailActive);

  // Keep the job's place and words on this device as the learner works
  // (an external store, so an effect). Dropped once the job is done.
  useEffect(() => {
    if (lessonRun) return;
    if (timeclockMailActive) {
      storage.setJSON(mailDraftKey(learnerId, "timeclock"), mailDraftFor({ view: "compose", step: 0, body, attached: false, confirmPick: null, replyAudience: null, rejectedBody }));
      return;
    }
    if (opening) return;
    const key = mailDraftKey(learnerId, activeMailTask);
    if (view === "done" || completedTaskKeys.includes(activeMailTask)) {
      storage.remove(key);
      return;
    }
    const draft = mailDraftFor({ view, step, body, attached, confirmPick, replyAudience, rejectedBody });
    if (draft) storage.setJSON(key, draft);
  }, [lessonRun, timeclockMailActive, opening, learnerId, activeMailTask, completedTaskKeys, view, step, body, attached, confirmPick, replyAudience, rejectedBody]);

  return (
    <div
      ref={mailRoot}
      className="flex h-full min-h-0 flex-col bg-[#f6f8fc] text-[14px] text-[#202124]"
      style={{ fontFamily: "Roboto, Arial, sans-serif" }}
    >
      {uploadMailActive && browserTab === 'mail' && (() => {
        const scheduleOpen = view === 'story' && openStory?.key === SCHEDULE_MAIL.key;
        const stepIndex = scheduleDownloaded ? 2 : scheduleOpen ? 1 : 0;
        const showMeId = scheduleDownloaded ? 'open-drive' : scheduleOpen ? 'download-attachment' : 'schedule-mail-row';
        return <RightNowBar
          taskKey="upload-schedule" stepIndex={stepIndex} steps={UPLOAD_STEPS} goal={UPLOAD_GOAL} lang={lang}
          onShowMe={() => setShowMeTarget(showMeTargetId === showMeId ? null : showMeId)}
          showMeActive={showMeTargetId === showMeId}
        />;
      })()}
      {hiring && browserTab === 'mail' && <RightNowBar
        taskKey={hiring.task} stepIndex={view === 'story' && openStory?.key === hiring.key ? 1 : 0} stepCount={2}
        instruction={{ en: `Read Anita's email: ${hiring.subject.en}.`, es: `Lee el correo de Anita: ${hiring.subject.es}.` }}
        goal={{ en: `Read Anita's email: ${hiring.subject.en}.`, es: `Lee el correo de Anita: ${hiring.subject.es}.` }}
      />}
      <div className="flex items-center gap-3 px-3 py-2">
        <div
          data-testid="mail-app-title"
          className={`flex shrink-0 items-center gap-2 px-2 ${singlePane ? "w-auto" : "w-[200px]"}`}
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-[6px] bg-[#ea4335] text-[15px] font-bold text-white">M</span>
          {/* The same name as the bookmark: "Correo" in Spanish (Wave 5 F-11). */}
          <span className="text-[22px] font-normal text-[#5f6368]">{T("Mail", "Correo")}</span>
        </div>
        <div className="flex h-12 flex-1 items-center gap-3 rounded-full bg-[#e9eef6] px-4 text-[#444746]">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" className="shrink-0">
            <path d="M15.5 14h-.79l-.28-.27A6.471 6.471 0 0 0 16 9.5 6.5 6.5 0 1 0 9.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14z" />
          </svg>
          <span className="text-[16px]">{c.searchPlaceholder}</span>
        </div>
        <SettingsPopover
          bigText={bigText}
          onToggleBigText={() => setBigText(!bigText)}
          label={T("Bigger text", "Letra más grande")}
        />
      </div>

      <div className="flex min-h-0 flex-1">
        <div className={`${singlePane ? "hidden" : "flex"} w-[200px] shrink-0 flex-col px-3 pt-1`}>
          <button
            onClick={wrongCompose}
            className="mb-4 flex h-14 items-center gap-3 rounded-2xl bg-white px-4 text-[14px] font-medium text-[#001d35] shadow-[0_1px_3px_0_rgba(60,64,67,.3),0_4px_8px_3px_rgba(60,64,67,.15)] hover:shadow-[0_1px_3px_0_rgba(60,64,67,.3),0_4px_8px_3px_rgba(60,64,67,.2)] cursor-pointer"
          >
            <span className="text-[20px] leading-none text-[#0b57d0]">✎</span>
            {c.compose}
          </button>
          {[
            { id: "inbox", label: c.inbox, icon: Inbox, onClick: undefined as (() => void) | undefined, count: unreadCount },
            { id: "starred", label: c.starred, icon: Star, onClick: notThisFolder, count: 0 },
            { id: "sent", label: c.sent, icon: Send, onClick: notThisFolder, count: 0 },
            { id: "drafts", label: c.drafts, icon: FileText, onClick: notThisFolder, count: 0 },
          ].map((item) => (
            <button
              key={item.id}
              onClick={item.onClick}
              className={`flex h-8 items-center gap-4 rounded-r-full px-3 text-[14px] cursor-pointer ${
                item.id === "inbox"
                  ? "bg-[#d3e3fd] font-medium text-[#001d35]"
                  : "font-normal text-[#444746] hover:bg-[#e8eaed]"
              }`}
            >
              <item.icon size={18} strokeWidth={2} />
              <span className="flex-1 text-left">{item.label}</span>
              {item.count > 0 ? <span className="text-[12px]">{item.count}</span> : null}
            </button>
          ))}
        </div>

        <div className="flex min-w-0 flex-1 overflow-hidden rounded-tl-2xl bg-white">
          <div data-testid="mail-inbox-list" className={`${lessonReading ? "hidden" : "flex"} ${singlePane ? "w-full" : "w-[300px] sm:w-[340px]"} shrink-0 flex-col border-r border-[#e0e3e8]`}>
            <div className="flex items-center justify-between px-4 py-3 text-[14px] font-medium text-[#1f1f1f]">
              <span>{c.inbox}</span>
              {singlePane && composeOnly ? (
                <button type="button" data-testid="mail-new-message" className="min-h-11 rounded-full bg-[#d3e3fd] px-4 font-medium text-[#001d35]" onClick={() => { setView("compose"); setHelp(false); }}>
                  {c.compose}
                </button>
              ) : <span className="text-[12px] font-normal text-[#444746]">{inbox.length}</span>}
            </div>
            <div className="flex-1 overflow-y-auto">
              {inbox.map((m) => {
                // Answered counts as opened: a replied-to email is not bold.
                const mariaOpen = view === "read" || view === "confirm" || view === "compose" || view === "done" || view === "opening-sent";
                const storyOpen = view === "story" && openStory?.key === m.key;
                const storyRead = Boolean("story" in m && m.story) && (storyOpen || readStoryKeys.includes(m.key));
                const unread = Boolean(m.unread) && !(m.isTarget && (mariaOpen || mailDone)) && !storyRead;
                const selected = (m.isTarget && (view === "read" || view === "confirm" || view === "compose")) || storyOpen;
                return (
                  <button
                    key={m.key}
                    data-showme={m.isTarget ? "maria-row" : m.key === SCHEDULE_MAIL.key ? "schedule-mail-row" : undefined}
                    onClick={() => {
                      if (isStoryMail(m)) {
                        setOpenStory(m);
                        setReadStoryKeys((keys) => (keys.includes(m.key) ? keys : [...keys, m.key]));
                        setView("story");
                        return;
                      }
                      if (m.isTarget) {
                        setOpenStory(null);
                        openMail();
                        return;
                      }
                      // During the tour's "this is your work email" look-beat,
                      // Maria's row is filtered out (nothing here is "correct"
                      // yet), so a decoy click shouldn't fire mail-task wrong
                      // coaching onto a job card that's still on tour step 1.
                      if (welcomeWalkthroughActive) return;
                      wrongMail(m.wrongHint);
                    }}
                    className={`flex w-full items-start gap-3 border-b border-[#f0f4f9] px-4 py-3 text-left cursor-pointer ${
                      selected ? "bg-[#c2e7ff]/50" : unread ? "bg-white" : "bg-white hover:bg-[#f2f6fc]"
                    }`}
                  >
                    <span
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[12px] font-medium text-white"
                      style={{ background: m.color }}
                    >
                      {m.initials}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-baseline justify-between gap-2">
                        <span className={`truncate text-[14px] ${unread ? "font-bold" : "font-medium"}`}>{m.from}</span>
                        <span className="shrink-0 text-[12px] text-[#444746]">{stamp(m)}</span>
                      </div>
                      <div className={`truncate text-[14px] ${unread ? "font-bold text-[#001d35]" : "text-[#444746]"}`}>
                        {m.subject[lang]}
                      </div>
                      <div className="truncate text-[13px] text-[#5f6368]">{m.preview[lang]}</div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className={`${singlePane && !lessonReading ? "hidden" : "flex"} min-w-0 flex-1 flex-col overflow-y-auto`}>
            {lessonReading && !timeclockMailActive && <button type="button" data-testid="mail-back-inbox" className="sticky top-0 z-10 min-h-11 shrink-0 border-b border-[#e0e3e8] bg-white px-5 py-2 text-left text-[15px] font-medium text-[#0b57d0]" onClick={() => { setView("empty"); setHelp(false); }}>
              {lang === "en" ? "Back to inbox" : "Volver a Recibidos"}
            </button>}
            {timeclockMailActive ? (
              <>
                {ownsJobCard && (
                <RightNowBar
                  taskKey="timeclock"
                  icon={TASK_ICONS.timeclock}
                  stepIndex={2}
                  stepCount={TIMECLOCK_STEPS.length}
                  // Until the note changes after a refusal, the card asks for
                  // the fix, not "Click Send" over a correction (Wave 5 F-10).
                  instruction={!readyToSend ? TIMECLOCK_STEPS[2] : MAIL_JOB_CARD_STEPS.send}
                  lang={lang}
                  rightNowLabel={TIMECLOCK_RIGHT_NOW_LABEL}
                  onShowMe={() => {
                    const id = readyToSend ? "send-button" : "compose-body";
                    setShowMeTarget(showMeTargetId === id ? null : id);
                  }}
                  showMeActive={showMeTargetId === (readyToSend ? "send-button" : "compose-body")}
                  onHelp={() => { setExplicitOpeningHelp(true); setHelp(true); }}
                />
                )}
                <div className="px-6 py-4 sm:px-8">
                  <div className="overflow-hidden rounded-2xl border border-[#e0e3e8] shadow-[0_1px_3px_rgba(60,64,67,.15)]">
                    <div className="flex items-center gap-2 border-b border-[#e0e3e8] px-4 py-2 text-[13px]">
                      <span className="w-10 shrink-0 text-[#5f6368]">{tc.to}</span>
                      <span>{CAST.maria.email}</span>
                    </div>
                    <div className="flex items-center gap-2 border-b border-[#e0e3e8] px-4 py-2 text-[13px]">
                      <span className="w-10 shrink-0 text-[#5f6368]">{tc.subjectLabel}</span>
                      <span>{tc.subject}</span>
                    </div>
                    <textarea
                      data-showme="compose-body"
                      aria-label={T("Your reply", "Tu respuesta")}
                      maxLength={opening ? 10000 : undefined}
                      disabled={openingSaving}
                      value={body}
                      onChange={(e) => setBody(e.target.value)}
                      placeholder={tc.writeHere}
                      className="min-h-[120px] w-full resize-y border-none px-4 py-3 text-[14px] leading-relaxed outline-none placeholder:text-[#767676]"
                    />
                    <div className="flex flex-wrap items-center gap-2 px-4 pb-2">
                      <NeedAStart
                        lang={lang}
                        starters={TIMECLOCK_STARTERS[lang]}
                        onPick={(s) => setBody((b) => (b ? b + " " : "") + s)}
                      />
                    </div>
                    <div className="flex flex-wrap items-center gap-1 px-3 py-2">
                      <button
                        data-showme="send-button"
                        onClick={trySendTimeclock}
                        className="inline-flex min-h-[36px] items-center rounded-full bg-[#0b57d0] px-6 text-[14px] font-medium text-white hover:bg-[#0b57d0]/90 cursor-pointer"
                      >
                        {tc.send}
                      </button>
                      <div className="flex-1" />
                      <button
                        onClick={discardTimeclockMail}
                        className="min-h-[36px] px-3 text-[13px] text-[#5f6368] hover:bg-[#f2f6fc] rounded-full cursor-pointer"
                      >
                        {tc.discard}
                      </button>
                    </div>
                  </div>
                </div>
              </>
            ) : (
              <>
            {/* Reading another email (a delivery notice, story mail) keeps the
                card on its first line: find the task's email. */}
            {(view === "empty" || view === "read" || view === "confirm" || view === "compose" || (view === "story" && (opening || (!mailDone && !composeOnly)))) && (() => {
              const stepCount = STEP_COUNT[activeMailTask];
              const needsAttach = activeMailTask === "mail-attach";
              // The compose step is really three moments in one pane, and the
              // card names whichever one the learner is actually on.
              const pickedTarget = FILES.find((f) => f.key === pickerPick)?.isTarget ?? false;
              const composeLine = needsAttach && !attached
                ? !picker
                  ? MAIL_JOB_CARD_STEPS.attach
                  : pickerPick
                    ? MAIL_JOB_CARD_STEPS.attachCheck
                    : MAIL_JOB_CARD_STEPS.attachPick
                : activeMailTask === "reply-all" && (casualDraftUntouched(body, lang) || stillSoundsCasual(body))
                  ? MAIL_JOB_CARD_STEPS.replyAllEdit
                  : !readyToSend
                    ? activeMailTask === "mail-etiquette"
                      ? MAIL_JOB_CARD_STEPS.writeEtiquette
                      : MAIL_JOB_CARD_STEPS.writeForTask[activeMailTask] ?? MAIL_JOB_CARD_STEPS.write
                    : MAIL_JOB_CARD_STEPS.send;
              const instruction =
                view === "empty" || view === "story"
                  ? MAIL_JOB_CARD_STEPS.openMail[activeMailTask]
                  : view === "read"
                    // Reply-all asks the question, not which button: picking
                    // Reply over Reply all is the task. The wrong audience
                    // gets its correction at Send.
                    ? activeMailTask === "reply-all"
                      ? { en: "Answer the person who asked you.", es: "Responde a la persona que te preguntó." }
                      : clickLine(BUTTON_LABEL.reply)
                    : view === "confirm"
                      ? MAIL_JOB_CARD_STEPS.confirm
                      : composeLine;
              const stepIndex =
                view === "empty" || view === "story" ? 0 : view === "read" ? 1 : view === "confirm" ? 2 : stepCount - 1;
              // On a choice, Show me points at the evidence (the line of
              // the email, the page in the preview), never at the answer.
              const showMeId =
                (view === "empty" || view === "story")
                  ? "maria-row"
                  : view === "read"
                    ? "reply-button"
                    : view === "confirm"
                      ? "attach-ask"
                      : needsAttach && !attached
                        ? !picker
                          ? "attach-button"
                          : pickedTarget
                            ? "attach-confirm"
                            : pickerPick
                              ? "attach-preview"
                              : "attach-list"
                        : readyToSend
                          ? "send-button"
                          : "compose-body";
              return (
                ownsJobCard ? (
                <RightNowBar
                  taskKey={activeMailTask}
                  priority={opening && (openingSaving || openingSaveError) ? "save" : undefined}
                  icon={TASK_ICONS.mail}
                  stepIndex={stepIndex}
                  stepCount={stepCount}
                  instruction={opening ? openingSaving ? { en: 'Saving your reply…', es: 'Guardando tu respuesta…' } : openingSaveError ? { en: 'Your reply could not be saved. Try again.', es: 'No se pudo guardar tu respuesta. Inténtalo de nuevo.' } : openingInstruction(openingIndex, view, readyToSend, explicitOpeningHelp || lessonRun?.mode === "guided") : instruction}
                  primaryLabel={opening && openingSaveError ? T('Retry save', 'Reintentar guardado') : undefined}
                  onPrimary={opening && openingSaveError ? () => void sendOpening() : undefined}
                  lang={lang}
                  rightNowLabel={RIGHT_NOW_LABEL}
                  onShowMe={() => { setExplicitOpeningHelp(true); setShowMeTarget(showMeTargetId === showMeId ? null : showMeId); }}
                  showMeActive={showMeTargetId === showMeId}
                  onHelp={() => { setExplicitOpeningHelp(true); setHelp(true); }}
                  // Where the extra aprons are stays on the card through the
                  // whole task, including after a wrong reply — not only in
                  // Darnell's email, which the learner may have already closed.
                  facts={activeMailTask === "mail-etiquette" ? APRON_LOCATION_FACT : undefined}
                />
                ) : null
              );
            })()}
            {view === "empty" && (
              <div className="flex h-full flex-col items-center justify-center gap-2 p-10 text-center">
                <Inbox size={40} strokeWidth={1.25} className="text-[#dadce0]" />
                {!opening && <p className="max-w-[280px] text-[14px] text-[#5f6368]">{c.emptyPane}</p>}
              </div>
            )}

            {(view === "read" || view === "confirm" || view === "compose") && (
              <div className="px-6 py-4 sm:px-8">
                <h2 className="mb-5 text-[22px] font-normal leading-tight text-[#1f1f1f]">{subjectMeta.subject}</h2>
                {/* A compose-only task has no email to quote above the reply -
                    the learner is starting this thread, not answering one. */}
                {!composeOnly && activeMailTask === "reply-all" && (
                <div className="flex flex-col gap-6">
                  {REPLY_ALL_THREAD.map((msg) => (
                    <div key={`${msg.from}-${msg.time}`} className="flex items-start gap-3">
                      <div
                        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-[14px] font-medium text-white"
                        style={{ background: msg.color }}
                      >
                        {msg.initials}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-baseline justify-between gap-2">
                          <span className="text-[14px] font-medium">{msg.from}</span>
                          <span className="text-[12px] text-[#5f6368]">{msg.time}</span>
                        </div>
                        <div className="text-[12px] text-[#5f6368]">{msg.to[lang]}</div>
                        <div className="mt-3 flex max-w-[62ch] flex-col gap-2 text-[14px] leading-[1.6] text-[#1f1f1f]">
                          {msg.body[lang].map((p) => (
                            <p key={p} className="m-0">{p}</p>
                          ))}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
                )}
                {!composeOnly && activeMailTask !== "reply-all" && (() => {
                  const darnellRead = activeMailTask === "mail-etiquette";
                  const sender = opening ? openingMessage.sender : darnellRead ? CAST.darnell : CAST.maria;
                  const senderSig = signatureFor(sender.name);
                  return (
                <div className="flex items-start gap-3">
                  <div
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-[14px] font-medium text-white"
                    style={{ background: darnellRead ? sender.color : "#1a73e8" }}
                  >
                    {sender.initials}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <div>
                        <span className="text-[14px] font-medium">{sender.name}</span>
                        <span className="ml-1 text-[12px] text-[#5f6368]">&lt;{sender.email}&gt;</span>
                      </div>
                      <div className="text-[12px] text-[#5f6368]">
                        {stamp(
                          opening ? { time: openingMessage.time, sentOn: NIGHT_BEFORE } : darnellRead
                            ? DARNELL_APRON_STAMP
                            : {
                                time: activeMailTask === "mail-attach" ? "10:10 AM" : "8:14 AM",
                                sentOn: 19,
                              },
                        )}
                      </div>
                    </div>
                    <div className="text-[12px] text-[#5f6368]">{T("to me", "para mí")}</div>
                    <div className="mt-4 flex max-w-[62ch] flex-col gap-3 text-[14px] leading-[1.6] text-[#1f1f1f]">
                      {(() => {
                        const lines = opening ? letterBody(openingMessage.sender.name, openingLines(openingMessage, lang), lang, displayName) : bodyForTask(activeMailTask as Exclude<MailTask, "call-out-sick" | "mail-send-link" | "reply-all">, lang, displayName).plain;
                        if (activeMailTask !== "mail-attach") return lines.map((p, i) => <p key={i} className="m-0">{p}</p>);
                        // The attach question's evidence: Show me lights up the
                        // two lines that answer it (which month and when; final,
                        // not the draft), never the answer button.
                        return (
                          <>
                            <p className="m-0">{lines[0]}</p>
                            <div data-showme="attach-ask" data-showme-look={SHOW_ME_LOOK[lang]} className="flex flex-col gap-3">
                              {lines.slice(1, 3).map((p, i) => <p key={i} className="m-0">{p}</p>)}
                            </div>
                            {lines.slice(3).map((p, i) => <p key={i} className="m-0">{p}</p>)}
                          </>
                        );
                      })()}
                    </div>
                    {senderSig && <MailSignature sig={senderSig} lang={lang} />}
                  </div>
                </div>
                  );
                })()}

                {view === "read" && (
                  <div className="mt-6 flex flex-wrap gap-2 pl-[52px]">
                    <button
                      data-showme="reply-button"
                      onClick={startReply}
                      className="inline-flex min-h-[40px] items-center gap-2 rounded-full border border-[#747775] px-5 text-[14px] font-medium text-[#0b57d0] hover:bg-[#f2f6fc] cursor-pointer"
                    >
                      {c.reply}
                    </button>
                    {activeMailTask === "mail-reply" && (
                      <button
                        onClick={wrongForward}
                        className="inline-flex min-h-[40px] items-center gap-2 rounded-full border border-[#747775] px-5 text-[14px] font-medium text-[#444746] hover:bg-[#f2f6fc] cursor-pointer"
                      >
                        {c.forward}
                      </button>
                    )}
                    {activeMailTask === "reply-all" && (
                      <button
                        onClick={wrongReplyAll}
                        className="inline-flex min-h-[40px] items-center gap-2 rounded-full border border-[#747775] px-5 text-[14px] font-medium text-[#444746] hover:bg-[#f2f6fc] cursor-pointer"
                      >
                        {c.replyAll}
                      </button>
                    )}
                  </div>
                )}

                {view === "confirm" && (
                  <div className="mt-6 max-w-[62ch] pl-[52px]">
                    <p data-focus="confirm-question" tabIndex={-1} className="mb-3 text-[15px] font-medium text-[#1f1f1f] outline-none">{cc.question}</p>
                    <div className="flex flex-col gap-2">
                      {cc.options.map((opt) => (
                        <button
                          key={opt.label}
                          onClick={() => pickConfirm(opt)}
                          className={`rounded-xl border px-4 py-3 text-left text-[14px] font-medium cursor-pointer ${
                            confirmPick === opt.label
                              ? opt.correct
                                ? "border-[#1e8e3e] bg-[#e6f4ea] text-[#1e8e3e]"
                                : "border-[#c5221f] bg-[#fce8e6] text-[#c5221f]"
                              : "border-[#dadce0] hover:bg-[#f2f6fc]"
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {view === "compose" && activeMailTask === "mail-attach" && (
                  <p className="mt-6 mb-0 ml-[52px] text-[14px] text-[#1e8e3e]">{cc.correctReply}</p>
                )}
                {view === "compose" && (
                  <div className="mt-6 ml-[52px] overflow-hidden rounded-2xl border border-[#e0e3e8] shadow-[0_1px_3px_rgba(60,64,67,.15)]">
                    <div className="flex items-center gap-2 border-b border-[#e0e3e8] px-4 py-2 text-[13px]">
                      <span className="w-10 shrink-0 text-[#5f6368]">{c.to}</span>
                      <span>{activeMailTask === "reply-all" && replyAudience === "all" ? REPLY_ALL_RECIPIENTS : opening ? openingMessage.sender.email : COMPOSE_RECIPIENT[activeMailTask]}</span>
                    </div>
                    <div className="flex items-center gap-2 border-b border-[#e0e3e8] px-4 py-2 text-[13px]">
                      <span className="w-10 shrink-0 text-[#5f6368]">{c.subjectLabel}</span>
                      <span>{subjectMeta.reSubject}</span>
                    </div>
                    {activeMailTask === "mail-send-link" && <ScheduleLink lang={lang} />}
                    <textarea
                      data-showme="compose-body"
                      aria-label={T("Your reply", "Tu respuesta")}
                      maxLength={opening ? 10000 : undefined}
                      disabled={openingSaving}
                      value={body}
                      onChange={(e) => {
                        setBody(e.target.value);
                        if (opening) storage.setJSON(draftKey, { messageId: openingMessage.id, response: e.target.value, lang });
                        if (e.target.value.trim().length > 3) advance(3);
                      }}
                      placeholder={c.writeHere}
                      className="min-h-[120px] w-full resize-y border-none px-4 py-3 text-[14px] leading-relaxed outline-none placeholder:text-[#767676]"
                    />
                    <div className="flex flex-wrap items-center gap-2 px-4 pb-2">
                      <NeedAStart
                        lang={lang}
                        // Frames with a blank, not the answer; "On my own" keeps
                        // them hidden until a send has been refused.
                        starters={opening ? [openingMessage.frame[lang]] : activeMailTask === "mail-attach" ? attachStarters(lang, attached) : STARTERS[activeMailTask][lang]}
                        missed={opening || activeMailTask === "mail-attach" || activeMailTask === "call-out-sick" ? sendMissed : undefined}
                        onPick={(s) => {
                          const draft = (body ? body + ' ' : '') + s;
                          setBody(draft);
                          if (opening) storage.setJSON(draftKey, { messageId: openingMessage.id, response: draft, lang });
                          advance(3);
                        }}
                      />
                    </div>
                    {attached && (
                      // Green, as the help and the teacher guide say: attached means it worked.
                      <div data-testid="attachment-chip" className="mx-4 mb-2 inline-flex items-center gap-2 rounded-lg border-2 border-[#1e8e3e] bg-[#e6f4ea] px-3 py-2">
                        <span className="rounded px-1.5 py-0.5 text-[10px] font-bold text-white" style={{ background: "#ea4335" }}>
                          PDF
                        </span>
                        <span className="text-[13px] font-medium">{ATTACH_TARGET.label}</span>
                        <span className="text-[12px] text-[#5f6368]">{ATTACH_TARGET_SIZE}</span>
                        <button
                          onClick={() => setAttached(false)}
                          aria-label={T("Remove attachment", "Quitar adjunto")}
                          className="ml-1 text-[16px] text-[#5f6368] cursor-pointer"
                        >
                          ×
                        </button>
                      </div>
                    )}
                    <div className="flex flex-wrap items-center gap-1 px-3 py-2">
                      <button
                        data-showme="send-button"
                        disabled={openingSaving}
                        onClick={trySend}
                        className="inline-flex min-h-[36px] items-center rounded-full bg-[#0b57d0] px-6 text-[14px] font-medium text-white hover:bg-[#0b57d0]/90 cursor-pointer"
                      >
                        {c.send}
                      </button>
                      {activeMailTask === "mail-attach" && (
                        <button
                          data-showme="attach-button"
                          onClick={() => setPicker(true)}
                          className="inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-[13px] font-medium text-[#444746] hover:bg-[#f2f6fc] cursor-pointer"
                        >
                          <Paperclip size={18} strokeWidth={2} />
                          {c.attach}
                        </button>
                      )}
                      <div className="flex-1" />
                      <button
                        onClick={() => {
                          setView("read");
                          setStep(2);
                          setBody("");
                          if (opening) storage.remove(draftKey);
                          setAttached(false);
                          focusNext("reply-button");
                        }}
                        className="min-h-[36px] px-3 text-[13px] text-[#5f6368] hover:bg-[#f2f6fc] rounded-full cursor-pointer"
                      >
                        {c.discard}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}

            {opening && view === 'opening-sent' && ownsJobCard && <RightNowBar
              taskKey="mail-reply" stepIndex={openingIndex} stepCount={3}
              instruction={{ en: 'Reply saved.', es: 'Respuesta guardada.' }}
              primaryLabel={openingIndex === 2 ? T('Finish', 'Terminar') : T('Next message', 'Siguiente mensaje')}
              onPrimary={() => void continueOpening()}
            />}
            {opening && view === 'opening-sent' && <p className="px-8 py-6 text-[#1e8e3e]" role="status">{T('Message sent', 'Mensaje enviado')}</p>}
            {view === "story" && openStory?.body && (() => {
              const storySig = signatureFor(openStory.from);
              return (
              <div className="px-6 py-4 sm:px-8">
                <h2 className="mb-5 text-[22px] font-normal leading-tight text-[#1f1f1f]">{openStory.subject[lang]}</h2>
                <div className="flex items-start gap-3">
                  <div
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-[14px] font-medium text-white"
                    style={{ background: openStory.color }}
                  >
                    {openStory.initials}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <div>
                        <span className="text-[14px] font-medium">{openStory.from}</span>
                        {storySig && (
                          <span className="ml-1 text-[12px] text-[#5f6368]">&lt;{storySig.email}&gt;</span>
                        )}
                      </div>
                      <div className="text-[12px] text-[#5f6368]">{stamp(openStory)}</div>
                    </div>
                    <div className="text-[12px] text-[#5f6368]">{T("to me", "para mí")}</div>
                    <div className="mt-4 flex max-w-[62ch] flex-col gap-3 text-[14px] leading-[1.6] text-[#1f1f1f]">
                      {storyBodyFor(openStory, lang, displayName).map((p, i) => (
                        <p key={i} className="m-0">{p}</p>
                      ))}
                    </div>
                    {openStory.key === SCHEDULE_MAIL.key && (
                      <div data-testid="schedule-attachment" className="mt-5 flex max-w-[420px] flex-wrap items-center gap-3 rounded-xl border border-[#dadce0] px-4 py-3">
                        <span className="flex h-6 w-5 shrink-0 items-center justify-center rounded-[2px] bg-[#ea4335] text-[8px] font-bold text-white">PDF</span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-[14px] font-medium">{NEXT_SCHEDULE_NAME}</span>
                          <span className="block text-[12px] text-[#5f6368]">
                            {uc.attachmentLabel} · {NEXT_SCHEDULE_SIZE}
                            {scheduleDownloaded && <> · <span role="status" className="text-[#137333]">{uc.downloaded}</span></>}
                          </span>
                        </span>
                        {scheduleDownloaded ? (
                          uploadMailActive && (
                            <button type="button" data-testid="schedule-open-drive" data-showme="open-drive" data-card-avoid
                              onClick={() => { setShowMeTarget(null); openApp('browser', { tab: 'files' }); }}
                              className="min-h-11 rounded-full border border-[#dadce0] px-5 text-sm font-medium text-[#0b57d0] hover:bg-[#e8f0fe]">
                              {uc.openDrive}
                            </button>
                          )
                        ) : (
                          <button type="button" data-testid="schedule-download" data-showme="download-attachment" data-card-avoid
                            onClick={() => { setShowMeTarget(null); setScheduleDownloaded(); }}
                            className="min-h-11 rounded-full bg-[#0b57d0] px-5 text-sm font-medium text-white hover:bg-[#0b57d0]/90">
                            {uc.download}
                          </button>
                        )}
                      </div>
                    )}
                    {hiringMailForKey(openStory.key) && (() => {
                      const message = hiringMailForKey(openStory.key)!;
                      return <button type="button" data-testid="hiring-mail-action" data-card-avoid
                        onClick={() => openApp('browser', { tab: message.action.tab })}
                        className="mt-5 min-h-11 rounded-full border border-[#dadce0] px-5 text-sm font-medium text-[#0b57d0] hover:bg-[#e8f0fe]">
                        {message.action.label[lang]}
                      </button>;
                    })()}
                    {storySig && <MailSignature sig={storySig} lang={lang} />}
                  </div>
                </div>
              </div>
              );
            })()}

            {view === "done" && !hiring && !uploadMailActive && (() => {
              const dc = DONE_COPY[activeMailTask][lang];
              const bridgeOutFlag = `bridge-out-shown:${activeMailTask}`;
              const showBridgeOut = bridgeOutEligible && storyFlags[bridgeOutFlag] !== "true";
              const dismissBridgeOut = () => setStoryFlag(bridgeOutFlag, "true");
              return (
              <div className="flex flex-col gap-5 p-6 sm:p-8">
                <TaskDoneCard kicker={dc.kicker} compact />
                {/* What was sent, so the finish shows the work, not only a badge. */}
                {opening && openingReplies.length > 0 && (
                  <div data-testid="sent-messages" className="flex flex-col gap-3">
                    {OPENING_MESSAGES.map((m) => {
                      const r = openingReplies.find((x) => x.messageId === m.id);
                      return r ? (
                        <SentMessage key={m.id} to={m.sender.name} subject={`Re: ${m.subject[lang]}`} body={r.response} lang={lang} />
                      ) : null;
                    })}
                  </div>
                )}
                {activeMailTask === "mail-attach" && body.trim() && (
                  <div data-testid="sent-messages">
                    <SentMessage to={CAST.maria.name} subject={subjectMeta.reSubject} body={body} lang={lang} attachment={`${ATTACH_TARGET.label} · ${ATTACH_TARGET_SIZE}`} />
                  </div>
                )}
                {showBridgeOut && (
                  <BridgeOutCard
                    copy={bridgeOutCopyFor(activeMailTask)}
                    lang={lang}
                    onDidItForReal={() => {
                      setStoryFlag(`bridge-out-done:${activeMailTask}`, "true");
                      dismissBridgeOut();
                    }}
                    onNotYet={dismissBridgeOut}
                  />
                )}
                <TaskDoneActions taskKey={activeMailTask} kicker={dc.kicker} onTryAgain={restart} />
              </div>
              );
            })()}
              </>
            )}
          </div>
        </div>
      </div>

      <HelpDrawer
        open={help}
        onClose={() => setHelp(false)}
        kicker={timeclockMailActive ? tc.lessonKicker : c.lessonKicker}
        lesson={timeclockMailActive ? TIMECLOCK_LESSONS[lang][1] : lesson}
        tipLabel={timeclockMailActive ? tc.tipLabel : c.tipLabel}
        gotItLabel={timeclockMailActive ? tc.gotIt : c.gotIt}
      />

      {picker && (
        <PickerModal
          title={c.pickerTitle}
          categoryLabel={c.downloads}
          columnLabels={[c.colName, c.colDate]}
          items={FILES}
          onCancel={() => {
            setPicker(false);
            setPickerPick(null);
            focusNext("attach-button");
          }}
          cancelLabel={c.cancel}
          preview={{
            selectedKey: pickerPick,
            onFocus: (item) => {
              // A new page in the preview: "That page says June" no longer
              // describes what is showing, even when chosen by keyboard.
              if (item.key !== pickerPick) {
                dismiss();
                jobCard?.clearCorrection();
              }
              setPickerPick(item.key);
            },
            render: (item) => (
              <div data-showme="attach-preview" data-showme-look={SHOW_ME_LOOK[lang]} className="self-start">
                <FilePreviewPane preview={DOWNLOAD_PREVIEWS[item.key]} name={displayName} />
              </div>
            ),
            empty: c.pickerEmpty,
            confirmLabel: c.attachConfirm,
            showMeList: "attach-list",
            showMeConfirm: "attach-confirm",
          }}
          onSelect={(item) => {
            if (item.isTarget) {
              setAttached(true);
              setPicker(false);
              setPickerPick(null);
              setRejectedBody(null);
              advance(4);
              focusNext(body.trim() ? "send-button" : "compose-body");
            } else if (item.wrongHint) {
              recordWrong({ title: T("Not that one.", "Ese no es."), body: item.wrongHint[lang] });
            }
          }}
        />
      )}

      <NudgeToast text={nudge} onDismiss={dismiss} />
      <ShowMeHighlight
        targetId={showMeTargetId}
        label={SHOW_ME_POINTER[lang]}
        onDismiss={() => setShowMeTarget(null)}
      />
    </div>
  );
}
