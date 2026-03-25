import { publicProcedure, router } from "../index.js";
import { configRouter } from "./config.js";
import { documentsRouter } from "./documents.js";
import { sessionsRouter } from "./sessions.js";

export const appRouter = router({
	healthCheck: publicProcedure.query(() => {
		return "OK";
	}),
	documents: documentsRouter,
	sessions: sessionsRouter,
	config: configRouter,
});

export type AppRouter = typeof appRouter;
