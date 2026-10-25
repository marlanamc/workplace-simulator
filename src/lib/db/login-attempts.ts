import { createHmac } from 'node:crypto';
import { sql, type SQL } from 'drizzle-orm';
import { getDb } from './client';

/** Same normalized identity as the unique login index; never persist names/PINs here. */
export function loginAttemptKey(name: string, classCode: string): string {
  const secret = process.env.SESSION_SECRET;
  if (!secret) throw new Error('SESSION_SECRET is not set');
  return createHmac('sha256', secret).update(JSON.stringify([name.trim().toLowerCase(), classCode.trim().toUpperCase()])).digest('hex');
}

/** Atomic reservation: at most five attempts per identity per fifteen minutes,
 * shared by all server instances. Successful attempts also consume a reservation. */
export function loginAttemptStatement(key: string, now: SQL = sql`CURRENT_TIMESTAMP`) {
  return sql`WITH expired AS (
    DELETE FROM login_attempts WHERE identity_key <> ${key} AND window_started_at < ${now} - interval '1 day'
  )
  INSERT INTO login_attempts (identity_key, attempts, window_started_at) VALUES (${key}, 1, ${now})
  ON CONFLICT (identity_key) DO UPDATE SET
    attempts = CASE WHEN login_attempts.window_started_at <= ${now} - interval '15 minutes' THEN 1 ELSE login_attempts.attempts + 1 END,
    window_started_at = CASE WHEN login_attempts.window_started_at <= ${now} - interval '15 minutes' THEN ${now} ELSE login_attempts.window_started_at END
  WHERE login_attempts.window_started_at <= ${now} - interval '15 minutes' OR login_attempts.attempts < 5
  RETURNING attempts`;
}

export async function claimLoginAttempt(name: string, classCode: string): Promise<boolean> {
  const result = await getDb().execute(loginAttemptStatement(loginAttemptKey(name, classCode)));
  return result.rows.length === 1;
}
