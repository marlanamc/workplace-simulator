"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { INTRO_BEATS } from "@/lib/job-card-content";
import { useLesson } from "@/lib/lesson-context";
import { useTaskDraft } from "@/lib/use-task-draft";
import { TOUR_DRAFT, savedIntroBeat, savedPracticeStage, savedMovePracticeStage, type MovePracticeStage } from "@/lib/tour-resume";
import type { TaskKey } from "@/lib/desktop-content";
import type { Lesson, Localized } from "@/lib/task-types";
import type { LessonFact } from "@/lib/lessons/types";

/**
 * The Job Card's state source.
 *
 * There is exactly one instruction voice in this product, and this is where
 * it comes from. Tasks do not render their own instruction UI any more: they
 * *report* the step they are on (`useJobCardStep`), report a correction when
 * the learner clicks something wrong (`correct`), and report the finish
 * (`useJobCardFinish`). The card itself decides what the learner reads,
 * and everything not currently on screen is silent.
 *
 * Deliberately NOT a parallel store: nothing here duplicates progress. Jobs,
 * completion, and level come from `useProgress()`; which surface is showing
 * comes from `useWindowManager()`. This holds only what neither of those
 * knows — the step inside a running task, a transient correction, and the
 * card's own corner.
 */

/** What a running task reports about the step the learner is on. */
export interface JobCardStep {
  priority?: "save";
  /** Stable id of the reporter, so a mounted-but-hidden task can't win. */
  id: string;
  /**
   * Curriculum task this step belongs to. When set, the card ignores reports
   * from a different job (e.g. Mail coaching for tomorrow while today is
   * still shift notes).
   */
  taskKey?: TaskKey;
  stepIndex: number;
  stepCount: number;
  line: Localized<string>;
  /** Scenario goal when independent lesson practice changes the task facts. */
  goal?: Localized<string>;
  /**
   * Reference facts the learner needs while working this step (a shift day,
   * where to put a bag, a number to copy) — short, not a finished answer.
   * Same shape Lesson mode's info card already uses (`LessonFact`), so Story
   * and Lesson read one fact representation instead of building two panels.
   */
  facts?: LessonFact[];
  /** Whether the task's Show-me spotlight is currently lit. */
  showMeActive: boolean;
  /** Whether the task offers a Show me at all on this step. */
  canShowMe: boolean;
  /** Whether the task handed the card a Help lesson for this step. */
  canHelp?: boolean;
  /** Pulse the card's ? — the tour's Help beat, where the control is the card. */
  pulseHelp?: boolean;
  /**
   * A step that advances from the card rather than from a click in the app -
   * the tour's "look at this" beats, where the only thing to do is read and
   * say Got it. The card renders it as its one primary button.
   */
  primaryLabel?: string;
}

/** A 2-minute lesson the card speaks when the learner taps ?. */
export interface JobCardHelp {
  kicker: string;
  lesson: Lesson;
  tipLabel: string;
  gotItLabel: string;
  onClose: () => void;
}

/** What a finished task reports. The card supplies the button. */
export interface JobCardFinish {
  id: string;
  /** The job whose done screen reported this. The card ignores a finish from
   *  any job but the one the learner just completed (Wave 5 F-9, F-22). */
  taskKey: TaskKey;
  /** Short past-tense kicker, e.g. "Thank-you sent". The card falls back to
   *  its own localized word when a task doesn't supply one. */
  kicker?: string;
  /** Replay this same job. Offered quietly, never as a competing choice. */
  onTryAgain?: () => void;
}

export type CardPractice = { stage: "inactive" | "click" | "scroll" | "complete" };

export type MovePractice = { stage: MovePracticeStage };

interface JobCardValue {
  practice: CardPractice;
  setPractice: (practice: CardPractice) => void;
  /** The optional, ungraded "practice moving and hiding this card" flow. */
  movePractice: MovePractice;
  setMovePractice: (practice: MovePractice) => void;
  /** The most recently reported step, or null when no task is talking. */
  step: JobCardStep | null;
  reportStep: (step: JobCardStep | null, id?: string) => void;
  finish: JobCardFinish | null;
  reportFinish: (finish: JobCardFinish | null, id?: string) => void;
  /**
   * "" when there is nothing to correct. A correction belongs to the step it
   * was raised on, so it clears the moment the learner advances - answered by
   * doing the right thing, not only by waiting - or clicks something else,
   * and after 20s otherwise.
   */
  correction: string;
  correct: (message: string) => void;
  clearCorrection: () => void;
  /** Ask the running task to toggle its own Show-me spotlight. */
  toggleShowMe: () => void;
  /**
   * The running task hands over its spotlight toggle. Held in a ref rather
   * than state on purpose: tasks rebuild the handler every render, and the
   * card only ever needs the latest one at the moment it is pressed.
   */
  registerShowMe: (handler: (() => void) | null) => void;
  /** Press the running step's own primary button, if it declared one. */
  pressPrimary: () => void;
  /** The running task hands over that button's action. Ref, as above. */
  registerPrimary: (handler: (() => void) | null) => void;
  /** Open the running task's Help lesson. Ref, as Show me. */
  registerHelp: (handler: (() => void) | null) => void;
  /** Toggle Help on the card: open the lesson, or close it if it is up. */
  pressHelp: () => void;
  /** The lesson currently on the card, or null when Help is shut. */
  help: JobCardHelp | null;
  reportHelp: (help: JobCardHelp | null) => void;
  /** Index into `INTRO_BEATS`; past its length means the learner is through them. */
  introBeat: number;
  advanceIntro: () => void;
}

