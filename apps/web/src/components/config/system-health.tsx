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
