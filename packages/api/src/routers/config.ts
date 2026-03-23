import { z } from 'zod';
import { publicProcedure, router } from '../index.js';
import {
  getProviderConfig,
  saveProviderConfig,
} from '../modules/configManager.js';

const providerConfigInput = z.object({
  providerType: z.enum(['openai', 'claude', 'deepseek', 'compatible']),
  apiBase: z.string().min(1),
  apiKey: z.string().min(1),
  modelName: z.string().min(1),
});

export const configRouter = router({
  getProvider: publicProcedure.query(async () => {
    return getProviderConfig();
  }),

  saveProvider: publicProcedure
    .input(providerConfigInput)
    .mutation(async ({ input }) => {
      await saveProviderConfig(input);
      return { success: true };
    }),
});
