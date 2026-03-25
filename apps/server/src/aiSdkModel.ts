import { createOpenAI } from "@ai-sdk/openai";
import { getActiveProvider } from "@intelligent-doc-qa/api/modules/configManager";

/**
 * 根据 configManager 中的 provider 配置，返回 Vercel AI SDK 兼容的 model 对象。
 * 所有 provider 类型均通过 createOpenAI 的兼容模式处理：
 *   - openai:     使用默认 baseURL
 *   - deepseek:   baseURL = https://api.deepseek.com
 *   - claude:     使用 config.apiBase（Anthropic OpenAI 兼容端点）
 *   - compatible: 使用 config.apiBase
 */
export async function getAiSdkModel() {
	const providerConfig = await getActiveProvider();

	let baseURL: string | undefined;
	switch (providerConfig.providerType) {
		case "openai":
			baseURL = undefined;
			break;
		case "deepseek":
			baseURL = "https://api.deepseek.com";
			break;
		case "claude":
		case "compatible":
			baseURL = providerConfig.apiBase || undefined;
			break;
	}

	const provider = createOpenAI({
		apiKey: providerConfig.apiKey,
		baseURL,
		compatibility: "strict", // 使用严格的 OpenAI 兼容模式，避免使用新的 responses API
	});

	return provider.chat(providerConfig.modelName);
}
