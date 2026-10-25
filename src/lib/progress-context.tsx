"use client";

import { createSkillSync, mergeSkillCaches } from "./skill-sync";
import { parseRungMap, parseStringRecord } from "@/lib/storage-validation";
import { parsePendingSaves, preparePendingSave, type PendingSave } from "@/lib/pending-save";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import type { OpeningReply } from "@/lib/tasks/mail/opening";
import type { TaskKey } from "@/lib/desktop-content";
import type { Lang } from "@/lib/task-types";
import {
  POINTS_PER_TASK,
  activeTrack,
  arrivalLevelUp,
  findTrackForTask,
  isTrackComplete,
  levelForTrack,
  isLevelComplete,
  levelUpCardFor,
  courseFinaleFor,
  levelByArrivalKey,
  nextCourseLevel,
  taskKeysForLevel,
  type Track,
  type Level,
} from "@/lib/tracks-content";
import {
  completeTask,
  awardCertificate,
  persistBridgePath,
  persistCourseRoute,
  recordWritingSubmission,
  recordOpeningReply,
  markMyFeedbackSeen,
  restartLevelProgress,
  syncSkillRun,
  type Confidence,
  saveMyLang,
} from "@/app/actions";
import { asLang, resolveLang } from "@/lib/learner-lang";
import { routeBridgePath, type CourseRoute } from "@/lib/course-route";
import type { SubmissionContent, TeacherFeedback } from "@/lib/task-types";
import { BRIDGE_PATH_FLAG, type BridgePath } from "@/lib/bridge-path";
import { storyFlagKeysForTasks, storyMailAfter, type StoryFlags } from "@/lib/story-beats";
import { applyGapDecay, recordCleanRun, recordMissedRun, rungFor, type Rung, type RungMap } from "@/lib/release-ladder";
import { DEVICE_KEY, learnerKey, storage } from "@/lib/storage";
import { TASKS } from "@/lib/tasks/registry";
import { readPauseFlagKey } from "@/lib/read-pause";

const loadStoryFlags = (learnerId: string): StoryFlags =>
  parseStringRecord(storage.getJSON<unknown>(learnerKey.storyFlags(learnerId), {}));

const saveStoryFlags = (learnerId: string, flags: StoryFlags) =>
  storage.setJSON(learnerKey.storyFlags(learnerId), flags);

/** Merge a server-known bridge path onto stored flags without mutating either. */
const withBridgePath = (flags: StoryFlags, bridgePath?: BridgePath | null): StoryFlags =>
  bridgePath ? { ...flags, [BRIDGE_PATH_FLAG]: bridgePath } : flags;

/** How long a language switch settles before it is saved to the account. */
const LANG_SAVE_SETTLE_MS = 800;
const loadStoredLang = (): Lang => (storage.getString(DEVICE_KEY.lang) === "es" ? "es" : "en");

const loadStoredFlag = (key: string): boolean => storage.getString(key) === "true";

const loadRungMap = (learnerId: string): RungMap =>
  parseRungMap(storage.getJSON<unknown>(learnerKey.rungs(learnerId), {}));

const saveRungMap = (learnerId: string, map: RungMap) =>
  storage.setJSON(learnerKey.rungs(learnerId), map);

export interface ProgressValue {
  courseRoute: CourseRoute | null;
  chooseCourseRoute: (route: CourseRoute) => Promise<void>;
  routeSaving: boolean;
  saveError: boolean;
  saving: boolean;
  retrySave: () => void;
  writing: Record<string, SubmissionContent>;
  openingReplies: OpeningReply[];
  setOpeningReplies: (replies: OpeningReply[]) => void;
  /** Save one opening-mail reply. Resolves false when it did not save. */
  saveOpeningReply: (reply: OpeningReply) => Promise<boolean>;

