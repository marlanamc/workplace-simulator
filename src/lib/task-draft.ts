export type DraftValidator = (value: unknown) => boolean;
const plainRecord = (value: unknown): value is Record<string, unknown> => !!value && typeof value === 'object' && !Array.isArray(value);
const safeKey = (key: string) => !['__proto__', 'constructor', 'prototype'].includes(key);
export const draftText: DraftValidator = value => typeof value === 'string' && value.length <= 200_000;
export const draftNullableText: DraftValidator = value => value === null || draftText(value);
export const draftChoice = (choices: readonly unknown[]): DraftValidator => value => choices.includes(value);
export const draftRecord = (check: DraftValidator): DraftValidator => value => plainRecord(value)
  && Object.keys(value).length <= 256 && Object.entries(value).every(([key, item]) => safeKey(key) && check(item));

/** Validate recursively against a concrete seed; empty records/arrays default to text values.
 * Nullable fields and structured empty records must supply an explicit validator. */
export function draftShape(value: unknown, seed: unknown, depth = 0): boolean {
  if (depth > 8) return false;
  if (seed === null) return value === null;
  if (typeof seed === 'string') return draftText(value);
  if (typeof seed === 'number') return typeof value === 'number' && Number.isFinite(value);
  if (typeof seed === 'boolean') return typeof value === 'boolean';
  if (Array.isArray(seed)) return Array.isArray(value) && value.length <= 256 && value.every(item => draftShape(item, seed[0] ?? '', depth + 1));
  if (!plainRecord(seed) || !plainRecord(value)) return false;
  const keys = Object.keys(seed);
  if (!keys.length) return draftRecord(draftText)(value);
  return Object.keys(value).length === keys.length && keys.every(key => safeKey(key) && Object.hasOwn(value, key) && draftShape(value[key], seed[key], depth + 1));
}

export function readDraft<T>(raw: string | null, seed: T, validate?: DraftValidator): T {
  if (!raw || raw.length > 1_000_000) return seed;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!plainRecord(parsed) || !Object.hasOwn(parsed, 'value')) return seed;
    return (validate ? validate(parsed.value) : draftShape(parsed.value, seed)) ? parsed.value as T : seed;
  } catch {
    return seed;
  }
}
