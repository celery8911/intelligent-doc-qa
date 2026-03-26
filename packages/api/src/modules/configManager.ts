import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";
import { config, db } from "@intelligent-doc-qa/db";
import { env } from "@intelligent-doc-qa/env/server";
import { TRPCError } from "@trpc/server";
import { eq } from "drizzle-orm";

export interface ProviderConfig {
	providerType: "openai" | "claude" | "deepseek" | "compatible";
	apiBase: string;
	apiKey: string;
	modelName: string;
	// Embedding configuration (optional)
	embeddingApiBase?: string;
	embeddingApiKey?: string;
	embeddingModel?: string;
}

export interface ProviderConfigMasked {
	providerType: "openai" | "claude" | "deepseek" | "compatible";
	apiBase: string;
	apiKey: string; // 脱敏后的值，如 "sk-1****"
	modelName: string;
	// Embedding configuration (optional, masked)
	embeddingApiBase?: string;
	embeddingApiKey?: string; // 脱敏后的值，如 "sk-1****"
	embeddingModel?: string;
}

const PROVIDER_CONFIG_KEY = "provider_config";
const VALID_PROVIDER_TYPES = [
	"openai",
	"claude",
	"deepseek",
	"compatible",
] as const;

function getEncryptionKey(): Buffer {
	return Buffer.from(env.ENCRYPTION_KEY, "hex");
}

function encrypt(text: string): string {
	const key = getEncryptionKey();
	const iv = randomBytes(12); // 96-bit IV for GCM
	const cipher = createCipheriv("aes-256-gcm", key, iv);
	const encrypted = Buffer.concat([
		cipher.update(text, "utf8"),
		cipher.final(),
	]);
	const authTag = cipher.getAuthTag();
	return `${iv.toString("hex")}:${authTag.toString("hex")}:${encrypted.toString("hex")}`;
}

function decrypt(encryptedText: string): string {
	const key = getEncryptionKey();
	const [ivHex, authTagHex, encryptedHex] = encryptedText.split(":");
	const iv = Buffer.from(ivHex ?? "", "hex");
	const authTag = Buffer.from(authTagHex ?? "", "hex");
	const encrypted = Buffer.from(encryptedHex ?? "", "hex");
	const decipher = createDecipheriv("aes-256-gcm", key, iv);
	decipher.setAuthTag(authTag);
	return decipher.update(encrypted) + decipher.final("utf8");
}

function maskApiKey(apiKey: string): string {
	if (apiKey.length <= 4) {
		return `${apiKey}****`;
	}
	return `${apiKey.slice(0, 4)}****`;
}

function validateConfig(config: Partial<ProviderConfig>): void {
	const requiredFields: (keyof ProviderConfig)[] = [
		"providerType",
		"apiBase",
		"apiKey",
		"modelName",
	];

	for (const field of requiredFields) {
		if (!config[field]) {
			throw new TRPCError({
				code: "BAD_REQUEST",
				message: `缺少必填字段：${field}`,
			});
		}
	}

	if (
		!VALID_PROVIDER_TYPES.includes(
			config.providerType as ProviderConfig["providerType"],
		)
	) {
		throw new TRPCError({
			code: "BAD_REQUEST",
			message: `providerType 必须是 ${VALID_PROVIDER_TYPES.join(" | ")} 之一`,
		});
	}

	// Validate embedding fields if provided
	if (config.embeddingApiKey && !config.embeddingApiBase) {
		throw new TRPCError({
			code: "BAD_REQUEST",
			message: "配置了 embeddingApiKey 时必须提供 embeddingApiBase",
		});
	}

	if (config.embeddingApiBase && !config.embeddingApiKey) {
		throw new TRPCError({
			code: "BAD_REQUEST",
			message: "配置了 embeddingApiBase 时必须提供 embeddingApiKey",
		});
	}

	// Validate URL format for embedding endpoint if provided
	if (config.embeddingApiBase) {
		try {
			new URL(config.embeddingApiBase);
		} catch {
			throw new TRPCError({
				code: "BAD_REQUEST",
				message: "embeddingApiBase 必须是有效的 URL",
			});
		}
	}
}

function isMaskedKey(key: string): boolean {
	return key.includes("****");
}

