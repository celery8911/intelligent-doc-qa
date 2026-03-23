import { z } from 'zod';
import { publicProcedure, router } from '../index.js';
import { ask } from '../modules/qaEngine.js';

const askInput = z.object({
  question: z.string().min(1),
  sessionId: z.string().min(1),
});

export const qaRouter = router({
  ask: publicProcedure
    .input(askInput)
    .mutation(async ({ input }) => {
      // 60 second timeout handled at the infrastructure level;
      // the procedure itself delegates to qaEngine.ask
      return ask(input.question, input.sessionId);
    }),
});
