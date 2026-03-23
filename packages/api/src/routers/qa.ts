import { z } from 'zod';
import { publicProcedure, router } from '../index.js';
import { ask } from '../modules/qaEngine.js';

const askInput = z.object({
  question: z.string().min(1),
  sessionId: z.string().min(1),
  documentIds: z.array(z.string()).optional(),
});

export const qaRouter = router({
  ask: publicProcedure
    .input(askInput)
    .mutation(async ({ input }) => {
      return ask(input.question, input.sessionId, input.documentIds);
    }),
});
