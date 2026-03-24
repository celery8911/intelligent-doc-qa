"use client";

import { env } from "@intelligent-doc-qa/env/web";
import { useState } from "react";

export function SystemHealth() {
	const [status, setStatus] = useState<"idle" | "testing" | "ok" | "error">(
		"idle",
	);
	const [latency, setLatency] = useState<number | null>(null);

	const handleTest = async () => {
		setStatus("testing");
		const start = Date.now();
		try {
			const res = await fetch(
				`${env.NEXT_PUBLIC_SERVER_URL}/trpc/healthCheck?batch=1&input=%7B%7D`,
			);
			if (!res.ok) throw new Error("not ok");
			setLatency(Date.now() - start);
			setStatus("ok");
		} catch {
			setStatus("error");
			setLatency(null);
		}
	};

	const statusColor =
		status === "ok"
			? "text-emerald-600"
			: status === "error"
				? "text-red-600"
				: "text-emerald-600";
	const statusLabel =
		status === "ok" ? "ONLINE" : status === "error" ? "ERROR" : "ONLINE";
	const dotColor = status === "error" ? "bg-red-500" : "bg-emerald-500";

	return (
		<section className="rounded-xl bg-slate-100/80 p-6">
			<h3
				className="mb-4 font-bold text-slate-800"
				style={{ fontFamily: "Manrope, sans-serif" }}
			>
				System Health
			</h3>
			<div className="space-y-4">
				<div className="flex items-center justify-between">
					<span className="text-slate-500 text-sm">Gateway Status</span>
					<span
						className={`flex items-center gap-1.5 font-bold text-xs ${statusColor}`}
					>
						<span
							className={`h-2 w-2 rounded-full ${dotColor} ${status !== "error" ? "animate-pulse" : ""}`}
						/>
						{statusLabel}
					</span>
				</div>
				<div className="flex items-center justify-between">
					<span className="text-slate-500 text-sm">Latency</span>
					<span className="font-bold text-slate-800 text-sm">
						{latency !== null ? `${latency}ms` : "—"}
					</span>
				</div>
			</div>
			<button
				type="button"
				onClick={handleTest}
				disabled={status === "testing"}
				className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-white py-3 font-bold text-[#2b3896] text-sm transition-colors hover:bg-slate-50 disabled:opacity-60"
			>
				<span className="material-symbols-outlined text-sm">bolt</span>
				{status === "testing" ? "Testing..." : "Test Connection"}
			</button>
		</section>
	);
}

export function RuntimeLimits() {
	const [temperature, setTemperature] = useState(0.7);
	const [maxTokens, setMaxTokens] = useState(4096);
	const [stream, setStream] = useState(true);

	return (
		<section className="rounded-xl bg-white p-6 shadow-sm">
			<h3
				className="mb-6 font-bold text-slate-800"
				style={{ fontFamily: "Manrope, sans-serif" }}
			>
				Runtime Limits
			</h3>
			<div className="space-y-6">
				<div className="space-y-3">
					<div className="flex justify-between font-bold text-slate-500 text-xs uppercase">
						<span>Temperature</span>
						<span>{temperature.toFixed(1)}</span>
					</div>
					<input
						type="range"
						min={0}
						max={1}
						step={0.1}
						value={temperature}
						onChange={(e) => setTemperature(Number.parseFloat(e.target.value))}
						className="w-full cursor-pointer accent-[#2b3896]"
					/>
				</div>
				<div className="space-y-3">
					<div className="flex justify-between font-bold text-slate-500 text-xs uppercase">
						<span>Max Tokens</span>
						<span>{maxTokens.toLocaleString()}</span>
					</div>
					<input
						type="range"
						min={256}
						max={8192}
						step={256}
						value={maxTokens}
						onChange={(e) => setMaxTokens(Number.parseInt(e.target.value, 10))}
						className="w-full cursor-pointer accent-[#4858ab]"
					/>
				</div>
				<div className="pt-2">
					<label className="group flex cursor-pointer items-center gap-3">
						<button
							type="button"
							role="switch"
							aria-checked={stream}
							onClick={() => setStream((v) => !v)}
							className={`relative h-5 w-10 rounded-full transition-colors ${stream ? "bg-[#2b3896]" : "bg-slate-300"}`}
						>
							<span
								className={`absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-all ${stream ? "left-5" : "left-0.5"}`}
							/>
						</button>
						<span className="font-medium text-slate-700 text-sm">
							Stream Responses
						</span>
					</label>
				</div>
			</div>
		</section>
	);
}

export function DangerZone() {
	const handlePurge = () => {
		if (
			!window.confirm(
				"This will clear all locally stored API keys and settings. Continue?",
			)
		)
			return;
		localStorage.clear();
		window.location.reload();
	};

	return (
		<section className="rounded-xl border border-red-200 border-dashed bg-red-50/50 p-6">
			<h3 className="mb-2 flex items-center gap-2 font-bold text-red-800 text-sm">
				<span className="material-symbols-outlined text-sm">warning</span>Reset
				Configuration
			</h3>
			<p className="mb-4 text-red-600 text-xs leading-relaxed">
				This will purge all API keys and revert to system defaults.
			</p>
			<button
				type="button"
				onClick={handlePurge}
				className="font-bold text-red-700 text-xs hover:underline"
			>
				Purge Local Storage
			</button>
		</section>
	);
}
