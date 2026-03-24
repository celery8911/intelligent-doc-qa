"use client";

import { useMutation, useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { trpc } from "@/utils/trpc";

export type ProviderType = "openai" | "claude" | "deepseek" | "compatible";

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