  learnerId: string;
  displayName: string;
  completedTaskKeys: TaskKey[];
  points: number;
  justEarnedPoints: number | null;
  certificateTrackKeys: string[];
  celebrateTrack: Track | null;
  celebrateLevel: Level | null;
  /**
   * The level card was saved from an earlier session and is showing again
   * after a sign-in or reload, not raised just now. A stop card then welcomes
   * the learner back instead of offering "Stop for today" again (Wave 5 F-6).
   */
  celebrateReturning: boolean;
  currentTrack: Track;
  bridgePath: BridgePath | null;
  progressEpoch: number;
  storyFlags: StoryFlags;
  setStoryFlag: (key: string, value: string) => void;
  markComplete: (
    taskKey: TaskKey,
    badgeKey?: string,
    submission?: SubmissionContent,
    confidence?: Confidence,
  ) => Promise<boolean>;
  restartLevel: (level: Level) => void;
  dismissCelebration: () => void;
  dismissLevelCelebration: () => void;
  mariaNoteTaskKey: TaskKey | null;
  dismissMariaNote: () => void;
  lang: Lang;
  setLang: (lang: Lang) => void;
  /** "Bigger text" mode: task windows render ~15% larger. */
  bigText: boolean;
  setBigText: (on: boolean) => void;
  rungMap: RungMap;
  getRung: (skillKey: string) => Rung;
  recordSkillRun: (skillKey: string, opts: { clean: boolean }) => void;
  /** Teacher notes on earlier writing that the learner hasn't opened yet. */
  pendingFeedback: TeacherFeedback[];
  /** Mark one note as seen: removes it here and records it server-side. */
  dismissFeedback: (id: string) => void;
}

export const ProgressContext = createContext<ProgressValue | null>(null);

