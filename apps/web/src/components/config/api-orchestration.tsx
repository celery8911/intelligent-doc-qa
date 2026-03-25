"use client";

import { useState } from "react";

interface ApiOrchestrationProps {
	apiBase: string;
	apiKey: string;
	modelName: string;
	onApiBaseChange: (v: string) => void;
	onApiKeyChange: (v: string) => void;
	onModelNameChange: (v: string) => void;
}

export function ApiOrchestration({
	apiBase,
	apiKey,
	modelName,
	onApiBaseChange,
	onApiKeyChange,
	onModelNameChange,
}: ApiOrchestrationProps) {
	const [showKey, setShowKey] = useState(false);

	return (
		<section className="rounded-xl bg-white p-8 shadow-sm">
			<div className="mb-8 flex items-center gap-3">
				<div className="flex h-10 w-10 items-center justify-center rounded-lg bg-indigo-50 text-[#2b3896]">
					<span className="material-symbols-outlined">vpn_key</span>
				</div>
				<h3
					className="font-bold text-slate-800 text-xl"
					style={{ fontFamily: "Manrope, sans-serif" }}
				>
					API Orchestration
				</h3>
			</div>
			<div className="space-y-6">
				<div className="grid grid-cols-1 gap-6 md:grid-cols-2">
					<div className="space-y-2">
						<label
							htmlFor="api-base"
							className="block font-bold text-slate-500 text-sm"
						>
							API Endpoint URL
						</label>
						<input
							id="api-base"
							className="w-full rounded-xl border-none bg-slate-50 px-4 py-3 text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-200"
							type="text"
							value={apiBase}
							onChange={(e) => onApiBaseChange(e.target.value)}
							placeholder="https://api.openai.com/v1"
						/>
					</div>
					<div className="space-y-2">
						<label
							htmlFor="model-name"
							className="block font-bold text-slate-500 text-sm"
						>
							Model Version
						</label>
						<input
							id="model-name"
							className="w-full rounded-xl border-none bg-slate-50 px-4 py-3 text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-200"
							type="text"
							value={modelName}
							onChange={(e) => onModelNameChange(e.target.value)}
							placeholder="gpt-4o"
						/>
					</div>
				</div>
				<div className="space-y-2">
					<div className="flex items-center justify-between">
						<label
							htmlFor="api-key"
							className="block font-bold text-slate-500 text-sm"
						>
							Secret API Key
						</label>
						<button
							type="button"
							onClick={() => setShowKey(!showKey)}
							className="cursor-pointer font-bold text-[#2b3896] text-xs hover:underline"
						>
							{showKey ? "Hide Key" : "Reveal Key"}
						</button>
					</div>
					<div className="relative">
						<input
							id="api-key"
							className="w-full rounded-xl border-none bg-slate-50 px-4 py-3 text-slate-800 tracking-widest focus:outline-none focus:ring-2 focus:ring-indigo-200"
							type={showKey ? "text" : "password"}
							value={apiKey}
							onChange={(e) => onApiKeyChange(e.target.value)}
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
					<div className="space-y-1">
						<p className="pt-1 text-slate-400 text-xs italic">
							API keys are encrypted using AES-256 before storage.
						</p>
						<p className="text-slate-400 text-xs italic">
							Note: Document embeddings always use OpenAI (from environment
							variable).
						</p>
					</div>
				</div>
			</div>
		</section>
	);
}
