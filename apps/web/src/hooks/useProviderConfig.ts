"use client";

import { useMutation, useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { trpc } from "@/utils/trpc";

export type ProviderType = "openai" | "claude" | "deepseek" | "compatible";

// Provider 预设配置
const PROVIDER_DEFAULTS: Record<
	ProviderType,
	{ apiBase: string; modelName: string }
> = {
	openai: {
		apiBase: "https://api.openai.com/v1",
		modelName: "gpt-4o",
	},
	claude: {
		apiBase: "https://api.anthropic.com/v1",
		modelName: "claude-3-5-sonnet-20241022",
	},
	deepseek: {
		apiBase: "https://api.deepseek.com/v1",
		modelName: "deepseek-chat",
	},
	compatible: {
		apiBase: "http://localhost:11434/v1",
		modelName: "llama3",
	},
};

export function useProviderConfig() {
	const [providerType, setProviderType] = useState<ProviderType>("openai");
	const [apiBase, setApiBase] = useState("");
	const [apiKey, setApiKey] = useState("");
	const [modelName, setModelName] = useState("");
	// Embedding configuration state
	const [embeddingApiBase, setEmbeddingApiBase] = useState("");
	const [embeddingApiKey, setEmbeddingApiKey] = useState("");
	const [embeddingModel, setEmbeddingModel] = useState("");
	const [embeddingValidationError, setEmbeddingValidationError] = useState<
		string | undefined
	>();
	const [isDirty, setIsDirty] = useState(false);

	const { data: config, refetch } = useQuery(
		trpc.config.getProvider.queryOptions(),
	);

	useEffect(() => {
		// 从服务器配置加载到本地状态
		if (config) {
			setProviderType(config.providerType as ProviderType);
			setApiBase(config.apiBase ?? "");
			setApiKey(config.apiKey ?? ""); // 显示后端返回的脱敏 key
			setModelName(config.modelName ?? "");
			// Load embedding configuration
			setEmbeddingApiBase(config.embeddingApiBase ?? "");
			setEmbeddingApiKey(config.embeddingApiKey ?? "");
			setEmbeddingModel(config.embeddingModel ?? "text-embedding-3-small");
			setEmbeddingValidationError(undefined);
			setIsDirty(false);
		}
	}, [config]);

	// 从服务器配置加载到本地状态
	const loadFromConfig = (cfg: typeof config) => {
		if (cfg) {
			setProviderType(cfg.providerType as ProviderType);
			setApiBase(cfg.apiBase ?? "");
			setApiKey(cfg.apiKey ?? ""); // 显示后端返回的脱敏 key
			setModelName(cfg.modelName ?? "");
			// Load embedding configuration
			setEmbeddingApiBase(cfg.embeddingApiBase ?? "");
			setEmbeddingApiKey(cfg.embeddingApiKey ?? "");
			setEmbeddingModel(cfg.embeddingModel ?? "text-embedding-3-small");
			setEmbeddingValidationError(undefined);
			setIsDirty(false);
		}
	};

	const validateEmbeddingMutation = useMutation(
		trpc.config.validateEmbeddingKey.mutationOptions({
			onSuccess: (result) => {
				if (!result.valid) {
					setEmbeddingValidationError(result.error);
				} else {
					setEmbeddingValidationError(undefined);
				}
			},
			onError: (err) => {
				setEmbeddingValidationError(err.message);
			},
		}),
	);

	const saveMutation = useMutation(
		trpc.config.saveProvider.mutationOptions({
			onSuccess: () => {
				toast.success("配置已保存");
				setIsDirty(false);
				setEmbeddingValidationError(undefined);
			},
			onError: (err) => toast.error(err.message),
		}),
	);

	const markDirty = () => setIsDirty(true);

	const save = async () => {
		// Validate embedding key if configured
		if (embeddingApiKey && embeddingApiBase) {
			const result = await validateEmbeddingMutation.mutateAsync({
				apiBase: embeddingApiBase,
				apiKey: embeddingApiKey,
				model: embeddingModel || undefined,
			});

			if (!result.valid) {
				toast.error("Embedding key validation failed");
				return;
			}
		}

		saveMutation.mutate({
			providerType,
			apiBase,
			apiKey,
			modelName,
			embeddingApiBase: embeddingApiBase || undefined,
			embeddingApiKey: embeddingApiKey || undefined,
			embeddingModel: embeddingModel || undefined,
		});
	};

	// Discard 功能：重新加载服务器配置
	const discard = async () => {
		const { data } = await refetch();
		loadFromConfig(data);
	};

	return {
		providerType,
		setProviderType: (v: ProviderType) => {
			setProviderType(v);
			// 如果切换到已配置的 provider，保持当前配置
			if (config && config.providerType === v) {
				// 切回已配置的 provider，不做任何改变
				return;
			}
			// 切换到新 provider，自动填充默认配置
			const defaults = PROVIDER_DEFAULTS[v];
			setApiBase(defaults.apiBase);
			setModelName(defaults.modelName);
			// 清空 API Key，要求用户为新 provider 输入
			setApiKey("");
			markDirty();
		},
		apiBase,
		setApiBase: (v: string) => {
			setApiBase(v);
			markDirty();
		},
		apiKey,
		setApiKey: (v: string) => {
			setApiKey(v);
			markDirty();
		},
		modelName,
		setModelName: (v: string) => {
			setModelName(v);
			markDirty();
		},
		// Embedding configuration
		embeddingApiBase,
		setEmbeddingApiBase: (v: string) => {
			setEmbeddingApiBase(v);
			setEmbeddingValidationError(undefined);
			markDirty();
		},
		embeddingApiKey,
		setEmbeddingApiKey: (v: string) => {
			setEmbeddingApiKey(v);
			setEmbeddingValidationError(undefined);
			markDirty();
		},
		embeddingModel,
		setEmbeddingModel: (v: string) => {
			setEmbeddingModel(v);
			setEmbeddingValidationError(undefined);
			markDirty();
		},
		embeddingValidationError,
		isDirty,
		setIsDirty,
		save,
		discard,
		isSaving: saveMutation.isPending,
	};
}