export function ProgressProvider({
  learnerId,
  displayName,
  initialCompletedTaskKeys,
  initialCertificateTrackKeys,
  initialBridgePath,
  initialCourseRoute = null,
  initialWriting = {},
  initialOpeningReplies = [],
  initialFeedback = [],
  initialRungs = {},
  initialArriveLevelKey = null,
  initialLang = null,
  children,
}: {
  learnerId: string;
  displayName: string;
  initialCompletedTaskKeys: TaskKey[];
  initialCertificateTrackKeys: string[];
  initialBridgePath?: BridgePath | null;
  initialCourseRoute?: CourseRoute | null;
  initialOpeningReplies?: OpeningReply[];
  initialWriting?: Record<string, SubmissionContent>;
  initialFeedback?: TeacherFeedback[];
  /** Server-persisted skill rungs. Authoritative over the localStorage cache on load. */
  initialRungs?: RungMap;
  /**
   * Studio day jump: show the same level-up card a learner sees when this
   * day begins. Ignored for Act II+ openers (ActIntro owns that arrival).
   */
  initialArriveLevelKey?: string | null;
  /** The account's language (Wave 5 F-20), or null before one was saved. */
  initialLang?: Lang | null;
  children: ReactNode;
}) {
  const [courseRoute, setCourseRoute] = useState<CourseRoute | null>(initialCourseRoute);
  const [routeSaving, setRouteSaving] = useState(false);
  const [routeError, setRouteError] = useState(false);
  const routeAttempt = useRef<CourseRoute | null>(null);
  const [openingReplies, setOpeningReplies] = useState(initialOpeningReplies);
  const [writing, setWriting] = useState(initialWriting);
  const queueKey = `workplace:pending-saves:${learnerId}`;
  const [pending, setPending] = useState<PendingSave[]>(() => parsePendingSaves(storage.getJSON<unknown>(queueKey, [])));
  const pendingRef = useRef(pending);
  const [savingCount, setSavingCount] = useState(0);
  const inFlight = useRef(new Set<TaskKey>());
  const [completedTaskKeys, setCompletedTaskKeys] = useState<TaskKey[]>(initialCompletedTaskKeys);
  const completedRef = useRef(initialCompletedTaskKeys);
  // `markComplete` is a stable callback (storyFlags is not in its deps, so its
  // identity doesn't change on every flag write); it reads the latest flags
  // through this ref rather than closing over a stale `storyFlags`.
  const storyFlagsRef = useRef<StoryFlags>({});
  const [certificateTrackKeys, setCertificateTrackKeys] = useState<string[]>(initialCertificateTrackKeys);
  const [justEarnedPoints, setJustEarnedPoints] = useState<number | null>(null);
  const [celebrateTrack, setCelebrateTrack] = useState<Track | null>(null);
  const [celebrateLevelOverride, setCelebrateLevelOverride] = useState<Level | null | undefined>(undefined);
  const arrivalKey = `ws-pending-arrival:${learnerId}`;
  const setCelebrateLevel = useCallback((level: Level | null) => {
    setCelebrateLevelOverride(level);
    if (level) storage.setString(arrivalKey, level.key);
    else storage.remove(arrivalKey);
  }, [arrivalKey]);
  const [progressEpoch, setProgressEpoch] = useState(0);
  const chooseCourseRoute = useCallback(async (route: CourseRoute) => {
    routeAttempt.current = route;
    setRouteSaving(true);
    setRouteError(false);
    try {
      const result = await persistCourseRoute(learnerId, route);
      if (!result.ok) throw new Error('Route not saved');
      setCourseRoute(route);
      setProgressEpoch((n) => n + 1);
      setCelebrateLevel(null);
      setCelebrateTrack(null);
    } catch { setRouteError(true); }
    finally { setRouteSaving(false); }
  }, [learnerId, setCelebrateLevel]);
  // 1. Hydration: story flags are localStorage-only. Reading them in a useState
  // initializer makes SSR paint Welcome/ActIntro while the client skips them.
  // Same pattern as LoginForm — server snapshot is empty (+ bridge path from
  // the DB); after hydrate, localStorage wins via isClient.
  const isClient = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
  const storedArrival = isClient ? storage.getString(arrivalKey) : null;
  const arrival = levelByArrivalKey(storedArrival ?? initialArriveLevelKey);
  const celebrateLevel = celebrateLevelOverride !== undefined
    ? celebrateLevelOverride : arrival ? (storedArrival ? levelUpCardFor(arrival) : arrivalLevelUp(arrival)) : null;
  const celebrateReturning = celebrateLevelOverride === undefined && celebrateLevel !== null;
  const [storyFlagsOverride, setStoryFlags] = useState<StoryFlags | null>(null);
  const storedStoryFlags = withBridgePath(
    isClient ? loadStoryFlags(learnerId) : {},
    initialBridgePath,
  );
  const storyFlags = storyFlagsOverride ?? storedStoryFlags;
  useEffect(() => {
    storyFlagsRef.current = storyFlags;
  }, [storyFlags]);
  const [skillRestore] = useState(() => ({ local: loadRungMap(learnerId), server: initialRungs }));
  const [rungMap, setRungMap] = useState<RungMap>(() => {
    const merged = mergeSkillCaches(skillRestore.local, skillRestore.server);
    const decayed = applyGapDecay(merged, new Date().toISOString());
    saveRungMap(learnerId, decayed);
    return decayed;
  });
  // A ref mirror of rungMap so a skill run can compute the next map and fire its
  // side effects (localStorage + server sync) *outside* a setState updater — the
  // StrictMode double-fire rule this file already follows for completions.
  const rungMapRef = useRef(rungMap);
  useEffect(() => {
    rungMapRef.current = rungMap;
  }, [rungMap]);
  const [skillSyncError, setSkillSyncError] = useState(false);
  const [skillSync] = useState(() => createSkillSync(
    (key, state) => syncSkillRun(learnerId, key, state), setSkillSyncError,
  ));
  useEffect(() => {
    for (const [key, state] of Object.entries(skillRestore.local)) {
      if (!skillRestore.server[key] || Date.parse(state.lastPracticedAt) > Date.parse(skillRestore.server[key].lastPracticedAt)) {
        // Decay is local support, not a practice event to synchronize.
        if (!state.lastDecayedAt) void skillSync.enqueue(key, state);
      }
    }
  }, [skillRestore, skillSync]);
  // Only explicitly observed performance changes guidance support.
  const applySkillRun = useCallback((skillKey: string, clean: boolean) => {
    const prev = rungMapRef.current;
    const now = new Date(Math.max(Date.now(), (Date.parse(prev[skillKey]?.lastPracticedAt ?? "") || 0) + 1)).toISOString();
    const next = clean ? recordCleanRun(prev, skillKey, now) : recordMissedRun(prev, skillKey, now);
    if (next === prev) return;
    rungMapRef.current = next;
    setRungMap(next);
    saveRungMap(learnerId, next);
    const state = next[skillKey];
    if (state) void skillSync.enqueue(skillKey, state);
  }, [learnerId, skillSync]);

  const [langOverride, setLangState] = useState<Lang | null>(null);
  // The account's language wins over this device's, so a learner lands in
  // their language on any Chromebook. The device's is only the fallback for
  // a learner who never saved one (see learner-lang.ts).
  const pendingLangKey = learnerKey.pendingLang(learnerId);
  // The account's language as of the last save this page confirmed; the
  // server's value is from page load and goes stale once the learner switches.
  const [confirmedLang, setConfirmedLang] = useState<Lang | null>(null);
  const accountLang = confirmedLang ?? initialLang;
  const lang = resolveLang({
    chosenNow: langOverride,
    pending: isClient ? asLang(storage.getString(pendingLangKey)) : null,
    account: accountLang,
    device: isClient ? loadStoredLang() : null,
  });
  const [bigTextOverride, setBigTextState] = useState<boolean | null>(null);
  const bigText = bigTextOverride ?? (isClient ? loadStoredFlag(DEVICE_KEY.bigText) : false);
  const [mariaNoteTaskKey, setMariaNoteTaskKey] = useState<TaskKey | null>(null);
  const [pendingFeedback, setPendingFeedback] = useState<TeacherFeedback[]>(initialFeedback);
  const pointsTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const saveOpeningReply = useCallback(async (reply: OpeningReply) => {
    const result = await recordOpeningReply(learnerId, reply);
    if (!result.ok) return false;
    setOpeningReplies((prev) => [...prev.filter((r) => r.messageId !== reply.messageId), reply]);
    return true;
  }, [learnerId]);

  const dismissFeedback = useCallback((id: string) => {
    setPendingFeedback((prev) => prev.filter((f) => f.id !== id));
    markMyFeedbackSeen(learnerId, id);
  }, [learnerId]);

  // Saving the language to the account (it follows the learner to any
  // Chromebook). Nothing waits on it: the switch is already on screen. Until
  // the account confirms it, the choice is kept here as pending, so a reload
  // before the save lands does not undo it, and a save that failed is sent
  // again on the next load. Saves go one at a time, so the last choice is the
  // one the account keeps. A quick back-and-forth sends only where the
  // learner settled, so an older choice cannot land after a newer one.
  const langSaves = useRef<Promise<unknown>>(Promise.resolve());
  const langSaveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const saveLang = useCallback((next: Lang) => {
    langSaves.current = langSaves.current
      .then(() => saveMyLang(learnerId, next))
      .then((result) => {
        if (!result.ok || storage.getString(pendingLangKey) !== next) return;
        storage.remove(pendingLangKey);
        setConfirmedLang(next);
      })
      .catch(() => {});
  }, [learnerId, pendingLangKey, setConfirmedLang]);

  const setLang = useCallback((next: Lang) => {
    setLangState(next);
    storage.setString(DEVICE_KEY.lang, next);
    storage.setString(pendingLangKey, next);
    if (langSaveTimer.current) clearTimeout(langSaveTimer.current);
    langSaveTimer.current = setTimeout(() => saveLang(next), LANG_SAVE_SETTLE_MS);
  }, [pendingLangKey, saveLang]);

  // A choice from an earlier visit that never reached the account.
  useEffect(() => {
    const pending = asLang(storage.getString(pendingLangKey));
    if (pending && pending === initialLang) storage.remove(pendingLangKey);
    else if (pending) saveLang(pending);
    return () => {
      if (langSaveTimer.current) clearTimeout(langSaveTimer.current);
    };
  }, [pendingLangKey, initialLang, saveLang]);

  const setBigText = useCallback((on: boolean) => {
    setBigTextState(on);
    storage.setString(DEVICE_KEY.bigText, String(on));
  }, []);

  // Keep the document language in sync so screen readers pick the right voice
  // for Spanish content (the server layout can only ever render lang="en").
  useEffect(() => {
    document.documentElement.lang = lang;
    // The login page reads this device's language: after signing out, it
    // should greet the learner in the language their account uses.
    if (accountLang) storage.setString(DEVICE_KEY.lang, lang);
  }, [lang, accountLang]);

  const setStoryFlag = useCallback((key: string, value: string) => {
    setStoryFlags((prev) => {
      const next = { ...withBridgePath(prev ?? loadStoryFlags(learnerId), initialBridgePath), [key]: value };
      saveStoryFlags(learnerId, next);
      return next;
    });
    if (key === BRIDGE_PATH_FLAG && (value === "a" || value === "b")) {
      persistBridgePath(learnerId, value);
    }
  }, [learnerId, initialBridgePath]);

  // Every state write and side effect here runs *outside* the state updaters —
  // no server action or setState nested inside a setCompletedTaskKeys(prev =>)
  // callback, which would double-fire under StrictMode. The `includes` guard
  // makes a repeat call a no-op.
  const markComplete = useCallback(async (
    taskKey: TaskKey,
    badgeKey?: string,
    submission?: SubmissionContent,
    confidence?: Confidence,
  ) => {
    if (inFlight.current.has(taskKey)) return false;
    const item = preparePendingSave(pendingRef.current, { taskKey, badgeKey, submission, confidence });
    pendingRef.current = [...pendingRef.current.filter((p) => p.taskKey !== taskKey), item];
    setPending(pendingRef.current);
    storage.setJSON(queueKey, pendingRef.current);
    inFlight.current.add(taskKey);
    setSavingCount((n) => n + 1);
    try {
      if (submission) {
        const saved = await recordWritingSubmission(learnerId, taskKey, submission, item.submissionAttemptId!);
        if (!saved.ok) throw new Error('Writing not saved');
        setWriting((prev) => ({ ...prev, [taskKey]: submission }));
      }
      const saved = await completeTask(learnerId, taskKey, badgeKey, confidence);
      if (!saved.ok) throw new Error('Completion not saved');
      const awardedTrack = findTrackForTask(taskKey);
      if (awardedTrack && isTrackComplete(awardedTrack, [...completedRef.current, taskKey])) {
        const awarded = await awardCertificate(learnerId, awardedTrack.key);
        if (!awarded.ok) throw new Error('Award not saved');
      }
      pendingRef.current = pendingRef.current.filter((p) => p.taskKey !== taskKey);
      setPending(pendingRef.current);
      storage.setJSON(queueKey, pendingRef.current);
    } catch {
      return false; // Retain the payload and expose Retry in the Job Card, including after reload.
    } finally {
      inFlight.current.delete(taskKey);
      setSavingCount((n) => n - 1);
    }

    if (completedRef.current.includes(taskKey)) return true;
    const next = [...completedRef.current, taskKey];
    completedRef.current = next;
    setCompletedTaskKeys(next);

    // A configured reading pause opens the first (and only the first) time
    // this task completes — never set again, so a learner who finished it
    // before this shipped is never retroactively gated (Act I onboarding plan,
    // Phase 4). The Job Card reads this flag directly; see read-pause.ts.
    if (TASKS[taskKey]?.readPause && storyFlagsRef.current[readPauseFlagKey(taskKey)] === undefined) {
      setStoryFlag(readPauseFlagKey(taskKey), "unread");
    }

    const track = findTrackForTask(taskKey);
    if (track && isTrackComplete(track, next)) {
      setCertificateTrackKeys((c) => (c.includes(track.key) ? c : [...c, track.key]));


      // A level-up moment (when this was the level's last track) takes
      // priority over the smaller per-track celebration - only one modal
      // shows for a task completion that finishes both at once.
      const level = levelForTrack(track.key);
      const path = routeBridgePath(courseRoute);
      const upcoming = isLevelComplete(level, next, path) ? nextCourseLevel(level, courseRoute) : null;
      // An act opener's moment belongs to ActIntro, so it records no card
      // (and no trophy either, as before) rather than one nobody can dismiss.
      // The last core day has no next level until a direction is chosen, so
      // Act II's end moment is its own card (courseFinaleFor).
      const card = upcoming ? levelUpCardFor(upcoming)
        : isLevelComplete(level, next, path) ? courseFinaleFor(level, courseRoute) : null;
      if (card) setCelebrateLevel(card);
      else if (!upcoming?.levelUp) setCelebrateTrack(track);
    }

    // A task with its own reading pause already sends the learner to this
    // same reply through the Job Card; the quiet corner toast would be a
    // second voice pointing at the same thing.
    if (storyMailAfter(taskKey) && !TASKS[taskKey]?.readPause) setMariaNoteTaskKey(taskKey);

    setJustEarnedPoints(POINTS_PER_TASK);
    if (pointsTimer.current) clearTimeout(pointsTimer.current);
    pointsTimer.current = setTimeout(() => setJustEarnedPoints(null), 2200);



    // Completion alone is not evidence of an independent, clean skill run.
    return true;
  }, [learnerId, courseRoute, queueKey, setCelebrateLevel, setStoryFlag]);

  const restartLevel = useCallback(async (level: Level) => {
    const result = await restartLevelProgress(learnerId, level.key);
    if (!result.ok) return;
    if (level.key === 'level1') {
      setOpeningReplies([]);
      storage.remove(`ws-opening-draft:${learnerId}`);
    }
    const path = routeBridgePath(courseRoute);
    const taskKeys = new Set(taskKeysForLevel(level, path));
    for (const task of taskKeys) storage.removePrefix(`ws-task-draft:${learnerId}:${task}:`);
    const trackKeys = new Set(path && level.pathTracks ? [level.pathTracks[path]] : level.trackKeys);
    pendingRef.current = pendingRef.current.filter(item => !taskKeys.has(item.taskKey));
    setPending(pendingRef.current);
    storage.setJSON(queueKey, pendingRef.current);
    completedRef.current = completedRef.current.filter((k) => !taskKeys.has(k));
    setCompletedTaskKeys(completedRef.current);
    setCertificateTrackKeys((prev) => prev.filter((k) => !trackKeys.has(k)));

    const clearedFlags = { ...storyFlags };
    for (const flag of storyFlagKeysForTasks(taskKeys)) delete clearedFlags[flag];
    setStoryFlags(clearedFlags);
    saveStoryFlags(learnerId, clearedFlags);

    setCelebrateTrack(null);
    setCelebrateLevel(null);
    setMariaNoteTaskKey(null);
    setProgressEpoch((n) => n + 1);

  }, [learnerId, storyFlags, courseRoute, queueKey, setCelebrateLevel]);

  const getRung = useCallback((skillKey: string) => rungFor(rungMap, skillKey), [rungMap]);

  const recordSkillRun = useCallback((skillKey: string, opts: { clean: boolean }) => {
    applySkillRun(skillKey, opts.clean);
  }, [applySkillRun]);

  const dismissCelebration = useCallback(() => setCelebrateTrack(null), []);
  const dismissLevelCelebration = useCallback(() => setCelebrateLevel(null), [setCelebrateLevel]);
  const dismissMariaNote = useCallback(() => setMariaNoteTaskKey(null), []);

  // One object identity per real state change. Without this every provider
  // render (a points tick, a celebration) hands every `useProgress()` consumer
  // a brand-new value and re-renders all of them.
  const value = useMemo<ProgressValue>(
    () => ({
      courseRoute, chooseCourseRoute, routeSaving,
      saveError: isClient && (routeError || skillSyncError || (pending.length > 0 && savingCount === 0)),
      saving: savingCount > 0,
      writing, openingReplies, setOpeningReplies, saveOpeningReply,
      retrySave: async () => {
        await skillSync.retry();
        if (routeError && routeAttempt.current) void chooseCourseRoute(routeAttempt.current);
        for (const item of [...pendingRef.current]) await markComplete(item.taskKey, item.badgeKey, item.submission, item.confidence);
      },
      learnerId,
      displayName,
      completedTaskKeys,
      points: completedTaskKeys.length * POINTS_PER_TASK,
      justEarnedPoints,
      certificateTrackKeys,
      celebrateTrack,
      celebrateLevel,
      celebrateReturning,
      currentTrack: activeTrack(completedTaskKeys, routeBridgePath(courseRoute), courseRoute),
      bridgePath: routeBridgePath(courseRoute),
      progressEpoch,
      storyFlags,
      setStoryFlag,
      markComplete,
      restartLevel,
      dismissCelebration,
      dismissLevelCelebration,
      mariaNoteTaskKey,
      dismissMariaNote,
      lang,
      setLang,
      bigText,
      setBigText,
      rungMap,
      getRung,
      recordSkillRun,
      pendingFeedback,
      dismissFeedback,
    }),
    [
      skillSync, skillSyncError, courseRoute, chooseCourseRoute, routeSaving, routeError, pending, savingCount, writing, openingReplies, saveOpeningReply, isClient,
      learnerId,
      displayName,
      completedTaskKeys,
      justEarnedPoints,
      certificateTrackKeys,
      celebrateTrack,
      celebrateLevel,
      celebrateReturning,
      progressEpoch,
      storyFlags,
      setStoryFlag,
      markComplete,
      restartLevel,
      dismissCelebration,
      dismissLevelCelebration,
      mariaNoteTaskKey,
      dismissMariaNote,
      lang,
      setLang,
      bigText,
      setBigText,
      rungMap,
      getRung,
      recordSkillRun,
      pendingFeedback,
      dismissFeedback,
    ],
  );

  return <ProgressContext.Provider value={value}>{children}</ProgressContext.Provider>;
}

export function useProgress() {
  const ctx = useContext(ProgressContext);
  if (!ctx) throw new Error("useProgress must be used within ProgressProvider");
  return ctx;
}
