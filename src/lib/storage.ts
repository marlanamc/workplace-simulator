/**
 * One wrapper around `localStorage` so the try/catch (private browsing throws
 * on access) and the JSON parse guard live in a single place instead of being
 * re-implemented at every call site.
 *
 * Reads return a fallback. Writes report success; failed recovery-copy writes
 * are observable so the Job Card can explain what remains only in this tab.
 */

const failedWrites = new Set<string>();
const listeners = new Set<() => void>();
export const subscribeStorageFailures = (listener: () => void) => {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
};
export const hasStorageFailure = () => failedWrites.size > 0;
function recordWrite(key: string, ok: boolean): boolean {
  if (typeof window === "undefined") return ok;
  const before = failedWrites.size;
  if (ok) failedWrites.delete(key);
  else if (key.startsWith("ws-task-draft:") || key.startsWith("workplace:pending-saves:") || key.startsWith("ws-rungs:")) failedWrites.add(key);
  if (before !== failedWrites.size) queueMicrotask(() => listeners.forEach(listener => listener()));
  return ok;
}

function area(): Storage | null {
  try {
    if (typeof window === "undefined") return null;
    return window.localStorage;
  } catch {
    return null;
  }
}

export const storage = {
  getString(key: string): string | null {
    try {
      return area()?.getItem(key) ?? null;
    } catch {
      return null;
    }
  },

  setString(key: string, value: string): boolean {
    try {
      const local = area();
      if (!local) return recordWrite(key, false);
      local.setItem(key, value);
      return recordWrite(key, true);
    } catch {
      return recordWrite(key, false);
    }
  },

  getJSON<T>(key: string, fallback: T): T {
    try {
      const raw = area()?.getItem(key);
      if (!raw) return fallback;
      const parsed = JSON.parse(raw) as unknown;
      if (!parsed || typeof parsed !== "object") return fallback;
      return parsed as T;
    } catch {
      return fallback;
    }
  },

  setJSON(key: string, value: unknown): boolean {
    try {
      return storage.setString(key, JSON.stringify(value));
    } catch {
      return recordWrite(key, false);
    }
  },

  remove(key: string): void {
    try {
      area()?.removeItem(key);
    } catch {
      /* nothing stored, nothing to clear */
    }
  },

  removePrefix(prefix: string): void {
    try {
      const local = area();
      if (!local) return;
      const keys = Array.from({ length: local.length }, (_, i) => local.key(i));
      for (const key of keys) if (key?.startsWith(prefix)) local.removeItem(key);
    } catch { /* Storage may be unavailable on this device. */ }
  },
};

/**
 * Device-level settings — a shared classroom Chromebook set to Spanish or
 * bigger text should stay that way for the next person.
 */
export const DEVICE_KEY = {
  lang: "ws-lang",
  bigText: "ws-big-text",
  loginRecents: "ws-login-recents",
  /** The corner the learner moved the Job Card to. */
  jobCardCorner: "ws-job-card-corner",
} as const;

/** Per-learner keys — namespaced by learner id so accounts don't cross over. */
export const learnerKey = {
  storyFlags: (learnerId: string) => `ws-story-flags:${learnerId}`,
  rungs: (learnerId: string) => `ws-rungs:${learnerId}`,
  /** A language this learner chose here that the account has not confirmed yet. */
  pendingLang: (learnerId: string) => `ws-lang-pending:${learnerId}`,
} as const;
