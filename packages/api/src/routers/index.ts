import { publicProcedure, router } from "../index.js";
import { documentsRouter } from './documents.js';
import { qaRouter } from './qa.js';
import { sessionsRouter } from './sessions.js';
import { configRouter } from './config.js';

export const appRouter = router({
  healthCheck: publicProcedure.query(() => {
    return "OK";
  }),
  documents: documentsRouter,
  qa: qaRouter,
  sessions: sessionsRouter,
  config: configRouter,
});

export type AppRouter = typeof appRouter;
