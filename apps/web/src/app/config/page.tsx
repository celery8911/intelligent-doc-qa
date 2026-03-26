"use client";

import { PageHeader } from "@intelligent-doc-qa/ui/components/page-header";
import { ApiOrchestration } from "@/components/config/api-orchestration";
import { EmbeddingConfiguration } from "@/components/config/embedding-configuration";
import { ProviderSwitcher } from "@/components/config/provider-switcher";
import { SystemHealth } from "@/components/config/system-health";
import { useProviderConfig } from "@/hooks/useProviderConfig";

export default function ConfigPage() {
	const {
		providerType,
		setProviderType,
		apiBase,
		setApiBase,
		apiKey,
		setApiKey,
		modelName,
		setModelName,
		embeddingApiBase,
		setEmbeddingApiBase,
		embeddingApiKey,
		setEmbeddingApiKey,
		embeddingModel,
		setEmbeddingModel,
		embeddingValidationError,
		isDirty,
		save,
		discard,
		isSaving,
	} = useProviderConfig();

	return (
		<>
			<PageHeader title="The Intelligent Layer" />

			<main className="flex-1 p-8 pb-32">
				<div className="mx-auto max-w-6xl">
					<header className="mb-10">
						<h2
							className="mb-2 font-extrabold text-4xl text-slate-800 tracking-tight"
							style={{ fontFamily: "Manrope, sans-serif" }}
						>
							System Configuration
						</h2>
						<p className="font-medium text-slate-500">
							Manage AI service providers, API orchestration, and model
							infrastructure.
						</p>
					</header>

					<div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
						<div className="space-y-8 lg:col-span-8">
							<ProviderSwitcher
								value={providerType}
								onChange={setProviderType}
							/>
							<ApiOrchestration
								apiBase={apiBase}
								apiKey={apiKey}
								modelName={modelName}
								onApiBaseChange={setApiBase}
								onApiKeyChange={setApiKey}
								onModelNameChange={setModelName}
							/>
							<EmbeddingConfiguration
								embeddingApiBase={embeddingApiBase}
								embeddingApiKey={embeddingApiKey}
								embeddingModel={embeddingModel}
								onEmbeddingApiBaseChange={setEmbeddingApiBase}
								onEmbeddingApiKeyChange={setEmbeddingApiKey}
								onEmbeddingModelChange={setEmbeddingModel}
								validationError={embeddingValidationError}
							/>
						</div>
						<div className="space-y-8 lg:col-span-4">
							<SystemHealth />
						</div>
					</div>
				</div>
			</main>

			{isDirty && (
				<div className="fixed right-8 bottom-8 left-72 z-50">
					<div className="flex items-center justify-between rounded-2xl border border-slate-200/50 bg-white/80 p-4 shadow-2xl backdrop-blur-xl">
						<span className="flex items-center gap-2 text-slate-500 text-sm">
							<span className="h-2 w-2 rounded-full bg-amber-500" />
							Unsaved changes detected
						</span>
						<div className="flex items-center gap-4">
							<button
								type="button"
								onClick={discard}
								className="rounded-full px-6 py-2.5 font-bold text-slate-500 text-sm transition-colors hover:bg-slate-100"
							>
								Discard
							</button>
							<button
								type="button"
								onClick={save}
								disabled={isSaving}
								className="flex items-center gap-2 rounded-full bg-gradient-to-r from-[#2b3896] to-[#4551af] px-10 py-2.5 font-bold text-sm text-white shadow-lg transition-all hover:scale-[1.02] active:scale-[0.98] disabled:opacity-60"
							>
								<span className="material-symbols-outlined text-sm">save</span>
								{isSaving ? "Saving..." : "Save Changes"}
							</button>
						</div>
					</div>
				</div>
			)}
		</>
	);
}
