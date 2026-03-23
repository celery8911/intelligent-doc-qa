import { z } from 'zod';
import { publicProcedure, router } from '../index.js';
import {
  createSession,
  getHistory,
  deleteSession,
  listSessions,
} from '../modules/conversationManager.js';

const sessionIdInput = z.object({
  sessionId: z.string().min(1),
});

export const sessionsRouter = router({
  create: publicProcedure.mutation(async () => {
    return createSession();
  }),

  list: publicProcedure.query(async () => {
    return listSessions();
  }),

  getHistory: publicProcedure
    .input(sessionIdInput)
    .query(async ({ input }) => {
      return getHistory(input.sessionId);
    }),

  delete: publicProcedure
    .input(sessionIdInput)
    .mutation(async ({ input }) => {
      await deleteSession(input.sessionId);
      return { success: true };
    }),
});
