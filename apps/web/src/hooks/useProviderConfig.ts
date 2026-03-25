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
	const [isDirty, setIsDirty] = useState(false);

	const { data: config } = useQuery(trpc.config.getProvider.queryOptions());

	useEffect(() => {
		if (config) {
			setProviderType(config.providerType as ProviderType);
			setApiBase(config.apiBase ?? "");
			setApiKey(config.apiKey ?? ""); // 显示后端返回的脱敏 key
			setModelName(config.modelName ?? "");
			setIsDirty(false);
		}
	}, [config]);

	const saveMutation = useMutation(
		trpc.config.saveProvider.mutationOptions({
			onSuccess: () => {
				toast.success("配置已保存");
				setIsDirty(false);
			},
			onError: (err) => toast.error(err.message),
		}),
	);

	const markDirty = () => setIsDirty(true);

	const save = () =>
		saveMutation.mutate({ providerType, apiBase, apiKey, modelName });

	return {
		providerType,
		setProviderType: (v: ProviderType) => {
			setProviderType(v);
			// 自动填充该 provider 的默认配置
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
		isDirty,
		setIsDirty,
		save,
		isSaving: saveMutation.isPending,
	};
}
