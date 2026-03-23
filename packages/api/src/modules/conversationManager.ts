import { randomUUID } from 'crypto';
import { TRPCError } from '@trpc/server';
import { asc, count, desc, eq, min, and } from 'drizzle-orm';
import { db } from '@intelligent-doc-qa/db';
import { sessions, turns } from '@intelligent-doc-qa/db';

export interface Turn {
  turnId: string;
  question: string;
  answer: string;
  sources: string[];
  timestamp: Date;
}

export interface Session {
  sessionId: string;
  createdAt: Date;
  turns: Turn[];
}

const MAX_TURNS = 50;

export async function createSession(): Promise<Session> {
  const sessionId = randomUUID();
  const createdAt = new Date();

  await db.insert(sessions).values({ sessionId, createdAt });

  return { sessionId, createdAt, turns: [] };
}

export async function getHistory(sessionId: string): Promise<Turn[]> {
  const session = await db
    .select()
    .from(sessions)
    .where(eq(sessions.sessionId, sessionId));

  if (session.length === 0) {
    throw new TRPCError({
      code: 'NOT_FOUND',
      message: `会话 ID ${sessionId} 不存在`,
    });
  }

  const rows = await db
    .select()
    .from(turns)
    .where(eq(turns.sessionId, sessionId))
    .orderBy(asc(turns.turnIndex));

  return rows.map((row) => ({
    turnId: row.turnId,
    question: row.question,
    answer: row.answer,
    sources: JSON.parse(row.sources) as string[],
    timestamp: row.timestamp,
  }));
}

export async function appendTurn(sessionId: string, turn: Turn): Promise<void> {
  const session = await db
    .select()
    .from(sessions)
    .where(eq(sessions.sessionId, sessionId));

  if (session.length === 0) {
    throw new TRPCError({
      code: 'NOT_FOUND',
      message: `会话 ID ${sessionId} 不存在`,
    });
  }

  await db.transaction(async (tx) => {
    // Count current turns
    const [countResult] = await tx
      .select({ total: count() })
      .from(turns)
      .where(eq(turns.sessionId, sessionId));

    const total = countResult?.total ?? 0;

    // If at or over limit, delete the earliest turn
    if (total >= MAX_TURNS) {
      const [minResult] = await tx
        .select({ minIndex: min(turns.turnIndex) })
        .from(turns)
        .where(eq(turns.sessionId, sessionId));

      if (minResult?.minIndex !== null && minResult?.minIndex !== undefined) {
        await tx
          .delete(turns)
          .where(
            and(
              eq(turns.sessionId, sessionId),
              eq(turns.turnIndex, minResult.minIndex),
            ),
          );
      }
    }

    // Determine next turnIndex: max existing index + 1, or 0 if first
    const existingTurns = await tx
      .select({ turnIndex: turns.turnIndex })
      .from(turns)
      .where(eq(turns.sessionId, sessionId))
      .orderBy(asc(turns.turnIndex));

    const nextIndex =
      existingTurns.length === 0
        ? 0
        : (existingTurns[existingTurns.length - 1]?.turnIndex ?? -1) + 1;

    await tx.insert(turns).values({
      turnId: turn.turnId,
      sessionId,
      question: turn.question,
      answer: turn.answer,
      sources: JSON.stringify(turn.sources),
      timestamp: turn.timestamp,
      turnIndex: nextIndex,
    });
  });
}

export async function listSessions(): Promise<{ sessionId: string; createdAt: Date; turnCount: number; title: string | null }[]> {
  const rows = await db
    .select({ sessionId: sessions.sessionId, createdAt: sessions.createdAt })
    .from(sessions)
    .orderBy(desc(sessions.createdAt));

  const result = await Promise.all(
    rows.map(async (row) => {
      const [countResult] = await db
        .select({ total: count() })
        .from(turns)
        .where(eq(turns.sessionId, row.sessionId));

      const [firstTurn] = await db
        .select({ question: turns.question })
        .from(turns)
        .where(eq(turns.sessionId, row.sessionId))
        .orderBy(asc(turns.turnIndex))
        .limit(1);

      return {
        sessionId: row.sessionId,
        createdAt: row.createdAt,
        turnCount: countResult?.total ?? 0,
        title: firstTurn?.question ?? null,
      };
    }),
  );
  return result;
}

export async function deleteSession(sessionId: string): Promise<void> {
  const session = await db
    .select()
    .from(sessions)
    .where(eq(sessions.sessionId, sessionId));

  if (session.length === 0) {
    throw new TRPCError({
      code: 'NOT_FOUND',
      message: `会话 ID ${sessionId} 不存在`,
    });
  }

  await db.transaction(async (tx) => {
    // turns are cascade-deleted via FK, but explicit delete is safe
    await tx.delete(turns).where(eq(turns.sessionId, sessionId));
    await tx.delete(sessions).where(eq(sessions.sessionId, sessionId));
  });
}
