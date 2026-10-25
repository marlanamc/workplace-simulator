import { and, eq, gt, lte } from 'drizzle-orm';
import { getDb } from './client';
import { sessions } from './schema';

export async function createSession(id: string, learnerId: string, expiresAt: Date, now: Date) {
  const db = getDb();
  await db.delete(sessions).where(lte(sessions.expiresAt, now));
  await db.insert(sessions).values({ id, learnerId, expiresAt });
}
export function activeSessionQuery(db: Pick<ReturnType<typeof getDb>, "select">, id: string, learnerId: string, now: Date) {
  return db.select({ id: sessions.id }).from(sessions)
    .where(and(eq(sessions.id, id), eq(sessions.learnerId, learnerId), gt(sessions.expiresAt, now))).limit(1);
}
export async function sessionIsActive(id: string, learnerId: string, now: Date): Promise<boolean> {
  return (await activeSessionQuery(getDb(), id, learnerId, now)).length === 1;
}
export async function revokeSession(id: string) {
  await getDb().delete(sessions).where(eq(sessions.id, id));
}