export async function saveProviderConfig(
	providerConfig: ProviderConfig,
): Promise<void> {
	validateConfig(providerConfig);

	// Fetch existing config to preserve masked keys
	const existingRows = await db
		.select()
		.from(config)
		.where(eq(config.key, PROVIDER_CONFIG_KEY));

	const existing =
		existingRows.length > 0
			? (JSON.parse(existingRows[0]?.value ?? "{}") as {
					apiKey?: string;
					embeddingApiKey?: string;
				})
			: null;

	// If the incoming key is masked (e.g. "sk-1****"), keep the existing encrypted value
	const encryptedApiKey = isMaskedKey(providerConfig.apiKey)
		? (existing?.apiKey ?? encrypt(providerConfig.apiKey))
		: encrypt(providerConfig.apiKey);

	const encryptedEmbeddingApiKey = providerConfig.embeddingApiKey
		? isMaskedKey(providerConfig.embeddingApiKey)
			? (existing?.embeddingApiKey ?? encrypt(providerConfig.embeddingApiKey))
			: encrypt(providerConfig.embeddingApiKey)
		: undefined;

	const value = JSON.stringify({
		providerType: providerConfig.providerType,
		apiBase: providerConfig.apiBase,
		apiKey: encryptedApiKey,
		modelName: providerConfig.modelName,
		embeddingApiBase: providerConfig.embeddingApiBase,
		embeddingApiKey: encryptedEmbeddingApiKey,
		embeddingModel: providerConfig.embeddingModel,
	});

	console.log("[ConfigManager] Saving provider config with embedding settings");

	await db
		.insert(config)
		.values({ key: PROVIDER_CONFIG_KEY, value })
		.onConflictDoUpdate({
			target: config.key,
			set: { value },
		});
}

export async function getProviderConfig(): Promise<ProviderConfigMasked> {
	const rows = await db
		.select()
		.from(config)
		.where(eq(config.key, PROVIDER_CONFIG_KEY));

	if (rows.length === 0) {
		throw new TRPCError({
			code: "NOT_FOUND",
			message: "尚未配置 AI 服务提供商",
		});
	}

	const stored = JSON.parse(rows[0]?.value ?? "{}") as {
		providerType: ProviderConfig["providerType"];
		apiBase: string;
		apiKey: string;
		modelName: string;
		embeddingApiBase?: string;
		embeddingApiKey?: string;
		embeddingModel?: string;
	};

	return {
		providerType: stored.providerType,
		apiBase: stored.apiBase,
		apiKey: maskApiKey(decrypt(stored.apiKey)),
		modelName: stored.modelName,
		embeddingApiBase: stored.embeddingApiBase,
		embeddingApiKey: stored.embeddingApiKey
			? maskApiKey(decrypt(stored.embeddingApiKey))
			: undefined,
		embeddingModel: stored.embeddingModel,
	};
}

export async function getActiveProvider(): Promise<ProviderConfig> {
	const rows = await db
		.select()
		.from(config)
		.where(eq(config.key, PROVIDER_CONFIG_KEY));

	if (rows.length === 0) {
		throw new TRPCError({
			code: "NOT_FOUND",
			message: "尚未配置 AI 服务提供商",
		});
	}

	const stored = JSON.parse(rows[0]?.value ?? "{}") as {
		providerType: ProviderConfig["providerType"];
		apiBase: string;
		apiKey: string;
		modelName: string;
		embeddingApiBase?: string;
		embeddingApiKey?: string;
		embeddingModel?: string;
	};

	return {
		providerType: stored.providerType,
		apiBase: stored.apiBase,
		apiKey: decrypt(stored.apiKey),
		modelName: stored.modelName,
		embeddingApiBase: stored.embeddingApiBase,
		embeddingApiKey: stored.embeddingApiKey
			? decrypt(stored.embeddingApiKey)
			: undefined,
		embeddingModel: stored.embeddingModel,
	};
}

export interface EmbeddingValidationResult {
	valid: boolean;
	error?: string;
}

export async function validateEmbeddingKey(
	apiBase: string,
	apiKey: string,
	model?: string,
): Promise<EmbeddingValidationResult> {
	try {
		// Validate URL format
		try {
			new URL(apiBase);
		} catch {
			return {
				valid: false,
				error: "Invalid API endpoint URL format",
			};
		}

		// Make test embedding call to OpenAI API
		const testModel = model || "text-embedding-3-small";
		const response = await fetch(`${apiBase}/embeddings`, {
			method: "POST",
			headers: {
				"Content-Type": "application/json",
				Authorization: `Bearer ${apiKey}`,
			},
			body: JSON.stringify({
				model: testModel,
				input: "test",
			}),
		});

		if (!response.ok) {
			const errorData = (await response.json().catch(() => ({}))) as {
				error?: { message?: string; type?: string };
			};

			// Handle specific error types
			if (response.status === 401) {
				return {
					valid: false,
					error: "Invalid API key - authentication failed",
				};
			}

			if (response.status === 403) {
				return {
					valid: false,
					error: "Insufficient permissions - API key lacks embedding access",
				};
			}

			if (response.status === 404) {
				return {
					valid: false,
					error: `Model '${testModel}' not found or not available`,
				};
			}

			return {
				valid: false,
				error:
					errorData.error?.message ||
					`API request failed with status ${response.status}`,
			};
		}

		// Validation successful
		console.log(
			"[ConfigManager] Embedding key validation successful for model:",
			testModel,
		);
		return { valid: true };
	} catch (error) {
		// Handle network errors
		if (error instanceof TypeError && error.message.includes("fetch")) {
			return {
				valid: false,
				error: "Network error - unable to reach API endpoint",
			};
		}

		console.error("[ConfigManager] Embedding key validation error:", error);
		return {
			valid: false,
			error:
				error instanceof Error
					? error.message
					: "Unknown validation error occurred",
		};
	}
}
