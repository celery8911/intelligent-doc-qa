"use client";

import { useState } from "react";

interface EmbeddingConfigurationProps {
	embeddingApiBase: string;
	embeddingApiKey: string;
	embeddingModel: string;
	onEmbeddingApiBaseChange: (v: string) => void;
	onEmbeddingApiKeyChange: (v: string) => void;
	onEmbeddingModelChange: (v: string) => void;
	validationError?: string;
}

export function EmbeddingConfiguration({
	embeddingApiBase,
	embeddingApiKey,
	embeddingModel,
	onEmbeddingApiBaseChange,
	onEmbeddingApiKeyChange,
	onEmbeddingModelChange,
	validationError,
}: EmbeddingConfigurationProps) {
	const [showKey, setShowKey] = useState(false);

	return (
		<section className="rounded-xl bg-white p-8 shadow-sm">
			<div className="mb-8 flex items-center gap-3">
				<div className="flex h-10 w-10 items-center justify-center rounded-lg bg-purple-50 text-purple-600">
					<span className="material-symbols-outlined">data_object</span>
				</div>
				<div className="flex-1">
					<h3
						className="font-bold text-slate-800 text-xl"
						style={{ fontFamily: "Manrope, sans-serif" }}
					>
						Embedding Configuration
					</h3>
					<p className="text-slate-500 text-sm">
						Configure your own API key for document vectorization
					</p>
				</div>
			</div>

			<div className="mb-6 rounded-lg bg-blue-50 p-4">
				<div className="flex gap-3">
					<span className="material-symbols-outlined text-blue-600">info</span>
					<div className="flex-1 space-y-1 text-sm">
						<p className="font-medium text-blue-900">
							Embedding is used for document vectorization during upload
						</p>
						<p className="text-blue-700">
							Chat uses the AI Orchestration provider above, while document
							embedding uses this separate configuration. Required for document
							upload.
						</p>
					</div>
				</div>
			</div>

			<div className="space-y-6">
				<div className="grid grid-cols-1 gap-6 md:grid-cols-2">
					<div className="space-y-2">
						<label
							htmlFor="embedding-api-base"
							className="block font-bold text-slate-500 text-sm"
						>
							API Endpoint URL
						</label>
						<input
							id="embedding-api-base"
							className="w-full rounded-xl border-none bg-slate-50 px-4 py-3 text-slate-800 focus:outline-none focus:ring-2 focus:ring-purple-200"
							type="text"
							value={embeddingApiBase}
							onChange={(e) => onEmbeddingApiBaseChange(e.target.value)}
							placeholder="https://api.openai.com/v1"
						/>
					</div>
					<div className="space-y-2">
						<label
							htmlFor="embedding-model"
							className="block font-bold text-slate-500 text-sm"
						>
							Model Version
						</label>
						<input
							id="embedding-model"
							className="w-full rounded-xl border-none bg-slate-50 px-4 py-3 text-slate-800 focus:outline-none focus:ring-2 focus:ring-purple-200"
							type="text"
							value={embeddingModel}
							onChange={(e) => onEmbeddingModelChange(e.target.value)}
							placeholder="text-embedding-3-small"
						/>
					</div>
				</div>
				<div className="space-y-2">
					<div className="flex items-center justify-between">
						<label
							htmlFor="embedding-api-key"
							className="block font-bold text-slate-500 text-sm"
						>
							Secret API Key
						</label>
						<button
							type="button"
							onClick={() => setShowKey(!showKey)}
							className="cursor-pointer font-bold text-purple-600 text-xs hover:underline"
						>
							{showKey ? "Hide Key" : "Reveal Key"}
						</button>
					</div>
					<div className="relative">
						<input
							id="embedding-api-key"
							className="w-full rounded-xl border-none bg-slate-50 px-4 py-3 text-slate-800 tracking-widest focus:outline-none focus:ring-2 focus:ring-purple-200"
							type={showKey ? "text" : "password"}
							value={embeddingApiKey}
							onChange={(e) => onEmbeddingApiKeyChange(e.target.value)}
							placeholder="sk-..."
						/>
						<button
							type="button"
							onClick={() => setShowKey(!showKey)}
							className="absolute top-1/2 right-4 -translate-y-1/2 text-slate-400"
						>
							<span className="material-symbols-outlined">
								{showKey ? "visibility" : "visibility_off"}
							</span>
						</button>
					</div>
					{validationError && (
						<div className="flex items-start gap-2 rounded-lg bg-red-50 p-3">
							<span className="material-symbols-outlined text-red-600 text-sm">
								error
							</span>
							<p className="text-red-700 text-sm">{validationError}</p>
						</div>
					)}
					<div className="space-y-1">
						<p className="pt-1 text-slate-400 text-xs italic">
							API keys are encrypted using AES-256 before storage.
						</p>
						<p className="text-slate-400 text-xs italic">
							Must be configured for document upload to work.
						</p>
					</div>
				</div>
			</div>
		</section>
	);
}
