import { z } from "zod";
import { publicProcedure, router } from "../index.js";
import {
	getProviderConfig,
	saveProviderConfig,
	validateEmbeddingKey,
} from "../modules/configManager.js";

const providerConfigInput = z.object({
	providerType: z.enum(["openai", "claude", "deepseek", "compatible"]),
	apiBase: z.string().min(1),
	apiKey: z.string().min(1),
	modelName: z.string().min(1),
	// Embedding configuration (optional)
	embeddingApiBase: z.string().optional(),
	embeddingApiKey: z.string().optional(),
	embeddingModel: z.string().optional(),
});

const validateEmbeddingKeyInput = z.object({
	apiBase: z.string().min(1),
	apiKey: z.string().min(1),
	model: z.string().optional(),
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

	validateEmbeddingKey: publicProcedure
		.input(validateEmbeddingKeyInput)
		.mutation(async ({ input }) => {
			return validateEmbeddingKey(input.apiBase, input.apiKey, input.model);
		}),
});