const JobCardContext = createContext<JobCardValue | null>(null);

/**
 * How long a correction stays on the card if the learner does nothing else.
 * Long, because a slow reader is still on it; the learner's next click
 * elsewhere is what normally clears it (see the pointerdown effect below).
 */
const CORRECTION_MS = 20000;

type CardProviderProps = { children: ReactNode; introSeen: boolean; onIntroDone: () => void };

export function JobCardProvider(props: CardProviderProps) {
  const beat = useTaskDraft<number>("tour", TOUR_DRAFT.introBeat, 0);
  const stage = useTaskDraft<string>("tour", TOUR_DRAFT.practice, "inactive");
  const move = useTaskDraft<string>("tour", "move-practice", "inactive");
  return <JobCardStateProvider {...props} beat={beat} stage={stage} move={move} />;
}

/** Account-free pilot: the same instruction source, without Story draft storage. */
export function PracticeJobCardProvider({ children }: { children: ReactNode }) {
  const beat = useState(0);
  const stage = useState("inactive");
  const move = useState("inactive");
  return <JobCardStateProvider introSeen onIntroDone={() => {}} beat={beat} stage={stage} move={move}>{children}</JobCardStateProvider>;
}

function JobCardStateProvider({ children, introSeen, onIntroDone, beat, stage, move }: CardProviderProps & {
  beat: [number, React.Dispatch<React.SetStateAction<number>>];
  stage: [string, React.Dispatch<React.SetStateAction<string>>];
  move: [string, React.Dispatch<React.SetStateAction<string>>];
}) {
  const lesson = useLesson();
  const [savedBeat, setSavedBeat] = beat;
  const [savedStage, setSavedStage] = stage;
  const introBeat = introSeen ? INTRO_BEATS.length : savedIntroBeat(savedBeat, INTRO_BEATS.length);
  // Story practice only exists on the welcome beat, so old stages stay hidden.
  // Lessons may open it explicitly at any time, using their in-memory draft.
  const practiceStage = lesson || introBeat < INTRO_BEATS.length ? savedPracticeStage(savedStage) : "inactive";
  const practice = useMemo<CardPractice>(() => ({ stage: practiceStage }), [practiceStage]);
  const setPractice = useCallback((next: CardPractice) => setSavedStage(next.stage), [setSavedStage]);
  // Same pattern, its own draft field: a reload keeps the learner's place in
  // this practice too, and it only exists on the welcome beat, same as above.
  const [savedMoveStage, setSavedMoveStage] = move;
  const moveStage = introBeat < INTRO_BEATS.length ? savedMovePracticeStage(savedMoveStage) : "inactive";
  const movePractice = useMemo<MovePractice>(() => ({ stage: moveStage }), [moveStage]);
  const setMovePractice = useCallback((next: MovePractice) => setSavedMoveStage(next.stage), [setSavedMoveStage]);
  const [step, setStep] = useState<JobCardStep | null>(null);
  const [finish, setFinish] = useState<JobCardFinish | null>(null);
  const [raised, setRaised] = useState<{ message: string; onStep: string } | null>(null);
  const [help, setHelp] = useState<JobCardHelp | null>(null);
  const showMeHandler = useRef<(() => void) | null>(null);
  const primaryHandler = useRef<(() => void) | null>(null);
  const helpHandler = useRef<(() => void) | null>(null);
  const correctionTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Identifies the moment the learner is standing in. A correction raised on
  // one moment is simply not shown on the next, so advancing clears it with
  // no extra bookkeeping and no state written from a render.
  const stepKey = finish ? "finish" : step ? `${step.id}:${step.line.en}` : "none";
  const stepKeyRef = useRef(stepKey);
  useEffect(() => {
    stepKeyRef.current = stepKey;
  }, [stepKey]);

  useEffect(() => () => {
    if (correctionTimer.current) clearTimeout(correctionTimer.current);
  }, []);

  const clearCorrection = useCallback(() => {
    if (correctionTimer.current) clearTimeout(correctionTimer.current);
    setRaised(null);
  }, []);

  const correct = useCallback((message: string) => {
    if (correctionTimer.current) clearTimeout(correctionTimer.current);
    setRaised({ message, onStep: stepKeyRef.current });
    correctionTimer.current = setTimeout(() => setRaised(null), CORRECTION_MS);
  }, []);

  // A correction describes the thing the learner just clicked. Once they
  // click something else (open next week's file, preview another
  // attachment), it describes nothing on screen and contradicts the page.
  // Clear on their next pointer press anywhere but the card itself or a text
  // box they are typing a fix into. A click that is wrong again raises a new
  // correction in its own click handler, after this has run.
  useEffect(() => {
    if (!raised) return;
    const onPointerDown = (e: PointerEvent) => {
      const target = e.target instanceof Element ? e.target : null;
      if (target?.closest("[data-job-card], input, textarea, [contenteditable='true']")) return;
      clearCorrection();
    };
    window.addEventListener("pointerdown", onPointerDown, true);
    return () => window.removeEventListener("pointerdown", onPointerDown, true);
  }, [raised, clearCorrection]);

  const correction = raised && raised.onStep === stepKey ? raised.message : "";

  // Last reporter wins. Task windows stay mounted while minimized, so a
  // background task can still be reporting; a clear only lands when it comes
  // from whichever reporter is currently holding the card, so an unmounting
  // background task can never blank a live step.
  const clearBy = <T extends { id: string }>(id: string) => (prev: T | null) =>
    prev && prev.id !== id ? prev : null;

  const reportStep = useCallback((next: JobCardStep | null, id?: string) => {
    setStep(next ? () => next : clearBy<JobCardStep>(id ?? ""));
  }, []);

  const reportFinish = useCallback((next: JobCardFinish | null, id?: string) => {
    setFinish(next ? () => next : clearBy<JobCardFinish>(id ?? ""));
  }, []);

  const registerShowMe = useCallback((handler: (() => void) | null) => {
    showMeHandler.current = handler;
  }, []);

  const toggleShowMe = useCallback(() => {
    clearCorrection();
    showMeHandler.current?.();
  }, [clearCorrection]);

  const registerPrimary = useCallback((handler: (() => void) | null) => {
    primaryHandler.current = handler;
  }, []);

  const pressPrimary = useCallback(() => {
    clearCorrection();
    primaryHandler.current?.();
  }, [clearCorrection]);

  const registerHelp = useCallback((handler: (() => void) | null) => {
    helpHandler.current = handler;
  }, []);

  const reportHelp = useCallback((next: JobCardHelp | null) => {
    setHelp(next);
  }, []);

  const pressHelp = useCallback(() => {
    clearCorrection();
    if (help) {
      help.onClose();
      return;
    }
    helpHandler.current?.();
  }, [clearCorrection, help]);

  // Both statements run in the button's event handler, never inside the state
  // updater: `onIntroDone` persists a story flag on ProgressProvider, and an
  // updater has to stay pure.
  const advanceIntro = useCallback(() => {
    const next = introBeat + 1;
    setSavedBeat(next);
    if (next >= INTRO_BEATS.length) onIntroDone();
  }, [introBeat, onIntroDone, setSavedBeat]);

  const value = useMemo(
    () => ({
      step,
      reportStep,
      finish,
      reportFinish,
      correction,
      correct,
      clearCorrection,
      toggleShowMe,
      registerShowMe,
      pressPrimary,
      registerPrimary,
      registerHelp,
      pressHelp,
      help,
      reportHelp,
      introBeat,
      advanceIntro,
      practice,
      setPractice,
      movePractice,
      setMovePractice,
    }),
    [
      step,
      reportStep,
      finish,
      reportFinish,
      correction,
      correct,
      clearCorrection,
      toggleShowMe,
      registerShowMe,
      pressPrimary,
      registerPrimary,
      registerHelp,
      pressHelp,
      help,
      reportHelp,
      introBeat,
      advanceIntro,
      practice,
      setPractice,
      movePractice,
      setMovePractice,
    ],
  );

  return <JobCardContext.Provider value={value}>{children}</JobCardContext.Provider>;
}

export function useJobCard() {
  const ctx = useContext(JobCardContext);
  if (!ctx) throw new Error("useJobCard must be used within JobCardProvider");
  return ctx;
}

/**
 * Optional variant for components that may render outside a card (tests,
 * the studio preview). Returns null instead of throwing.
 */
export function useJobCardOptional() {
  return useContext(JobCardContext);
}

let reporterSeq = 0;
/** One stable id per mounted reporter, so "last one wins" is well defined. */
export function useReporterId() {
  const [id] = useState(() => `jc-${++reporterSeq}`);
  return id;
}
